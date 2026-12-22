"""Chrome smoke test for the canvas handbook, slow frames and retained WebGL resources."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    p = browser.new_page(viewport={'width':360,'height':640},has_touch=True)
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto((root/'games/typhu/index.html').as_uri())
    p.wait_for_function('ready&&!dirty')
    p.evaluate("""()=>{
      window.newTable=()=>{
        receive(null)
        localGame=PhoGame.start(4,0,0)
        Object.assign(localGame,{hero:[0,1,2,3],phase:'choose',turn:4})
        localView()
      }
      newTable()
    }""")
    def tap(key):
        p.wait_for_function('k=>!dirty&&regions.some(r=>r.action===k)',arg=key,timeout=3500)
        coords=p.evaluate("""k=>{
          const r=regions.find(r=>r.action===k)
          if(hit(r.x,r.y)!==k||r.x<0||r.x>W||r.y<0||r.y>H)throw Error(k)
          return [r.x,r.y]
        }""",key)
        p.touchscreen.tap(*coords)
    for width,height in [(320,568),(568,320),(390,844),(1280,720)]:
        p.set_viewport_size({'width':width,'height':height})
        p.wait_for_function('w=>W===w',arg=width)
        tap('book')
        for _ in range(6):
            tap('next')
        tap('back')
        tap('audio')
        assert p.evaluate('Sound.muted')
        tap('audio')
        assert not p.evaluate('Sound.muted')
        tap('close')
        assert not p.evaluate('Book.open')
    p.set_viewport_size({'width':390,'height':844})
    for q in range(3):
        p.evaluate("""q=>{
          newTable();quality=q;resize()
          PhoGame.act(localGame,0,{op:'roll',mode:'Y'},0,()=>.99)
          localView()
          window.t0=performance.now();window.frame0=frames
        }""",q)
        p.wait_for_function('!rolling&&!travel')
        print('level',q,p.evaluate("""()=>({
          fps:Math.round(1000*(frames-frame0)/(performance.now()-t0)),
          calls:renderer.info.render.calls, end:player})"""))
        assert p.evaluate('player===12')
    p.evaluate("""()=>{
      newTable()
      PhoGame.act(localGame,0,{op:'roll',mode:'Y'},0,()=>.99)
      const snap=structuredClone(PhoGame.view(localGame,0))
      receive({...snap,elapsed:4700})
      tick(performance.now())
      if(rolling||travel||player!==12)throw Error('late animation replay')
      window.cycle=()=>{
        newTable()
        dirty=true;tick(performance.now())
        localGame.phase='end';localGame.rev++
        localView();dirty=true;tick(performance.now())
        Book.close()
      }
    }""")
    dev=p.context.new_cdp_session(p)
    def sample(n):
        for _ in range(n):
            p.evaluate('cycle()')
        dev.send('HeapProfiler.collectGarbage')
        memory=p.evaluate('renderer.info.memory')
        print(n,'cycles',memory,'JS heap MiB',round(dev.send('Runtime.getHeapUsage')['usedSize']/1048576,2))
        return memory
    baseline=sample(4)
    assert sample(20)==baseline
    assert not errors, errors
    browser.close()

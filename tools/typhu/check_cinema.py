"""Check public dice, camera budgets and interaction bounds in Chrome. Optional 30 fps capture."""
import argparse
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[2]
out=root/'build/typhu'
out.mkdir(parents=True,exist_ok=True)
cli=argparse.ArgumentParser()
cli.add_argument('--video',action='store_true')
args=cli.parse_args()
fixture="""()=>{
  // Step the real render loop with a deterministic clock. No debug interface in production.
  window.requestAnimationFrame=()=>0
  window.clock=10000
  performance.now=()=>clock
  const render=renderer.render.bind(renderer)
  window.faces=[]
  renderer.render=(stage,cam)=>{
    render(stage,cam)
    faces=stage.children.filter(m=>m.visible&&m.geometry.type==='BoxGeometry'&&m.material.uniforms?.gain)
      .map(m=>{
        const e=m.matrixWorld.elements
        const up=[e[1],-e[1],e[5],-e[5],e[9],-e[9]]
        return [3,4,1,6,2,5][up.indexOf(Math.max(...up))]
      })
  }
  window.step=(delta=0)=>{
    clock+=delta
    dirty=true
    tick(clock)
    for(const r of regions){
      if(r.action.startsWith('tile'))continue
      if(r.x<0||r.y<0||r.x>W||r.y>H||hit(r.x,r.y)!==r.action)
        throw Error('Inaccessible '+r.action+' at '+W+'x'+H)
    }
    return [renderer.info.render.calls,renderer.info.render.triangles]
  }
  window.setup=()=>{
    quality=2
    localGame=null
    receive(null)
    window.g=PhoGame.start(4,clock,0,()=>0)
    Object.assign(g,{online:true,hero:[1,0,3,2],phase:'choose',turn:4,pos:[6,5,9,15]})
    window.sync=()=>receive(structuredClone(PhoGame.view(g,me,clock)))
    me=0;cover=false
    sync()
  }
  window.play=(seat,op,fields={},values=[])=>{
    if(!PhoGame.act(g,seat,{op,...fields},clock,()=>values.shift()??0))throw Error(op+' rejected')
    sync()
  }
  window.toBet=()=>{PhoGame.tick(g,clock);sync()}
  window.cast=()=>{
    for(let i=0;i<4;i++)play(i,'bet',{side:i%2,n:3000})
  }
  window.pay=()=>play(g.hoa.actor,'add')
  window.stopRaising=()=>{
    play(g.hoa.actor,'stop')
    play(g.hoa.actor,'stop',{},[.6,.25,.42])
  }
  window.openBowl=()=>{for(let i=0;i<4;i++)play(i,i===1?'fold':'keep')}
  window.win=()=>{
    g.phase='manage';g.turn=PhoRules.rounds(g)*g.count-1;g.current=0;g.bank=[42000,26000,13000,19000]
    g.hoa=null;play(0,'done')
  }
}"""
def check(p):
    for q in range(3):
        p.evaluate('q=>{setup();quality=q;resize();Show.prime()}',q)
        for n in range(1,7):
            r=p.evaluate("""n=>{
              rolling={mode:'Y',a:n,b:7-n,steps:7,end:13,start:clock}
              const stats=step(862)
              return [faces,stats]
            }""",n)
            assert r[0]==[n,7-n] and r[1][0]==4,r
        print('dice',q,r[1])
        assert p.evaluate("rolling={mode:'P',a:5,b:4,steps:5,end:11,start:clock};step(840);faces")==[5]
        p.evaluate("rolling=null;play(0,'roll',{mode:'Y'},[0,.2]);step(1141);step(1800)")
        assert p.evaluate("g.hoa.stage==='shake'&&faces.length===0")
        p.evaluate("clock=g.until;toBet();step(7);cast();step(220);pay();pay();step(440);stopRaising()")
        stats=p.evaluate("step(477)")
        assert p.evaluate("faces.length===1&&faces[0]===g.hoa.dice[0]")
        print('peek',q,stats)
        p.evaluate("openBowl();step(33)")
        assert p.evaluate("faces.length===1")
        stats=p.evaluate("step(1012)")
        assert p.evaluate("JSON.stringify(faces)===JSON.stringify(g.hoa.dice)") and stats[0]<=5
        print('reveal',q,stats)
        p.evaluate("win();step(1638)")
        assert p.evaluate("regions.some(r=>r.action==='again')")
    # Regression checks: late-game night (uDusk=1) 3D stages must not render pitch-black heroes,
    # RPS must block invisible Help/Book modals, and 6v combo rent must not crash HUD rendering.
    p.set_viewport_size(dict(width=390,height=844))
    p.evaluate("""()=>{
      const blackFrac=(x0,y0,x1,y1)=>{
        const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
        const rx=Math.max(0,Math.floor(x0*w)),rw=Math.max(1,Math.floor((x1-x0)*w))
        const ry=Math.max(0,Math.floor((1-y1)*h)),rh=Math.max(1,Math.floor((y1-y0)*h))
        const buf=new Uint8Array(rw*rh*4)
        gl.readPixels(rx,ry,rw,rh,gl.RGBA,gl.UNSIGNED_BYTE,buf)
        let dark=0,n=rw*rh
        for(let i=0;i<buf.length;i+=4)if(buf[i]<10&&buf[i+1]<10&&buf[i+2]<10)dark++
        return dark/n
      }
      setup();resize()
      // 1. Victory podium at full night (uDusk=1)
      worldUniforms.uDusk.value=1
      win();step(1638)
      const celBlack=blackFrac(.25,.25,.75,.72)
      if(celBlack>.01)throw Error('Celebrate hero pitch-black at dusk: '+celBlack)
      // 2. RPS stage at full night + Help/Book hotkey blocked during RPS
      setup();resize()
      worldUniforms.uDusk.value=1
      g.phase='rps';g.rps={stage:'pick',a:0,b:1,tile:4,picks:[null,null],extra:[0,0],matched:0,winner:-1,delta:[0,0,0,0]}
      g.rev++;sync();step(100)
      const rpsBlack=blackFrac(.08,.22,.92,.56)
      if(rpsBlack>.01)throw Error('RPS hero pitch-black at dusk: '+rpsBlack)
      Book.handle('help');Book.handle('book')
      if(Book.open)throw Error('Help/Book opened invisibly during RPS')
      // 3. Dynamic VND rent tags (6tr combo rent & 1,5tr fractional) must render cleanly without sprite lookup crashes
      setup();resize()
      for(const r of [6000,1500,500]){
        g.phase='manage';g.last={end:g.pos[0],rent:r,combo:r===6000,price:2000};g.rev++;sync();step()
      }
    }""")
    for w,h in [(320,568),(640,320),(390,844),(768,1024),(890,685),(1366,768),(812,375),(500,501)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""()=>{
          setup();resize();play(0,'roll',{mode:'Y'},[0,.2]);step(1144);step(1760)
          clock=g.until;toBet();step(2);cast();step(212);pay();pay();stopRaising();step(400)
          openBowl();step(900);win();step(1800)
          const a=regions.find(r=>r.action==='again')
          if(a.y+a.h/2>H)throw Error('clipped replay button at '+W+'x'+H)
          g.bank.fill(24000);sync();step(5)
        }""")
    p.set_viewport_size(dict(width=390,height=844))
    p.evaluate("""()=>{
      for(const [card,target] of [['bomb',9],['banana',24],['swap',1],['magnet',1],['chicken',2],['shield',1]]){
        setup()
        resize()
        g.hand[0]=[card==='shield'?'swap':card]
        g.hand[1]=card==='shield'?['shield']:[]
        g.owner[9]=2;g.house[9]=true;g.owner[2]=0
        sync()
        play(0,'card',{card:card==='shield'?'swap':card,target})
        if(!TownFx.live(clock)||game.notice.kind!==card)throw Error('No effect for '+card)
        for(const delay of [30,178,216,113,260,205])step(delay)
        if(TownFx.live(clock))throw Error('Effect leaked beyond one second')
      }
      setup()
      g.bank[0]=20000;sync()
      play(0,'roll',{mode:'Y'},[.99,.99])
      if(rolling.before.bank[0]!==20000||game.bank[0]!==22000)throw Error('Wallet changed too early')
      step(1180)
      if(travel.before.bank[0]!==20000)throw Error('Travel lost the previous balance')
      step(3200)
    }""")
    # Compare actual HUD pixels with and without a house. No neighbouring cell may change.
    for w,h in [(568,320),(390,844),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        # The native resize handler clears the canvas. Let it run before taking the reference.
        p.wait_for_function('([w,h])=>W===w&&H===h',arg=[w,h],polling=20,timeout=3000)
        for occupied in [False,True]:
            p.evaluate("""occupied=>{
            setup();resize()
            const tile=9
            g.phase='manage';g.last={price:2000,end:g.pos[0]}
            g.owner[tile]=0
            if(!occupied)g.pos[2]=12
            g.rev++;sync();step()
            if(W>1000)setZoom(1.8,...tilePoint(tile))
            const [x,y]=tilePoint(tile),size=base*zoom
            window.outsideLot=delta=>{
              clock+=delta
              TownFx.live(clock)
              ctx.clearRect(0,0,W,H)
              paintMap();TownFx.paint(clock)
              ctx.clearRect(x-size*.75,y-size*.75*slope,size*1.5,size*1.5*slope)
            }
            outsideLot(0)
            }""",occupied)
            reference=p.screenshot()
            p.evaluate("play(0,'build',{target:9})")
            for delta in [80,100,130,135,155,300,110]:
                p.evaluate("ms=>outsideLot(ms)",delta)
                assert p.screenshot()==reference,('House overflow',w,h,occupied,delta)
            p.evaluate("g.built=false;play(0,'build',{target:9})")
            for delta in [80,130,155,300,110]:
                p.evaluate("ms=>outsideLot(ms)",delta)
                assert p.screenshot()==reference,('Lv2 house overflow',w,h,occupied,delta)
    print('House construction and final marker stay inside the tile')
    print('All visible faces, controls, cards and stage transitions OK')
def video(p):
    p.set_viewport_size(dict(width=540,height=960))
    p.evaluate('setup();resize();window.epoch=clock;window.paint=()=>{dirty=true;tick(clock)}')
    events={
        10:"play(0,'roll',{mode:'Y'},[0,.2])",
        126:"toBet()",143:"stake=3000",165:"cast()",190:"pay()",214:"pay()",241:"stopRaising()",
        296:"openBowl()",378:"play(0,'resume')",
        390:"setup();g.owner[10]=2;g.house[10]=true;g.hand[0]=['bomb'];sync();play(0,'card',{card:'bomb',target:10})",
        425:"setup();g.pos[0]=10;g.phase='manage';g.last={price:2000};g.rev++;sync();play(0,'buy')",
        459:"play(0,'build',{target:10})",495:"win()"
    }
    path=out/'pho-viet-cinema.mp4'
    with subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30',
            '-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','3','-crf','17',
            '-pix_fmt','yuv420p','-movflags','+faststart',str(path)],stdin=subprocess.PIPE) as enc:
        for i in range(600):
            p.evaluate("()=>{clock=epoch+"+str(i*1000/30)+";"+events.get(i,'')+";paint()}")
            enc.stdin.write(p.screenshot(type='jpeg',quality=94))
        enc.stdin.close()
        assert enc.wait()==0
    print(path)
with sync_playwright() as api:
    browser=api.chromium.launch(channel='chrome')
    p=browser.new_page(viewport=dict(width=390,height=844),reduced_motion='no-preference')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda e:errors.append(e.text[:300]) if e.type=='error' else None)
    p.goto((root/'games/typhu/index.html').as_uri())
    p.wait_for_function('ready&&!dirty')
    p.evaluate(fixture)
    p.wait_for_timeout(100)
    check(p)
    if args.video:video(p)
    browser.close()
    assert not errors,errors

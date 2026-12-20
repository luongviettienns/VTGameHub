"""Count actual WebGL draw submissions in deterministic four-seat scenes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parents[1]
out=root/'build'/'xao'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    p=browser.new_page(viewport={'width':1366,'height':768})
    p.add_init_script("""window.requestAnimationFrame=()=>0
    const P=WebGL2RenderingContext.prototype
    for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const f=P[k]
      P[k]=function(...a){
        window.calls++
        const size=k.startsWith('drawArrays')?a[2]:a[1]
        window.tris+=size*(k.endsWith('Instanced')?a.at(-1):1)/3
        return f.apply(this,a)
      }
    }""")
    p.goto((root/'games/xao/index.html').as_uri())
    for mode in sys.argv[1:] or ['low','medium','high']:
        if p.locator('#quality').count():
            p.click('#options summary')
            p.select_option('#quality',mode)
            p.click('#options summary')
        p.evaluate("""()=>{
          names=['An','Bình','Cường','Dũng']
          const g=Xao.start(4,0,()=>0)
          const deal=Xao.view(g,0,0),ready=Xao.view(g,0,g.unlock)
          const card=g.hands[0][0]
          Xao.act(g,0,{type:'play',card,claim:1},g.unlock)
          Xao.act(g,g.turn,{type:'call'},g.unlock)
          const duel=Xao.view(g,0,g.unlock-g.event.ms)
          const last=Xao.start(4,0,()=>0)
          last.life[0]=1
          Xao.act(last,0,{type:'play',card:last.hands[0][0],claim:1},last.unlock)
          Xao.act(last,last.turn,{type:'call'},last.unlock)
          const out=Xao.view(last,0,last.unlock-last.event.ms)
          const wide=Xao.view(last,2,last.unlock-last.event.ms)
          window.sample=(kind,t)=>{
            window.calls=window.tris=0
            const state={deal,duel,out,wide,ready}[kind]
            if(v!==state) update(state)
            window.calls=window.tris=0
            elapsed=t;frameUI()
            return [calls,Math.round(tris)]
          }
        }""")
        shots=[350,1100,1500,2150,2540,2750,2800,3500,3960]
        knockout=shots+[4490,4650,5150,5700]
        for kind,times in [('deal',[700,1600,1910,3200,3750,4400,4800]),
                           ('duel',shots),('out',knockout),('wide',knockout),('ready',[0])]:
            p.evaluate('([k,t])=>sample(k,t)',[kind,0])
            p.wait_for_timeout(100)
            stats=p.evaluate('([k,ts])=>ts.map(t=>sample(k,t))',[kind,times])
            assert min(x[0] for x in stats)>0,stats
            print(mode,kind,'peak calls / triangles:',max(x[0] for x in stats),max(x[1] for x in stats))
        p.screenshot(path=out/f'{mode}.jpg')
    browser.close()

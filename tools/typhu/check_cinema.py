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
        p.evaluate("rolling=null;play(0,'roll',{mode:'Y'},[.4,.55]);step(1141);step(1800)")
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
      // 4. Online Emote UI & bubbles must appear in hoa/rps (hidden behind hoaGuide) and stay clear of portrait UI
      try{
        room={code:'TST123',i:0,host:0,names:['An','Hạ','Bảo','Mai'],cast:[1,2,3,4],connected:[true,true,true,true],ready:[true,true,true,true],match:1}
        for(const ph of ['hoa','rps']){
          setup();resize()
          if(ph==='hoa')g.hoa={stage:'bet',order:[0,1,2,3],bets:[null,null,null,null],paid:[0,0,0,0],pending:-1,actor:-1,dice:[],fold:[],delta:[]}
          else g.rps={stage:'pick',a:0,b:1,tile:4,picks:[null,null],extra:[0,0],matched:0,winner:-1,delta:[0,0,0,0]}
          g.phase=ph;g.rev++;sync();triggerEmote(0,'haha',clock);step(50)
          if(!regions.some(r=>r.action==='emoteToggle'))throw Error('Missing emoteToggle during '+ph)
          if(ph==='hoa'){
            Show.hoaInput('hoaHelp');step(50)
            if(regions.some(r=>r.action==='emoteToggle'))throw Error('emoteToggle leaked behind hoaGuide')
            Show.hoaInput('hoaGo');step(50)
          }
        }
        // Check portrait pick + board emote position clear of top-right wallet and seat 3 bubble
        setup();resize();g.phase='pick';g.rev++;sync();step(50)
        const pem=regions.find(r=>r.action==='emoteToggle')
        if(!pem||pem.y<H*.5)throw Error('pick emoteToggle overlaps top wallets: '+JSON.stringify(pem))
        setup();resize();g.phase='choose';g.rev++;sync();triggerEmote(3,'salty',clock);step(50)
        const bem=regions.find(r=>r.action==='emoteToggle')
        if(!bem||bem.y<H*.5)throw Error('portrait board emoteToggle collides with top bubble/hint: '+JSON.stringify(bem))
      }finally{room=null;clearEmotes()}
      // 5. Wheel zoom & drag pan must cancel autoDone
      try{
        localGame=PhoGame.start(4,clock,0,()=>0,36,'classic')
        for(let i=0;i<4;i++)PhoGame.act(localGame,i,{op:'pick',target:i},clock)
        localGame.turn=4;localGame.pos=[9,10,20,30];localGame.bank=[500,10000,10000,10000]
        localGame.phase='manage';localGame.last={end:9,mode:'B',a:1,b:1,steps:4}
        localView();step(50)
        hud.dispatchEvent(new WheelEvent('wheel',{deltaY:-120}))
        if(!autoDone?.cancelled)throw Error('wheel zoom did not cancel autoDone')
        step(2500)
        if(game.turn!==4)throw Error('autoDone fired despite zoom')
      }finally{localGame=null;autoDone=null;zoom=1;panX=panY=0;setCamera()}
      // 6. fast & combo rule announcements in effects.js must match active variant
      setup();resize()
      const texts=[],origFill=ctx.fillText
      try{
        ctx.fillText=t=>{texts.push(t)}
        const prevFast=PhoGame.start(4,clock,0,()=>0,36,'fast')
        for(let i=0;i<4;i++)PhoGame.act(prevFast,i,{op:'pick',target:i},clock)
        prevFast.turn=3;prevFast.current=3;prevFast.phase='manage'
        const nextFast=structuredClone(prevFast)
        nextFast.turn=4;nextFast.current=0;nextFast.phase='choose'
        TownFx.change(prevFast,nextFast,clock)
        TownFx.paintRound(clock+50)
        if(texts.some(t=>t.includes('Mở khóa lượt kỹ năng')))throw Error('Round 2 fast mode claimed skill unlock!')
        texts.length=0
        const prevC=PhoGame.start(4,clock,0,()=>0,36,'combo')
        for(let i=0;i<4;i++)PhoGame.act(prevC,i,{op:'pick',target:i},clock)
        prevC.turn=4;prevC.phase='manage';prevC.pos[0]=4;prevC.owner[1]=0;prevC.owner[2]=0;prevC.last={end:4,price:2000}
        const nextC=structuredClone(prevC)
        nextC.owner[4]=0;nextC.rev++
        TownFx.change(prevC,nextC,clock)
        TownFx.paintCutin(clock+50)
        if(!texts.some(t=>t.includes('+2tr')))throw Error('combo unlock cutin showed +1tr instead of +2tr: '+texts.join('|'))
      }finally{ctx.fillText=origFill;TownFx.skipCutin(clock+9999)}
      // 7. Khu Vàng rent pill must render bad (never good) and skip when capped
      const fills=[],origGlass=Book.glass
      try{
        Book.glass=(x,y,w,h,r,o)=>{if(o?.top)fills.push(o.top);return origGlass(x,y,w,h,r,o)}
        const seenTexts=[],ofill=ctx.fillText
        ctx.fillText=t=>{seenTexts.push(t)}
        try{
          setup();resize();g.variant='gold';g.hot=1;g.phase='manage'
          g.last={end:10,rent:2000,gold:true,price:2000};g.rev++;sync();step()
          if(!seenTexts.includes('Khu Vàng +1tr')||!fills.some(c=>String(c).includes('190,28,58')))throw Error('Uncapped gold rent not bad red pill')
          seenTexts.length=0
          g.last={end:10,rent:1000,gold:true,capped:true,price:2000};g.rev++;sync();step()
          if(seenTexts.includes('Khu Vàng +1tr'))throw Error('Capped rent still rendered Khu Vàng +1tr')
        }finally{ctx.fillText=ofill}
      }finally{Book.glass=origGlass}
      // 8. Book.rules() must reflect active variant (combo +2tr, fast vòng 1 / 4 vòng) and custom rounds
      const bookTexts=[],origFillBook=ctx.fillText
      try{
        ctx.fillText=t=>{bookTexts.push(t)}
        g=PhoGame.start(4,clock,0,()=>0,20,'combo')
        for(let i=0;i<4;i++)PhoGame.act(g,i,{op:'pick',target:i},clock)
        sync()
        Book.handle('book');Book.paint(clock+300)
        if(!bookTexts.some(t=>t.includes('+2tr thuê'))||!bookTexts.some(t=>t.includes('20 vòng')))
          throw Error('Book.rules page 1 stale for combo/20r: '+bookTexts.join('|'))
        Book.handle('close');bookTexts.length=0
        g=PhoGame.start(4,clock,0,()=>0,20,'fast')
        for(let i=0;i<4;i++)PhoGame.act(g,i,{op:'pick',target:i},clock)
        sync()
        Book.handle('book');Book.handle('next');Book.handle('next');Book.paint(clock+300)
        if(!bookTexts.some(t=>t.includes('vòng 1')&&t.includes('4 vòng')))
          throw Error('Book.rules page 3 stale for fast: '+bookTexts.join('|'))
      }finally{ctx.fillText=origFillBook;if(Book.open)Book.handle('close')}
      // 8b. Forced asset liquidation notifications across roll (1tr & 5tr), fly, magnet and RPS resume
      const liqTexts=[],origFillLiq=ctx.fillText
      try{
        ctx.fillText=t=>{liqTexts.push(String(t))}
        // Case A: 1tr land rent with 0 cash -> standalone liquidate cutin + roll toast + guide
        setup();resize()
        g.pos=[2,20,30,40];g.bank=[0,10000,10000,10000];g.owner[4]=0;g.owner[5]=1
        sync()
        play(0,'roll',{mode:'R'},[.4]) // R steps=3 -> tile 5 (1tr land rent), sells land tile 4 (+2tr)
        step(1141);step(3*190+10) // finish roll & walk -> TownFx.land fires
        if(!liqTexts.some(t=>t.includes('BÁN ĐẤT TRẢ NỢ! +2TR')))
          throw Error('1tr rent missing liquidate cutin: '+liqTexts.join('|'))
        if(!guide.textContent.includes('Tự bán đất Ô 5 (+2tr)'))
          throw Error('guide missing liquidation text: '+guide.textContent)
        liqTexts.length=0
        TownFx.skipCutin(clock);step(50) // toast appears right after cutin
        if(!liqTexts.some(t=>t.includes('Tự bán đất Ô 5 (+2tr)')))
          throw Error('roll toast missing liquidation text: '+liqTexts.join('|'))
        // Case B: 5tr Lv2 rent -> queued behind bigRent, lists both house & land sold
        setup();resize();liqTexts.length=0
        g.pos=[5,20,30,40];g.bank=[0,10000,10000,10000];g.owner[4]=0;g.owner[5]=0;g.house[5]=2;g.owner[8]=1;g.house[8]=2
        sync()
        play(0,'roll',{mode:'R'},[.4]) // R steps=3 -> tile 8 (5tr rent), sells 2lv tile 5 + land tile 4 (+6tr)
        step(1141);step(3*190+10)
        if(!liqTexts.some(t=>t.includes('THU TÔ NHÀ!')))
          throw Error('5tr rent missing bigRent cutin: '+liqTexts.join('|'))
        liqTexts.length=0
        TownFx.skipCutin(clock);step(50) // advance queue -> liquidate cutin
        if(!liqTexts.some(t=>t.includes('BÁN NHÀ & ĐẤT! +6TR'))||!liqTexts.some(t=>t.includes('đất Ô 5')))
          throw Error('5tr rent missing queued liquidate cutin: '+liqTexts.join('|'))
        TownFx.skipCutin(clock)
        // Case C: Fly onto enemy Lv1 house with 1tr cash -> downgrade Lv2->Lv1 cutin queued behind fly
        setup();resize();liqTexts.length=0
        g.phase='fly';g.pos=[32,20,30,40];g.bank=[1000,10000,10000,10000]
        g.owner[4]=0;g.house[4]=2;g.owner[10]=1;g.house[10]=1;g.last={mode:'Y',end:32,price:2000,landRent:1000,houseRent:3000,villaRent:5000}
        sync()
        play(0,'fly',{target:10});step(50)
        if(!liqTexts.some(t=>t.includes('CẤT CÁNH NỘI BÀI!')))
          throw Error('fly missing fly cutin: '+liqTexts.join('|'))
        liqTexts.length=0
        TownFx.skipCutin(clock);step(50)
        if(!liqTexts.some(t=>t.includes('HẠ NHÀ TRẢ NỢ! +2TR'))||!liqTexts.some(t=>t.includes('nhà Ô 5 (C2→C1)')))
          throw Error('fly missing queued downgrade cutin: '+liqTexts.join('|'))
        TownFx.skipCutin(clock)
        // Case D: Magnet card on penniless victim -> queued liquidate cutin for victim
        setup();resize();liqTexts.length=0
        g.pos=[2,4,30,40];g.bank=[10000,0,10000,10000];g.owner[5]=0;g.owner[12]=1;g.hand[0]=['magnet'];g.hand[1]=[]
        sync()
        play(0,'card',{card:'magnet',target:1});step(50)
        if(!liqTexts.some(t=>t.includes('NAM CHÂM KÉO!')))
          throw Error('magnet missing magnet cutin: '+liqTexts.join('|'))
        liqTexts.length=0
        TownFx.skipCutin(clock);step(50)
        if(!liqTexts.some(t=>t.includes('BÁN ĐẤT TRẢ NỢ! +2TR'))||!liqTexts.some(t=>t.includes('thiếu tiền Nam châm')))
          throw Error('magnet missing queued victim liquidate cutin: '+liqTexts.join('|'))
        TownFx.skipCutin(clock)
        // Case E: Liquidation on tile occupied by owner triggers RPS, then shows liquidate cutin on RPS resume
        setup();resize();liqTexts.length=0
        g.pos=[2,5,30,40];g.bank=[0,10000,10000,10000];g.owner[4]=0;g.owner[5]=1
        sync()
        play(0,'roll',{mode:'Y'},[0,.2]) // Y 1+2=3 -> lands on tile 5 where P2 stands (no steal) -> sells tile 4 AND opens RPS
        step(1141);step(3*190+10)
        if(g.phase!=='rps')throw Error('Expected RPS phase on shared tile')
        g.rps.stage='result';g.rev++;sync()
        liqTexts.length=0
        play(0,'resume');step(50)
        if(!liqTexts.some(t=>t.includes('BÁN ĐẤT TRẢ NỢ! +2TR')))
          throw Error('RPS resume missing deferred liquidate cutin: '+liqTexts.join('|'))
      }finally{ctx.fillText=origFillLiq;while(TownFx.cutinLive(clock))TownFx.skipCutin(clock)}
    }""")
    # 9. Small landscape 568x320: round & variant picker hitboxes must not overlap in local picking or online roomHud
    p.set_viewport_size(dict(width=568,height=320))
    p.wait_for_function('W===568&&H===320',polling=20,timeout=3000)
    p.evaluate("""()=>{
      const checkGap=(ctxName)=>{
        const rlist=regions.filter(r=>r.action.startsWith('rounds'))
        const vlist=regions.filter(r=>r.action.startsWith('variant'))
        if(!rlist.length||!vlist.length)throw Error(ctxName+': missing picker regions')
        for(const rr of rlist){
          if(hit(rr.x,rr.y-rr.h/2+.5)!==rr.action||hit(rr.x,rr.y+rr.h/2-.5)!==rr.action)
            throw Error(ctxName+': round hitbox stolen at '+rr.action)
          for(const vr of vlist){
            if(rr.y+rr.h/2>vr.y-vr.h/2)throw Error(ctxName+': picker overlap '+(rr.y+rr.h/2)+' > '+(vr.y-vr.h/2))
            if(hit(vr.x,vr.y-vr.h/2+.5)!==vr.action||hit(vr.x,vr.y+vr.h/2-.5)!==vr.action)
              throw Error(ctxName+': variant hitbox stolen at '+vr.action)
          }
        }
      }
      try{
        receive(null);room=null;seats=2;picking=true;resize();step(50)
        checkGap('local picking')
        picking=false;seats=1
        room={code:'1234',i:0,host:0,names:['An','Hạ'],cast:[1,2],connected:[true,true],ready:[true,true],match:0,rounds:36,variant:'classic'}
        step(50)
        checkGap('online roomHud')
      }finally{room=null;picking=false;seats=1;receive(null)}
    }""")
    p.set_viewport_size(dict(width=390,height=844))
    for w,h in [(320,568),(640,320),(390,844),(768,1024),(890,685),(1366,768),(812,375),(500,501)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""()=>{
          setup();resize();play(0,'roll',{mode:'Y'},[.4,.55]);step(1144);step(1760)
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
      if(rolling.before.bank[0]!==20000||game.bank[0]!==22500)throw Error('Wallet changed too early')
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
        10:"play(0,'roll',{mode:'Y'},[.4,.55])",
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

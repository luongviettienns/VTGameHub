"""Run with Python Playwright and local Chrome."""
import os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
server = subprocess.Popen(['node', 'server.cjs'],cwd=root,env={**os.environ,'PORT':'0','HOST':'127.0.0.1','PUBLIC_ORIGIN':'','ROOM_DB':':memory:'},stdout=subprocess.PIPE)
try:
    url = server.stdout.readline().decode().split()[-1]
    with sync_playwright() as api:
        browser=api.chromium.launch(channel='chrome')
        errors=[]
        def page(url,w=1366,h=768):
            p=browser.new_page(viewport={'width':w,'height':h},has_touch=w<500)
            p.set_default_timeout(12000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(url)
            return p
        def choose(p,a):
            p.locator('[data-a="'+a+'"]').first.click()
        p=page((root/'index.html').as_uri(),1920,1080)
        p.wait_for_function("typeof Stage3D !== 'undefined' && Stage3D.ready() === true")
        clips=set(p.evaluate("Stage3D.debugState().clips"))
        expected={'IdleHold','BlastReact','PowderBurst','VictoryTease'}
        removed={'FanCards','PlayCard','DrawCard','StealCard','StealReact','PeekCards'}
        assert expected.issubset(clips), f"Missing clips: {expected - clips}"
        assert not (removed & clips), f"Dead clips still present: {removed & clips}"
        assert p.evaluate("document.body.dataset.gfx")=='high'
        assert p.evaluate("Stage3D.debugState().shadows")
        choose(p,'gfx')
        assert p.evaluate("document.body.dataset.gfx")=='medium'
        assert p.evaluate("!Stage3D.debugState().shadows")
        choose(p,'gfx')
        assert p.evaluate("document.body.dataset.gfx")=='low'
        assert p.evaluate("getComputedStyle(document.getElementById('fx')).display")=='none'
        choose(p,'gfx')
        assert p.evaluate("document.body.dataset.gfx")=='high'
        choose(p,'catalog')
        assert p.locator('.entry').count()==23
        # Every action and event (including the two swaps) has its own print.
        assert p.evaluate('''() => {
            const positions = [...document.querySelectorAll('dialog .illustration')]
                .map(el => getComputedStyle(el, '::before').background)
            return new Set(positions).size === Object.keys(Ember.cards).length + Object.keys(Ember.events).length
        }''')
        choose(p,'close')
        choose(p,'solo')
        p.evaluate('clearTimeout(turnTimer)')
        assert p.locator('.seat').count()==4
        p.locator('.strip .card').first.hover()
        assert p.locator('.hint').count()==0
        assert p.locator('.strip .card').count()==4
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        # Toggle Fanned Hand HUD
        choose(p,'fan')
        assert p.evaluate("document.body.dataset.hand")=='fan'
        choose(p,'fan')
        assert p.evaluate("document.body.dataset.hand") in ('', None)
        # Force the local turn and deterministic cards without racing a bot.
        p.evaluate('''game.turn=0;game.players[0].hand=['look','sort','hook','back','aim','ice'];
          game.deck.splice(0,3,'wind','skip','coal');v=Ember.view(game,0);render()''')
        assert p.locator('header nav').is_hidden()
        assert p.locator('.strip small').first.is_visible()
        assert p.locator('.strip .card').count()==6
        assert p.locator('.your-turn').is_visible()
        assert p.locator('.your-turn').inner_text().strip()=='Đến lượt của bạn'
        choose(p,'menu')
        assert p.locator('header nav').is_visible()
        choose(p,'menu')
        def settled():
            p.wait_for_function("!Stage3D.isMoving() && !document.querySelector('.in-flight')")
        def drag_to(action,x,y):
            settled()
            r=p.locator('[data-a="hand:'+action+'"]').bounding_box()
            p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2)
            p.mouse.down()
            p.mouse.move(x,y,steps=8)
            p.mouse.up()
        drag_to('look',960,540)
        assert not p.locator('.reading').count()

        p.wait_for_function("Stage3D.debugState().peekCards === 3")
        assert p.locator('.meter').get_attribute('data-level')=='0'
        assert p.locator('.peek-anchor').count()==3
        assert p.locator('.your-turn').count()==0
        settled()
        choose(p,'do:ok')
        p.wait_for_function("Stage3D.debugState().peekCards === 0")
        choose(p,'hand:sort')
        choose(p,'do:sort')
        assert not p.locator('.reading').count()
        settled()
        choose(p,'swap:0')
        choose(p,'swap:2')
        assert p.locator('.meter').get_attribute('data-level')=='5'
        choose(p,'do:order:210')
        assert p.evaluate('game.deck[0]')=='coal'
        p.wait_for_function('Stage3D.debugState().peekCards===0')
        choose(p,'do:draw')
        assert p.evaluate('v.phase')=='defuse'
        assert p.locator('.read-face strong').inner_text()==p.evaluate('Ember.cards.coal[0]')
        choose(p,'dismiss')
        settled()
        choose(p,'hand:ice')
        assert p.evaluate('v.phase')=='hide'
        assert not p.locator('.reading').count()
        settled()
        p.select_option('.prompt select','at:2')
        choose(p,'hide')
        assert p.evaluate('game.deck[2]')=='coal'
        settled()
        p.evaluate("game.turn=0;v=Ember.view(game,0);render()")
        choose(p,'hand:hook')
        choose(p,'target:hook')
        choose(p,'seat:1')
        assert p.evaluate('v.phase')=='block'
        assert not p.locator('.reading').count()
        settled()
        p.evaluate("clearTimeout(turnTimer)")
        p.evaluate("game.turn=0;game.phase='play';v=Ember.view(game,0);render()")
        drag_to('back',950,620)
        assert p.evaluate('game.dir')==-1
        settled()
        assert p.evaluate('Stage3D.debugState().direction===-1')
        drag_to('aim',960,259)
        assert p.evaluate('game.turn')==2
        assert not p.locator('.reading').count()
        settled()
        p.evaluate('clearTimeout(turnTimer)')
        # Two identical draw messages must still generate independent flights.
        p.evaluate("game.turn=0;game.due=3;game.heat=0;game.deck=['look','wind','skip','coal','coal','coal'];v=Ember.view(game,0);render()")
        for key in ('look','wind'):
            state=p.evaluate('''()=>{act('draw');dismissReading();return [Stage3D.debugState(),document.querySelectorAll('.incoming').length]}''')
            assert state[0]['flying'][0]['face']==key and state[1]==1
            assert state[0]['playingClips']==['IdleHold']
            settled()
            assert p.locator('.incoming').count()==0
        p.evaluate("game.turn=1;v=Ember.view(game,0);render();clearTimeout(turnTimer)")
        assert p.locator('.your-turn').count()==0
        assert p.evaluate('''()=>{Ember.act(game,1,'draw');v=Ember.view(game,0);render();if(!document.querySelector('.reading-back'))throw Error('Face leak');dismissReading();clearTimeout(turnTimer);return Stage3D.debugState().flying[0].face}''') is None
        settled()
        # Exercise the private placement, two distinct shuffle cards and public elimination.
        p.evaluate("game.turn=0;game.due=2;game.heat=2;game.players[0].hand=['cluster','shuffle','ice'];v=Ember.view(game,0);render()")
        assert p.locator('.draw-due strong').inner_text()=='2'
        choose(p,'hand:cluster')
        choose(p,'do:cluster')
        assert not p.locator('.reading').count()
        settled()
        assert p.evaluate("Stage3D.debugState().previewBombs")==3
        p.select_option('.plant select','place:1')
        count=p.evaluate('v.bombs')
        choose(p,'plant')
        assert p.evaluate('game.deck.slice(1,4)')==['coal']*3
        assert p.evaluate('v.bombs')==count+3
        settled()
        assert p.evaluate("Stage3D.debugState().previewBombs")==0
        choose(p,'hand:shuffle')
        choose(p,'do:shuffle')
        assert not p.locator('.reading').count()
        assert p.evaluate("Stage3D.debugState().deckMotion?.type==='shuffle'")
        settled()
        assert p.evaluate("!Stage3D.debugState().deckMotion && !document.body.classList.contains('shuffling')")
        assert p.evaluate('[v.due,v.heat]')==[2,2]
        p.evaluate('''game.turn=2;game.players[2].hand=[];game.deck.unshift('coal');v=Ember.view(game,0);render();clearTimeout(turnTimer);
            Ember.act(game,2,'draw');v=Ember.view(game,0);render();dismissReading();clearTimeout(turnTimer)''')
        assert p.evaluate("Stage3D.debugState().blast?.slot==='across' && document.body.classList.contains('blast-shot')")
        assert p.locator('#impact').is_hidden()
        settled()
        assert p.evaluate("Stage3D.debugState().soot.includes('across') && !document.body.classList.contains('blast-shot')")
        assert p.locator('.seat.out b').count()==0
        assert p.locator('.seat.out .icon').is_visible()
        assert p.locator('.draw-due').count()==0
        p.evaluate("solo(4);clearTimeout(turnTimer)")
        assert p.evaluate("Stage3D.debugState().soot.length===0")
        # Final blast cuts to the winner, but the host can replay mid-gesture.
        def duel(page, loser):
            page.evaluate("""loser=>{
                solo(2);game.turn=loser;game.players[loser].hand=['look'];game.deck=['coal'];
                v=Ember.view(game,0);render();clearTimeout(turnTimer);
                Ember.act(game,loser,'draw');v=Ember.view(game,0);render();dismissReading();clearTimeout(turnTimer)
            }""", loser)
            page.wait_for_function("Stage3D.debugState().victory && !document.querySelector('.in-flight')")
            assert page.locator('.winner').is_visible()
            assert page.locator('.hand').is_hidden()
            assert page.evaluate("!Stage3D.isMoving() && !document.querySelector('.table').inert")
        duel(p,1)
        assert p.evaluate("""()=>{const s=Stage3D.debugState()
            return s.victory.slot==='self' && s.victory.age<3 && s.seatsVisible.self && !s.seatsVisible.across
        }""")
        choose(p,'again')
        assert p.evaluate("""()=>{const s=Stage3D.debugState()
            return !s.victory && !s.blast && !s.seatsVisible.self && s.seatsVisible.across &&
              !s.soot.length && !document.body.classList.contains('victory-shot') && v.phase==='play'
        }""")
        p.close()
        p=page(url+'/games/ember/',768,1024)
        p.wait_for_function('Stage3D.ready()')
        p.evaluate("""solo(4);game.turn=0;game.players[1].name='NguyenHoangLong1';
            game.players[1].hand.push('coal');game.players[1].marked=true;game.players[0].hand=['hook','look','aim'];
            v=Ember.view(game,0);render();clearTimeout(turnTimer);startTarget('hook')""")
        for w,h in [(768,1024),(800,1080),(1024,768)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.wait_for_timeout(350)
            assert p.locator('.eligible').evaluate_all("""els => els.length===3 && els.every(el=>{
                const r=el.getBoundingClientRect()
                return r.left>=0 && r.right<=innerWidth
            })"""), (w,h)
        p.reload()
        p.wait_for_function('Stage3D.ready()')
        p.evaluate("""solo(4);game.turn=0;game.players[0].hand=['wind','look','ice'];
            game.heat=3;game.events=['reverse'];v=Ember.view(game,0);render();clearTimeout(turnTimer);
            window.startedWind=performance.now();act('wind')""")
        p.wait_for_selector('.reading-event',state='attached')
        assert p.evaluate("""performance.now()-startedWind >= Stage3D.shuffleMs-16 &&
            !Stage3D.debugState().deckMotion""")
        p.close()
        p1366=page((root/'index.html').as_uri(),1366,768)
        choose(p1366,'solo')
        assert p1366.evaluate('document.documentElement.scrollWidth <= innerWidth')
        p1366.wait_for_function('Stage3D.ready()')
        p1366.evaluate("game.turn=0;game.phase='pick';game.target=1;game.players[0].hand=['hold','look','skip'];game.deck=['coal','look','coal','coal'];v=Ember.view(game,0);render()")
        assert p1366.locator('.strip [data-a^="hand:"]').count()==0
        assert p1366.locator('.strip .stolen-back').count()==4
        choose(p1366,'do:pick:1')
        p1366.wait_for_function("!document.querySelector('.in-flight')")
        assert p1366.evaluate("v.hand.length===4 && prevV.rev===v.rev")
        choose(p1366,'do:draw')
        choose(p1366,'dismiss')
        p1366.wait_for_function("!document.querySelector('.in-flight')")
        choose(p1366,'hand:hold')
        assert p1366.evaluate("v.hand.includes('coal') && !('held' in v.players[0])")
        p1366.wait_for_function("!document.querySelector('.in-flight')")
        p1366.evaluate("""solo(2);game.turn=0;game.players[0].hand=['trade','skip','ice'];
            game.players[1].hand=['coal','look'];v=Ember.view(game,0);render()""")
        choose(p1366,'hand:trade')
        choose(p1366,'target:trade')
        choose(p1366,'seat:1')
        p1366.wait_for_function("v.phase==='trade'&&!document.querySelector('.in-flight')")
        choose(p1366,'hand:skip')
        p1366.wait_for_selector('.sealed-deal')
        assert p1366.locator('.seal-back').count()==2
        assert p1366.locator('.deal-piece .card').count()==1
        p1366.wait_for_function("!document.querySelector('.in-flight')")
        assert p1366.evaluate("v.received==='coal' && v.hand.join()==='ice,coal'")
        assert p1366.locator('.lit-fuse').count()==1
        p1366.evaluate("""solo(4);game.turn=1;game.players[1].hand=['trade','coal','wind'];
            game.players[2].hand=['ice','look'];Ember.act(game,1,'trade:2');Ember.act(game,2,'allow');
            v=Ember.view(game,0);render();clearTimeout(turnTimer);Ember.act(game,1,'offer:0');
            Ember.act(game,2,'offer:1');v=Ember.view(game,0);render()""")
        assert p1366.locator('.seal-back').count()==2
        assert p1366.locator('.deal-piece .card').count()==0
        assert p1366.evaluate("v.received===null")
        p1366.close()
        mobile=page((root/'index.html').as_uri(),390,844)
        mobile.wait_for_function('Stage3D.ready()')
        assert mobile.evaluate("document.body.dataset.gfx")=='medium'
        assert mobile.is_visible('.rotate-tip')
        mobile.set_viewport_size(dict(width=844,height=390))
        assert not mobile.is_visible('.rotate-tip')
        mobile.evaluate("""solo(3);game.turn=0;game.players[0].hand=['trade','look','ice'];
          game.previousCard={actor:1,face:'trade'};v=Ember.view(game,0);render();clearTimeout(turnTimer)""")
        for w,h in [(844,390),(390,844),(320,568),(568,320),(1366,768)]:
            mobile.set_viewport_size(dict(width=w,height=h))
            mobile.wait_for_timeout(800)
            assert mobile.evaluate("""()=> {
              const {left,right}=Stage3D.anchors().seats, seats=Stage3D.debugState().seatsVisible
              const card=document.querySelector('.last-play').getBoundingClientRect()
              const clear=[...document.querySelectorAll('.draw-due,.hand-tools,.your-turn,.meter,.draw,.hand,.seat:not([data-slot=self])')].every(el=>{
                const r=el.getBoundingClientRect()
                return r.left>=card.right || r.right<=card.left || r.bottom<=card.top || r.top>=card.bottom
              })
              return clear && seats.left && seats.right && !seats.across &&
                left.x>innerWidth*.08 && left.x<innerWidth*.42 && right.x>innerWidth*.58 && right.x<innerWidth*.92
            }"""), (w,h)
        mobile.evaluate("home()")
        mobile.set_viewport_size(dict(width=390,height=844))
        choose(mobile,'gfx')
        mobile.locator('[data-a=solo]').tap()
        mobile.evaluate("game.turn=0;game.players[0].hand=['ice','spark','aim'];game.events=['reverse'];v=Ember.view(game,0);render()")
        assert mobile.locator('.your-turn').is_visible()
        mobile.evaluate("game.previousCard={actor:1,face:'skip'};v=Ember.view(game,0);render()")
        assert mobile.locator('.last-play').is_visible()
        assert mobile.locator('.last-play strong').inner_text()==mobile.evaluate('Ember.cards.skip[0]')
        assert mobile.evaluate("document.querySelector('.last-play b').textContent.endsWith(v.players[1].name)")
        assert mobile.locator('.last-play .illustration').is_visible()
        assert mobile.locator('.last-play small span').count()==2
        mobile.locator('[data-a="hand:spark"]').tap()
        mobile.locator('[data-a="do:spark"]').tap()
        assert mobile.locator('.reading:not(.reading-event)').count()==0

        mobile.wait_for_selector('.reading-event')
        assert mobile.locator('.read-face p').inner_text()==mobile.evaluate('Ember.events.reverse[1]')
        choose(mobile,'dismiss')
        mobile.wait_for_function("!document.querySelector('.in-flight')")
        mobile.locator('[data-a="hand:aim"]').tap()
        mobile.locator('[data-a="target:aim"]').tap()
        assert mobile.locator('.target-mode').is_visible()
        assert mobile.locator('.draw-due').is_hidden()
        assert mobile.locator('.your-turn').is_hidden()
        assert mobile.locator('.target-mode').evaluate('''el =>
            el.getBoundingClientRect().top >= document.querySelector('.meter').getBoundingClientRect().bottom''')
        mobile.locator('[data-seat="3"]').tap()
        assert mobile.evaluate('game.turn')==3
        assert mobile.locator('.reading:not(.reading-event)').count()==0

        mobile.wait_for_function("!document.querySelector('.in-flight')")
        mobile.evaluate('''clearTimeout(turnTimer);game.players[3].hand=['aim'];v=Ember.view(game,0);render();clearTimeout(turnTimer);
          Ember.act(game,3,'aim:0');v=Ember.view(game,0);render()''')
        assert mobile.locator('.read-face p').inner_text()==mobile.evaluate("Ember.cards.aim[1]")
        assert mobile.locator('.victim').inner_text().endswith('Bạn')
        choose(mobile,'dismiss')
        assert 'Long → Bạn phải rút 3 lá' in mobile.locator('#impact').inner_text()
        assert mobile.locator('.draw-due strong').inner_text()=='3'
        mobile.wait_for_function("!document.querySelector('.in-flight')")
        mobile.set_viewport_size({'width':844,'height':390})
        mobile.evaluate('''game.turn=1;game.target=0;game.phase='block';game.players[0].hand=['ice','skip','aim','deep','look','push','hook','wall','sort','shuffle'];v=Ember.view(game,0);render()''')
        mobile.wait_for_function("!document.querySelector('.in-flight')")
        assert mobile.locator('.timer b').inner_text() in ('9s','10s')
        assert mobile.locator('.range').is_visible()
        assert mobile.evaluate("document.querySelector('.prompt').getBoundingClientRect().bottom<document.querySelector('.strip .card').getBoundingClientRect().top")
        mobile.evaluate('''game.players[0].hand=['ice'];v=Ember.view(game,0);render();localEnd=0;tickClock();clearTimeout(turnTimer)''')
        assert mobile.evaluate("v.phase==='pick'")
        mobile.evaluate("Ember.act(game,1,'pick:0');v=Ember.view(game,0);render();clearTimeout(turnTimer)")
        assert mobile.locator('#impact.broken').is_visible()
        assert mobile.evaluate("!('log' in v) && !document.querySelector('[data-a=log]') && v.hand.length===0")
        mobile.wait_for_function("!document.querySelector('.in-flight')")
        mobile.evaluate("game.turn=0;game.due=1;game.players[0].hand=['ice','plus','pool','blind','hold','hook'];game.players[0].blind=true;game.deck=['coal','coal','skip','coal'];v=Ember.view(game,0);render()")
        assert mobile.locator('.meter').bounding_box()['x']<60
        assert mobile.locator('.strip .covered').count()==6
        mobile.wait_for_function("!document.querySelector('#impact').childElementCount")
        assert mobile.locator('.your-turn').is_visible()
        choose(mobile,'do:draw')
        choose(mobile,'dismiss')
        mobile.wait_for_function("!document.querySelector('.in-flight')")
        mobile.locator('.strip .covered').first.tap()
        assert mobile.evaluate("game.phase==='hide' && game.players[0].blind")
        assert mobile.locator('.reading:not(.reading-event)').count()==0
        mobile.wait_for_function("!document.querySelector('.in-flight')")
        choose(mobile,'hide')
        assert mobile.evaluate("!game.players[0].blind")
        # Local elimination on a landscape phone uses the local double only during the shot.
        mobile.set_viewport_size({'width':844,'height':390})
        mobile.evaluate("""solo(4); game.turn=0;game.players[0].hand=['look'];game.deck=['coal','coal','coal'];
          v=Ember.view(game,0);render();clearTimeout(turnTimer);
          Ember.act(game,0,'draw');v=Ember.view(game,0);render();dismissReading();clearTimeout(turnTimer)""")
        assert mobile.evaluate("document.body.dataset.gfx==='low' && Stage3D.debugState().blast?.slot==='self'")
        mobile.wait_for_function("!Stage3D.isMoving() && !document.querySelector('.in-flight')")
        assert mobile.evaluate("!Stage3D.debugState().seatsVisible.self && Stage3D.debugState().seatsVisible.across && Stage3D.debugState().soot.includes('self')")
        assert mobile.locator('.spectator .icon').is_visible()
        mobile.set_viewport_size({'width':320,'height':568})
        mobile.emulate_media(reduced_motion='reduce')
        duel(mobile,0)
        assert mobile.evaluate("Stage3D.debugState().victory")=={'slot':'across','age':3,'reduced':True}
        rect=mobile.locator('.winner').bounding_box()
        assert rect['x']>=0 and rect['x']+rect['width']<=320 and rect['y']>360
        mobile.locator('[data-a=again]').tap()
        assert mobile.evaluate("!Stage3D.debugState().victory && v.phase==='play'")
        mobile.close()
        url+='/games/ember/'
        a,b=page(url),page(url,390,844)
        for p in (a,b):
            choose(p,'friends')
            if p==a:
                choose(p,'create')
                code=p.locator('.hero h2').inner_text()
            else:
                p.fill('#code',code)
                choose(p,'join')
        a.select_option('#pace','fast')
        b.wait_for_function("room?.pace==='fast'")
        assert b.locator('#pace').count()==0
        b.locator('[data-cast="2"]').click()
        a.wait_for_function('room.cast[1]===2')
        assert b.evaluate("""async()=>!!(await (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({op:'pace',pace:'relaxed',code:room.code,key:room.key})})).json()).error""")
        choose(a,'start')
        for p in (a,b):
            p.wait_for_selector('.strip .card')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert p.evaluate("v.pace==='fast' && v.cast[1]===2")
            p.wait_for_function("Stage3D.ready() && Stage3D.debugState().styles[v.me===1?'self':'across']===2")
            assert p.evaluate("!('deck' in v) && !v.players.some(p=>'hand' in p)")
        current=a if a.evaluate('v.actor===v.me') else b
        choose(current,'do:draw')
        for p in (a,b):
            p.wait_for_function('v.rev===1')
        other=b if current==a else a
        assert current.evaluate('v.drawn') and other.evaluate('v.drawn') is None
        assert other.locator('.reading-back').count()==1
        choose(current,'dismiss')
        assert current.evaluate("document.querySelector('.table').inert")
        responder=current if current.evaluate('v.actor===v.me') else other
        assert responder.evaluate('''async()=> (await (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
          op:'act',rev:v.rev,key:room.key,match:room.match,code:room.code,action:v.actions[0]})})).json()).error''') == 'Lượt đã thay đổi.'
        b.reload()
        b.wait_for_function('v?.rev===1 && v.me===1')
        b.wait_for_function("!document.querySelector('.in-flight')")
        assert b.evaluate("v.rev") == 1
        responder.wait_for_function("!document.querySelector('.in-flight') && !busy")
        # A poll and a click in the same tick must not drop the click.
        responder.evaluate("()=>{ request('sync'); return act(v.actions[0]) }")
        assert responder.evaluate('v.rev===2'), responder.evaluate("[v.phase,v.me,v.actor,room.remaining,busy,document.querySelector('[role=alert]').textContent]")
        for p in (a,b):
            p.wait_for_function('v.rev===2')
        assert not errors,errors
        browser.close()
        print('Offline, LAN, private views and reload OK')
finally:
    server.terminate()
    server.wait()

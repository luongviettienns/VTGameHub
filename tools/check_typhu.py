"""Smoke-test the map via the real production asset allowlist in Chrome."""
import os
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright
from typhu.online import run as check_online

root = Path(__file__).resolve().parents[1]
sizes = [(1920,1080),(1366,768),(1024,768),(844,390),(740,360),(640,360),(570,320),
         (360,740),(320,568),(390,844),(414,736),(768,1024),(640,720),(667,375),
         (480,320),(540,720),(820,1180),(1280,720),(1024,800)]
out = root/'build/typhu'
out.mkdir(exist_ok=True,parents=True)
server = subprocess.Popen(['node','games/ember/server.cjs'],cwd=root,env={**os.environ,
    'PORT':'0','NODE_ENV':'production','HOST':'127.0.0.1','PUBLIC_ORIGIN':'','ROOM_DB':':memory:'},
    stdout=subprocess.PIPE)
try:
    url = server.stdout.readline().decode().split()[-1]+'/'
    with sync_playwright() as api:
        browser = api.chromium.launch(channel='chrome')
        p = browser.new_page(viewport={'width':1366,'height':768},has_touch=True,reduced_motion='reduce')
        p.set_default_timeout(12000)
        errors = []
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
        p.goto(url)
        p.locator('a.typhu').wait_for()
        p.screenshot(path=out/'hub.jpg', quality=89)
        p.locator('a.typhu').click()
        p.wait_for_url('**/games/typhu/index.html',wait_until='load')
        assert not errors,errors
        p.wait_for_function('ready && !dirty')
        p.screenshot(path=out/'preview.jpg', quality=96)
        print(p.evaluate('renderer.info.render'))
        assert p.evaluate("renderer.info.render.calls<=6 && stops.length===64")
        assert p.evaluate("""()=>{
            const xy=stops.map(s=>s.pos.join(','))
            return new Set(xy).size===64 && stops.every(({pos:[x,z],icon},i)=>{
                const [a,b]=stops[(i+1)%stops.length].pos
                return stickers[icon] && stickers['stop'+i] && stickers['no'+i] &&
                    Math.abs(Math.hypot(x-a,z-b)-PhoViet.step)<1e-5
            })
        }""")

        def resize(w,h):
            p.set_viewport_size({'width':w,'height':h})
            p.wait_for_function('([x,y])=>W===x&&H===y&&!dirty',arg=[w,h])

        def tap(action):
            point = p.evaluate("""key=>{
                const r=regions.find(r=>r.action===key)
                if(!r || hit(r.x,r.y)!==key)throw Error('Unreachable '+key)
                return [r.x,r.y]
            }""",action)
            p.touchscreen.tap(*point)
            if action!='home':
                p.wait_for_function('!dirty&&!focus')

        tap('book')
        tap('close')
        tap('passPlay')
        assert p.evaluate('picking&&seats===4')
        tap('entryMenu')
        tap('exploreMap')
        for w,h in sizes:
            resize(w,h)
            p.keyboard.press('r')
            assert p.evaluate("""()=>!regions.some(r=>r.action==='spin') &&
                Math.abs(camera.position.y/40-Math.sin(.835))<.0001 &&
                Math.abs(Math.atan2(camera.position.x,camera.position.z)-.057)<.0001""")
            bad = p.evaluate("""stops.map((s,i)=>[i,...tilePoint(i)])
                .filter(([i,x,y])=>x<0||x>=W||y<0||y>=H||hit(x,y)!=='tile'+i)""")
            assert not bad,(w,h,bad)
        print('All 64 tile centres accessible in',len(sizes),'front views')

        for w,h in [(1366,768),(390,844),(640,360)]:
            resize(w,h)
            p.evaluate('player=0;dirty=true')
            p.wait_for_function('!dirty')
            if w==390:
                p.screenshot(path=out/'phone.jpg',quality=96)
            for i in [7,19,30,42,54,62]:
                tap('tile'+str(i))
                assert p.evaluate('i=>selected===i && Math.cos(angle)>.98 && guide.textContent.includes(stops[i].name)',i)
                if i==30:
                    p.screenshot(path=out/f'street-{w}.jpg',quality=96)
                tap('next')
                assert p.evaluate('selected')==i+1
                tap('back')
                assert p.evaluate('selected')==i
                tap('close')
                assert p.evaluate('selected===null && zoom===1 && angle===.057')
            for n in range(3):
                p.evaluate('player=63;dirty=true')
                p.wait_for_function('!dirty')
                tap('roll')
                assert p.evaluate('picking && !rolling && !travel && player===63')
                p.evaluate('window.savedRand=Math.random;Math.random=()=>0.5')
                tap('go'+str(n))
                p.wait_for_function('!rolling && !travel && !picking')
                p.evaluate('Math.random=window.savedRand')
                assert p.evaluate('player===selected')
                assert p.evaluate('player')==(63+[4,4,8][n])%64
                tap('close')

        resize(1366,768)
        p.mouse.click(*p.evaluate('project(9.419,1.481,1.994)'))
        p.wait_for_function('selected===30&&!focus&&!dirty')
        tap('center')
        tap('plus')
        assert p.evaluate('zoom>1')
        tap('minus')
        assert p.evaluate('zoom===1')
        for i in range(3):
            tap('quality')
            assert p.evaluate('levels[quality]===localStorage.getItem("vt.typhu.quality")')
        p.emulate_media(reduced_motion='no-preference')
        p.keyboard.press('Space')
        p.wait_for_function('picking && !dirty')
        p.keyboard.press('3')
        p.keyboard.press('1')
        p.wait_for_function("rolling?.mode==='Y' || travel?.mode==='Y'")
        p.wait_for_function('!rolling && !travel && selected===player')
        p.emulate_media(reduced_motion='reduce')
        tap('close')
        for seats,w,h in [(4,390,844),(3,640,360),(2,1366,768)]:
            resize(w,h)
            if not p.evaluate('picking'):
                tap('roll')
            p.evaluate('Math.random=()=>0.01')
            tap('seat'+str(seats))
            if seats==4:
                p.screenshot(path=out/'pick-dice.jpg',quality=96)
            tap('draft')
            if seats==4:p.screenshot(path=out/'draft.jpg',quality=96)
            for i in range(seats):
                cur=p.evaluate('game.current')
                tap('hero'+str(i))
                if p.evaluate('c=>game.phase==="pick"&&game.current===c',cur):tap('pickFocus')
            tap('hand')
            tap('cancel')
            tap('inspect1')
            assert p.evaluate('gallery===1&&renderer.info.render.calls===2')
            if seats==4:p.screenshot(path=out/'streamer-mobile.jpg',quality=96)
            tap('next')
            tap('close')
            assert p.evaluate('gallery===-1&&renderer.info.render.calls<=5+game.count')
            assert p.evaluate("""()=>{
                const pieces=game.hero.map(id=>models['hero'+id])
                return pieces.every(m=>m.visible)&&new Set(pieces.map(m=>m.position.toArray().join(','))).size===game.count
            }""")
            tap('go0')
            tap('buy')
            tap('build')
            tap('tile1')
            assert p.evaluate('game.bank[0]===6000 && game.house[1]')
            tap('done')
            tap('go1')
            assert p.evaluate('game.last.rent')==(2000 if seats==2 else 1000)
            assert p.evaluate("game.phase==='rps'")
            for mv in ['rps0','rps1']:
                if p.evaluate('cover'):tap('show')
                tap(mv)
            tap('resume')
            tap('done')
            if seats==4:
                p.screenshot(path=out/'local.jpg',quality=96)
            p.evaluate('Math.random=window.savedRand')
            total_turns=p.evaluate('game.rounds*game.count')
            for turn in range(2,total_turns):
                if p.evaluate('game.jail[game.current]>0'):tap('escape')
                else:tap('go'+str(turn%3))
                for _ in range(12):
                    phase=p.evaluate("game.phase")
                    if phase=='manage':break
                    if phase=='rps':
                        if p.evaluate("game.rps.stage==='result'"):tap('resume')
                        else:
                            if p.evaluate('cover'):tap('show')
                            tap('rps0')
                        continue
                    if phase=='hoa' and p.evaluate("regions.some(r=>r.action==='hoaGo')"):tap('hoaGo')
                    if phase=='hoa' and p.evaluate('cover'):tap('show')
                    tap('skip')
                assert p.evaluate("game.phase==='manage'")
                if turn < total_turns-1:
                    tap('done')
            tap('done')
            assert p.evaluate("game.phase==='end'")
            tap('again')
            assert p.evaluate("!game && player===0")
        # Script legal UI choices around known positions to exercise targeting and secret handoffs.
        resize(390,844)
        p.evaluate('Math.random=()=>0.01')
        tap('seat4')
        tap('draft')
        for i in range(4):
            cur=p.evaluate('game.current')
            tap('hero'+str(i))
            if p.evaluate('c=>game.phase==="pick"&&game.current===c',cur):tap('pickFocus')
        def setup(js):
            p.evaluate("()=>{"+js+";localView()}")
            p.wait_for_function('!dirty')
        setup("localGame.turn=4;localGame.pos=[11,13,9,6]")
        tap('go2')
        assert p.evaluate("cover && game.hoa.stage==='bet' && regions.some(r=>r.action==='hoaHelp')")
        tap('hoaHelp')
        assert p.evaluate("regions.some(r=>r.action==='hoaGo')")
        tap('hoaGo')
        for i in range(4):
            tap('show')
            tap('stake3')
            tap('xiu' if i%2==0 else 'tai')
        for k in ['add','add','stop','stop']:tap(k)
        for i in range(4):
            tap('show')
            tap('keep' if i!=2 else 'fold')
        assert p.evaluate('game.hoa.delta')==[6000,-6000,-1500,-3000]
        p.screenshot(path=out/'hoa.jpg',quality=94)
        tap('resume')
        tap('done')
        for i in [1,2,3,0]:
            setup(f"localGame=PhoGame.start(4,0,{i});localGame.hero=[0,1,2,3];localGame.phase='choose';localGame.turn=4;localGame.pos=[5,7,10,0]")
            tap('skill')
            tap('use')
            if i==2:tap('rival1')
            if i==3:tap('tile1')
            assert p.evaluate('game.spent&&game.uses[me]===1')
        setup("localGame=PhoGame.start(4,0,0);localGame.hero=[0,1,2,3];localGame.phase='choose';localGame.pos=[5,7,10,0];localGame.hand[0]=['chicken']")
        tap('hand')
        tap('cardUse0')
        tap('rival1')
        assert p.evaluate('game.plain[1]&&!game.hand[0].length')
        tap('matchInfo')
        assert p.evaluate("MatchHud.open && regions.some(r=>r.action==='matchCard')")
        p.touchscreen.tap(2,2)
        p.wait_for_function('!MatchHud.open && !dirty')
        tap('help')
        assert p.evaluate('Book.open')
        tap('helpTab1')
        tap('close')
        assert p.evaluate('!Book.open')
        setup("localGame=PhoGame.start(4,0,0);localGame.hero=[0,1,2,3];localGame.phase='manage';localGame.turn=4;localGame.pos=[5,7,10,0];localGame.last={steps:2,price:2000,end:5}")
        done_pt=p.evaluate("(()=>{const r=regions.find(r=>r.action==='done');return [r.x,r.y]})()")
        p.emulate_media(reduced_motion='no-preference')
        p.evaluate("TownFx.triggerCutin('luck','TEST','Sub',0,-1,performance.now())")
        p.wait_for_function("TownFx.cutinLive(performance.now()) && regions.length===1 && regions[0].action==='cutin'")
        p.touchscreen.tap(*done_pt)
        p.wait_for_function('!dirty')
        assert p.evaluate("!TownFx.cutinLive(performance.now()) && game.turn===4 && game.phase==='manage'")
        p.emulate_media(reduced_motion='reduce')
        tap('home')
        p.locator('a.typhu').wait_for()
        p.goto(url+'games/typhu/')
        p.wait_for_function('ready && !dirty')
        p.goto((root/'games/typhu/index.html').as_uri())
        p.wait_for_function('ready && !dirty')
        check_online(browser,url)
        browser.close()
        assert not errors,errors
        print('OK: landmarks, street sign, movement, wrap, fixed view, zoom, quality, Hub, offline file')
finally:
    server.terminate()
    server.wait(timeout=8)

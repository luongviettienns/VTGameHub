"""Smoke XẠO! in real Chrome with a disposable local room store."""
from pathlib import Path
import os
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / 'build' / 'xao'
out.mkdir(parents=True, exist_ok=True)
server = subprocess.Popen(['node', 'games/ember/server.cjs'], cwd=root,
    env={**os.environ, 'PORT':'0', 'HOST':'127.0.0.1', 'PUBLIC_ORIGIN':'', 'ROOM_DB':':memory:'},
    stdout=subprocess.PIPE)
try:
    url = server.stdout.readline().decode().split()[-1] + '/'
    with sync_playwright() as api:
        browser = api.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader'])
        errors = []
        def page(w,h):
            p = browser.new_page(viewport={'width':w,'height':h})
            p.set_default_timeout(18000)
            p.on('pageerror', lambda e: (errors.append(str(e)), print(e, flush=True)))
            p.goto(url)
            return p
        a = page(1120,740)
        a.click('.xao')
        a.screenshot(path=out/'menu.jpg')
        a.route('**/xao-api', lambda route: route.abort())
        a.click('#create')
        a.wait_for_selector('#retry')
        assert a.is_visible('#home')
        a.unroute('**/xao-api')
        a.click('#options summary')
        for quality in ['low','medium','high']:
            a.select_option('#quality',quality)
            assert a.evaluate('XaoStage.fps') == (30 if quality=='low' else 60)
        a.reload()
        assert a.input_value('#quality')=='high'
        a.click('#solo')
        a.evaluate("""() => {
            local.auto.fill(false)
            local.turn=local.opener=0
            update(Xao.view(local,0))
        }""")
        a.wait_for_selector('#play')
        a.screenshot(path=out/'desk.jpg')
        for w,h in [(360,800),(844,390)]:
            a.set_viewport_size({'width':w,'height':h})
            a.wait_for_timeout(350)
            assert a.evaluate('document.documentElement.scrollWidth <= innerWidth')
            a.screenshot(path=out/f'view{w}.jpg')
        a.set_viewport_size({'width':1120,'height':740})
        a.click('.card')
        a.click('#play')
        a.screenshot(path=out/'picker.jpg')
        a.click('#picker div button')
        a.wait_for_function("v.phase==='play'")
        a.evaluate("""() => {
            local.unlock=Date.now()
            Xao.act(local,local.turn,{type:'call'})
            update(Xao.view(local,0))
        }""")
        a.wait_for_timeout(2350)
        a.screenshot(path=out/'call.jpg')
        a.evaluate("""() => {
            const draw=XaoStage.draw
            XaoStage.draw=()=>{}
            const event={...v.event,lifeBefore:1,ms:Xao.duel.out.duration}
            v.life[event.loser]=0
            window.pose=ms=>draw(v,event,ms,false)
        }""")
        for t in [2800,3280,4250,4650,5600]:
            a.wait_for_timeout(120)
            a.evaluate('ms=>pose(ms)',t)
            a.screenshot(path=out/f'pose{t}.jpg')
        # Deterministic last-card path with UI controls and normal challenge timeout.
        a.evaluate("""() => {
            const g = local = Xao.start(2)
            g.opener=g.turn=0
            g.unlock=Date.now()
            g.pile.push(...g.hands[0].splice(1))
            previous=''
            update(Xao.view(g,0))
        }""")
        a.click('.card')
        a.click('#play')
        a.screenshot(path=out/'picker.jpg')
        a.click('#picker div button')
        a.wait_for_selector('#again')
        assert a.evaluate('v.winner===0')
        a.screenshot(path=out/'result.jpg')
        a.click('#again')
        a.wait_for_function("v.phase==='open' && v.hand.length===13")
        a.close()
        print('Offline OK',flush=True)
        a = page(1120,740)
        b = page(390,844)
        a.select_option('#room select','xao')
        a.click('#create')
        a.wait_for_selector('#lobby h2')
        code = a.inner_text('#lobby h2')
        b.click('.xao')
        b.fill('#code',code)
        def lose_reply(route):
            assert route.fetch().status == 200
            route.abort()
        b.route('**/xao-api', lose_reply, times=1)
        b.click('#join button:last-child')
        b.click('#retry')
        assert len(code) == 6
        b.wait_for_selector('#lobby')
        b.click('[data-chair="3"]')
        a.wait_for_function('room.chairs[1]===3')
        a.click('[data-chair="3"]')
        b.wait_for_function('room.seatOffer?.[0]===0')
        b.click('[data-chair="0"]')
        a.wait_for_function('room.chairs[0]===3&&room.chairs[1]===0')
        a.click('#start')
        assert a.evaluate('room.names.length') == 2
        for p in (a,b):
            p.wait_for_function("v && v.hand.length===13 && elapsed>=v.lock")
        assert not set(a.evaluate('v.hand')).intersection(b.evaluate('v.hand'))
        opener,other=(a,b) if a.evaluate('v.turn===v.i') else (b,a)
        opener.click('#options summary')
        opener.select_option('#quality','low')
        opener.click('#options summary')
        assert opener.evaluate('v.hand.length===13 && XaoStage.fps===30')
        opener.click('.card')
        opener.click('#play')
        opener.click('#picker div button')
        other.wait_for_selector('#call')
        # Hold a stale sync response until after the challenge has reached the server.
        other.evaluate('''() => {
            const rpc = Live.rpc
            Live.rpc = async (url, body) => {
                const data = await rpc(url, body)
                if (body.op === 'sync' && !window.releaseSync)
                    await new Promise(resolve => window.releaseSync = resolve)
                return data
            }
        }''')
        other.wait_for_function("!busy")
        other.evaluate("() => { send('sync') }")
        other.wait_for_function("!!window.releaseSync && busy === 'sync'")
        other.click('#call')
        other.wait_for_function("v.round===2", timeout=5000)
        other.evaluate('releaseSync()')
        for p in (a,b):
            p.wait_for_function("v.round===2 && v.life.includes(1)")
        # Stop guest heartbeats but retain this tab's session credentials.
        before=b.evaluate('v.hand')
        b.goto(url)
        a.wait_for_function("v.paused")
        b.goto(url+'games/xao/')
        for p in (a,b):
            p.wait_for_function("v && v.round===2 && !v.paused")
        assert b.evaluate('v.hand') == before
        print('Pause, reconnect and original hand OK',flush=True)
        a.on('dialog',lambda d:d.accept())
        a.click('#options summary')
        a.click('#switch-game')
        for p in (a,b):
            p.wait_for_selector('.waiting')
            assert p.inner_text('.waiting h2') == code
        a.click('#room-tools summary')
        a.get_by_text('Đổi sang XẠO!',exact=True).click()
        for p in (a,b):
            p.wait_for_selector('#lobby')
            assert p.inner_text('#lobby h2') == code
        assert not errors, errors
        print('Online, challenge and room transfer OK')
        browser.close()
finally:
    server.terminate()
    server.wait()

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
            window._realDraw=XaoStage.draw
            XaoStage.draw=()=>{}
            const event={...v.event,lifeBefore:1,ms:Xao.duel.out.duration}
            v.life[event.loser]=0
            window.pose=ms=>window._realDraw(v,event,ms,false)
        }""")
        for t in [2800,3280,4250,4650,5600]:
            a.wait_for_timeout(120)
            a.evaluate('ms=>pose(ms)',t)
            a.screenshot(path=out/f'pose{t}.jpg')
        a.evaluate("() => { XaoStage.draw = window._realDraw }")
        # Strict 60 Hz kinematic continuity, rest recovery, 1-life eye safety, and duel cross-fade audit.
        report = a.evaluate("""() => {
            const g = Xao.start(4, 0, () => 0)
            const st = Xao.view(g, 0, g.unlock)
            const keys = ['bodyY','bodyRx','bodyRz','neckRx','neckRy','headRz','mouthSx','mouthSy','mouthRz','arm0Rx','arm1Rx']
            const res = {}
            let t0 = 100000
            for (const kind of ['taunt', 'scared', 'hehe']) {
              for (const lifeVal of [2, 1]) {
                t0 += 10000
                const sv = {...st, life: [2, lifeVal, 2, 2]}
                const dur = EMOTE_DUR[kind]
                const em = [null, null, null, null]
                XaoStage.draw(sv, null, 0, false, null, em, t0)
                const idle = XaoStage.debugState(1).pose
                em[1] = { kind, start: t0, dur }
                let prev = idle
                let maxStep = 0, startStep = 0, peakProp = false, minHealthyLid = 2
                for (let dt = 16.6667; dt <= dur + 34; dt += 16.6667) {
                  XaoStage.draw(sv, null, 0, false, null, em, t0 + dt)
                  const p = XaoStage.debugState(1).pose
                  let step = 0
                  for (const k of keys) step = Math.max(step, Math.abs(p[k] - prev[k]))
                  if (dt < 20) startStep = step
                  maxStep = Math.max(maxStep, step)
                  if (kind === 'taunt' && p.tongue) peakProp = true
                  if (kind === 'scared' && p.lidY1 > 1.1) peakProp = true
                  if (kind === 'hehe' && p.gloom && p.gloomAlpha > 0.7 && p.fang) peakProp = true
                  if (lifeVal === 1 && dt < dur) minHealthyLid = Math.min(minHealthyLid, p.lidY1)
                  prev = p
                }
                const tEnd = t0 + dur + 120
                XaoStage.draw(sv, null, 0, false, null, em, tEnd)
                const endPose = XaoStage.debugState(1).pose
                XaoStage.draw({...sv, rev: sv.rev + 1}, null, 0, false, null, [null, null, null, null], tEnd)
                const refEnd = XaoStage.debugState(1).pose
                let restErr = 0
                for (const k of keys) restErr = Math.max(restErr, Math.abs(endPose[k] - refEnd[k]))
                res[kind + '_L' + lifeVal] = {
                  startStep: +startStep.toFixed(4),
                  maxStep: +maxStep.toFixed(4),
                  restErr: +restErr.toFixed(5),
                  peakProp,
                  minHealthyLid: +minHealthyLid.toFixed(3),
                  cleanEnd: !endPose.tongue && !endPose.gloom && !endPose.fang,
                }
              }
            }
            // Mid-emote duel interruption must cross-fade without a violent jump.
            const sv2 = {...st, life: [2, 2, 2, 2]}
            const tDuel = t0 + 10000
            const em2 = [null, { kind: 'hehe', start: tDuel, dur: EMOTE_DUR.hehe }, null, null]
            XaoStage.draw(sv2, null, 0, false, null, em2, tDuel + 700)
            let prevD = XaoStage.debugState(1).pose
            const duelEv = { type: 'call', i: 1, last: 0, loser: 0, card: 0, claim: 1, lie: true, lifeBefore: 2, ms: Xao.duel.first.duration }
            let maxDuelStep = 0
            for (let dt = 16.6667; dt <= 240; dt += 16.6667) {
              XaoStage.draw(sv2, duelEv, dt, false, null, em2, tDuel + 700 + dt)
              const p = XaoStage.debugState(1).pose
              for (const k of ['headRz','neckRx','bodyRx']) maxDuelStep = Math.max(maxDuelStep, Math.abs(p[k] - prevD[k]))
              prevD = p
            }
            res.duelInterrupt = +maxDuelStep.toFixed(4)
            return res
        }""")
        for name, m in report.items():
            if name == 'duelInterrupt':
                assert m < 0.08, (name, m)
                continue
            assert m['startStep'] < 0.02, (name, m)
            assert m['maxStep'] < 0.065, (name, m)
            assert m['restErr'] < 0.005, (name, m)
            assert m['peakProp'] and m['cleanEnd'], (name, m)
            if name.endswith('_L1'):
                assert m['minHealthyLid'] > 0.14, (name, m)
        print('Emote kinematics OK:', {k: v['maxStep'] if isinstance(v, dict) else v for k, v in report.items()}, flush=True)
        # Rule 1 & 2: spectator/end hides #emotes; offline bots never emit emotes.
        assert a.evaluate("""() => {
            v.life = [0, 2]
            v.phase = 'play'
            v.event = null
            v.lock = elapsed = 0
            frameUI()
            const hiddenDead = document.getElementById('emotes').hidden
            v.life = [2, 2]
            v.phase = 'end'
            frameUI()
            const hiddenEnd = document.getElementById('emotes').hidden
            return hiddenDead && hiddenEnd && emotes.every(x => !x)
        }""")
        # Idle-turn wakeup: triggering an emote wakes 3D rendering above idle rate, then sleeps again.
        a.evaluate("""() => {
            const g = local = Xao.start(2)
            g.auto.fill(false)
            g.opener = g.turn = 0
            g.unlock = Date.now()
            previous = ''
            update(Xao.view(g, 0))
            elapsed = v.lock + 500
            frameUI()
        }""")
        a.wait_for_selector('#emotes summary')
        r0 = a.evaluate('XaoStage.debugState().renders')
        a.click('#emotes summary')
        a.click('[data-emote="taunt"]')
        a.wait_for_timeout(420)
        r1 = a.evaluate('XaoStage.debugState().renders')
        assert r1 - r0 >= 10, f'Expected active emote render wakeup, got {r1 - r0} frames in 420ms'
        a.wait_for_function('!hasActiveEmote()', timeout=3500)
        a.click('#options summary')
        a.select_option('#quality', 'low')
        a.click('#options summary')
        a.wait_for_timeout(120)
        rs0 = a.evaluate('XaoStage.debugState().renders')
        a.wait_for_timeout(240)
        rs1 = a.evaluate('XaoStage.debugState().renders')
        assert rs1 - rs0 == 0, f'Expected idle sleep on low after emote, got {rs1 - rs0} frames'
        a.click('#options summary')
        a.select_option('#quality', 'high')
        a.click('#options summary')
        # Verify 1-eye POV state classes and low-quality blur disable on #eye.
        assert a.evaluate("""() => {
            const shot = Xao.duel.first
            v.phase = 'play'
            v.life = [1, 2]
            v.event = {type:'call', card:0, claim:0, lie:true, i:1, last:0, loser:0, lifeBefore:2, ms:shot.duration}
            v.lock = shot.duration
            elapsed = shot.hit + 50
            frameUI()
            const eye = document.getElementById('eye')
            const freshOk = document.body.classList.contains('one-eye') &&
                document.body.classList.contains('eye-fresh') &&
                getComputedStyle(eye, '::before').display !== 'none'
            v.event = null
            v.lock = elapsed = 0
            frameUI()
            const stayOk = document.body.classList.contains('one-eye') &&
                !document.body.classList.contains('eye-fresh')
            return freshOk && stayOk
        }""")
        a.click('#options summary')
        a.select_option('#quality', 'low')
        assert a.evaluate("document.body.classList.contains('low-gfx') && getComputedStyle(document.getElementById('eye'), '::before').display === 'none'")
        a.select_option('#quality', 'high')
        a.click('#options summary')
        # Deterministic last-card path with UI controls and normal challenge timeout.
        a.evaluate("""() => {
            resetEmotes()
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
        b.wait_for_url('**/games/xao/**')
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
        rev_before = other.evaluate('v.rev')
        opener_seat = opener.evaluate('v.i')
        opener.click('#emotes summary')
        opener.click('[data-emote="hehe"]')
        other.wait_for_function("s => emotes[s]?.kind === 'hehe'", arg=opener_seat)
        assert other.evaluate('v.rev') == rev_before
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
            p.wait_for_function("v.round===2 && v.life.includes(1) && elapsed>=v.lock")
        injured, healthy = (a, b) if a.evaluate('v.life[v.i]===1') else (b, a)
        assert injured.evaluate("document.body.classList.contains('one-eye') && !document.body.classList.contains('eye-fresh') && parseFloat(getComputedStyle(document.getElementById('eye')).opacity) > 0")
        assert healthy.evaluate("!document.body.classList.contains('one-eye')")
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

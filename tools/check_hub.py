"""Exercise both games through the same local Hub in Chrome."""
from pathlib import Path
import os
import subprocess
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
server=subprocess.Popen(['node','games/ember/server.cjs'],cwd=root,env={**os.environ,'PORT':'0','HOST':'127.0.0.1','PUBLIC_ORIGIN':'','ROOM_DB':':memory:'},stdout=subprocess.PIPE)
try:
    url=server.stdout.readline().decode().split()[-1]+'/'
    with sync_playwright() as api:
        browser=api.chromium.launch(channel='chrome')
        errors=[]
        def new(w,h):
            p=browser.new_page(viewport={'width':w,'height':h})
            p.set_default_timeout(14000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(url)
            return p
        a=new(1120,760)
        btab=new(844,390)
        # Every shipped HUD image must resolve on the allowlisted HTTP server.
        assets = [f.relative_to(root).as_posix() for mode in ('guess','ember')
                  for f in (root/'games'/mode/'hud').iterdir() if f.suffix in ('.webp','.svg')]
        a.evaluate("""async paths => Promise.all(paths.map(async path => {
            const img = new Image()
            img.src = path
            try { await img.decode() } catch { throw Error('Unreadable HUD asset: ' + path) }
        }))""", assets)
        for i,t in enumerate([a,btab]):
         t.fill('#nick',['A','B'][i])
         t.click(f'[data-cast="{i+2}"]')
         t.click('.guess')
         if i==0:
          t.click('[data-deck="2"]')
          t.click('[data-op=create]')
          code=t.inner_text('.lobby h2')
         else:
          t.fill('#code',code)
          t.click('[data-op=join]')
        a.click('#room-tools summary')
        a.get_by_text('Khóa phòng',exact=True).click()
        btab.wait_for_function('room.locked')
        a.click('[data-op=start]')
        for t in [a,btab]:
         t.wait_for_selector('[data-id]')
         assert t.evaluate("""async () => {
            const photos = [...document.querySelectorAll('.gallery img')]
            await Promise.all(photos.map(img => img.decode()))
            return photos.length === 24 && photos.every(img => img.src.endsWith('/hud/studio.webp'))
         }""")
         assert t.evaluate("d.id==='studio' && v.seats.filter(s=>'secret' in s).length===1 && v.seats[v.me].cast===v.me+2")
        t,o=(a,btab) if a.evaluate("v.me===v.turn") else (btab,a)
        sizes = [p.viewport_size for p in (t,o)]
        t.set_viewport_size(dict(width=360,height=640))
        o.set_viewport_size(dict(width=740,height=360))
        t.select_option('#question',index=1)
        assert t.inner_text('.picker span') == t.evaluate('d.questions[1].text')
        def on_screen(p, selector):
            box = p.locator(selector).bounding_box()
            return box['y'] >= 0 and box['y'] + box['height'] <= p.viewport_size['height']
        t.click('[data-op=ask]')
        o.wait_for_selector('[data-op=yes]')
        # Read the simulated countdown in one tick, before a live sync can
        # restore the server's actual time.
        for who, prefix in ((t, 'Chờ '), (o, 'Bạn cần trả lời')):
            who.wait_for_selector('#timer')
            label = who.evaluate('''() => {
                phaseEnd=Date.now()+24000
                clock()
                return document.querySelector('#timer').innerText
            }''')
            assert label.startswith(prefix), label
        assert all(on_screen(o, f'[data-op={op}]') for op in ('yes','no'))
        o.click('[data-op=yes]')
        t.wait_for_selector('[data-op=fold]')
        t.locator('[data-id]').last.click()
        assert on_screen(t, '[data-op=fold]')
        assert t.inner_text('.fold-actions b') == '1'
        t.locator('[data-id]').last.click()
        for p,size in zip((t,o),sizes):
            p.set_viewport_size(size)
        t.click('[data-id="2"]')
        # A pause and resume in the same turn must not discard a draft.
        t.evaluate("show({...v,paused:Date.now()}); show({...v,paused:null})")
        assert t.get_attribute('[data-id="2"]','aria-pressed') == 'true'
        assert t.inner_text('[data-op=fold]') == 'Xác nhận'
        t.click('[data-op=fold]')
        o.wait_for_selector('[data-op=ask]')
        o.reload()
        o.wait_for_selector('[data-op=ask]')
        assert o.evaluate("!('folded' in v.seats[v.target])")
        assert t.evaluate("v.seats[v.me].folded.includes(2)")
        for user,other in [(o,t)]:
         secret=other.evaluate('v.seats[v.me].secret')
         user.wait_for_selector('[data-op=ask]')
         user.click('[data-id="'+str(secret)+'"]')
         user.click('[data-guess]')
        for user in (a,btab):
         user.wait_for_function("v.phase==='end'")
         assert user.evaluate("v.seats.every(p=>Number.isInteger(p.secret))")
        # Results are shown without a live turn
        for user in (a,btab):
            assert user.locator('.bar .active').count()==0
            assert user.locator('.reveal-result img').count()==2
            assert user.locator('.reveal-result img').first.evaluate(
                'img => img.offsetWidth === 6 * img.parentElement.clientWidth')
        print("Guess LAN ok")
        assert a.locator('#room-tools').is_visible()
        keys=[p.evaluate("room.key") for p in (a,btab)]
        assert btab.locator('#switch-game').is_hidden()
        a.click('#switch-game')
        for i,p in enumerate((a,btab)):
            p.wait_for_url('**/games/ember/')
            p.wait_for_selector('.waiting')
            assert p.evaluate('[room.code,room.key,room.i,room.cast]') == [code,keys[i],i,[2,3]]
        a.click('[data-a=start]')
        for p in (a,btab):
            p.wait_for_selector('.table')
        a.set_viewport_size(dict(width=844,height=390))
        a.click('#menu')
        a.click('#room-tools summary')
        a.wait_for_function("document.querySelector('header nav').scrollTop > 0")
        assert on_screen(a, '#room-tools section')
        assert on_screen(a, '#exit')
        a.click('#room-tools summary')
        a.set_viewport_size(dict(width=1120,height=760))
        a.once('dialog',lambda dialog:dialog.accept())
        a.click('#switch-game')
        for i,p in enumerate((a,btab)):
            p.wait_for_url('**/games/guess/')
            p.wait_for_selector('.lobby')
            assert p.evaluate('[room.code,room.key,room.i,d.id]') == [code,keys[i],i,'studio']
        btab.route('**/hud/trail.webp', lambda r:r.abort())
        a.select_option('#room-deck','trail')
        btab.wait_for_function("d.id==='trail'")
        btab.wait_for_selector('[data-op=retry]')
        assert a.is_disabled('[data-op=start]')
        btab.unroute('**/hud/trail.webp')
        btab.click('[data-op=retry]')
        a.wait_for_function("room.ready.every(Boolean)")
        btab.reload()
        btab.wait_for_selector('.lobby')
        assert btab.evaluate('[room.key,d.id]') == [keys[1],'trail']
        print("Room transfer, mid-game switch and reload OK")
        a.close()
        btab.close()
        a=new(1120,740)
        m=new(844,390)
        for i,t in enumerate([a,m]):
         t.fill('#nick',['Alice','Binh'][i])
         t.click('.ember')
         t.click('[data-a=friends]')
         if i==0:
          t.click('[data-a=create]')
          code=t.inner_text('.hero h2')
          t.select_option('#pace','relaxed')
          t.wait_for_function("room.pace==='relaxed'")
         else:
          t.fill('#code',code)
          t.click('[data-a=join]')
        a.click('[data-a=start]')
        for t in (a,m):
         t.wait_for_function('v?.phase==="play" && Stage3D.ready()')
         print(t.evaluate('[v.cast,v.me,Stage3D.debugState().styles]'))
        t,o=(a,m) if a.evaluate("v.actor===v.me") else (m,a)
        t.evaluate("act('look')")
        o.wait_for_selector('.reading')
        assert t.locator('.reading').count()==0
        assert t.evaluate("v.phase==='peek' && document.querySelector('.table').inert")
        assert o.evaluate("getComputedStyle(document.querySelector('.reading section i')).animationDuration==='4s'")
        assert o.evaluate('v.peek.length===0')
        print("Actor bypass, 4s observer read, face privacy OK")
        a.close()
        m.close()
        for game in ['guess', 'ember']:
            p=new(1120,740)
            p.click('.'+game)
            p.wait_for_selector('[data-op=bot]' if game=='guess' else '[data-a=solo]')
            # Delay a real server response until after switching to solo.
            assert p.evaluate("""async guess => {
                const original = window.fetch
                let resume
                window.fetch = (...args) => new Promise(resolve => {
                    const response = original(...args)
                    resume = () => resolve(response)
                })
                const pending = guess ? send('create') : request('create')
                window.fetch = original
                if (guess) await demo()
                else solo(2)
                resume()
                await pending
                return !!game && !room && !sessionStorage.getItem('vt.room')
            }""", game=='guess')
            p.close()
        print("Delayed lobby responses cannot replace solo play")
        host=new(390,844)
        guest=new(360,780)
        for p in [host,guest]:
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        host.select_option('#room select','guess')
        host.click('#create')
        code=host.inner_text('.lobby h2')
        guest.fill('#code',code)
        guest.click('#room button:not(#create)')
        guest.wait_for_selector('.lobby')
        assert guest.evaluate('room.i===1 && room.mode==="guess"')
        host.click('#switch-game')
        for p in [host,guest]:
            p.wait_for_selector('.waiting')
            assert p.inner_text('.waiting h2')==code
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        guest.click('header a')
        guest.click('#resume')
        guest.wait_for_selector('.waiting')
        assert guest.evaluate('room.names.length===2 && room.i===1')
        guest.wait_for_function('room.ready.every(Boolean)')
        host.click('#exit')
        host.click('[data-a=leave]')
        guest.wait_for_function('room.i===0 && room.names.length===1')
        print("Mobile Hub create, join and resume OK")
        host.goto(url+"games/guess/")
        host.route('**/guess-api', lambda route:route.abort())
        host.click('[data-op=create]')
        host.wait_for_function("document.querySelector('output').textContent.includes('thử lại')")
        assert 'Đang thử lại' not in host.inner_text('output')
        host.route('**/hud/night.webp',lambda r:r.abort())
        host.click('[data-op=bot]')
        host.wait_for_selector('[data-op=retry]')
        assert host.evaluate("!game && !document.querySelector('.gallery')")
        host.unroute('**/hud/night.webp')
        host.click('[data-op=retry]')
        host.wait_for_selector('.gallery')
        assert host.locator('.gallery img').count() == 24
        host.route('**/cinema.js',lambda r:r.abort())
        host.goto(url+'games/ember/')
        host.click('[data-a=solo]')
        host.wait_for_selector('.table')
        assert host.evaluate("!!game && !Stage3D.ready()")
        host.goto(url+'status')
        host.wait_for_selector('[data-state=warn]')
        assert host.evaluate('document.documentElement.scrollWidth <= innerWidth')
        host.route('**/healthz',lambda r:r.abort())
        host.click('#refresh')
        host.wait_for_selector('[data-state=down]')
        assert host.inner_text('#connections') == '—'
        host.unroute('**/healthz')
        host.click('#refresh')
        host.wait_for_selector('[data-state=warn]')
        print("Missing assets, retry and server status OK")
        assert not errors,errors
        browser.close()
finally:
    server.terminate()
    server.wait()

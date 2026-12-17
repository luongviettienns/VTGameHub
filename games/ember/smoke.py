"""Run with Python Playwright and local Chrome."""
import os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
server = subprocess.Popen(['node', 'server.cjs'],cwd=root,env={**os.environ,'PORT':'0','HOST':'127.0.0.1'},stdout=subprocess.PIPE)
try:
    url = server.stdout.readline().decode().split()[-1]
    with sync_playwright() as api:
        browser=api.chromium.launch(channel='chrome')
        errors=[]
        def page(url,w=1366,h=768):
            p=browser.new_page(viewport={'width':w,'height':h})
            p.set_default_timeout(5000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(url)
            return p
        def choose(p,a):
            p.locator('[data-a="'+a+'"]').first.click()
        p=page((root/'index.html').as_uri())
        choose(p,'catalog')
        assert p.locator('.entry').count()==16
        choose(p,'close')
        choose(p,'solo')
        assert p.locator('.seat').count()==4
        assert p.locator('.strip .card').count()==4
        p.close()
        a,b=page(url),page(url,390,844)
        for p in (a,b):
            choose(p,'friends')
            if p==a:
                choose(p,'create')
                code=p.locator('.hero h2').inner_text()
            else:
                p.fill('#code',code)
                choose(p,'join')
        choose(a,'start')
        for p in (a,b):
            p.wait_for_selector('.strip .card')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert p.evaluate("!('deck' in v) && !v.players.some(p=>'hand' in p)")
        current=a if a.evaluate('v.actor===v.me') else b
        choose(current,'do:draw')
        for p in (a,b):
            p.wait_for_function('v.rev===1')
        b.reload()
        b.wait_for_function('v?.rev===1 && v.me===1')
        assert not errors,errors
        browser.close()
        print('Offline, LAN, private views and reload OK')
finally:
    server.terminate()
    server.wait()

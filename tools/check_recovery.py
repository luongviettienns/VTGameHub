"""Exercise browser reconnection against a private local server and temporary database."""
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]

def boot(db, port):
    proc = subprocess.Popen(
        ['node', 'games/ember/server.cjs'], cwd=root, stdout=subprocess.PIPE,
        env={**os.environ, 'PORT':port, 'ROOM_DB':str(db), 'HOST':'127.0.0.1',
             'PUBLIC_ORIGIN':'', 'NODE_ENV':'production'})
    line = proc.stdout.readline()
    if not line:
        raise RuntimeError('Server did not start')
    return proc, line.decode().split()[-1]

with TemporaryDirectory() as folder, sync_playwright() as pw:
    db = Path(folder) / 'test.sqlite'
    server, url = boot(db, '0')
    try:
        browser = pw.chromium.launch(channel='chrome')
        a, b = browser.new_page(), browser.new_page()
        for page in (a, b):
            page.set_default_timeout(14000)
            page.goto(url + '/games/guess/')
        a.click('[data-op=create]')
        b.fill('#code', a.inner_text('.lobby h2'))
        b.click('[data-op=join]')
        a.click('[data-op=start]')
        for page in (a,b):
            page.wait_for_selector('.gallery')
        asker, other = (a,b) if a.evaluate('v.me===v.turn') else (b,a)
        asker.click('[data-op=ask]')
        other.wait_for_selector('[data-op=yes]')
        private = [p.evaluate('[room.code,room.i,v.seats[v.me].secret]') for p in (a,b)]
        server.terminate()
        server.wait()
        a.wait_for_function("document.querySelector('#connection').textContent.length>0")
        server, _ = boot(db, url.rsplit(':',1)[1])
        for page,expected in zip((a,b),private):
            page.wait_for_function("document.querySelector('#connection').textContent.length===0 && !v.paused")
            assert page.evaluate('[room.code,room.i,v.seats[v.me].secret]') == expected
        other.click('[data-op=yes]')
        asker.click('[data-op=fold]')
        other.wait_for_selector('[data-op=ask]')
        other.click('[data-id="'+str(asker.evaluate('v.seats[v.me].secret'))+'"]')
        other.click('[data-guess]')
        for page in (a,b):
            page.wait_for_function("v.phase==='end'")
        a.click('#exit')
        b.wait_for_function("room.i===0 && room.names.length===1 && !room.state")
        assert b.locator('#switch-game').is_visible()
        print('Reconnect, private seats, answer, results and host transfer OK')
        browser.close()
    finally:
        server.terminate()
        server.wait()

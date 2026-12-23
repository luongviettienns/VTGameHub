"""Reproducible HUD checks on desktop and touch layouts. No live room or profile."""
import argparse
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import subprocess
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SIZES = [(320, 568), (360, 640), (375, 667), (390, 844), (568, 320), (667, 375),
         (740, 360), (844, 390), (768, 1024), (1280, 720), (1366, 768), (1920, 1080)]
parser = argparse.ArgumentParser()
parser.add_argument('--capture', action='store_true', help='Keep each viewport in a new build directory')
args = parser.parse_args()
out = ROOT / 'build' / 'hud' / time.strftime('%Y%m%d-%H%M%S')
if args.capture:
    out.mkdir(parents=True)
    print(out, flush=True)

# Static, reproducible poses. The separate LAN and smoke tests exercise real transitions.
def prepare(page, game):
    if game == 'guess':
        page.click('[data-op=bot]')
        page.wait_for_selector('.gallery')
        page.evaluate("clearTimeout(timer);game.turn=0;game.seats[0].secret=5;refresh()")
    elif game == 'ember':
        page.wait_for_function('Stage3D.ready()')
        page.click('[data-a=solo]')
        page.evaluate("""game.turn=0;game.heat=2;game.previousCard={actor:1,face:'trade'};game.players[0].hand=['ice','look','hook','back','wind','blind'];
                         v=Ember.view(game,0);render();clearTimeout(turnTimer)""")
    else:
        page.click('#solo')
        page.evaluate("local.auto.fill(false);local.turn=local.opener=0;update(Xao.view(local,0))")
        page.wait_for_selector('#play')
    page.mouse.move(0, 0)


check = """game => {
  const issues = []
  const rect = el => el.getBoundingClientRect()
  const visible = s => [...document.querySelectorAll(s)].filter(el =>
    el.getClientRects().length && getComputedStyle(el).visibility === 'visible')
  const fits = r => r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight+1 && r.right <= innerWidth+1
  const overlap = (a,b) => Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
      Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
  if (document.documentElement.scrollWidth>innerWidth) issues.push('horizontal scroll')
  const hud = visible({
    ember: '.seat,.last-play,.meter,.range,.heat,.draw-due,.your-turn,.tool:not(.target-mode .tool),.timer,#menu,.target-mode,.prompt',
    guess: 'header,.bar,aside,.gallery',
    xao: '#options summary,#exit,#emotes summary,#actions button,#prompt'
  }[game])
  const name = el => el.id || el.classList[0] || el.tagName
  for (const [i,el] of hud.entries()) {
    const r=rect(el)
    if (!fits(r)) issues.push('outside: '+name(el))
    for (const other of hud.slice(i+1)) if (overlap(r,rect(other)))
      issues.push(name(el)+' overlaps '+name(other))
  }
  const buttons=visible({
    ember:'#menu,.heat,.fan-btn,.meter,.draw:enabled,.target-mode button,.seat.eligible,.prompt button:enabled',
    guess:'[data-op=secret],[data-op=ask],#question,.gallery button,[data-op=cue]',
    xao:'#options summary,#exit,#emotes summary,#play'
  }[game])
  for (const b of buttons) {
    const r=rect(b)
    const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    if (!b.contains(target)) issues.push('blocked: '+name(b))
  }
  if (game==='ember') {
    if (document.querySelector('.turn-status')) issues.push('removed turn HUD still present')
    const top=Math.min(...visible('.strip .card').map(el=>rect(el).top))
    for (const s of visible('.target-mode,.prompt')) if(rect(s).bottom>top)
      issues.push('decision over hand')
  }
  if (game === 'xao') {
    const cards=visible('#hand .card')
    if (cards.length!==13 || !fits(rect(cards[0]))) issues.push('hand')
  }
  // Footprint of HUD bounds excludes play surfaces. For canvas, sample
  // alpha (excluding all cards) to include the non-DOM seat labels.
  let area=0
  if (game==='xao') {
    const c=document.querySelector('#table>canvas')
    const ctx=c.getContext('2d')
    const pixels=ctx.getImageData(0,0,c.width,c.height).data
    const hand=rect(document.querySelector('#hand'))
    for (let y=0;y<c.height;y+=3) {
      if (y>=hand.top*c.height/innerHeight && y<hand.bottom*c.height/innerHeight) continue
      for(let x=0;x<c.width;x+=3) if (pixels[(y*c.width+x)*4+3]>80) area+=9
    }
    area*=innerWidth*innerHeight/(c.width*c.height)
  }
  for(const el of hud) {
    if (el.matches('.gallery') || (game==='xao' && el.closest('#table'))) continue
    const r=rect(el)
    area+=r.width*r.height
  }
  return {issues:[...new Set(issues)], percent:+(area*100/innerWidth/innerHeight).toFixed(1)}
}"""

server = subprocess.Popen(['node', 'games/ember/server.cjs'], cwd=ROOT,
    env={**os.environ, 'PORT':'0', 'HOST':'127.0.0.1', 'PUBLIC_ORIGIN':'', 'ROOM_DB':':memory:'},
    stdout=subprocess.PIPE)
try:
    url=server.stdout.readline().decode().split()[-1]+'/'
    errors=[]
    with sync_playwright() as api:
        browser=api.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        report={'chrome':browser.version,'playwright':importlib.metadata.version('playwright'),'sources':{},'poses':{}}
        for game in ('guess','ember','xao'):
            for file in (ROOT/'games'/game).glob('*'):
                if file.name in ['game.js','game.css','hud.js','index.html']:
                    report['sources'][str(file.relative_to(ROOT))]=hashlib.sha256(file.read_bytes()).hexdigest()
            for touch in (True, False):
                sizes = [size for size in SIZES if (size[0] < 1000) == touch]
                ctx=browser.new_context(has_touch=touch, is_mobile=touch, service_workers='block',
                                        viewport=dict(zip(('width','height'),sizes[0])))
                ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
                ctx.route_web_socket('**/*',lambda ws: ws.close())
                page=ctx.new_page()
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(url+'games/'+game+'/')
                prepare(page,game)
                for w,h in sizes:
                    def measure(pose='', delay=350):
                        key=f'{game}-{w}x{h}{pose}'
                        page.wait_for_timeout(delay)
                        result=page.evaluate(check,game)
                        report['poses'][key]=result
                        if result['issues']:
                            errors.append((key,result['issues']))
                        if args.capture:
                            page.screenshot(path=out/(key+'.jpg'),quality=92)

                    page.set_viewport_size({'width':w,'height':h})
                    measure()
                    if touch and w == 320:
                        if game == 'guess':
                            page.tap('[data-op=cue]')
                            assert page.is_visible('#cue')
                            page.tap('[data-op=cue]')
                            assert not page.is_visible('#cue')
                            page.tap('[data-id="23"]')
                            page.wait_for_selector('[data-guess="23"]')
                            page.tap('#close')
                        elif game == 'ember':
                            page.tap('[data-a="hand:hook"]')
                            page.tap('[data-a="target:hook"]')
                            measure('-target')
                            assert page.is_disabled('.draw')
                            page.tap('[data-a=cancel]')
                            assert page.is_enabled('.draw')
                        else:
                            page.tap('#hand .card')
                            assert page.is_enabled('#play')
                            page.tap('#play')
                            page.wait_for_selector('#picker')
                            page.tap('#picker > button')
                            assert not page.is_visible('#picker')
                if touch and game in ('ember','xao'):
                    w,h=320,568
                    page.set_viewport_size({'width':w,'height':h})
                    if game == 'ember':
                        page.evaluate('''game.turn=1;game.target=0;game.phase='block';
                            game.players[0].hand=['ice','wall','hook','look','back','wind'];
                            v=Ember.view(game,0);render();clearTimeout(turnTimer)''')
                        measure('-block')
                    else:
                        page.evaluate('''local.turn=local.opener=1;local.dir=-1;local.unlock=Date.now()
                            Xao.act(local,1,{type:'play',card:local.hands[1][0],claim:0})
                            update(Xao.view(local,0))''')
                        page.wait_for_selector('#pass')
                        measure('-challenge')
                ctx.close()
            print(game, [v['percent'] for k,v in report['poses'].items() if k.startswith(game)],flush=True)
        browser.close()
        if args.capture:
            (out/'metrics.json').write_text(json.dumps(report,indent=2))
        assert not errors,errors
        print(len(report['poses']),'HUD layouts OK')
finally:
    server.terminate()
    server.wait()

"""Render one staged duel in Chrome. The fixed frame step does not measure device FPS."""
import argparse
import array
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--size', default='960x540')
parser.add_argument('--winner', type=int, choices=[0, 1], default=0)
parser.add_argument('--style', type=int, choices=range(1, 5), default=4)
parser.add_argument('--low', action='store_true')
parser.add_argument('--reduced', action='store_true')
parser.add_argument('--video', action='store_true')
args = parser.parse_args()
w, h = map(int, args.size.split('x'))
root = Path(__file__).resolve().parents[1]
name = f'duel-{args.size}-{args.winner}-{args.style}'
out = root/'build'/'ember-cinema'/(name + ('-low' if args.low else '') + ('-reduced' if args.reduced else ''))
out.mkdir(parents=True, exist_ok=True)
fps, seconds = 30, 9
keys = [0, 15, 24, 47, 60, 87, 90, 95, 102, 113, 127, 144, 158, 177, 187, 199, 218, 231, 260]
with sync_playwright() as api:
    browser = api.chromium.launch(channel='chrome')
    p = browser.new_page(viewport={'width': w, 'height': h},
                         reduced_motion='reduce' if args.reduced else 'no-preference')
    errors = []
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.add_init_script("""let queue = []
      const raf = window.requestAnimationFrame
      window.requestAnimationFrame = fn => fn.name==='tick' ? queue.push(fn) : raf(fn)
      window.step = t => { const current=queue; queue=[]; current.forEach(fn=>fn(t)) }
    """)
    p.goto((root/'games/ember/index.html').as_uri())
    p.wait_for_function('Stage3D.ready()')
    p.evaluate("""({low,style,winner,seconds,fps})=>{
      if (low) for (let i=0;i<2 && document.body.dataset.gfx!=='low';i++)
        document.querySelector('#gfx').click()
      solo(2)
      const loser=1-winner
      game.turn=winner
      game.cast[winner]=style
      game.cast[loser]=style%4+1
      game.players[winner].hand=['ice','shuffle','look','hook']
      game.players[loser].hand=['look','skip','hook']
      function refresh(){
        v=Ember.view(game,0); render(); dismissReading(); clearTimeout(turnTimer)
        lockUntil=0
      }
      refresh()
      const start=performance.now(), timeline=new WeakMap()
      step(start)
      let time=0
      const ctx = new OfflineAudioContext(1,seconds*48000,48000)
      audioCtx=new Proxy(ctx,{get(target,key){
        if (key==='currentTime') return time
        const val=target[key]
        return typeof val==='function'?val.bind(target):val
      }})
      sound=true
      window.mixdown=async()=>{
        const buffer=await ctx.startRendering()
        return Array.from(buffer.getChannelData(0),v=>Math.round(Math.min(1,Math.max(-1,v))*32767))
      }
      window.frame=i=>{
        time=i/fps
        if (i===6 || i===48 || i===78) {
          if(i===48) game.deck.splice(0,2,'skip','coal')
          if(!Ember.act(game,game.turn,i===6?'shuffle':'draw')) throw Error('Invalid fixture')
          refresh()
          clearTimeout(noticeTimer)
        }
        if(i===58) document.querySelector('#impact').replaceChildren()
        step(start+time*1000)
        for (const a of document.getAnimations()) {
          if(!timeline.has(a)) {timeline.set(a,time); a.pause()}
          a.currentTime=(time-timeline.get(a))*1000
        }
      }
    }""", dict(low=args.low, style=args.style, winner=args.winner, seconds=seconds, fps=fps))
    for i in range(fps*seconds):
        p.evaluate('i=>frame(i)', i)
        if args.video or i in keys:
            p.screenshot(path=out/f'{i:03}.jpg', quality=94)
    assert not errors, errors
    state = p.evaluate("Stage3D.debugState()")
    assert state['victory'] == dict(age=3, reduced=args.reduced, slot='across' if args.winner else 'self'), state
    samples = p.evaluate('mixdown()')
    for a, b in [(0.55,1.1),(3,3.5)] + ([] if args.reduced else [(5.9,6.7),(7.6,8.1)]):
        assert max(map(abs,samples[int(a*48000):int(b*48000)]))>100, (a,b)
    browser.close()
if args.video:
    pcm = out/'sound.s16'
    pcm.write_bytes(array.array('h', map(int, samples)).tobytes())
    subprocess.run(['ffmpeg','-v','error','-y','-framerate',str(fps),'-i',str(out/'%03d.jpg'),
                    '-f','s16le','-ar','48000','-ac','1','-i',str(pcm),'-c:a','aac','-b:a','128k',
                    '-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-crf','17',
                    '-movflags','+faststart',str(out/'preview.mp4')],check=True)
    pcm.unlink()
print(out)

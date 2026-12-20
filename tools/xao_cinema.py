"""Reproducible cinematic review in Chrome. Export timed frames, not a device FPS benchmark."""
from pathlib import Path
import argparse, subprocess, sys, array
from playwright.sync_api import sync_playwright

args=argparse.ArgumentParser()
args.add_argument('--fps',type=int,choices=[30,60])
args.add_argument('--size',default='960x540')
args.add_argument('--pov',type=int,default=0,choices=range(4))
args.add_argument('--first',action='store_true')
args.add_argument('--truth',action='store_true',help='Caller loses instead of the previous player')
args.add_argument('--reverse',action='store_true')
args.add_argument('--reduced',action='store_true')
args.add_argument('--action',choices=['call','deal','play','pass'],default='call')
args.add_argument('--handoff',action='store_true',help='Measure local dealing alignment in CSS pixels')
args.add_argument('--frames',type=int,nargs='+')
opt=args.parse_args()
w,h=map(int,opt.size.split('x'))
root=Path(__file__).resolve().parents[1]
name=('first' if opt.first else 'out')+str(opt.pov)+'-'+opt.size+('-reduced' if opt.reduced else '')
if opt.truth: name='truth-'+name
if opt.action!='call': name=opt.action+'-'+name
out=root/'build'/'xao'/name
out.mkdir(parents=True,exist_ok=True)

with sync_playwright() as api:
    browser=api.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce' if opt.reduced else 'no-preference')
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.add_init_script('window.requestAnimationFrame = () => 0')
    p.goto((root/'games/xao/index.html').as_uri())
    p.evaluate("""({me,first,reverse,action,truth})=>{
      const g=Xao.start(4,0,()=>0)
      names=['An','Bình','Cường','Dũng']
      g.dir=reverse?-1:1
      if(action==='deal'){
        update(Xao.view(g,me,0))
        window.seek=t=>{elapsed=t;frameUI()}
        return
      }
      g.life[3]=0
      g.life[truth?(reverse?2:1):0]=first?2:1
      const card=g.hands[0][0]
      update(Xao.view(g,me,g.unlock))
      elapsed=v.lock
      playedRect=document.querySelector('.card')?.getBoundingClientRect()
      Xao.act(g,0,{type:'play',card,claim:(Xao.rank(card)+Number(!truth))%13},g.unlock)
      if(action==='call') Xao.act(g,g.turn,{type:'call'},g.unlock)
      if(action==='pass'){
        Xao.act(g,g.turn,{type:'play',card:g.hands[g.turn][0]},g.unlock)
        Xao.act(g,g.turn,{type:'pass'},g.unlock)
      }
      update(Xao.view(g,me,g.unlock-g.event.ms))
      window.seek=t=>{elapsed=t;frameUI()}
    }""",dict(me=opt.pov,truth=opt.truth,first=opt.first,reverse=opt.reverse,action=opt.action))
    duration=p.evaluate('v.event.ms')
    assert p.evaluate("!!document.querySelector('#world').getContext('webgl2')")
    p.evaluate("""()=>{
      const advance=window.seek
      const starts=new WeakMap()
      window.seek=t=>{
        advance(t)
        for(const a of document.getAnimations()){
          if(!starts.has(a)) starts.set(a,t)
          a.pause()
          a.currentTime=t-starts.get(a)
        }
        if (v.event.type==='call' && t<v.event.ms) {
          const label=document.querySelector('#notice strong')
          if (!!label !== (t>=1450)) throw Error('Incorrect card disclosure time')
          if (label && label.textContent!==Xao.label(v.event.card)) throw Error('Wrong card')
          if (document.querySelector('#call').offsetWidth) throw Error('Unlocked before cinematic end')
        }
      }
    }""")
    def frame(t):
        p.evaluate('t=>seek(t)',t)
        if errors: raise RuntimeError(errors)
        return p.screenshot(type='jpeg',quality=91,timeout=8000)
    if opt.handoff:
        assert opt.action=='deal' and not opt.reduced
        errors_px=p.evaluate("""()=>{
          const T=window.EMBER_THREE
          const gaps=[]
          let face
          T.Mesh.prototype.onBeforeRender=function(renderer,scene,camera){
            if(this.material.isMeshBasicMaterial && this.material.map?.image?.width===256)
              face=this.getWorldPosition(new T.Vector3()).project(camera)
          }
          const offset=((v.i-v.opener)*v.dir+4)%4
          for(let j=0;j<13;j++){
            const arrival=1620+(j*4+offset)*65
            face=null
            seek(arrival-1)
            const r=document.querySelector('.incoming').getBoundingClientRect()
            if(!face) throw Error('No visible private sheet')
            gaps.push(Math.hypot((face.x+1)*innerWidth/2-r.left-r.width/2,
              (1-face.y)*innerHeight/2-r.top-r.height/2))
            seek(arrival+1)
          }
          return gaps
        }""")
        print('Max handoff error',max(errors_px),'px')
        assert max(errors_px)<4
    elif opt.fps:
        target=out/f'{name}-{opt.fps}.mp4'
        samples=p.evaluate("""async duration=>{
          const ctx=new OfflineAudioContext(1,duration*48,48000)
          for(const [ms,kind,gain] of cues(v))if(ms<duration)sound(kind,ms/1000,gain,ctx)
          const b=await ctx.startRendering()
          return Array.from(b.getChannelData(0),x=>Math.round(Math.min(1,Math.max(-1,x))*32767))
        }""",duration)
        pcm=out/'cues.s16'
        pcm.write_bytes(array.array('h',map(int,samples)).tobytes())
        if opt.action=='call':
            for t in [350,2750 if opt.first else 2800]+([] if opt.first else [4650]):
                start=next(i for i in range((t-35)*48,(t+35)*48) if abs(samples[i])>3000)
                assert abs(start/48-t) < 35, 'Impact outside audio tolerance'
                print('Audio',t,'ms, onset',round(start/48,2),flush=True)
        cmd=['ffmpeg','-y','-v','error','-f','image2pipe','-framerate',str(opt.fps),'-vcodec','mjpeg','-i','-',
             '-f','s16le','-ar','48000','-ac','1','-i',str(pcm),'-c:a','aac','-b:a','128k',
             '-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-crf','17','-movflags','+faststart',str(target)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
            for i in range(duration*opt.fps//1000):
                proc.stdin.write(frame(i*1000/opt.fps))
            proc.stdin.close()
            if proc.wait(): sys.exit('Video encode failed')
        pcm.unlink()
        print(target)
    else:
        times = [300,570,960,1120,1200,1450,1700,2100,2450,2670,2750,2800,2950,3290,3600,3900,4210,4650,5150,5670]
        for t in (opt.frames or [ms for ms in times if ms < duration]):
            (out/f'{t}.jpg').write_bytes(frame(t))
        print(out)
    browser.close()

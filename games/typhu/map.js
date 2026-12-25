// Core map controller: viewport/camera, 2D board overlay, input routing, token motion, main loop.
'use strict'
const { stops, landmarks } = PhoViet
const world = document.querySelector('#world'), hud = document.querySelector('#hud')
const ctx = hud.getContext('2d')
const guide = document.querySelector('#guide')
const atlas = new Image()
atlas.src = 'stickers.webp'
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const levels = ['low','medium','high']
const detail = [
  {dpr:1, pixels:1050000, fps:30, idle:0},
  {dpr:1.35, pixels:1820000, fps:60, idle:12},
  {dpr:1.8, pixels:3200000, fps:60, idle:24},
]
let quality = matchMedia('(pointer:coarse)').matches ? 1 : 2
try {
  const n=levels.indexOf(localStorage.getItem('vt.typhu.quality'))
  if(n>=0) quality=n
} catch {}
worldUniforms.uQuality.value=quality
let renderer, ready=false, W,H,safe,scale,base,zoom=1,panX=0,panY=0,portrait
let focus, travel, rolling, selected=null, hover='', downAction='', player=0, messageUntil=0, messageAt=0
let game=null, seats=1, first=0, matchRounds=PhoRules.defaultRounds, matchVariant=PhoRules.defaultVariant, picking=false, building=false, autoDone=null
let wasActive=false,lastBoard=0
let regions=[], frames=0, previous=0, idleTime=0, dirty=true
const angle=.057, slope=Math.sin(.835), rise=Math.cos(.835)
const touchScreen=matchMedia('(pointer:coarse)')
function resize() {
  W=innerWidth;H=innerHeight
  const style=getComputedStyle(document.querySelector('#safe'))
  safe=['Top','Right','Bottom','Left'].map(key=>parseFloat(style['padding'+key])||0)
  const tall=W<H
  if(portrait!==tall){
    portrait=tall
    zoom=1;panX=panY=0;focus=null;selected=null
  }
  const {dpr,pixels}=detail[quality]
  renderer.setPixelRatio(Math.min(devicePixelRatio,dpr,Math.sqrt(pixels/(W*H))))
  renderer.setSize(W,H,false)
  const ratio=Math.min(quality===0?1.5:2,devicePixelRatio,Math.sqrt(3800000/(W*H)))
  hud.width=Math.round(W*ratio);hud.height=Math.round(H*ratio)
  ctx.setTransform(hud.width/W,0,0,hud.height/H,0,0)
  ctx.imageSmoothingQuality='high'
  scale=clamp(Math.min(W/1100,H/690),.69,1.23)
  if(tall) scale=clamp(W/500,.72,1.1)
  setCamera()
  dirty=true
}
function setCamera() {
  const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
  const width=26.98*a+17.68*b, depth=17.68*a+26.98*b
  const spaceW=W-safe[1]-safe[3],spaceH=H-safe[0]-safe[2]
  const lower=scale*(picking?(!game&&seats>1?244:149):game?114:travel||rolling?80:portrait?154:22)
  const upper=game?walletLayout().bottom:portrait?90*scale:31*scale
  const side=portrait?14:Math.max(94,114*scale)
  base=Math.min((spaceW-side)/width,(spaceH-upper-lower)/(depth*slope+.85))
  base=Math.max(5,base)
  const unit=base*zoom
  const maxX=Math.max(0,width*unit*.5-Math.min(spaceW*.31,unit*2.29))
  const maxY=Math.max(0,(depth*slope+.85)*unit*.5-Math.min(spaceH*.25,unit*1.77))
  panX=clamp(panX,-maxX,maxX)
  panY=clamp(panY,-maxY,maxY)
  const shiftX=(safe[3]-safe[1])*.5+panX
  const shiftY=(safe[0]-safe[2])*.5+panY+(upper-lower)/2
  camera.left=(-W*.5-shiftX)/unit;camera.right=camera.left+W/unit
  camera.top=(H*.5+shiftY)/unit;camera.bottom=camera.top-H/unit
  camera.position.set(40*rise*Math.sin(angle),40*slope,40*rise*Math.cos(angle))
  camera.lookAt(0,0,0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
function project(x,y,z) {
  const p=new T.Vector3(x,y,z).project(camera)
  return [(1+p.x)*W/2,(1-p.y)*H/2]
}
function tilePoint(i) {
  const [x,z]=stops[i].pos
  return project(x,.29,z)
}
function lotMarker(x,y,size,occupied,built){
  // The camera foreshortens the tile vertically. Fit even the occupied corner at overview zoom.
  const height=1.28*size*slope
  if(occupied)return [x+size*.35,y-height*.16,height*.58]
  return built?[x,y,height*.94]:[x+size*.26,y,height*.78]
}
const nightBulbs=[
  [-2.76,.91,1.09,.28,255,214,96,.30,1],
  [-1.84,.91,1.09,.28,255,214,96,.30,1],
  [-10.427,1.16,1.752,.28,255,220,112,.26,1],
  [9.419,1.99,2.11,.24,255,240,185,.22,0],
  ...[0,2,4,6,8].map(i=>[-1.152+2.5+i*.43,1.577+.269*((i-4)/4)**2,2.943+1.215,.24,255,i%4?196:132,i%4?76:52,.24,1]),
]
const roadCars=[
  [-10.482,.30,1],[-6.773,-.206,-1],[-5.764,.33,1],[1.74,.327,1],
  [3.032,-.211,-1],[6.997,.338,1],[9.49,-.226,-1],[10.86,.354,1],
]
const nightMotes=[
  [1.55,-4.65],[2.6,-3.8],[-2.3,-.15],[-1.1,.4],
  [3.1,4.65],[-6.2,4.65],[-7.75,-4.65],[8.5,.2],
]
function paintMap(now=idleTime*1000) {
  const size=base*zoom,dusk=worldUniforms.uDusk.value
  const destination=travel?.end
  const targets=game&&tileAim()?PhoGame.targets(game,aim?.kind||game.phase):null
  const pickPulse=reduced.matches?.5:.5-.5*Math.cos(now*.0075)
  for(let i=0;i<stops.length;i++){
    const [x,y]=tilePoint(i)
    if(x < -size || y < -size || x>W+size || y>H+size)continue
    const pickable=!!(targets?targets.includes(i):building&&PhoRules.canBuild(game,i))
    const active=pickable || (!targets&&!building&&(destination===i || selected===i || TownFx.inspectedTile()===i || hover==='tile'+i || game?.phase==='manage'&&i===player))
    if(active&&!pickable)put('focus',x,y,size*1.21)
    const [u,v]=stops[i].pos
    const current=travel ? Math.hypot(token().position.x-u,token().position.z-v)<.83 : (!game||!game.jail?.[game.current])&&i===player
    const occupied=current||game?.pos.some((p,k)=>p===i&&k!==game.current&&!game.out[k]&&!game.jail?.[k])
    const board=travel?.before||game
    const owner=board?.owner[i]??-1
    if(board?.variant==='gold'&&PhoRules.plots[i]&&PhoRules.districtOf(i)===board.hot&&!(owner>=0&&PhoRules.hasCombo(board,i))){
      const gw=size*1.12,gh=gw*slope
      ctx.save()
      ctx.fillStyle='rgba(251,191,36,.16)'
      ctx.beginPath();ctx.roundRect(x-gw/2,y-gh/2,gw,gh,Math.max(4,size*.18));ctx.fill()
      ctx.lineWidth=Math.max(2,size*.055)
      ctx.strokeStyle='rgba(245,158,11,.92)'
      ctx.stroke()
      ctx.restore()
    }
    if(owner>=0){
      const built=Number(board.house[i])
      const combo=PhoRules.hasCombo(board,i)
      if(combo){
        const pulse=reduced.matches?.8:.58+.42*Math.sin(now*.0045+i*.5)
        const cw=size*1.12,ch=cw*slope
        ctx.save()
        ctx.beginPath();ctx.roundRect(x-cw/2,y-ch/2,cw,ch,Math.max(4,size*.18))
        if(dusk>.05||quality>=1){
          ctx.lineWidth=Math.max(5.5,size*.16)
          ctx.strokeStyle='rgba(255,210,64,'+((.22+.42*dusk)*pulse).toFixed(3)+')';ctx.stroke()
        }
        ctx.lineWidth=Math.max(3,size*.085);ctx.strokeStyle='rgba(72,40,74,.58)';ctx.stroke()
        ctx.lineWidth=Math.max(1.8,size*.05);ctx.strokeStyle='rgba(255,224,86,'+pulse.toFixed(3)+')';ctx.stroke()
        ctx.restore()
      }
      if(!occupied)put((built?'estate':'claim')+owner,x,y,size*1.28,.045)
      const [px,py,w]=lotMarker(x,y,size,occupied,built)
      if(!built&&!occupied)put(stops[i].icon,x-size*.24,y,size*.68)
      if(!TownFx.hides(i)){
        const lift=pickable&&building?-size*.09*pickPulse:0
        const grow=pickable&&building?1+.16*pickPulse:1
        const hw=w*grow,hy=py+lift
        if(built&&dusk>.08&&quality>=1){
          ctx.save()
          ctx.globalCompositeOperation='lighter'
          const sr=hw*(built===2?.72:.56)
          const sg=ctx.createRadialGradient(px,hy+hw*.22,0,px,hy+hw*.22,sr)
          sg.addColorStop(0,'rgba(255,196,86,'+((built===2?.30:.24)*dusk).toFixed(3)+')')
          sg.addColorStop(.55,'rgba(255,164,52,'+((built===2?.14:.10)*dusk).toFixed(3)+')')
          sg.addColorStop(1,'rgba(255,140,32,0)')
          ctx.fillStyle=sg
          ctx.beginPath();ctx.ellipse(px,hy+hw*.22,sr,sr*.58,0,0,Math.PI*2);ctx.fill()
          ctx.restore()
        }
        put((built?'house':'plot')+owner,px,hy,hw)
        if(built===2)drawLv2Badge(px,hy,hw)
        if(built&&dusk>.08&&quality>=1){
          ctx.save()
          ctx.globalCompositeOperation='lighter'
          const pin=(gx,gy,rad,a)=>{
            const g=ctx.createRadialGradient(gx,gy,0,gx,gy,rad)
            g.addColorStop(0,'rgba(255,238,150,'+(a*dusk).toFixed(3)+')')
            g.addColorStop(.5,'rgba(255,186,66,'+(a*.42*dusk).toFixed(3)+')')
            g.addColorStop(1,'rgba(255,150,32,0)')
            ctx.fillStyle=g
            ctx.beginPath();ctx.arc(gx,gy,rad,0,Math.PI*2);ctx.fill()
          }
          pin(px+hw*.11,hy+hw*.15,hw*.13,.44)
          pin(px+hw*.25,hy+hw*.09,hw*.13,.44)
          pin(px-hw*.16,hy+hw*.20,hw*.13,.30)
          ctx.restore()
        }
      }
      if(combo&&!occupied){
        const sx=x+size*.42,sy=y-size*.31,sr=Math.max(5.5,size*.14)
        ctx.save()
        ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.fill()
        ctx.lineWidth=Math.max(1.2,sr*.22);ctx.strokeStyle='#48284a';ctx.stroke()
        Book.label('★',sx,sy+.5,sr*1.35,sr*1.8,'#fffdf0')
        ctx.restore()
      }
    }else if(!occupied)put(PhoGame.hoaTiles.includes(i)?'flower':stops[i].icon,x,y,size*(active?.975:.852))
    if(pickable){
      const gw=size*(1.12+.18*pickPulse),gh=gw*slope
      ctx.save()
      ctx.fillStyle='rgba(255,232,74,'+(.18+.22*pickPulse).toFixed(3)+')'
      ctx.beginPath();ctx.roundRect(x-gw/2,y-gh/2,gw,gh,Math.max(4,size*.18));ctx.fill()
      const rw=size*(1.14+.34*pickPulse),rh=rw*slope
      ctx.lineWidth=Math.max(3.6,size*.1)
      ctx.strokeStyle='rgba(72,40,74,'+(.72-.42*pickPulse).toFixed(3)+')'
      ctx.beginPath();ctx.roundRect(x-rw/2,y-rh/2,rw,rh,Math.max(5,size*.2));ctx.stroke()
      ctx.lineWidth=Math.max(2.2,size*.062)
      ctx.strokeStyle='rgba(255,244,108,'+(.96-.46*pickPulse).toFixed(3)+')'
      ctx.beginPath();ctx.roundRect(x-rw/2,y-rh/2,rw,rh,Math.max(5,size*.2));ctx.stroke()
      ctx.restore()
      put('focus',x,y,size*(1.16+.34*pickPulse))
    }
    if(current&&!travel&&!active)put('here',x,y-size*.206,size*1.46)
    if(board?.trap.includes(i))put('tagbanana',x,y+size*.23,Math.max(24,size*.83))
    if(board?.feast?.includes(i)){
      const fw=Math.max(36,size*.92),fh=Math.max(16,size*.34),fy=y+size*.24
      Book.glass(x-fw/2,fy-fh/2,fw,fh,fh/2,{top:'#fb7185',bot:'#c2410c',sheen:.22,lw:1.1,rim:'rgba(24,12,24,.6)',inRim:'#fff5cc'})
      Book.label('🍜 Mâm',x,fy+.4,Math.max(9,size*.22),fw-6,'white')
    }
    if(size>36 && !occupied) put('no'+i,x-size*.439,y-size*.332,Math.max(14,size*.32))
    regions.push({action:'tile'+i,x,y,w:size*1.54,h:size*1.54*slope})
  }
  if(dusk>.04){
    ctx.save()
    const vg=ctx.createRadialGradient(W*.5,H*.48,Math.min(W,H)*.24,W*.5,H*.48,Math.hypot(W,H)*.58)
    vg.addColorStop(0,'rgba(12,18,46,'+(.035*dusk).toFixed(3)+')')
    vg.addColorStop(1,'rgba(3,8,24,'+(.44*dusk).toFixed(3)+')')
    ctx.fillStyle=vg
    ctx.fillRect(0,0,W,H)
    if(dusk>.10&&quality>=1){
      ctx.globalCompositeOperation='lighter'
      const flick=reduced.matches?1:.93+.07*Math.sin(now*.0042)
      const halo=size*Math.pow(zoom,-.28)
      const glow=(gx,gy,rad,r,g,b,a)=>{
        if(gx<-rad||gy<-rad||gx>W+rad||gy>H+rad)return
        const gr=ctx.createRadialGradient(gx,gy,0,gx,gy,rad)
        gr.addColorStop(0,`rgba(${r},${g},${b},${a.toFixed(3)})`)
        gr.addColorStop(.45,`rgba(${r},${Math.round(g*.78)},${Math.round(b*.45)},${(a*.38).toFixed(3)})`)
        gr.addColorStop(1,`rgba(${r},${Math.round(g*.55)},0,0)`)
        ctx.fillStyle=gr
        ctx.beginPath();ctx.arc(gx,gy,rad,0,Math.PI*2);ctx.fill()
      }
      // Tight optical filament micro-halos strictly on exposed hanging bulbs & lanterns (never washing out roofs)
      for(const [lx,ly,lz,rad,r,g,b,a,fl] of nightBulbs){
        const [gx,gy]=project(lx,ly,lz)
        glow(gx,gy,halo*rad,r,g,b,a*(fl?flick:1)*dusk)
      }
      // Two-way boulevard car headlight cones & ruby-red taillight glints
      for(const [cx,cz,dir] of roadCars){
        const [hx1,hy1]=project(cx+dir*.34,.22,cz-.09)
        const [hx2,hy2]=project(cx+dir*.34,.22,cz+.09)
        const [tx1,ty1]=project(cx+dir*2.15,.07,cz-.46)
        const [tx2,ty2]=project(cx+dir*2.15,.07,cz+.46)
        const mx=(hx1+hx2)*.5,my=(hy1+hy2)*.5,ex=(tx1+tx2)*.5,ey=(ty1+ty2)*.5
        const bg=ctx.createLinearGradient(mx,my,ex,ey)
        bg.addColorStop(0,'rgba(255,232,138,'+(.38*dusk).toFixed(3)+')')
        bg.addColorStop(.45,'rgba(255,204,82,'+(.20*dusk).toFixed(3)+')')
        bg.addColorStop(1,'rgba(255,176,48,0)')
        ctx.fillStyle=bg
        ctx.beginPath()
        ctx.moveTo(hx1,hy1);ctx.lineTo(tx1,ty1);ctx.lineTo(tx2,ty2);ctx.lineTo(hx2,hy2)
        ctx.closePath();ctx.fill()
        glow(hx1,hy1,halo*.13,255,236,154,.46*dusk)
        glow(hx2,hy2,halo*.13,255,236,154,.46*dusk)
        const [rx1,ry1]=project(cx-dir*.34,.22,cz-.095)
        const [rx2,ry2]=project(cx-dir*.34,.22,cz+.095)
        glow(rx1,ry1,halo*.13,255,42,36,.44*dusk)
        glow(rx2,ry2,halo*.13,255,42,36,.44*dusk)
      }
      if(dusk>.35&&!reduced.matches){
        for(let k=0;k<nightMotes.length;k++){
          const ph=now*.0012+k*1.73
          const mx=nightMotes[k][0]+Math.sin(ph*.85)*.85,mz=nightMotes[k][1]+Math.cos(ph*.7)*.65
          const my=.65+.38*(.5+.5*Math.sin(ph*1.3))
          const [gx,gy]=project(mx,my,mz)
          const tw=.35+.65*(.5+.5*Math.sin(ph*2.6+k))
          glow(gx,gy,Math.max(4,halo*.13),255,234,136,.52*dusk*tw)
        }
      }
    }
    ctx.restore()
  }
  // Overhead spotlight beam shining down from above the active turn player's head
  if(game&&game.phase!=='pick'&&game.phase!=='end'&&!game.hoa&&!game.rps&&!game.out[game.current]){
    const fig=models['hero'+game.hero[game.current]]
    if(fig?.visible){
      const [fx,fy]=project(fig.position.x,fig.position.y,fig.position.z)
      const [hx,hy]=project(fig.position.x,fig.position.y+fig.scale.y*1.85,fig.position.z)
      const topY=Math.min(hy-size*.65,Math.max(walletLayout().bottom+2,hy-size*2.35))
      const botY=fy+size*.14
      const pulse=reduced.matches?1:.90+.10*Math.sin(now*.0045)
      const a=(.16+.18*dusk)*pulse
      const sg=seatGlow[game.current%4]||[1,.92,.64]
      const cr=Math.round((255*.72+sg[0]*255*.28)),cg=Math.round((238*.72+sg[1]*255*.28)),cb=Math.round((168*.72+sg[2]*255*.28))
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      // Ground spotlight ellipse + luminous ring at feet
      const rx=size*.64,ry=size*.34,gy=fy+size*.10
      const fp=ctx.createRadialGradient(fx,gy,0,fx,gy,rx)
      fp.addColorStop(0,`rgba(${cr},${cg},${cb},${(.28+.24*dusk)*pulse})`)
      fp.addColorStop(.62,`rgba(${cr},${cg},${cb},${(.12+.14*dusk)*pulse})`)
      fp.addColorStop(1,`rgba(${cr},${cg},${cb},0)`)
      ctx.fillStyle=fp
      ctx.beginPath();ctx.ellipse(fx,gy,rx,ry,0,0,Math.PI*2);ctx.fill()
      ctx.strokeStyle=`rgba(255,244,186,${((.36+.34*dusk)*pulse).toFixed(3)})`
      ctx.lineWidth=Math.max(1.5,size*.038)
      ctx.beginPath();ctx.ellipse(fx,gy,rx*.82,ry*.82,0,0,Math.PI*2);ctx.stroke()
      // Outer volumetric spotlight cone descending from above head
      const topW=size*.19,botW=size*.62
      const cone=ctx.createLinearGradient(0,topY,0,botY)
      cone.addColorStop(0,`rgba(${cr},${cg},${cb},0)`)
      cone.addColorStop(.24,`rgba(${cr},${cg},${cb},${(a*.74).toFixed(3)})`)
      cone.addColorStop(.78,`rgba(${cr},${cg},${cb},${(a*.96).toFixed(3)})`)
      cone.addColorStop(1,`rgba(${cr},${cg},${cb},0)`)
      ctx.fillStyle=cone
      ctx.beginPath()
      ctx.moveTo(hx-topW,topY);ctx.lineTo(hx+topW,topY)
      ctx.lineTo(fx+botW,botY);ctx.lineTo(fx-botW,botY)
      ctx.closePath();ctx.fill()
      // Inner crisp core shaft
      const core=ctx.createLinearGradient(0,topY,0,botY)
      core.addColorStop(0,'rgba(255,250,218,0)')
      core.addColorStop(.30,`rgba(255,250,218,${(a*.62).toFixed(3)})`)
      core.addColorStop(.78,`rgba(255,246,196,${(a*.82).toFixed(3)})`)
      core.addColorStop(1,'rgba(255,246,196,0)')
      ctx.fillStyle=core
      ctx.beginPath()
      ctx.moveTo(hx-topW*.44,topY);ctx.lineTo(hx+topW*.44,topY)
      ctx.lineTo(fx+botW*.48,botY);ctx.lineTo(fx-botW*.48,botY)
      ctx.closePath();ctx.fill()
      // Subtle top-of-head crown sheen
      const hr=size*.30
      const hg=ctx.createRadialGradient(hx,hy+size*.04,0,hx,hy+size*.04,hr)
      hg.addColorStop(0,`rgba(255,250,218,${(.22+.18*dusk)*pulse})`)
      hg.addColorStop(1,'rgba(255,240,160,0)')
      ctx.fillStyle=hg
      ctx.beginPath();ctx.arc(hx,hy+size*.04,hr,0,Math.PI*2);ctx.fill()
      // 4 delicate rising dust motes inside the spotlight beam
      if(quality>=1&&!reduced.matches){
        for(let k=0;k<4;k++){
          const u=((now*.00028+k*.25)%1)
          const my=botY-(botY-topY)*(.12+.76*u)
          const halfW=topW+(botW-topW)*(1-u)
          const mx=hx+Math.sin(now*.0024+k*2.1)*halfW*.42
          const ma=Math.sin(u*Math.PI)*(.42+.28*dusk)
          const mr=Math.max(1.8,size*.042)
          ctx.fillStyle=`rgba(255,248,200,${ma.toFixed(3)})`
          ctx.beginPath();ctx.arc(mx,my,mr,0,Math.PI*2);ctx.fill()
        }
      }
      ctx.restore()
    }
  }
  if(game){
    const tags=[]
    const minY=walletLayout().bottom+4
    for(let i=0;i<game.count;i++){
      const figure=models['hero'+game.hero[i]]
      if(!figure?.visible||game.out[i])continue
      const {x,z}=figure.position
      const [px,py]=project(x,.30,z)
      const width=size*figure.scale.x
      if(!game.jail?.[i])put('base'+i,px,py+width*.16,width*.86)
      const [,top]=project(x,figure.position.y+figure.scale.y*1.95,z)
      const fontSize=clamp(size*.26,10.5,14)
      const maxW=clamp(size*2.15,66,118)
      const active=i===game.current
      const {w,h,text}=Book.measureTag(i,fontSize,maxW,active,game.jail?.[i]>0?'🔒 ':'')
      const tx=clamp(px,safe[3]+w/2+4,W-safe[1]-w/2-4)
      const ty=clamp(top-h*.68-4,minY+h/2,H-safe[2]-h/2-4)
      tags.push({i,px,py,x:tx,y:ty,w,h,fontSize,text,active})
    }
    // Deterministic multi-pass anti-overlap layout when heroes share or crowd nearby tiles.
    tags.sort((a,b)=>b.y-a.y||a.i-b.i)
    for(let pass=0;pass<3;pass++){
      for(let a=0;a<tags.length;a++){
        for(let b=0;b<a;b++){
          const A=tags[a],B=tags[b]
          const dx=Math.abs(A.x-B.x),dy=Math.abs(A.y-B.y)
          const needX=(A.w+B.w)/2+3,needY=(A.h+B.h)/2+3
          if(dx<needX&&dy<needY){
            if(pass===0&&Math.abs(A.px-B.px)>6&&dy<needY*.68){
              const dir=A.px>=B.px?1:-1
              const shift=(needX-dx)/2+1
              const nxA=clamp(A.x+dir*shift,safe[3]+A.w/2+4,W-safe[1]-A.w/2-4)
              const nxB=clamp(B.x-dir*shift,safe[3]+B.w/2+4,W-safe[1]-B.w/2-4)
              const clear=tags.every((C,c)=>c===a||c===b||(
                (Math.abs(nxA-C.x)>=(A.w+C.w)/2+2||Math.abs(A.y-C.y)>=(A.h+C.h)/2+2)&&
                (Math.abs(nxB-C.x)>=(B.w+C.w)/2+2||Math.abs(B.y-C.y)>=(B.h+C.h)/2+2)))
              if(clear&&Math.abs(nxA-nxB)>=needX-1){A.x=nxA;B.x=nxB;continue}
            }
            A.y=Math.max(minY+A.h/2,B.y-needY)
          }
        }
      }
    }
    tags.sort((a,b)=>Number(a.active)-Number(b.active)||a.py-b.py)
    for(const t of tags)Book.drawTag(t.i,t.x,t.y,t.w,t.h,t.fontSize,t.text,t.active,t.px)
  }
  for(const [i,,sx,sy,sz,w] of signs) {
    const [x,y]=project(sx,sy,sz)
    regions.push({action:'tile'+i,x,y,w:size*w*Math.abs(Math.cos(angle)),h:size*.83})
  }
  for(const p of landmarks) {
    const [x,y]=project(p.x,p.top*.48,p.z)
    regions.push({action:'tile'+p.stop,x,y,w:size*3.2,h:size*2.23})
    if(hover==='tile'+p.stop && selected===null && !picking && !rolling && !game && !travel){
      const [a,b]=project(p.x,p.top+.28,p.z)
      put('pin'+p.stop,a,b-8,Math.min(164*scale,Math.max(106,size*3.46)))
    }
  }
}

function setZoom(value,x=W/2,y=H/2){
  const prev=zoom
  zoom=clamp(value,1,Math.max(3.7,58/base))
  const ratio=zoom/prev
  panX=zoom===1?0:(panX-x+W/2)*ratio+x-W/2
  panY=zoom===1?0:(panY-y+H/2)*ratio+y-H/2
  setCamera();dirty=true
}
function locate(i,auto=true){
  selected=i
  guide.textContent='Ô '+(i+1)+', '+stops[i].name+'. '+stops[i].caption
  if(!auto)return
  const place=landmarks.find(p=>p.stop===i)
  const [x,z]=stops[i].pos
  const cx=place ? (place.x*.74+x*.26) : x
  const cz=place ? (place.z*.74+z*.26) : z
  const from=[panX,panY,zoom]
  panX=panY=0;zoom=1
  setCamera()
  const size=place?clamp(Math.min(W/7.6,H/6.8),39,105):Math.max(48,from[2]*base)
  const target=Math.max(1,size/base)
  const [u,v]=project(cx,place ? .58 : .29,cz)
  const tx=(W*.5-u)*target
  const ty=(H*.5-v)*target+(portrait?10:-18)*scale
  focus={start:performance.now(),from,to:[tx,ty,target]}
  ;[panX,panY,zoom]=from
  setCamera()
}
function overview(){
  focus=null
  selected=null
  setZoom(1)
}
const pointers=new Map()
let gesture
function chooseDice(index){
  const mode=PhoRules.modes[index]
  if(!mode||!picking||rolling||travel)return
  picking=false
  const move=PhoRules.preview(player,mode)
  rolling={...move,start:performance.now()}
  overview()
  guide.textContent='Đã khóa '+['Gây sự','Làm ăn','Vít ga'][index]+'. Đang tung xúc xắc.'
}
function tableAction(action){
  if(game||room)return playAction(action)
  if(!picking)return
  if(action==='draft'&&seats>1){
    localGame=PhoGame.start(seats,Date.now(),first,Math.random,matchRounds,matchVariant);localView()
  }else if(action==='roundsDec'){
    matchRounds=Math.max(PhoRules.roundRange[0],matchRounds-1)
  }else if(action==='roundsInc'){
    matchRounds=Math.min(PhoRules.roundRange[1],matchRounds+1)
  }else if(/^rounds(\d+)$/.test(action)){
    const n=Number(action.slice(6))
    if(PhoRules.validRounds(n))matchRounds=n
  }else if(/^variant([a-z]+)$/.test(action)){
    const v=action.slice(7)
    if(PhoRules.validVariant(v,true))matchVariant=v
  }else if(/^go[0-2]$/.test(action)&&seats===1)chooseDice(Number(action.slice(2)))
  else if(/^seat[1-4]$/.test(action)){
    seats=Number(action.slice(4))
    first=seats===1?0:Math.floor(Math.random()*seats)
    overview()
  }else if(action==='close'||action===''||action.startsWith('tile')){
    picking=false;overview()
  }
}
function activate(action) {
  if(TownFx.skipCutin(performance.now())||action==='cutin')return
  if(emoteOpen&&!action.startsWith('emote'))emoteOpen=false
  if(autoDone&&action&&!action.startsWith('emote')&&action!=='done')autoDone.cancelled=true
  if(action==='tileCard')return
  if(action==='tileClose'){TownFx.closeTile();return}
  if(!action||action==='close'){if(TownFx.closeTile())return}
  else if(!action.startsWith('tile'))TownFx.closeTile()
  if(Show.hoaInput(action)||MatchHud.handle(action)||Book.handle(action)||Entry.input(action))return
  if(gallery>=0){
    if(action==='back'||action==='next'){
      const delta=action==='back'?-1:1
      do gallery=(gallery+game.count+delta)%game.count
      while(game.hero[gallery]===-1)
      heading=-.097
    }
    if(action==='close')gallery=-1
    return
  }
  if(action==='card')return
  if(action==='home'){
    if(!room)location.href='../../index.html'
    else if(!game||game.phase==='end'||confirm('Rời phòng và bỏ ván đang chơi?'))sendRoom('leave')
    return
  }
  if(action==='quality'){
    quality=(quality+1)%3
    try{localStorage.setItem('vt.typhu.quality',levels[quality])}catch{}
    worldUniforms.uQuality.value=quality
    resize()
    messageAt=performance.now()
    messageUntil=messageAt+2400
    return
  }
  if(rolling||travel)return
  if(action==='center'){overview();return}
  if(action==='plus'||action==='minus'){
    focus=null;setZoom(zoom*(action==='plus'?1.34:1/1.34));return
  }
  if(game||room||picking){tableAction(action);return}
  if(action==='roll'){
    picking=true
    queueCinema()
    overview()
    guide.textContent='Chọn số người, rồi chọn Gây sự, Làm ăn hoặc Vít ga để tung ngay.'
  } else if(action==='guide')locate(player)
  else if(action==='next'||action==='back')
    locate(((selected??player)+(action==='next'?1:stops.length-1))%stops.length)
  else if(action.startsWith('tile'))locate(Number(action.slice(4)))
  else if(selected!==null) overview()
}
function token(){
  const id=game?.hero[game.current]
  return id>=0?models['hero'+id]:models.pawn
}
// Offsets are in board units. Preserve the roster order when several pieces share a stop.
const groups=[
  [],[[0,0,.86]],[[-.36,0,.58],[.36,0,.58]],
  [[0,-.41,.47],[-.36,.36,.47],[.36,.36,.47]],
  [[-.36,-.43,.45],[.36,-.43,.45],[-.36,.4,.45],[.36,.4,.45]]
]
const prisonSlots=[[-2.82,-0.18],[-1.78,-0.18],[-2.82,0.42],[-1.78,0.42]]
function formation(i,tile,moverTile){
  let rank=0,count=0
  for(let k=0;k<game.count;k++){
    if(game.out[k]||game.hero[k]<0||game.jail?.[k]>0||(k===game.current?moverTile:game.pos[k])!==tile)continue
    if(k===i)rank=count
    count++
  }
  return groups[count][rank]||groups[1][0]
}
function moveToken(now){
  let pos=stops[player].pos,height=0,lean=0,pitch=0,yaw=0,stretch=1,tSteps=0
  if(travel&&travel.steps===0){
    const done=travel
    player=done.end
    travel=null
    if(game){
      Show.arrive(now)
      TownFx.land(game,now,done)
      guide.textContent='P'+(game.current+1)+' ở lại Hỏa Lò hết lượt này.'
    }
    setCamera()
  }else if(travel){
    if(travel.pauseAt&&!TownFx.cutinLive(now)){
      travel.paused=(travel.paused||0)+(now-travel.pauseAt)
      travel.pauseAt=0
    }
    const elapsed=(travel.pauseAt||now)-travel.start-(travel.paused||0)
    const t=tSteps=reduced.matches ? travel.steps : Math.min(travel.steps,Math.max(0,elapsed/190))
    const n=Math.floor(t), a=t-n
    let f=a*a*(3-2*a)
    const dir=travel.dir||1
    const begin=stops[(64+player+dir*n)%64].pos,end=stops[(64+player+dir*(n+1))%64].pos
    const arc=Math.sin(Math.PI*a),stride=Math.sin(Math.PI*t)
    const id=game?.hero[game.current]
    height=.49*arc
    if(id===0){
      // Suspension and front wheel lift, with a stronger lift on Bốc đầu.
      height=.09*arc
      lean=-(dir<0?.54:.14)*arc
      yaw=.3*stride
    }else if(id===1){
      height=.58*arc
      lean=.23*stride
      stretch=1+.1*Math.sin(2*Math.PI*a)
    }else if(id===2){
      f=1-(1-f)**2
      height=.17*arc;pitch=.46*arc;lean=.13*stride
      stretch=1-.15*arc
    }else if(id===3){
      height=.25*arc;lean=-.17*stride;yaw=.38*stride;pitch=-.13*arc
    }
    pos=begin.map((v,j)=>v+(end[j]-v)*f)
    if(n>(travel._step||0)&&n<=travel.steps){
      travel._step=n
      TownFx.stepDust((64+player+dir*n)%64,now)
    }
    if(game&&travel.stolen>0&&travel.victim>=0&&!travel._robFx&&n>=1&&n<travel.steps){
      const curSq=(64+player+dir*n)%64
      if(curSq===(travel.before||game).pos[travel.victim]){
        travel._robFx=true
        if(TownFx.passBy(game,travel,now))travel.pauseAt=now
      }
    }
    if(n===travel.steps){
      const done=travel
      player=done.end
      travel=null
      if(game){
        Show.arrive(now)
        const soldNote=TownFx.land(game,now,done)
        if(game.hoa)Sound.play('bowl')
        else if(game.rps)Sound.play('clash')
        else if(game.history?.at(-1)?.delta.some(Boolean))Sound.play('coin')
        guide.textContent='P'+(game.current+1)+' đến '+stops[player].name+'. Còn '+PhoRules.money(game.bank[game.current])+'.'+(soldNote?' '+soldNote:'')
      }else locate(player,false)
      setCamera()
    }
  }
  const pawn=models.pawn
  pawn.visible=!game
  for(let id=0;id<PhoGame.powers.length;id++)if(models['hero'+id])models['hero'+id].visible=false
  if(!game){
    pawn.position.set(pos[0],.289+height,pos[1])
    pawn.rotation.set(0,angle+.28,-height*.24,'YXZ')
    worldUniforms.uTurnOn.value=0
    return
  }
  const t=travel?tSteps:0
  const moverTile=!travel?player:t<.5?player:t>travel.steps-.5?travel.end:-1
  let jailSlot=0
  for(let i=0;i<game.count;i++){
    const id=game.hero[i]
    if(id<0||game.out[i])continue
    const hero=models['hero'+id],moving=i===game.current&&travel
    if(!moving&&game.jail?.[i]>0){
      const [jx,jz]=prisonSlots[jailSlot++%prisonSlots.length]
      const idle=!reduced.matches&&quality?Math.sin(idleTime*2.3+i)*(.5*quality):0
      const reaction=TownFx.reaction(i,now)
      const squash=1+idle*.015-.12*reaction,k=.76
      hero.visible=true
      hero.scale.set(k/Math.sqrt(squash),k*squash,k/Math.sqrt(squash))
      hero.position.set(jx,.20+reaction*.16,jz)
      hero.rotation.set(0,angle+.045+.04*idle,.025*idle+.28*reaction,'YXZ')
      continue
    }
    const tile=moving?moverTile:game.pos[i]
    const [x,z]=moving?pos:stops[tile].pos
    const [dx,dz,sz]=tile<0?groups[1][0]:formation(i,tile,moverTile)
    const blend=moving?Math.max(0,1-2*Math.min(t,travel.steps-t)):1
    const k=.81+(sz-.81)*blend
    const idle=!moving&&!reduced.matches&&quality?Math.sin(idleTime*(id===0?6:2.7)+i)*(.5*quality):0
    const reaction=TownFx.reaction(i,now)
    const squash=moving?stretch:1+idle*(id===0?.036:.017)-.12*reaction
    hero.visible=true
    hero.scale.set(k/Math.sqrt(squash),k*squash,k/Math.sqrt(squash))
    hero.position.set(x+dx*blend,.289+(moving?height:reaction*.18),z+dz*blend)
    hero.rotation.set(moving?pitch:id===3?.09*idle:0,
      angle+.045+(moving?yaw:id===2?.38*idle:.045*idle),
      moving?lean:(id===1?.096:.026)*idle+.32*reaction,'YXZ')
  }
  const activeFig=game.phase!=='pick'&&game.phase!=='end'&&!game.hoa&&!game.rps&&!game.out[game.current]
    ? models['hero'+game.hero[game.current]] : null
  if(activeFig?.visible){
    worldUniforms.uTurnPos.value.copy(activeFig.position)
    const sg=seatGlow[game.current%4]||[1,.92,.64]
    worldUniforms.uTurnCol.value.set(1*.72+sg[0]*.28,.94*.72+sg[1]*.28,.66*.72+sg[2]*.28)
    worldUniforms.uTurnOn.value=1
  }else worldUniforms.uTurnOn.value=0
}
function tick(now) {
  requestAnimationFrame(tick)
  if(document.hidden||!ready)return
  if(room&&game&&lastSecond!==Math.ceil((closeAt-now)/1000)){
    lastSecond=Math.ceil((closeAt-now)/1000);dirty=true
  }
  if(game&&game.phase==='manage'&&me===game.current){
    const emptyManage=!travel&&!rolling&&!busy&&!building&&!aim&&!menu&&!Book.open&&!MatchHud.open&&
      TownFx.inspectedTile()<0&&!TownFx.cutinLive(now)&&!PhoRules.canBuy(game)&&!game.owner.some((_,x)=>PhoRules.canBuild(game,x))
    if(!autoDone||autoDone.turn!==game.turn||autoDone.rev!==game.rev){
      autoDone=emptyManage?{turn:game.turn,rev:game.rev,at:now,cancelled:false}:null
      if(autoDone)dirty=true
    }else if(!autoDone.cancelled){
      if(!emptyManage){
        if(Book.open||MatchHud.open||TownFx.inspectedTile()>=0)autoDone.cancelled=true
        else autoDone.at=0
      }else{
        if(!autoDone.at){autoDone.at=now;dirty=true}
        const rem=Math.ceil((2000-(now-autoDone.at))/1000)
        if(rem!==autoDone.sec){autoDone.sec=rem;dirty=true}
        if(now-autoDone.at>=2000){
          const cur=autoDone;autoDone=null
          if(!cur.fired){cur.fired=true;playAction('done')}
        }
      }
    }
  }else autoDone=null
  if(problem&&problem<=now){problem=0;dirty=true}
  const fx=TownFx.live(now),toast=TownFx.toastLive(now),cut=TownFx.cutinLive(now),hfx=TownFx.hudFxLive(now)
  const uiAnim=Entry.animating(now)||Book.animating(now)||MatchHud.animating(now)||!!(menu&&quality&&!reduced.matches&&now-menuAt<210)
  const pulseTile=!reduced.matches&&!travel&&!rolling&&!Book.open&&!MatchHud.open&&!menu&&(building||!!(game&&tileAim()))
  const duskAnim=!reduced.matches&&Math.abs(targetDusk()-worldUniforms.uDusk.value)>.002
  const adLive=!!(autoDone&&autoDone.at&&!autoDone.cancelled)
  const emoteLive=!!(typeof emotes!=='undefined'&&emotes.some(em=>em&&now-em.start<em.dur))
  const active=!!(travel||rolling||focus||Show.live(now)||fx||toast||cut||hfx||uiAnim||pulseTile||duskAnim||adLive||emoteLive)
  if(wasActive&&!active)dirty=true
  wasActive=active
  const {fps,idle}=detail[quality]
  const inset=game?.hoa||game?.rps||game?.phase==='end'
  const rate=gallery>=0?0:active?fps:reduced.matches||inset?0:idle
  if(TownFx.expired(now))dirty=true
  if(messageUntil && now>=messageUntil){dirty=true;messageUntil=0}
  if(!dirty && (!rate||now-previous<1000/rate-.5))return
  if(rate && !dirty && now-previous<2000/rate) previous+=1000/rate
  else previous=now
  if(focus) {
    const u=reduced.matches?1:clamp((now-focus.start)/420,0,1)
    const f=u*u*(3-2*u)
    ;[panX,panY,zoom]=focus.from.map((v,i)=>v+(focus.to[i]-v)*f)
    if(u===1)focus=null
    setCamera()
  }
  if(rolling && (now-rolling.start>=1140||reduced.matches)){
    travel={...rolling,start:rolling.start+1140}
    rolling=null
    guide.textContent='Đi '+travel.steps+' ô'
    setCamera()
  }
  if(!reduced.matches && idle) idleTime=now/1000
  const t=idleTime
  const trainX=3.084+.91*Math.sin(t*.51)
  models.train.position.set(trainX,.194,5.283)
  worldUniforms.uTrainX.value=trainX
  models.duck.position.set(.319+.225*Math.sin(t*.7),.182+.016*Math.sin(3*t),-4.077+.187*Math.cos(t*.7))
  models.duck.rotation.y=.39*Math.sin(t*.7)
  if(rolling){
    ctx.clearRect(0,0,W,H)
    Show.roll(now)
    dirty=false;frames++;return
  }
  if(gallery>=0)renderPortrait()
  else {
    moveToken(now)
    if((game?.hoa||game?.rps||game?.phase==='end')&&!travel){
      if(dirty||active){
        ctx.clearRect(0,0,W,H)
        if(game.phase==='end'){Show.celebrate(now);Book.paint()}
        else{
          if(game.rps)Show.rps(now)
          else Show.hoa(now)
          if(room&&!Show.hoaGuideOpen){paintEmoteUi(now);paintEmoteBubbles(now)}
          Book.paint(now)
        }
      }
      dirty=false;frames++;return
    }
    // The HUD can animate independently over the last composited WebGL frame.
    if(dirty||!(fx||toast||cut||hfx||uiAnim||pulseTile)||travel||focus||duskAnim||idle&&now-lastBoard>=1000/idle){
      const goalDusk=targetDusk()
      if(reduced.matches||Math.abs(goalDusk-worldUniforms.uDusk.value)<=.002)worldUniforms.uDusk.value=goalDusk
      else worldUniforms.uDusk.value+=(goalDusk-worldUniforms.uDusk.value)*.08
      if(signMat){
        const d=worldUniforms.uDusk.value
        signMat.color.setRGB(1-.06*d,1-.11*d,1-.20*d)
      }
      worldUniforms.uTime.value=idleTime
      worldUniforms.uQuality.value=quality
      renderer.render(scene,camera)
      lastBoard=now
    }
  }
  const hudIdle=!reduced.matches&&quality>=1&&!inset&&gallery<0
  if(dirty || active || hudIdle) {
    ctx.clearRect(0,0,W,H)
    regions=[]
    if(gallery<0){
      paintMap(now)
      TownFx.paintWorldFx(now)
      if(!Entry.visible&&(!room||game))paintHud(now)
      TownFx.paint(now)
      TownFx.paintWalletFx(now)
      TownFx.paintCardFx(now)
      TownFx.paintRound(now)
      TownFx.paintRoll(now)
      TownFx.paintTileCard(now)
    }
    overlay(now)
    Entry.paint(now)
    if(!Entry.visible&&portrait&&touchScreen.matches&&!Book.open&&!MatchHud.open&&!emoteOpen&&!(typeof emotes!=='undefined'&&emotes.some(Boolean))&&gallery<0&&!menu&&!aim&&!building&&!travel&&
       (!picking||game)&&selected===null&&zoom===1&&!focus&&game?.phase!=='pick'){
      const width=Math.min(332,W-safe[1]-safe[3]-24)
      const y=Math.max(safe[0]+(game?132:97),game?walletLayout().bottom+width*.11+8:0)
      const limit=room&&!game?H/2-190*Math.min((W-16)/442,(H-14)/396,1.26):tilePoint(54)[1]-base
      if(y+width*.11<limit)put('landscapeHint',(W+safe[3]-safe[1])/2,y,width)
    }
    if(gallery<0){
      MatchHud.paintCard(now)
      TownFx.paintCutin(now)
    }
    Book.paint(now)
  }
  dirty=false
  frames++
}
function span(){
  const [a,b]=pointers.values()
  return [Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)/2,(a.y+b.y)/2]
}
hud.onpointerdown=e=>{
  if(!ready || e.button!==0)return
  hud.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pointers.size===1){
    const x=e.clientX,y=e.clientY
    const act=hit(x,y)
    gesture={x,y,panX,panY,heading,action:act}
    if(act&&!act.startsWith('tile')){downAction=act;dirty=true}
  }else{
    downAction=''
    gesture.moved=true
    gesture.span=span()
  }
}
hud.onpointermove=e=>{
  if(!ready)return
  const x=e.clientX,y=e.clientY
  if(!pointers.has(e.pointerId)){
    const next=hit(x,y)
    if(hover!==next){hover=next;dirty=true}
    hud.style.cursor=next?'pointer':zoom>1?'grab':'default'
    return
  }
  pointers.set(e.pointerId,{x,y})
  if(gallery>=0){
    if(Math.abs(x-gesture.x)>4){gesture.moved=true;heading=gesture.heading+(x-gesture.x)*.014;dirty=true}
    return
  }
  if(Entry.visible || Book.open || MatchHud.open || travel || rolling)return
  if(pointers.size===2){
    if(autoDone)autoDone.cancelled=true
    const next=span()
    focus=null
    setZoom(zoom*next[0]/Math.max(1,gesture.span[0]),next[1],next[2])
    gesture.span=next
  }else if(!gesture.span && (!gesture.action||gesture.action.startsWith('tile'))&&
      Math.hypot(x-gesture.x,y-gesture.y)>6){
    if(autoDone)autoDone.cancelled=true
    gesture.moved=true
    focus=null
    panX=gesture.panX+x-gesture.x;panY=gesture.panY+y-gesture.y
    setCamera()
    dirty=true
  }
}
hud.onpointerup=e=>{
  if(!pointers.delete(e.pointerId))return
  downAction=''
  if(!gesture.moved && !pointers.size)activate(gesture.action)
  hover='';dirty=true
}
hud.onpointercancel=e=>{pointers.delete(e.pointerId);downAction='';if(gesture)gesture.moved=true;dirty=true}
hud.onpointerleave=()=>{hover='';downAction='';dirty=true}
hud.onwheel=e=>{
  e.preventDefault()
  if(Entry.visible || Book.open || MatchHud.open || !ready || rolling || travel || gallery>=0)return
  if(autoDone)autoDone.cancelled=true
  focus=null
  setZoom(zoom*Math.exp(-.0016*e.deltaY),e.clientX,e.clientY)
}
document.onkeydown=e=>{
  const action=Entry.key(e.key)||{ArrowLeft:'back',ArrowRight:'next','+':'plus','=':'plus','-':'minus',Home:'center',
    ' ':'roll',Enter:'hoaGo',Escape:'close','?':'help',h:'help',H:'help',1:'go0',2:'go1',3:'go2'}[e.key]
  if(!ready||!action||e.ctrlKey||e.altKey||e.metaKey||(e.target!==hud&&e.target!==document.body))return
  e.preventDefault()
  activate(action);dirty=true
}
function queueCinema(){
  const warm=()=>{if((game||picking)&&!rolling)Show.prime()}
  if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:800})
  else setTimeout(warm,50)
}
async function boot(){
  renderer=new T.WebGLRenderer({canvas:world,antialias:true,alpha:false})
  resize()
  await Promise.all([atlas.decode(),extras.decode(),porcelain.decode(),loadTown(),mountSigns()])
  models.pawn.scale.setScalar(.847)
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',()=>{dirty=true})
  reduced.addEventListener('change',()=>{dirty=true})
  ready=true
  watchRoom()
  tick(performance.now())
}
boot().catch(e=>{
  console.error(e)
  guide.textContent='Không tải được bản đồ. Kiểm tra WebGL 2 hoặc tải lại.'
  guide.removeAttribute('id')
  world.hidden=hud.hidden=true
})

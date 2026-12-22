// The world is a native 3D mesh. The interface only composites pre-painted artwork.
'use strict'
const T = window.EMBER_THREE
const { stops, landmarks } = PhoViet
const world = document.querySelector('#world'), hud = document.querySelector('#hud')
const ctx = hud.getContext('2d')
const guide = document.querySelector('#guide')
const atlas = new Image()
atlas.src = 'stickers.webp'
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.1,120)
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const models = {}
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
let renderer, ready=false, W,H,safe,scale,base,zoom=1,panX=0,panY=0,portrait
let focus, travel, rolling, selected=null, hover='', player=0, messageUntil=0
let game=null, seats=1, first=0, picking=false, building=false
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
function walletHeight(width){return Math.max(40,width*.47)}
function hudRadius(){return Math.max(41,51*scale)}
function walletLayout(){
  const step=hudRadius()+3,width=W-safe[1]-safe[3]-18
  const gutter=room?143:0
  const available=width-gutter-4*step
  const stacked=available<game.count*68
  const cell=Math.min(106*scale,(stacked?width:available)/game.count)
  const height=walletHeight(cell)
  const y=stacked?step+height/2:step*.55
  return {offset:stacked?0:gutter,cell,y,bottom:7+Math.max(step,y+height/2)}
}
function setCamera() {
  const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
  const width=26.98*a+17.68*b, depth=17.68*a+26.98*b
  const spaceW=W-safe[1]-safe[3],spaceH=H-safe[0]-safe[2]
  const lower=scale*(picking?(!game&&seats>1?187:149):game?114:travel||rolling?80:portrait?154:22)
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
// Tiles and physical nameplates open the same place card.
const signs=[
  [30,'street',9.419,1.481,1.994,2.865,.26],
  [54,'flagSign',-7.75,1.668,-3.776,2.514,0],
  [19,'cafe',3.1,1.045,4.199,2.121,.32],
  [7,'drinkSign',-6.2,.384,6.277,2.491,.36],
  [42,'lake',1.55,.427,-2.494,1.55,.42],
  [62,'breadSign',-10.427,.55,1.962,1.183,.1],
]
// Pack only the signs into a small texture. The rest of the HUD stays out of WebGL.
async function mountSigns() {
  const sheet=new Image()
  sheet.src=enamel
  await sheet.decode()
  const vertices=[],uv=[],indices=[]
  function sign(key,x,y,z,width,tilt) {
    const [u,v,w,h]=stickers[key], half=width*h/w/2
    const i=vertices.length/3
    for(const a of [-1,1]) for(const b of [-1,1]) {
      vertices.push(x+b*width/2,y+a*half*Math.cos(tilt),z-a*half*Math.sin(tilt))
      uv.push((u+(b===-1?0:w))/sheet.width,1-(v+(a===-1?h:0))/sheet.height)
    }
    indices.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  for(const [,key,x,y,z,width,tilt] of signs)sign(key,x,y,z,width,tilt)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const map=new T.Texture(sheet)
  map.needsUpdate=true
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  const material=new T.MeshBasicMaterial({map,alphaTest:.37})
  scene.add(new T.Mesh(geometry,material))
}
async function loadTown(){
  const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(townBytes) :
    Uint8Array.from(atob(townBytes),s=>s.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const buffer=await new Response(stream).arrayBuffer()
  const data=new DataView(buffer)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const linear=Float32Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r)
  let offset=0
  for(const [name,count,len] of townMeshes){
    const g=new T.BufferGeometry()
    const pos=new Float32Array(count*3), cols=new Float32Array(count*3)
    for(let j=0;j<3;j++)for(let i=0;i<count;i++) {
      pos[i*3+j]=data.getInt16(offset,true)/1000;offset+=2
    }
    for(let j=0;j<3;j++)for(let i=0;i<count;i++)cols[i*3+j]=linear[data.getUint8(offset++)]
    let index=0
    const elements=count>65535 ? new Uint32Array(len) : new Uint16Array(len)
    for(let i=0;i<len;i++) {
      index+=data.getInt32(offset,true);offset+=4
      elements[i]=index
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('color',new T.BufferAttribute(cols,3))
    g.setIndex(new T.BufferAttribute(elements,1))
    models[name]=new T.Mesh(g,mat)
    models[name].visible=!name.startsWith('hero')
    scene.add(models[name])
  }
  const water=new T.Mesh(new T.PlaneGeometry(180,180),new T.ShaderMaterial({
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    float bank(vec2 q,vec2 extent){
      q=abs(q)-extent+.78;
      return length(max(q,0.))+min(max(q.x,q.y),0.)-.78;
    }
    void main(){
      vec2 s=vec2(p.x,-p.y);
      float d=bank(s,vec2(13.49,4.19));
      d=min(d,bank(s-vec2(-7.75,-5.425),vec2(4.19,3.415)));
      d=min(d,bank(s-vec2( 1.55,-5.425),vec2(4.19,3.415)));
      d=min(d,bank(s-vec2(-6.20, 5.425),vec2(4.19,3.415)));
      d=min(d,bank(s-vec2( 3.10, 5.425),vec2(4.19,3.415)));
      float wave=d+0.045*sin(p.y*7.+p.x*3.)+0.03*cos(p.x*6.-p.y*4.);
      vec3 deep=vec3(.065,.525,.824),shoal=vec3(.29,.866,.866);
      vec3 col=mix(shoal,deep,smoothstep(.18,6.,wave));
      col+=.029*sin(wave*8.)*(1.-smoothstep(.1,2.,d));
      col+=.33*(1.-smoothstep(.02,.061,abs(wave-.2)));
      col+=.12*(1.-smoothstep(.04,.1,abs(wave-.45)));
      col*=.68+.32*smoothstep(.0,.15,d);
      gl_FragColor=vec4(col,1.);
    }`
  }))
  water.position.y=-.77;water.rotation.x=-Math.PI/2;scene.add(water)
}
function put(key,x,y,w,rot=0){
  const [l,t,sw,sh]=stickers[key], h=w*sh/sw
  ctx.save()
  ctx.translate(x,y)
  if(rot)ctx.rotate(rot)
  ctx.drawImage(stickers[key][4]===2?porcelain:stickers[key][4]?extras:atlas,l,t,sw,sh,-w/2,-h/2,w,h)
  ctx.restore()
}
function button(action,key,x,y,w,min=44) {
  const h=w*stickers[key][3]/stickers[key][2]
  put(key,x,y,w*(hover===action?1.054:1))
  regions.push({action,x,y,w:Math.max(w,min),h:Math.max(h,min)})
}
function hit(x,y){
  let nearest='',dist=Infinity
  for(let j=regions.length-1;j>=0;j--){
    const r=regions[j],dx=x-r.x,dy=y-r.y
    if(Math.abs(dx)>r.w/2 || Math.abs(dy)>r.h/2)continue
    if(!r.action.startsWith('tile'))return r.action
    if(dx*dx+dy*dy<dist){nearest=r.action;dist=dx*dx+dy*dy}
  }
  return nearest
}
function lotMarker(x,y,size,occupied,built){
  // The camera foreshortens the tile vertically. Fit even the occupied corner at overview zoom.
  const height=1.28*size*slope
  if(occupied)return [x+size*.35,y-height*.16,height*.58]
  return built?[x,y,height*.94]:[x+size*.26,y,height*.78]
}
function paintMap() {
  const size=base*zoom
  const destination=travel?.end
  const targets=game&&tileAim()?PhoGame.targets(game,aim?.kind||game.phase):null
  for(let i=0;i<stops.length;i++){
    const [x,y]=tilePoint(i)
    if(x < -size || y < -size || x>W+size || y>H+size)continue
    const active=targets?targets.includes(i):building ? PhoRules.canBuild(game,i) :
      destination===i || selected===i || hover==='tile'+i || game?.phase==='manage'&&i===player
    if(active)put('focus',x,y,size*1.21)
    const [u,v]=stops[i].pos
    const current=travel ? Math.hypot(token().position.x-u,token().position.z-v)<.83 : i===player
    const occupied=current||game?.pos.some((p,k)=>p===i&&k!==game.current&&!game.out[k])
    const board=travel?.before||game
    const owner=board?.owner[i]??-1
    if(owner>=0){
      const built=board.house[i]
      if(!occupied)put((built?'estate':'claim')+owner,x,y,size*1.28,.045)
      const [px,py,w]=lotMarker(x,y,size,occupied,built)
      if(!built&&!occupied)put(stops[i].icon,x-size*.24,y,size*.68)
      if(!TownFx.hides(i))put((built?'house':'plot')+owner,px,py,w)
    }else if(!occupied)put(i===13?'flower':stops[i].icon,x,y,size*(active?.975:.852))
    if(current&&!travel&&!active)put('here',x,y-size*.206,size*1.46)
    if(board?.trap.includes(i))put('tagbanana',x,y+size*.23,Math.max(24,size*.83))
    if(size>36 && !occupied) put('no'+i,x-size*.439,y-size*.332,Math.max(14,size*.32))
    regions.push({action:'tile'+i,x,y,w:size*1.54,h:size*1.54*slope})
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
      put('base'+i,px,py+width*.16,width*.86)
      const [,top]=project(x,figure.position.y+figure.scale.y*1.95,z)
      const fontSize=clamp(size*.26,10.5,14)
      const maxW=clamp(size*2.15,66,118)
      const active=i===game.current
      const {w,h,text}=Book.measureTag(i,fontSize,maxW,active)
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
function drawFunds(x,y,step){
  const scores=game.phase==='end'?PhoRules.ranking(game):null
  for(let i=0;i<game.count;i++)drawFund(i,x+i*step,y,step,scores)
}
function drawFund(i,cx,y,step,scores){
  const over=!!scores
  const amount=String(over?scores.find(row=>row.i===i).total:(travel?.before||game).bank[i])
  const k=step/112
  if(room?.names){
    put((!over&&game.current===i?'active':'wallet')+i,cx,y,step)
    Book.avatar(i,cx-32*k,y,30*k)
    Book.nick(i,cx+15*k,y-9*k,16*k,66*k)
    Book.label(amount,cx+21*k,y+10*k,17*k,38*k,'white')
    if(game.hero[i]>=0)regions.push({action:'inspect'+i,x:cx,y,w:step,h:walletHeight(step)})
    if(game.out[i]||!room.connected[i])put(game.out[i]?'suspended':'offline',cx,y+19*k,78*k)
    return
  }
  put((!over&&game.current===i?'turn':'funds')+i,cx,y,step)
  if(game.hero[i]>=0){
    put('face'+game.hero[i],cx-46*k,y-14*k,29*k)
    regions.push({action:'inspect'+i,x:cx,y,w:step,h:walletHeight(step)})
  }
  if(game.out[i]||room&&!room.connected[i])put(game.out[i]?'suspended':'offline',cx,y+21*k,82*k)
  for(let j=0;j<amount.length;j++)
    put('digit'+amount[j],cx+(28+14*(j-(amount.length-1)/2))*k,y,17*k)
}
function tableHud(left,right,top,bottom,s){
  const width=right-left,mid=(right+left)/2
  if(game){
    const {offset,cell,y}=walletLayout()
    drawFunds(left+offset+cell/2,top+y,cell)
  }
  if(travel){
    const locked=travel,{a,b}=locked
    const y=bottom-38*s
    if(locked.mode==='P')put('die'+a,mid-36*s,y,65*s)
    else{
      ctx.globalAlpha=locked.mode==='B'?.4:1
      put('red'+a,mid-60*s,y,66*s)
      ctx.globalAlpha=locked.mode==='R'?.4:1
      put('blue'+b,mid+3*s,y,66*s)
      ctx.globalAlpha=1
    }
    put('go'+locked.steps,mid+83*s,y,86*s)
    return
  }
  if(game){
    if(game.phase==='hoa'||game.phase==='pick')return
    if(me!==game.current){
      if(TownFx.caption(mid,bottom-35*s))return
      if(room?.names)Book.turnTag(game.current,mid,bottom-35*s,16*s,Math.min(width-16,210*s))
      else put('your'+game.current,mid,bottom-35*s,114*s)
      if(game.notice){
        const kind=game.notice.kind,id=PhoGame.powers.indexOf(kind)
        const label=kind==='shield'?'blocked':id>=0?'power'+id:'tag'+kind
        put(label,mid,bottom-79*s,stickers[label][2]*s/2)
      }
      return
    }
    if(aim||['swap','fly'].includes(game.phase)){targetHud(mid,bottom,s,width);return}
  }
  if(picking){
    const dx=Math.min(144*s,width/3)
    if(!game){
      if(seats>1)put('your'+first,mid,bottom-160*s,100*s)
      const slot=Math.min(111*s,width/4)
      for(let n=1;n<=4;n++)
        button('seat'+n,(seats===n?'seat':'idle')+n,mid+(n-2.5)*slot,bottom-112*s,slot)
    }else{
      const step=Math.min(114*s,width/4),y=bottom-104*s
      if(room?.names)Book.turnTag(game.current,mid-1.5*step,y,16.5*s,step*.96)
      else put('your'+game.current,mid-1.5*step,y,step)
      put('round'+PhoGame.round(game),mid-.5*step,y,step)
      const disabled=game.spent||game.plain[me]
      button('skill',!disabled&&PhoGame.unlocked(game,me)?'useSkill':'locked',mid+.5*step,y,step)
      button('hand','status',mid+1.5*step,y,step)
      stripNumber(game.hand[me].length,mid+1.92*step,y-16*s,16*s)
      const note=game.notice
      if(!TownFx.caption(mid,y-42*s)&&note){
        const idx=PhoGame.powers.indexOf(note.kind)
        const label=note.kind==='shield'?'blocked':idx>=0?'power'+idx:'tag'+note.kind
        put(label,mid,y-42*s,stickers[label][2]*s/2)
      }
      if(game.plain[me]){button('plain','plain',mid,bottom-40*s,207*s);return}
    }
    if(!game&&seats>1){button('draft','draft',mid,bottom-46*s,220*s);return}
    for(let i=0;i<3;i++)button('go'+i,'pick'+i,mid+(i-1)*dx,bottom-43*s,dx)
    return
  }
  if(!game)return
  const cy=bottom-34*s
  if(building){
    put('site',mid,cy-53*s,238*s)
    button('cancel','cancel',mid,cy,118*s)
    return
  }
  const slots=[]
  if(PhoRules.canBuy(game))slots.push(['buy','buy'+game.last.price])
  if(game.owner.some((_,x)=>PhoRules.canBuild(game,x)))slots.push(['build','build'])
  slots.push(['done','done'])
  const dx=Math.min(127*s,width/slots.length)
  slots.forEach(([action,key],i)=>button(action,key,mid+(i-(slots.length-1)/2)*dx,cy,dx))
  if(TownFx.caption(mid,cy-52*s))return
  const move=game.last,tags=['your'+game.current]
  if(move.stolen)tags.push('take'+move.stolen)
  if(move.bonus)tags.push('gain1')
  if(move.lap)tags.push('start'+move.lap)
  if(move.rent!==undefined)tags.push('fee'+move.rent)
  if(move.end===30)tags.push('loss')
  if(move.end===42)tags.push('luck')
  if(move.event)tags.push(move.event>0?'plusGold':'minusGold')
  if(move.stopped)tags.push('tagbanana')
  if(game.notice?.kind==='shield')tags.push('blocked')
  if(move.end===7)tags.push('shielded')
  if(move.end===54)tags.push('immune')
  if(move.drew)tags.push('newCard')
  const gap=Math.min(135*s,width/tags.length)
  tags.forEach((key,i)=>put(key,mid+(i-(tags.length-1)/2)*gap,cy-52*s,Math.min(gap,stickers[key][2]*s/2)))
}
function paintHud(now) {
  const s=scale, top=safe[0]+7, bottom=H-safe[2]-7
  const left=safe[3]+9, right=W-safe[1]-9, middle=(left+right)/2
  const small=right-left<555, radius=hudRadius(), step=radius+3
  const row=top+radius*.52
  const hasMenu=!game&&!travel&&location.protocol!=='file:'
  const logoWidth=Math.min((portrait?202:177)*s,right-left-(hasMenu?3*step+82:4*step),portrait?W:W*.137)
  if(!game&&logoWidth>48)put('logo',left+logoWidth/2,top+logoWidth*.196,logoWidth)
  button('home','home',right-radius*.5,row,radius)
  button('quality',levels[quality],right-radius*.5-step,row,radius)
  if(hasMenu){
    button('entryMenu','openMenu',right-2*step-39,row,76)
    Book.helpButton(right-2*step-82-radius*.5,row,radius)
  }else if(!game&&!travel){
    Book.helpButton(right-radius*.5-step*2,row,radius)
  }
  if(game&&!travel){
    button('book','manual',right-radius*.5-step*2,row,radius)
    Book.helpButton(right-radius*.5-step*3,row,radius)
  }
  if(messageUntil>now) put('mode'+quality,right-1.5*step,row+radius,142*s)
  const x=right-radius/2
  const gap=small?8:5
  const strip=bottom-79*s-gap
  const controls=H>400 || !small
  if(portrait && !picking && !game && !rolling && !travel && H>394) {
    const cy=bottom-109*s
    button('plus','plus',middle+step,cy,radius)
    button('center','aim',middle,cy,radius)
    button('minus','minus',middle-step,cy,radius)
  } else if(!portrait && controls && H>380 && !picking && !rolling && !travel) {
    button('plus','plus',x,strip-step*2.5,radius)
    button('center','aim',x,strip-step*1.5,radius)
    button('minus','minus',x,strip-step*.5,radius)
  } else if(zoom>1.01) button('center','aim',x,(row+bottom)*.5,radius)
  const by=bottom-37*s
  if(game||picking||rolling||travel){
    tableHud(left,right,top,bottom,s)
    return
  }
  if(!travel)button('roll','roll',right-83*s,by,166*s)
  if(selected!==null){
    const w=Math.min(s*320,right-left-69*s)
    const side=portrait||small||right-left<584*s
    const cy=side ? (portrait?top+114*s:bottom-113*s) : by
    const cx=side?middle:left+w*.5+27*s
    regions.push({action:'card',x:cx,y:cy,w,h:w*.268})
    button('back','back',cx-w/2-14*s,cy,43*s)
    button('next','next',cx+w/2+14*s,cy,43*s)
    put('stop'+selected,cx,cy,w)
    button('close','close',cx+w*.45,cy-w*.094,32*s,30)
  } else if(!travel) {
    const width=Math.min(195*s,right-left-171*s)
    button('guide','explore',left+width*.5,by+3*s,width)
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
    localGame=PhoGame.start(seats,Date.now(),first);localView()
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
  if(Book.handle(action)||Entry.input(action))return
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
    resize()
    messageUntil=performance.now()+1500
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
function formation(i,tile,moverTile){
  let rank=0,count=0
  for(let k=0;k<game.count;k++){
    if(game.out[k]||game.hero[k]<0||(k===game.current?moverTile:game.pos[k])!==tile)continue
    if(k===i)rank=count
    count++
  }
  return groups[count][rank]||groups[1][0]
}
function moveToken(now){
  let pos=stops[player].pos,height=0,lean=0,pitch=0,yaw=0,stretch=1
  if(travel){
    const t=reduced.matches ? travel.steps : Math.min(travel.steps,(now-travel.start)/232)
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
    if(n===travel.steps){
      player=travel.end
      travel=null
      if(game){
        Show.arrive(now)
        TownFx.land(game,now)
        if(game.hoa)Sound.play('bowl')
        else if(game.history?.at(-1)?.delta.some(Boolean))Sound.play('coin')
        guide.textContent='P'+(game.current+1)+' đến '+stops[player].name+'. Còn '+game.bank[game.current]+' vàng.'
      }else locate(player,false)
      setCamera()
    }
  }
  const pawn=models.pawn
  pawn.visible=!game
  for(let id=0;id<4;id++)models['hero'+id].visible=false
  if(!game){
    pawn.position.set(pos[0],.289+height,pos[1])
    pawn.rotation.set(0,angle+.28,-height*.24,'YXZ')
    return
  }
  const t=travel?Math.max(0,(now-travel.start)/232):0
  const moverTile=!travel?player:t<.5?player:t>travel.steps-.5?travel.end:-1
  for(let i=0;i<game.count;i++){
    const id=game.hero[i]
    if(id<0||game.out[i])continue
    const hero=models['hero'+id],moving=i===game.current&&travel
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
}
function tick(now) {
  requestAnimationFrame(tick)
  if(document.hidden||!ready)return
  if(room&&game&&lastSecond!==Math.ceil((closeAt-now)/1000)){
    lastSecond=Math.ceil((closeAt-now)/1000);dirty=true
  }
  if(problem&&problem<=now){problem=0;dirty=true}
  const fx=TownFx.live(now)
  const active=!!(travel||rolling||focus||Show.live(now)||fx)
  if(wasActive&&!active)dirty=true
  wasActive=active
  const {fps,idle}=detail[quality]
  const inset=game?.hoa||game?.phase==='end'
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
  models.train.position.set(3.084+.91*Math.sin(t*.51),.194,5.283)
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
    if((game?.hoa||game?.phase==='end')&&!travel){
      if(dirty||active){
        ctx.clearRect(0,0,W,H)
        if(game.phase==='end'){Show.celebrate(now);Book.paint()}
        else Show.hoa(now)
      }
      dirty=false;frames++;return
    }
    // The HUD can animate independently over the last composited WebGL frame.
    if(dirty||!fx||travel||focus||idle&&now-lastBoard>=1000/idle){
      renderer.render(scene,camera)
      lastBoard=now
    }
  }
  if(dirty || active) {
    ctx.clearRect(0,0,W,H)
    regions=[]
    if(gallery<0){
      paintMap()
      if(!Entry.visible&&(!room||game))paintHud(now)
      TownFx.paint(now)
    }
    overlay(now)
    Entry.paint()
    if(!Entry.visible&&portrait&&touchScreen.matches&&!Book.open&&gallery<0&&!menu&&!aim&&!building&&!travel&&
       (!picking||game)&&selected===null&&zoom===1&&!focus&&game?.phase!=='pick'){
      const width=Math.min(332,W-safe[1]-safe[3]-24)
      const y=safe[0]+(game?132:97)
      const limit=room&&!game?H/2-190*Math.min((W-16)/442,(H-14)/396,1.26):tilePoint(54)[1]-base
      if(y+width*.11<limit)put('landscapeHint',(W+safe[3]-safe[1])/2,y,width)
    }
    Book.paint()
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
    gesture={x,y,panX,panY,heading,action:hit(x,y)}
  }else{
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
  if(Entry.visible || Book.open || travel || rolling)return
  if(pointers.size===2){
    const next=span()
    focus=null
    setZoom(zoom*next[0]/Math.max(1,gesture.span[0]),next[1],next[2])
    gesture.span=next
  }else if(!gesture.span && (!gesture.action||gesture.action.startsWith('tile'))&&
      Math.hypot(x-gesture.x,y-gesture.y)>6){
    gesture.moved=true
    focus=null
    panX=gesture.panX+x-gesture.x;panY=gesture.panY+y-gesture.y
    setCamera()
    dirty=true
  }
}
hud.onpointerup=e=>{
  if(!pointers.delete(e.pointerId))return
  if(!gesture.moved && !pointers.size)activate(gesture.action)
  hover='';dirty=true
}
hud.onpointercancel=e=>{pointers.delete(e.pointerId);if(gesture)gesture.moved=true}
hud.onpointerleave=()=>{hover='';dirty=true}
hud.onwheel=e=>{
  e.preventDefault()
  if(Entry.visible || Book.open || !ready || rolling || travel || gallery>=0)return
  focus=null
  setZoom(zoom*Math.exp(-.0016*e.deltaY),e.clientX,e.clientY)
}
document.onkeydown=e=>{
  const action=Entry.key(e.key)||{ArrowLeft:'back',ArrowRight:'next','+':'plus','=':'plus','-':'minus',Home:'center',
    ' ':'roll',Escape:'close','?':'help',h:'help',H:'help',1:'go0',2:'go1',3:'go2'}[e.key]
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

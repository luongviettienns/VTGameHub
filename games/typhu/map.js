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
const TAU = 2*Math.PI, clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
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
let renderer, ready=false, W,H,safe,scale,base,angle,zoom=1,panX=0,panY=0,portrait
let rotate, focus, travel, rolling, selected=null, hover='', player=0, messageUntil=0
let game=null, seats=1, first=0, picking=false, building=false
let wasActive=false,lastBoard=0
let regions=[], frames=0, previous=0, idleTime=0, dirty=true
const front=.057
let slope, rise, overviewAngle
function resize() {
  W=innerWidth;H=innerHeight
  const style=getComputedStyle(document.querySelector('#safe'))
  safe=['Top','Right','Bottom','Left'].map(key=>parseFloat(style['padding'+key])||0)
  const tall=W<H
  const pitch=tall?1.016:.835
  slope=Math.sin(pitch);rise=Math.cos(pitch)
  if(portrait!==tall){
    portrait=tall
    angle=overviewAngle=(tall?-TAU/4:0)+front
    zoom=1;panX=panY=0;rotate=focus=null;selected=null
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
  const lower=scale*(picking?(!game&&seats>1?187:149):game?114:travel||rolling?80:portrait?154:Math.cos(angle)<-.7 && spaceW<885?76:22)
  const upper=game?(spaceW<473?93:61*scale):portrait?90*scale:31*scale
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
  water.position.y=-.77;water.rotation.x=-TAU/4;scene.add(water)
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
    const occupied=travel ? Math.hypot(token().position.x-u,token().position.z-v)<.83 : i===player
    if(!occupied)put(i===13?'flower':stops[i].icon,x,y,size*(active?.975:.852))
    else if(!travel && !active)put('here',x,y-size*.206,size*1.46)
    if(game){
      const board=travel?.before||game
      if(board.trap.includes(i))put('tagbanana',x,y+size*.23,Math.max(24,size*.83))
      const owner=board.owner[i]
      if(owner>=0&&!TownFx.hides(i))put((board.house[i]?'house':'plot')+owner,x+size*.398,y-size*.23,Math.max(12,size*.62))
      const others=[]
      game.pos.forEach((p,k)=>{if(k!==game.current&&!game.out[k]&&p===i)others.push(k)})
      const pin=Math.max(9,size*.49)
      others.forEach((k,j)=>put('seatPin'+k,x+(j-(others.length-1)/2)*pin*.89,y+size*.29,pin))
    }
    if(size>36 && !occupied) put('no'+i,x-size*.439,y-size*.332,Math.max(14,size*.32))
    regions.push({action:'tile'+i,x,y,w:size*1.54,h:size*1.54*slope})
  }
  for(const [i,,sx,sy,sz,w] of signs) {
    const [x,y]=project(sx,sy,sz)
    regions.push({action:'tile'+i,x,y,w:size*w*Math.abs(Math.cos(angle)),h:size*.83})
  }
  for(const p of landmarks) {
    const [x,y]=project(p.x,p.top*.48,p.z)
    regions.push({action:'tile'+p.stop,x,y,w:size*3.2,h:size*2.23})
    if(hover==='tile'+p.stop && !rotate && selected===null && !picking && !rolling && !game && !travel){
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
  put((!over&&game.current===i?'turn':'funds')+i,cx,y,step)
  if(game.hero[i]>=0){
    put('face'+game.hero[i],cx-46*k,y-14*k,29*k)
    regions.push({action:'inspect'+i,x:cx,y,w:step,h:Math.max(40,step*.47)})
  }
  if(game.out[i]||room&&!room.connected[i])put(game.out[i]?'suspended':'offline',cx,y+21*k,82*k)
  for(let j=0;j<amount.length;j++)
    put('digit'+amount[j],cx+(28+14*(j-(amount.length-1)/2))*k,y,17*k)
}
function tableHud(now,left,right,top,bottom,s,step){
  const width=right-left,mid=(right+left)/2
  const compact=width<455
  if(game){
    const narrow=compact||room&&width<736
    const offset=room&&!narrow?151:0
    const cell=Math.min(106*s,(width-offset-(narrow?0:3*step))/game.count)
    const y=top+(narrow?step+16:step*.55)
    drawFunds(left+offset+cell/2,y,cell)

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
      put('your'+game.current,mid,bottom-35*s,114*s)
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
      put('your'+game.current,mid-1.5*step,y,step)
      put('round'+PhoGame.round(game),mid-.5*step,y,step)
      const disabled=game.spent||game.plain[me]
      button('skill',!disabled&&PhoGame.unlocked(game,me)?'useSkill':'locked',mid+.5*step,y,step)
      button('hand','status',mid+1.5*step,y,step)
      stripNumber(game.hand[me].length,mid+1.92*step,y-16*s,16*s)
      const note=game.notice
      if(note){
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
  const small=right-left<555, radius=Math.max(41,51*s), step=radius+3
  const row=top+radius*.52
  const logoWidth=Math.min((portrait?202:177)*s,right-left-3*step,portrait?W:W*.137)
  if(!game)put('logo',left+logoWidth/2,top+logoWidth*.196,logoWidth)
  button('home','home',right-radius*.5,row,radius)
  button('quality',levels[quality],right-radius*.5-step,row,radius)
  button('spin','spin',right-radius*.5-step*2,row,radius)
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
    tableHud(now,left,right,top,bottom,s,step)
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
    if(portrait && H>W*2.09) put('guide',middle,by-142*s,242*s)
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
  const from=[panX,panY,zoom,angle]
  if(place)angle=front+TAU*Math.round((angle-front)/TAU)
  panX=panY=0;zoom=1
  setCamera()
  const size=place?clamp(Math.min(W/7.6,H/6.8),39,105):Math.max(48,from[2]*base)
  const target=Math.max(1,size/base)
  const [u,v]=project(cx,place ? .58 : .29,cz)
  const tx=(W*.5-u)*target
  const ty=(H*.5-v)*target+(portrait?10:-18)*scale
  focus={start:performance.now(),from,to:[tx,ty,target,angle]}
  ;[panX,panY,zoom,angle]=from
  setCamera()
}
function overview(){
  focus=null
  angle=overviewAngle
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
  if(action==='spin' && !rotate){
    rotate={start:performance.now(),from:angle}
    overviewAngle=angle+TAU/4
    panX=panY=0;zoom=1;focus=null;selected=null
    return
  }
  if(rotate)return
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
function moveToken(now){
  let pos=stops[player].pos,height=0
  if(travel){
    const t=reduced.matches ? travel.steps : Math.min(travel.steps,(now-travel.start)/232)
    const n=Math.floor(t), a=t-n, f=a*a*(3-2*a)
    const dir=travel.dir||1
    const begin=stops[(64+player+dir*n)%64].pos,end=stops[(64+player+dir*(n+1))%64].pos
    height=.49*Math.sin(Math.PI*a)
    pos=begin.map((v,j)=>v+(end[j]-v)*f)
    if(n===travel.steps){
      player=travel.end
      travel=null
      if(game){
        Show.arrive(now)
        TownFx.land(game,now)
        guide.textContent='P'+(game.current+1)+' đến '+stops[player].name+'. Còn '+game.bank[game.current]+' vàng.'
      }else locate(player,false)
      setCamera()
    }
  }
  const piece=token()
  models.pawn.visible=piece===models.pawn
  for(let i=0;i<4;i++){
    const hero=models['hero'+i]
    hero.visible=hero===piece
    if(hero.visible)hero.scale.setScalar(.77)
  }
  piece.position.set(pos[0],.289+height,pos[1])
  piece.rotation.y=angle+(models.pawn.visible?.28:.045)
  piece.rotation.z=-height*.24-(game?.reverse && travel ? .26 : 0)
}
function tick(now) {
  requestAnimationFrame(tick)
  if(document.hidden||!ready)return
  if(room&&game&&lastSecond!==Math.ceil((closeAt-now)/1000)){
    lastSecond=Math.ceil((closeAt-now)/1000);dirty=true
  }
  if(problem&&problem<=now){problem=0;dirty=true}
  const fx=TownFx.live(now)
  const active=!!(travel||rolling||rotate||focus||Show.live(now)||fx)
  if(wasActive&&!active)dirty=true
  wasActive=active
  const {fps,idle}=detail[quality]
  const inset=game?.hoa||game?.phase==='end'
  const rate=gallery>=0?0:active?fps:reduced.matches||inset?0:idle
  if(messageUntil && now>=messageUntil){dirty=true;messageUntil=0}
  if(!dirty && (!rate||now-previous<1000/rate-.5))return
  if(rate && !dirty && now-previous<2000/rate) previous+=1000/rate
  else previous=now
  if(rotate||focus) {
    const animation=rotate||focus
    const u=reduced.matches?1:clamp((now-animation.start)/420,0,1)
    const f=u*u*(3-2*u)
    if(rotate) angle=rotate.from+f*TAU/4
    else [panX,panY,zoom,angle]=focus.from.map((v,i)=>v+(focus.to[i]-v)*f)
    if(u===1)rotate=focus=null
    setCamera()
  }
  if(rolling && (now-rolling.start>=1140||reduced.matches)){
    travel={...rolling,start:now}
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
        if(game.phase==='end')Show.celebrate(now)
        else Show.hoa(now)
      }
      dirty=false;frames++;return
    }
    // The HUD can animate independently over the last composited WebGL frame.
    if(dirty||!fx||travel||rotate||focus||idle&&now-lastBoard>=1000/idle){
      renderer.render(scene,camera)
      lastBoard=now
    }
  }
  if(dirty || active) {
    ctx.clearRect(0,0,W,H)
    regions=[]
    if(gallery<0){
      paintMap()
      if(!room||game)paintHud(now)
      TownFx.paint(now)
    }
    overlay(now)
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
  if(rotate || travel || rolling)return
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
  if(!ready || rotate || rolling || travel || gallery>=0)return
  focus=null
  setZoom(zoom*Math.exp(-.0016*e.deltaY),e.clientX,e.clientY)
}
document.onkeydown=e=>{
  const action={ArrowLeft:'back',ArrowRight:'next','+':'plus','=':'plus','-':'minus',Home:'center',
    ' ':'roll',r:'spin',R:'spin',Escape:'close',1:'go0',2:'go1',3:'go2'}[e.key]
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

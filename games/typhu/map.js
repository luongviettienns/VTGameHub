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
let stageMat = null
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
let focus, travel, rolling, selected=null, hover='', downAction='', player=0, messageUntil=0, messageAt=0
let game=null, seats=1, first=0, matchRounds=PhoRules.defaultRounds, picking=false, building=false
let wasActive=false,lastBoard=0
const worldUniforms={
  uTime:{value:0},uQuality:{value:quality},uDusk:{value:0},uTrainX:{value:3.084},
  uTurnPos:{value:new T.Vector3(0,-99,0)},uTurnCol:{value:new T.Vector3(1,.92,.62)},uTurnOn:{value:0},
}
const seatGlow=[[1,.78,.68],[.72,.90,1],[.74,1,.80],[.92,.78,1]]
function targetDusk(){
  if(!game||game.phase==='pick')return 0
  const p=clamp((PhoGame.round(game)-1)/Math.max(1,PhoRules.rounds(game)-1),0,1)
  const u=clamp((p-.25)/.75,0,1)
  return u*u*(3-2*u)
}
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
  const walletBottom=Math.max(step,y+height/2)
  const row1Left=stacked?gutter:gutter+game.count*cell+8
  const row1Right=width-4*step-8
  const row1Gap=row1Right-row1Left
  const inline=row1Gap>=148
  const pillH=Math.round(clamp((inline?30:28)*scale,inline?25:25,34))
  const pillW=inline?Math.min(286*scale,row1Gap):Math.min(296*scale,width)
  const pillX=inline?(row1Left+row1Right)/2:width/2
  const pillY=inline?step*.52:walletBottom+pillH/2+4
  const bottom=7+(inline?walletBottom:walletBottom+pillH+6)
  return {offset:stacked?0:gutter,cell,y,bottom,pill:{inline,x:pillX,y:pillY,w:pillW,h:pillH}}
}
function setCamera() {
  const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
  const width=26.98*a+17.68*b, depth=17.68*a+26.98*b
  const spaceW=W-safe[1]-safe[3],spaceH=H-safe[0]-safe[2]
  const lower=scale*(picking?(!game&&seats>1?224:149):game?114:travel||rolling?80:portrait?154:22)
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
let signMat=null
const signs=[
  [30,'street',9.419,1.481,1.994,2.865,.26],
  [54,'flagSign',-7.75,1.668,-3.776,2.514,0],
  [19,'cafe',3.1,1.045,4.199,2.121,.32],
  [7,'drinkSign',-6.2,.384,6.277,2.491,.36],
  [42,'lake',1.55,.427,-2.494,1.55,.42],
  [62,'breadSign',-10.427,.55,1.962,1.183,.1],
  [48,'prisonSign',-2.30,.44,1.16,1.62,.35],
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
  signMat=material
  scene.add(new T.Mesh(geometry,material))
}
async function loadTown(){
  const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(townBytes) :
    Uint8Array.from(atob(townBytes),s=>s.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const buffer=await new Response(stream).arrayBuffer()
  const data=new DataView(buffer)
  const srgbFn=`vec3 toSrgb(vec3 c){
    vec3 lo=c*12.92;
    vec3 hi=1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-0.055;
    return mix(lo,hi,step(vec3(0.0031308),c));
  }`
  const townMat=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:worldUniforms,
    vertexShader:`attribute vec3 nightColor;
      varying vec3 vCol,vNight,vW;
      void main(){
        vCol=color;
        vNight=nightColor;
        vec4 wp=modelMatrix*vec4(position,1.);
        vW=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader:`varying vec3 vCol,vNight,vW;
      uniform float uTime,uQuality,uDusk,uTrainX,uTurnOn;
      uniform vec3 uTurnPos,uTurnCol;
      ${srgbFn}
      void main(){
        vec3 dayC=vCol;
        if(uQuality>.5){
          dayC*=1.022;
        }
        if(uQuality>1.5){
          // Gentle drifting cloud shadow bands + warm top-left sunlight gradient
          float cw=sin(vW.x*.22+vW.z*.16-uTime*.22)*cos(vW.x*.11-vW.z*.24+uTime*.15);
          float cloud=smoothstep(.24,.88,cw);
          dayC*=mix(1.,0.915,cloud);
          float sunGrad=clamp(.52-vW.x*.018-vW.z*.014,0.,1.);
          dayC*=mix(vec3(.97,.98,1.02),vec3(1.06,1.03,.97),sunGrad);
        }
        vec3 c=dayC;
        if(uDusk>.002){
          vec3 nC=vNight;
          float warm=max(0.,nC.r-nC.b*1.12);
          nC*=1.+.045*sin(uTime*3.4+vW.x*2.7+vW.z*3.1)*smoothstep(.14,.55,warm);
          vec2 dLk=vW.xz-vec2(1.55,-4.67);
          if(vW.y>.08&&vW.y<.145&&dot(dLk,dLk)<3.8){
            float rip=.5+.5*sin(vW.z*28.-uTime*3.3+sin(vW.x*9.+uTime)*1.2);
            nC+=vec3(.28,.17,.04)*exp(-abs(length(dLk)-.92)*2.2)*(.5+.5*rip);
          }
          if(vW.y<.36){
            vec2 dTr=(vW.xz-vec2(uTrainX,5.283))*vec2(.65,1.45);
            nC+=vec3(.24,.14,.04)*exp(-dot(dTr,dTr)*1.5);
          }
          c=mix(dayC,nC,uDusk);
        }
        if(uTurnOn>.01){
          vec2 dTurn=vW.xz-uTurnPos.xz;
          float pool=exp(-dot(dTurn,dTurn)*1.55)*smoothstep(.95,.05,abs(vW.y-uTurnPos.y));
          float pulse=.92+.08*sin(uTime*3.8);
          c+=uTurnCol*pool*mix(.14,.46,uDusk)*uTurnOn*pulse;
        }
        gl_FragColor=vec4(toSrgb(c),1.);
      }`
  })
  const heroMat=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:worldUniforms,
    vertexShader:`varying vec3 vCol,vN,vW,vWN;
      void main(){
        vCol=color;
        vec4 wp=modelMatrix*vec4(position,1.);
        vW=wp.xyz;
        vec3 wn=mat3(modelMatrix)*normal;
        vWN=dot(wn,wn)>1e-8?normalize(wn):vec3(0.,1.,0.);
        vec3 n=normalMatrix*normal;
        vN=dot(n,n)>1e-8?normalize(n):vec3(0.,0.,1.);
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader:`varying vec3 vCol,vN,vW,vWN;
      uniform float uQuality,uDusk,uTurnOn;
      uniform vec3 uTurnPos,uTurnCol;
      ${srgbFn}
      vec3 nearBld(vec3 lp,float rad,vec3 lc,vec3 p,vec3 wn){
        vec3 d=lp-p;
        float dist=length(d);
        if(dist>=rad)return vec3(0.);
        float ndl=max(0.,dot(wn,d/max(dist,.001))*.62+.38);
        float u=dist/rad;
        float att=(1.-u*u)*(1.-u*u)/(1.+.11*dist*dist);
        return lc*(att*ndl);
      }
      void main(){
        vec3 dayH=vCol;
        float nz=dot(vN,vN)>1e-8?abs(normalize(vN).z):1.;
        float rim=pow(max(0.,1.-nz),2.35);
        if(uQuality>1.5){
          // Crisp golden-warm Fresnel rim-light so 3D Blender heroes pop off the board
          dayH+=vec3(.34,.28,.16)*rim;
        }
        vec3 c=dayH;
        vec3 wn=normalize(vWN);
        if(uDusk>.002){
          vec3 nLight=vec3(.38,.44,.68)+.13*max(0.,wn.y)*vec3(.34,.44,.74);
          nLight+=nearBld(vec3(-2.30,1.00,-.15),4.8,vec3(1.15,.68,.22),vW,wn);
          nLight+=nearBld(vec3(3.10,1.30,4.35),4.6,vec3(1.10,.62,.20),vW,wn);
          nLight+=nearBld(vec3(1.55,1.05,-4.65),4.6,vec3(1.05,.68,.24),vW,wn);
          nLight+=nearBld(vec3(-7.75,1.20,-4.05),4.6,vec3(1.00,.76,.40),vW,wn);
          nLight+=nearBld(vec3(-10.43,1.15,1.65),4.7,vec3(1.18,.70,.24),vW,wn);
          nLight+=nearBld(vec3(9.15,1.15,-.35),4.7,vec3(.96,.78,.46),vW,wn);
          nLight+=nearBld(vec3(-6.80,.95,3.80),4.5,vec3(.92,.60,.22),vW,wn);
          vec3 nightH=vCol*nLight;
          if(uQuality>.5){
            float warmGain=clamp((nLight.r-.40)*1.8,0.,1.);
            nightH+=mix(vec3(.14,.20,.38),vec3(.68,.42,.16),warmGain)*rim*(uQuality>1.5?1.:.65);
          }
          c=mix(dayH,nightH,uDusk);
        }
        if(uTurnOn>.01){
          float nearMe=1.-smoothstep(.32,.78,length(vW.xz-uTurnPos.xz));
          if(nearMe>.01){
            float topKey=max(0.,wn.y*.78+.22);
            float crownRim=rim*max(0.,wn.y+.38);
            c+=(vCol*uTurnCol*(.18+.36*uDusk)*topKey+uTurnCol*(.12+.24*uDusk)*crownRim)*nearMe*uTurnOn;
          }
        }
        gl_FragColor=vec4(toSrgb(c),1.);
      }`
  })
  // Daytime-only hero material for isolated 3D stages (RPS, Victory podium, 3D portrait viewer)
  stageMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const linear=Float32Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r)
  let offset=0
  for(const [name,count,len] of townMeshes){
    const g=new T.BufferGeometry()
    const isHero=name.startsWith('hero')
    const pos=new Float32Array(count*3), cols=new Float32Array(count*3)
    for(let j=0;j<3;j++)for(let i=0;i<count;i++) {
      pos[i*3+j]=data.getInt16(offset,true)/1000;offset+=2
    }
    for(let j=0;j<3;j++)for(let i=0;i<count;i++)cols[i*3+j]=linear[data.getUint8(offset++)]
    if(!isHero){
      const nightCols=new Float32Array(count*3)
      for(let j=0;j<3;j++)for(let i=0;i<count;i++)nightCols[i*3+j]=linear[data.getUint8(offset++)]
      g.setAttribute('nightColor',new T.BufferAttribute(nightCols,3))
    }
    let index=0
    const elements=count>65535 ? new Uint32Array(len) : new Uint16Array(len)
    for(let i=0;i<len;i++) {
      index+=data.getInt32(offset,true);offset+=4
      elements[i]=index
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('color',new T.BufferAttribute(cols,3))
    g.setIndex(new T.BufferAttribute(elements,1))
    if(isHero)g.computeVertexNormals()
    models[name]=new T.Mesh(g,isHero?heroMat:townMat)
    models[name].visible=!isHero
    scene.add(models[name])
  }
  for(let id=0;id<PhoGame.powers.length;id++){
    if(models['hero'+id]||!models.pawn)continue
    models['hero'+id]=new T.Mesh(models.pawn.geometry.clone(),heroMat)
    models['hero'+id].visible=false
    scene.add(models['hero'+id])
  }
  const water=new T.Mesh(new T.PlaneGeometry(180,180),new T.ShaderMaterial({
    uniforms:worldUniforms,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    uniform float uTime,uQuality,uDusk;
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
      float t=uQuality>.5?uTime:0.;
      float wave=d+0.048*sin(p.y*7.+p.x*3.+t*2.0)+0.032*cos(p.x*6.-p.y*4.-t*1.65);
      vec3 deep=mix(vec3(.065,.525,.824),vec3(.016,.075,.21),uDusk);
      vec3 shoal=mix(vec3(.29,.866,.866),vec3(.048,.19,.33),uDusk);
      vec3 col=mix(shoal,deep,smoothstep(.18,6.,wave));
      col+=.032*sin(wave*8.-t*2.5)*(1.-smoothstep(.1,2.2,d));
      float foamShift=uQuality>.5?.025*sin(t*2.1+p.x*.9):.0;
      float foamScale=mix(1.,.55,uDusk);
      col+=.34*foamScale*(1.-smoothstep(.02,.064,abs(wave-.2+foamShift)));
      col+=.13*foamScale*(1.-smoothstep(.04,.105,abs(wave-.45-foamShift*.7)));
      if(uDusk>.002){
        float shoreGlow=(1.-smoothstep(.1,2.8,d))*(.92+.08*sin(t*1.8+p.x*1.2));
        col+=vec3(.22,.13,.03)*shoreGlow*uDusk;
      }
      if(uQuality>1.5){
        // High tier: coastal caustic web + delicate horizontal sunlit wave-crest shimmers
        float c1=sin(p.x*2.4+t*1.3)*cos(p.y*2.6-t*1.1);
        float c2=sin((p.x-p.y)*1.9-t*1.5)*cos((p.x+p.y)*1.7+t*.95);
        float caustics=smoothstep(.45,.96,abs(c1+c2)*.55)*(1.-smoothstep(.35,3.2,d));
        col+=vec3(.13,.24,.22)*caustics;
        float w1=sin(p.y*5.6+sin(p.x*1.3+t*.8)*1.4-t*2.1);
        float w2=cos(p.x*.95+p.y*3.8+t*1.7);
        float patchMask=smoothstep(.12,.82,sin(p.x*.31-p.y*.24+t*.35)*cos(p.x*.19+p.y*.28-t*.25));
        float glint=pow(max(0.,w1*w2),11.)*patchMask*smoothstep(.5,1.8,d);
        col+=mix(vec3(.96,.99,1.),vec3(1.,.78,.38),uDusk)*glint*1.35;
      }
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
  const pressed=downAction===action
  const sc=pressed?.955:hover===action?1.045:1
  const by=y+(pressed?1.5:0)
  put(key,x,by,w*sc)
  if(quality>=2&&!reduced.matches&&['roll','done','createRoom','startGame'].includes(action)){
    const p=((performance.now()%3600)/3600)
    if(p<.22){
      const bw=w*sc*.88,bh=h*sc*.76
      ctx.save()
      ctx.beginPath();ctx.roundRect(x-bw/2,by-bh/2,bw,bh,bh*.42);ctx.clip()
      const sx=x-bw*.75+(p/.22)*(bw*1.5)
      ctx.translate(sx,by);ctx.rotate(.36)
      const g=ctx.createLinearGradient(-16,0,16,0)
      g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.32)');g.addColorStop(1,'rgba(255,255,255,0)')
      ctx.fillStyle=g;ctx.fillRect(-16,-bh,32,bh*2)
      ctx.restore()
    }
  }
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
function drawLv2Badge(cx,cy,w){
  const r=Math.max(5.5,w*.21),bx=cx+w*.24,by=cy-w*.22
  ctx.save()
  ctx.fillStyle='#ffdf4a'
  ctx.beginPath();ctx.arc(bx,by,r,0,Math.PI*2);ctx.fill()
  ctx.lineWidth=Math.max(1.2,r*.18);ctx.strokeStyle='#48284a';ctx.stroke()
  Book.label('2',bx,by+.4,r*1.25,r*1.8,'#48284a')
  ctx.restore()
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
function drawFunds(x,y,step,now){
  const scores=game.phase==='end'?PhoRules.ranking(game):null
  for(let i=0;i<game.count;i++)drawFund(i,x+i*step,y,step,scores,now)
}
function drawFund(i,cx,y,step,scores,now=performance.now()){
  const over=!!scores
  const active=!over&&game.current===i
  const amount=String(over?scores.find(row=>row.i===i).total:(travel?.before||game).bank[i])
  const bump=TownFx.walletScale(i,now)
  const k=step/112
  const wh=walletHeight(step)
  ctx.save()
  if(bump!==1){ctx.translate(cx,y);ctx.scale(bump,bump);ctx.translate(-cx,-y)}
  // Breathing golden turn aura on Medium+ quality
  if(active&&quality>=1&&!reduced.matches){
    const pulse=.5+.5*Math.sin(now*.0052)
    ctx.save()
    ctx.strokeStyle='rgba(255,223,94,'+(.32+.36*pulse).toFixed(3)+')'
    ctx.lineWidth=(3.2+2.2*pulse)*k
    ctx.beginPath();ctx.roundRect(cx-step*.465,y-wh*.44,step*.93,wh*.88,wh*.44);ctx.stroke()
    ctx.restore()
  }
  if(room?.names){
    put((active?'active':'wallet')+i,cx,y,step)
    Book.avatar(i,cx-32*k,y,30*k)
    Book.nick(i,cx+15*k,y-9*k,16*k,66*k)
    Book.label(amount,cx+21*k,y+10*k,17*k,38*k,'white')
    if(game.hero[i]>=0)regions.push({action:'inspect'+i,x:cx,y,w:step,h:wh})
    if(game.out[i]||!room.connected[i])put(game.out[i]?'suspended':'offline',cx,y+19*k,78*k)
  }else{
    put((active?'turn':'funds')+i,cx,y,step)
    if(game.hero[i]>=0){
      HeroArt.face(game.hero[i],cx-46*k,y-14*k,29*k)
      regions.push({action:'inspect'+i,x:cx,y,w:step,h:wh})
    }
    if(game.out[i]||room&&!room.connected[i])put(game.out[i]?'suspended':'offline',cx,y+21*k,82*k)
    for(let j=0;j<amount.length;j++)
      put('digit'+amount[j],cx+(28+14*(j-(amount.length-1)/2))*k,y,17*k)
  }
  // High-tier sleek diagonal glass sheen glint across the active wallet
  if(active&&quality>=2&&!reduced.matches){
    const p=((now%3200)/3200)
    if(p<.24){
      ctx.save()
      ctx.beginPath();ctx.roundRect(cx-step*.45,y-wh*.41,step*.9,wh*.82,wh*.41);ctx.clip()
      const sx=cx-step*.65+(p/.24)*(step*1.3)
      ctx.translate(sx,y);ctx.rotate(.36)
      const g=ctx.createLinearGradient(-12*k,0,12*k,0)
      g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.36)');g.addColorStop(1,'rgba(255,255,255,0)')
      ctx.fillStyle=g;ctx.fillRect(-12*k,-wh,24*k,wh*2)
      ctx.restore()
    }
  }
  ctx.restore()
}
function tableHud(left,right,top,bottom,s,now){
  const width=right-left,mid=(right+left)/2
  if(game){
    const {offset,cell,y,pill}=walletLayout()
    drawFunds(left+offset+cell/2,top+y,cell,now)
    MatchHud.paintPill(left,top,pill,now)
  }
  if(travel){
    const locked=travel,{a,b}=locked
    const y=bottom-38*s
    if(locked.mode==='P'||locked.mode==='E')put('die'+a,mid-36*s,y,65*s)
    else{
      ctx.globalAlpha=locked.mode==='B'?.4:1
      put('red'+a,mid-60*s,y,66*s)
      ctx.globalAlpha=locked.mode==='R'?.4:1
      put('blue'+b,mid+3*s,y,66*s)
      ctx.globalAlpha=1
    }
    if(locked.steps>0)put('go'+locked.steps,mid+83*s,y,86*s)
    return
  }
  if(game){
    if(game.phase==='hoa'||game.phase==='rps'||game.phase==='pick')return
    if(me!==game.current){
      if(TownFx.caption(mid,bottom-35*s))return
      if(room?.names)Book.turnTag(game.current,mid,bottom-35*s,16*s,Math.min(width-16,210*s))
      else put('your'+game.current,mid,bottom-35*s,114*s)
      if(game.notice){
        const kind=game.notice.kind,id=PhoGame.powers.indexOf(kind)
        if(id>=0)HeroArt.powerTag(id,mid,bottom-79*s,s)
        else if(kind!=='bail'){const label=kind==='shield'?'blocked':'tag'+kind;put(label,mid,bottom-79*s,stickers[label][2]*s/2)}
      }
      return
    }
    if(aim||['swap','fly'].includes(game.phase)){targetHud(mid,bottom,s,width);return}
  }
  if(picking){
    const dx=Math.min(144*s,width/3)
    if(!game){
      const seatY=seats>1?bottom-150*s:bottom-112*s
      if(seats>1)put('your'+first,mid,bottom-196*s,100*s)
      const slot=Math.min(111*s,width/4)
      for(let n=1;n<=4;n++)
        button('seat'+n,(seats===n?'seat':'idle')+n,mid+(n-2.5)*slot,seatY,slot)
      if(seats>1)paintRoundPicker(mid,bottom-98*s,Math.min(s,(width-8)/348),matchRounds,true)
    }else{
      if(game.jail?.[me]>0){
        const cost=PhoGame.bailCost(game,me),canBail=game.bank[me]>=cost
        const jy=bottom-100*s,by=bottom-42*s,bw=Math.min(168*s,width*.46),ew=Math.min(176*s,width*.46),sep=Math.min(96*s,width*.25)
        if(room?.names)Book.turnTag(game.current,mid-sep,jy,15.5*s,bw)
        else put('your'+game.current,mid-sep,jy,Math.min(104*s,bw))
        put('jailed',mid+sep*.32,jy,Math.min(width*.54,156*s))
        if(canBail)button('bail',cost===0?'bailFree':'bail',mid-sep,by,bw)
        else{ctx.save();ctx.globalAlpha=.45;put('bail',mid-sep,by,bw);ctx.restore()}
        button('escape','escape',mid+sep,by,ew)
        return
      }
      const step=Math.min(126*s,width/3),btnW=Math.min(114*s,step),y=bottom-104*s
      if(room?.names)Book.turnTag(game.current,mid-step,y,16.5*s,step*.96)
      else put('your'+game.current,mid-step,y,btnW)
      const disabled=game.spent||game.plain[me]
      button('skill',!disabled&&PhoGame.unlocked(game,me)?'useSkill':'locked',mid,y,btnW)
      button('hand','status',mid+step,y,btnW)
      stripNumber(game.hand[me].length,mid+step+btnW*.42,y-16*s,16*s)
      if(TownFx.hasNewCard(me)&&game.hand[me].length){
        const glow=reduced.matches?.8:.58+.42*Math.sin(idleTime*5.6)
        const bx=mid+step,bh=btnW*(112/244)
        ctx.save()
        ctx.strokeStyle='rgba(255,228,110,'+(glow*.92).toFixed(3)+')'
        ctx.lineWidth=Math.max(2,2.6*s)
        ctx.beginPath();ctx.roundRect(bx-btnW*.49,y-bh*.49,btnW*.98,bh*.98,bh*.48);ctx.stroke()
        const nw=34*s,nh=15*s,nx=bx-btnW*.34,ny=y-bh*.48
        ctx.fillStyle='#dc2626'
        ctx.beginPath();ctx.roundRect(nx-nw/2,ny-nh/2,nw,nh,nh/2);ctx.fill()
        ctx.lineWidth=1.1;ctx.strokeStyle='#fff7cc';ctx.stroke()
        Book.label('MỚI',nx,ny+.4,9.5*s,nw-6,'white')
        ctx.restore()
      }
      const note=game.notice
      if(!TownFx.caption(mid,y-42*s)&&note){
        const idx=PhoGame.powers.indexOf(note.kind)
        if(idx>=0)HeroArt.powerTag(idx,mid,y-42*s,s)
        else if(note.kind!=='bail'){const label=note.kind==='shield'?'blocked':'tag'+note.kind;put(label,mid,y-42*s,stickers[label][2]*s/2)}
      }
      if(game.plain[me]){button('plain','plain',mid,bottom-40*s,207*s);return}
    }
    if(!game&&seats>1){button('draft','draft',mid,bottom-44*s,220*s);return}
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
  if(PhoRules.canBuy(game)){
    const bp=PhoRules.buyPrice(game)
    slots.push(['buy',bp>0?'buy'+bp:'buy0'])
  }
  if(game.owner.some((_,x)=>PhoRules.canBuild(game,x)))slots.push(['build','build'])
  slots.push(['done','done'])
  const dx=Math.min(127*s,width/slots.length)
  slots.forEach(([action,key],i)=>{
    const bx=mid+(i-(slots.length-1)/2)*dx
    if(key==='buy0'){
      const bh=dx*(112/244)
      Book.glass(bx-dx*.47,cy-bh*.47,dx*.94,bh*.94,bh*.45,{top:'#4ade80',bot:'#168049',sheen:.26,lw:1.6,rim:'rgba(12,24,42,.58)',inRim:'#dcfce7'})
      Book.label('Mua · 0',bx,cy+.5,17*s,dx*.82,'white')
      regions.push({action:'buy',x:bx,y:cy,w:Math.max(dx,44),h:Math.max(bh,44)})
    }else button(action,key,bx,cy,dx)
  })
  if(TownFx.caption(mid,cy-52*s))return
  const move=game.last,tags=['your'+game.current]
  if(move.stolen)tags.push('take'+move.stolen)
  if(move.bonus)tags.push('gain'+move.bonus)
  if(move.lap)tags.push('start'+move.lap)
  if(move.rent!==undefined)tags.push('fee'+move.rent)
  if(move.end===30)tags.push('loss')
  if(move.end===42)tags.push('luck')
  if(move.event)tags.push(move.event>0?'plusGold':'minusGold')
  if(move.stopped)tags.push('tagbanana')
  if(game.notice?.kind==='shield')tags.push('blocked')
  if(move.end===7)tags.push('shielded')
  if(move.end===54)tags.push('immune')
  if(move.policeDuty)tags.push('policeDuty')
  if(move.jailed)tags.push('jailed')
  if(move.escaped)tags.push('escaped')
  if(move.jailedTurn)tags.push('stayJail')
  if(move.drew)tags.push('newCard')
  const gap=Math.min(135*s,width/tags.length)
  tags.forEach((key,i)=>{if(stickers[key])put(key,mid+(i-(tags.length-1)/2)*gap,cy-52*s,Math.min(gap,stickers[key][2]*s/2))})
}
function paintQualityToast(x,y,s,now){
  const tiers=[
    ['Đồ họa Thấp','30 FPS · Siêu nhẹ, tiết kiệm pin'],
    ['Đồ họa Vừa','60 FPS · Biển động & HUD mượt'],
    ['Đồ họa Cao','60 FPS · Biển lấp lánh, mây & ánh sáng'],
  ]
  const [head,sub]=tiers[quality]||tiers[1]
  const t=now-messageAt,rem=messageUntil-now
  const a=reduced.matches?1:Math.min(1,t/140,rem/260)
  const w=Math.min(W-safe[1]-safe[3]-16,Math.max(204,236*s)),h=48*s
  const cx=clamp(x,safe[3]+w/2+8,W-safe[1]-w/2-8),cy=y+h/2+4
  ctx.save()
  ctx.globalAlpha=Math.max(0,a)
  Book.glass(cx-w/2,cy-h/2,w,h,14*s,{shadow:'rgba(6,16,32,.42)',dy:3,top:'rgba(16,52,86,.92)',bot:'rgba(9,28,52,.95)',lw:1.4})
  // 3 lit tier bars on left
  for(let i=0;i<3;i++){
    const bx=cx-w/2+(12+i*7)*s,bh=(8+i*5)*s
    ctx.fillStyle=i<=quality?'#ffdf5e':'rgba(255,255,255,.22)'
    ctx.beginPath();ctx.roundRect(bx,cy+8*s-bh,4.6*s,bh,2*s);ctx.fill()
  }
  ctx.textAlign='left';ctx.textBaseline='middle'
  ctx.font='bold '+(13.5*s)+'px Arial, sans-serif';ctx.fillStyle='#ffffff'
  ctx.fillText(head,cx-w/2+38*s,cy-7*s,w-46*s)
  ctx.font='600 '+(11*s)+'px Arial, sans-serif';ctx.fillStyle='#bfe8ff'
  ctx.fillText(sub,cx-w/2+38*s,cy+9.5*s,w-46*s)
  ctx.restore()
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
  if(messageUntil>now) paintQualityToast(right-1.5*step,row+radius*.55,s,now)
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
    tableHud(left,right,top,bottom,s,now)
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
    localGame=PhoGame.start(seats,Date.now(),first,Math.random,matchRounds);localView()
  }else if(action==='roundsDec'){
    matchRounds=Math.max(PhoRules.roundRange[0],matchRounds-1)
  }else if(action==='roundsInc'){
    matchRounds=Math.min(PhoRules.roundRange[1],matchRounds+1)
  }else if(/^rounds(\d+)$/.test(action)){
    const n=Number(action.slice(6))
    if(PhoRules.validRounds(n))matchRounds=n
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
        TownFx.land(game,now,done)
        if(game.hoa)Sound.play('bowl')
        else if(game.rps)Sound.play('clash')
        else if(game.history?.at(-1)?.delta.some(Boolean))Sound.play('coin')
        guide.textContent='P'+(game.current+1)+' đến '+stops[player].name+'. Còn '+game.bank[game.current]+' vàng.'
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
  if(problem&&problem<=now){problem=0;dirty=true}
  const fx=TownFx.live(now),toast=TownFx.toastLive(now),cut=TownFx.cutinLive(now),hfx=TownFx.hudFxLive(now)
  const uiAnim=Entry.animating(now)||Book.animating(now)||MatchHud.animating(now)||!!(menu&&quality&&!reduced.matches&&now-menuAt<210)
  const pulseTile=!reduced.matches&&!travel&&!rolling&&!Book.open&&!MatchHud.open&&!menu&&(building||!!(game&&tileAim()))
  const duskAnim=!reduced.matches&&Math.abs(targetDusk()-worldUniforms.uDusk.value)>.002
  const active=!!(travel||rolling||focus||Show.live(now)||fx||toast||cut||hfx||uiAnim||pulseTile||duskAnim)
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
        else if(game.rps)Show.rps(now)
        else Show.hoa(now)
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
    if(!Entry.visible&&portrait&&touchScreen.matches&&!Book.open&&!MatchHud.open&&gallery<0&&!menu&&!aim&&!building&&!travel&&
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
  downAction=''
  if(!gesture.moved && !pointers.size)activate(gesture.action)
  hover='';dirty=true
}
hud.onpointercancel=e=>{pointers.delete(e.pointerId);downAction='';if(gesture)gesture.moved=true;dirty=true}
hud.onpointerleave=()=>{hover='';downAction='';dirty=true}
hud.onwheel=e=>{
  e.preventDefault()
  if(Entry.visible || Book.open || MatchHud.open || !ready || rolling || travel || gallery>=0)return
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

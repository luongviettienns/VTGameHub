// Native mesh source. Y is up, +Z is the storefront side. One unit is a tile's short walking stride.
const fs = require('node:fs')
global.window = {}
require('../../games/ember/three-bundle.min.js')
const T = window.EMBER_THREE
const { stops,corners,step } = require('../../games/typhu/board.js')
const pi = Math.PI, sin = Math.sin, cos = Math.cos
let seed = 317
const rand = () => (seed = 16807 * seed % 2147483647) / 2147483647
const pick = a => a[Math.floor(rand()*a.length)]
const assets = {}, lights = []
let part, matrix = new T.Matrix4(), currentEm = 0
function start(name) {
  part = assets[name] = {v:[], n:[], rgb:[], em:[], i:[]}
}
function glow(level, fn) {
  const prev = currentEm
  currentEm = level
  fn()
  currentEm = prev
}
function emit(x, y, z, r, g, b, rad, str) {
  if (part !== assets.city) return
  const p = new T.Vector3(x, y, z).applyMatrix4(matrix)
  lights.push([+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), r, g, b, rad, str])
}
function emitSpot(x, y, z, dx, dy, dz, cosOut, cosIn, r, g, b, rad, str) {
  if (part !== assets.city) return
  const p = new T.Vector3(x, y, z).applyMatrix4(matrix)
  const d = new T.Vector3(dx, dy, dz).applyMatrix3(new T.Matrix3().getNormalMatrix(matrix)).normalize()
  lights.push([
    +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3),
    r, g, b, rad, str,
    +d.x.toFixed(4), +d.y.toFixed(4), +d.z.toFixed(4), cosOut, cosIn
  ])
}
function at(x,y,z,angle,fn,scale=1) {
  const old=matrix
  matrix=old.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z)).scale(new T.Vector3(scale,scale,scale))
  fn()
  matrix=old
}
const cache = new Map()
function geometry(key,fn) {
  if (!cache.has(key)) cache.set(key,fn())
  return cache.get(key)
}
function add(g,color,x,y,z,w,h,d,rot) {
  const m=matrix.clone().multiply(new T.Matrix4().makeTranslation(x,y,z))
  if(rot) m.multiply(rot.isQuaternion ? new T.Matrix4().makeRotationFromQuaternion(rot) :
    new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  m.scale(new T.Vector3(w,h,d))
  const norm=new T.Matrix3().getNormalMatrix(m), a=new T.Vector3()
  const offset=part.v.length/3
  for(let i=0;i<g.attributes.position.count;i++){
    a.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m)
    part.v.push(a.x,a.y,a.z)
    a.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(norm)
    part.n.push(a.x,a.y,a.z)
    part.rgb.push(color>>16,color>>8&255,color&255)
    part.em.push(currentEm)
  }
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++) part.i.push(offset+(g.index?g.index.getX(i):i))
}
function box(c,x,y,z,w,h,d,rot=null,step=0){
  const dims = [w,h,d].map(s=>step?Math.ceil(s/step):1)
  add(geometry('box'+dims,()=>new T.BoxGeometry(1,1,1,...dims)),c,x,y,z,w,h,d,rot)
}
function ball(c,x,y,z,w,h=w,d=w,seg=7,rot=null) {
  add(geometry('b'+seg,()=>new T.SphereGeometry(1,seg,Math.max(4,Math.floor(seg*.65)))),c,x,y,z,w,h,d,rot)
}
function trunk(c,x,y,z,r,h,top=r,n=8,rot=null) {
  add(geometry('c'+[top/r,n],()=>new T.CylinderGeometry(top/r,1,1,n)),c,x,y,z,r,h,r,rot)
}
function rod(c,a,b,r,top=r,n=6) {
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
  const mid=a.map((x,i)=>(x+b[i])/2)
  trunk(c,...mid,r,dir.length(),top,n,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
}
function rim(c,x,y,z,r,t,rot=[pi/2,0,0],n=20) {
  add(geometry('r'+[r,t,n],()=>new T.TorusGeometry(r,t,5,n)),c,x,y,z,1,1,1,rot)
}
// Rounded cross-sections for sculpted cheeks, jaw line and forehead.
function loft(c,rings){
  const positions=[],faces=[],n=32
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.71)
  rings.forEach(([y,w,d,z],j)=>{
    for(let i=0;i<n;i++){
      const a=2*pi*i/n,p=j*n+i,q=j*n+(i+1)%n
      positions.push(w*curve(sin(a)),y,z+d*curve(cos(a)))
      if(j)faces.push(p-n,q-n,p,p,q-n,q)
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setIndex(faces);g.computeVertexNormals()
  add(g,c,0,0,0,1,1,1)
  g.dispose()
}
function shape(c,points,y,h,r=0,n=1) {
  const path=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const g=new T.ExtrudeGeometry(path,{depth:h,bevelEnabled:r>0,bevelSegments:n,bevelSize:r,bevelThickness:r})
  add(g,c,0,y,0,1,1,1,[-pi/2,0,0])
}
function slab(c,x,y,z,w,h,d,r,b=.02) {
  const path=new T.Shape()
  const a=w/2,l=d/2
  path.moveTo(-a+r,-l)
  path.lineTo(a-r,-l);path.quadraticCurveTo(a,-l,a,-l+r)
  path.lineTo(a,l-r);path.quadraticCurveTo(a,l,a-r,l)
  path.lineTo(-a+r,l);path.quadraticCurveTo(-a,l,-a,l-r)
  path.lineTo(-a,-l+r);path.quadraticCurveTo(-a,-l,-a+r,-l)
  const key='slab'+[w,h,d,r,b]
  add(geometry(key,()=>new T.ExtrudeGeometry(path,{depth:h-b*2,bevelEnabled:!!b,bevelSegments:1,
    bevelSize:b,bevelThickness:b,curveSegments:3})),c,x,y-h/2+b,z,1,1,1,[-pi/2,0,0])
}
function flag(x,z,h=1.7,s=.57) {
  trunk(0xece8cb,x,h/2,z,.018,h)
  ball(gold,x,h+.01,z,.037)
  const y=h-s*.34
  box(red,x+s*.5,y,z,s,s*.64,.025)
  const pts=Array.from({length:10},(_,i)=>{
    const a=i*pi/5, r=s*(i%2?.078:.193)
    return new T.Vector2(sin(a)*r,cos(a)*r)
  })
  const g=new T.ExtrudeGeometry(new T.Shape(pts),{depth:.004,bevelEnabled:false})
  for (const dz of [-.019,.015]) add(g,0xffe321,x+s*.5,y,z+dz,1,1,1)
}
const cream=0xfff1c8, milk=0xfffbea, red=0xf33232, roof=0xed5633, gold=0xffb321, blue=0x246fbc,
  glass=0x267394, mint=0x60d8c2, wood=0x985138, brown=0x633939, navy=0x253454,
  grass=0x9bda50, green=0x3eb452, pink=0xfe6793, jade=0x138550, walk=0xffdaa1, shadow=0xb47138
function tree(x,z,s=1,flavor=0) {
  const palette=[[0x24a961,0x5fcb4b,0x9adb46],[0x058573,0x13ad74,0x50cb69],
    [0xed4470,0xff7590,0xffa3af],[0x8db630,0xbadf34,0xc9e842]][flavor]
  at(x,0,z,rand()*6,()=>{
    trunk(wood,0,.26,0,.07,.52,.044)
    for(const a of [-1,1]) rod(wood,[0,.24,0],[a*.17,.54,0],.037,.02)
    for(const a of [-1,1]) ball(palette[a>0?1:0],a*.17,.56,0,.245,.245,.24,9)
    ball(palette[1],0,.62,.13,.28,.29,.22)
    ball(palette[2],0,.79,-.02,.29,.32,.28,10)
    for(let j=0;j<3;j++) ball(flavor===2?0xffdab3:0xd4ef67,
      .129-j*.109,.848+.085*(j%2),.206,.04,.046,.04,5)
  },s)
}
function hedge(x,z,w,d,c=green,h=.15) {
  slab(c,x,h/2,z,w,h,d,Math.min(w,d)*.28,.018)
}
function grassTuft(x,z,sz=.08){
  for(let i=-1;i<=1;i++) ball(i===0?0x5aaa28:0xb8e938,x+i*sz*.45,sz*.58,z,sz*.34,sz,sz*.29,5,[0,0,-i*.8])
}
function lamp(x,z,h=.6){
  trunk(0x1a654f,x,h/2,z,.028,h)
  trunk(0x1a654f,x,.09,z,.055,.18,.04)
  glow(250,()=>ball(0xfff6c2,x,h+.06,z,.09,.105,.09))
  trunk(0x24694b,x,h+.163,z,.102,.085,.01)
  emit(x,h+.01,z,1.0,.78,.40,2.35,1.05)
}
function tile(p,i) {
  const [x,z]=p.pos, c=p.color
  slab(0xc16c36,x,.066,z,1.445,.17,1.445,.16,.025)
  slab(c,x,.16,z,1.445,.165,1.445,.16,.033)
  slab(i===0?0xffc632:0xfff4cf,x,.244,z,1.35,.082,1.35,.13,.018)
}
start('city')
// Offset the continuous route towards the sea, including its four inward turns.
function shore(margin) {
  const points=[]
  corners.forEach(([x,z],i)=>{
    const [a,b]=corners.at(i-1),[u,v]=corners[(i+1)%corners.length]
    const dx=Math.sign(x-a), dz=Math.sign(z-b), ex=Math.sign(u-x), ez=Math.sign(v-z)
    const X=x*step-(dz+ez)*margin, Z=z*step+(dx+ex)*margin
    const r=dx*ez-dz*ex<0?.68:.38
    for(let j=0;j<=5;j++){
      const t=j*pi/10
      points.push([X+r*(ex*(1-cos(t))-dx*(1-sin(t))), Z+r*(ez*(1-cos(t))-dz*(1-sin(t)))])
    }
  })
  return points
}
shape(0x128ca3,shore(1.114),-.85,.34,.061)
shape(0xf59847,shore(1.072),-.527,.21,.042)
shape(0xffda7d,shore(1.034),-.332,.124,.034)
shape(0x72ba41,shore(.987),-.215,.128,.033)
shape(grass,shore(.962),-.093,.066,.018)
box(grass,0,-.039,0,23.3,.078,4.72,null,.226)
for (const [x,z] of [[-5,-3],[1,-3],[-4,3],[2,3]])
  box(grass,x*step,-.039,z*step,4.7,.078,4.72,null,.174)
stops.forEach(tile)
// Ba Đình. Broad stepped plinth, colonnade, polished inscription beam and flag.
at(-7.75,0,-4.65,0,()=>{
  const stone=0xead6c6, cap=0xb78678
  box(walk,0,.009,.12,3.54,.035,2.58,null,.115)
  for(let i=0;i<3;i++) box(i%2?cap:stone,0,.079+i*.105,0,2.69-i*.2,.113,1.78-i*.16,null,.11)
  box(0x80484a,0,.79,-.08,1.87,.96,1,null,.095)
  box(0x482e36,0,.61,.43,.515,.57,.047)
  glow(250,()=>{ for(const x of [-.35,.35]) box(gold,x,.81,.47,.11,.17,.038) })
  for(const cx of [-.85,0,.85]) emit(cx,.72,.49,1.0,.82,.52,1.95,.78)
  for(const cx of [-.95,.95]) emit(cx,.26,1.18,1.0,.84,.58,2.2,.68)
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.295
    box(stone,x,.82,.591,.144,1.02,.17)
    for(const side of [-1,1]) box(stone,side*1.03,.82,.29-i*.12,.15,1.02,.073)
  }
  box(cap,0,1.286,0,2.31,.11,1.46)
  box(stone,0,1.445,0,2.35,.265,1.49)
  box(0xffe9dc,0,1.59,0,2.42,.08,1.56)
  box(cap,0,1.69,0,1.95,.125,1.15)
  for(let i=0;i<4;i++) box(stone,0,.034+.065*i,1.08-.08*i,.96,.076,.185)
  for(const x of [-1.54,1.54]) {
    hedge(x,.36,.30,1.51,jade,.14)
    for(let i=0;i<5;i++) ball(i%2?red:pink,x,.185,.91-i*.286,.102,.077,.086)
    tree(x,-.79,.84,1)
  }
  for(const x of [-.985,.985]) hedge(x,1.13,.73,.30,0x7bc83b,.055)
  flag(-1.725,.907,2.37,.58)
},1.154)
// Glazed office blocks, rooftop gardens and a tree-lined avenue.
function office(x,z,w,h,d,clad,panes) {
  at(x,0,z,0,()=>{
    slab(clad,0,h/2,0,w,h,d,.083,.018)
    let fl=0
    for(let i=.21;i<h-.12;i+=.215,fl++){
      const bw=(w-.10)/3, bd=(d-.11)/3
      for(let b=0;b<3;b++){
        const h1=Math.abs(Math.round(x*13+z*7)+fl*5+b*3)%9
        const em1=h1<4?180:h1<7?205:0
        glow(em1,()=>box(panes,(b-1)*bw,i,d/2+.018,bw-.022,.139,.028))
        for(const dir of [-1,1]){
          const h2=(h1+b+fl+(dir>0?2:5))%9
          const em2=h2<4?180:h2<7?205:0
          glow(em2,()=>box(panes,dir*(w/2+.014),i,(b-1)*bd,.04,.14,bd-.022))
        }
      }
    }
    for(let i=-1;i<=1;i++) box(clad,i*w*.313,h/2,d/2+.045,.034,h,.032)
    slab(milk,0,h,0,w+.04,.075,d+.04,.079,.014)
    box(0x8bacc1,0,h+.076,0,w*.59,.14,d*.58)
    box(cream,0,h+.145,0,w*.6,.036,d*.59)
    emit(0,.55,d/2+.35,.95,.86,.66,1.85,.62)
  })
}
at(5.147,0,0.658,0,()=>{
  at(0,0,.32,0,()=>{
    office(3.02,-2.13,.77,.987,.821,cream,0x59aab9)
    office(3.94,-2.04,.85,1.275,.856,0x98e8eb,0x267cb9)
    office(4.94,-2.16,.88,1.108,.859,0xffc36c,glass)
    office(5.69,-1.72,.62,.837,.81,0xff9c85,0x3572a9)
  })
  box(0xffed98,4.05,.23,-1.27,2.4,.44,.55,null,.18)
  glow(185,()=>box(0x447b94,4.05,.26,-.982,2.27,.29,.04))
  emit(4.05,.36,-.74,1.0,.82,.50,2.15,.88)
  box(0xff743e,4.05,.47,-1,2.41,.07,.11)
  for(const x of [2.61,5.61,5.98]) tree(x,-1.13,.81,0)
  for(const x of [3.38,5.23]) lamp(x,-.95)
},1)
function car(x,z,c) {
  slab(c,x,.165,z,.54,.154,.257,.06,.022)
  slab(c,x-.026,.279,z,.312,.104,.236,.034,.021)
  box(navy,x-.021,.265,z,.255,.089,.285)
  for(const t of [-1,1]){
    glow(250,()=>box(milk,x+.275,.166,z+t*.075,.034,.058,.062))
    glow(235,()=>box(0xff1818,x-.275,.166,z+t*.078,.030,.050,.058))
    for(const s of [-1,1]) trunk(navy,x+s*.165,.108,z+t*.128,.073,.042,.073,10,[pi/2,0,0])
  }
  emitSpot(x+.34,.22,z,.95,-.31,0,.72,.91,1.0,.82,.36,2.45,3.6)
  emit(x-.36,.17,z,1.0,.14,.10,1.00,.95)
}
// Traditional houses with awnings, wooden shutters, tiled roofs and silk lanterns
function house(x,z,w,h,c,r,shop=false){
  at(x,0,z,0,()=>{
    const d=.81
    box(c,0,h/2,0,w,h,d,null,.17)
    box(0xa65031,0,.263,.426,w*.78,.53,.047)
    for(const f of [-1,1]) {
      glow(182,()=>box(glass,f*w*.185,.24,.464,w*.28,.42,.034))
      if(h>1){
        box(milk,f*w*.22,.874,.421,w*.33,.43,.045)
        box(jade,f*w*.22,.87,.451,w*.259,.364,.032)
        glow(168,()=>box(mint,f*w*.22,.87,.47,.019,.363,.042))
      }
    }
    box(milk,0,.61,.49,w+.036,.066,.24)
    if(h>1) {
      for(let i=-2;i<=2;i++) box(brown,w*.21*i,.715,.605,.022,.18,.023)
      box(brown,0,.8,.603,w,.026,.033)
      for(let i=0;i<4;i++) ball(i%2?pink:green,-w*.4+.076*i,.72,.63,.075)
    }
    for(const f of [-1,1]){
      const rot=[f*.51,0,0]
      box(r,0,h+.127,f*.229,w+.09,.094,.58,rot)
      for(let i=-3;i<=3;i++) box(0xff9354,i*w*.148,h+.184,f*.231,.022,.026,.571,rot)
    }
    box(r,0,h+.288,0,w+.142,.093,.08)
    if(shop) for(let i=0;i<7;i++) {
      const col=i%2?milk:r
      box(col,w/7*(i-3),.518,.665,w/7+.002,.05,.35,[.37,0,0])
      ball(col,w/7*(i-3),.454,.823,w/13,.068,.034)
    }
    glow(230,()=>ball(red,w*.42,.956,.556,.067,.10,.067))
    trunk(gold,w*.42,.848,.556,.016,.068)
    emit(0,.34,.68,1.0,.72,.34,1.65,.68)
    emit(w*.42,.90,.66,1.0,.48,.20,1.10,.38)
  })
}
at(-7.847,0,1.021,0,()=>{
  for(let i=0;i<5;i++) house((i-2)*.828,-2.51,.806,[1.06,.75,1.26,1.1,.85][i],
    [0xffcc54,0xffa067,0xffebad,0xffcf41,0x8ce1da][i],i===3?0x287384:roof)
},1)
at(-1.152,0,2.943,0,()=>{
  for(let i=0;i<4;i++) house(3+i*.867,.398,.826,[1.14,.92,1.32,1.07][i],
    [0xffd04e,0xff9f57,0xffd35e,0x67d7c6][i],[red,0x248f82,red,0xf78e2d][i],true)
  box(walk,4.24,.015,1.64,3.92,.054,2.97,null,.135)
  function cafe(x,z,color) {
    trunk(wood,x,.166,z,.168,.057)
    trunk(brown,x,.304,z,.015,.544)
    trunk(color,x,.629,z,.294,.15,.045,10)
    glow(250,()=>ball(cream,x,.703,z,.038))
    emit(x,.60,z,1.0,.78,.40,1.45,.82)
    for (const s of [-1,1]) trunk(red,x+s*.255,.095,z,.083,.16,.094)
  }
  cafe(3.11,1.512,0xfb5b42);cafe(5.443,1.508,0xfdb323)
  box(0x947071,4.22,.052,2.34,3.85,.046,.594,null,.135)
  for(let j=0;j<22;j++) box(wood,2.41+j*.174,.089,2.34,.077,.055,.52)
  for(const z of [2.19,2.49])box(0xc4cbd0,4.23,.145,z,3.91,.062,.041)
  lamp(2.61,1.58);lamp(5.96,1.58)
  for (const x of [2.84,5.74])tree(x,2.944,.60,3)
  for(const x of [3.34,5.23]) hedge(x,2.915,.665,.18,jade,.11)
  flag(3.7,1.295,1.48,.34)
  for(let i=0;i<9;i++) {
    const x=2.5+i*.43,y=1.577+.269*((i-4)/4)**2
    glow(230,()=>ball(i%2?red:gold,x,y,1.215,.082,.109,.082))
    if(i%2===0) emit(x,y-.08,1.215,1.0,.62,.26,1.85,.72)
    if (i<8) rod(brown,[x,y+.1,1.215],[x+.43,1.677+.269*((i-3)/4)**2,1.215],.008)
  }
},1)
at(-2.079,0,2.891,0,()=>{
  // Xứ Thanh: yellow paddy terraces, kitchen garden, a thatched cottage and a giant iced drink
  for(let j=0;j<3;j++) {
    const x=-5.54+j*1.08
    box(j%2?0xbce146:0xffce37,x,.037,1.55,1.028,.092,2.83,null,.125)
    for(let k=0;k<8;k++)box(j%2?0x8dcf2d:0xffea50,x,.092,.355+k*.34,.998,.05,.175)
  }
  house(-5.31,.42,1.15,.669,cream,0xe6692e)
  for(const x of [-5.85,-5.26,-3.23,-2.86]){
    tree(x,1.17+rand()*.35,.72,1)
    for(const z of [1.87,2.26,2.66])grassTuft(x,z,.128)
  }
  for(let i=0;i<7;i++) {
    const x=-5.96+.177*i
    box(cream,x,.203,2.68,.095,.328,.068)
  }
  box(wood,-5.443,.237,2.676,1.36,.056,.069)
  at(-4.12,.083,1.703,0,()=>{
    trunk(0xf0eed4,0,.5,0,.404,1,.534,22)
    trunk(0x6bd82a,0,.625,0,.455,.729,.542,22)
    rim(cream,0,.991,0,.531,.054)
    trunk(0x259c42,0,1.01,0,.512,.027,.51,22)
    rod(pink,[.135,1.02,0],[.34,1.64,0],.048,.049,12)
    for(let i=0;i<4;i++)box(milk,-.264+.16*i,1.065,.15*sin(i*2),.136,.089,.155,[0,i,.1])
    for(const s of [-1,1]){
      rod(jade,[-.16,1.01,0],[s*.23-.13,1.383,0],.023)
      ball(s===1?0xa5df25:0x39ba4c,s*.195-.149,1.377,.024,.229,.187,.047,11,[0,0,s*.49])
      for(let k=-2;k<=2;k++)rod(jade,[s*.17-.14,1.282,.073],[s*.18-.14+k*.066,1.452-.017*k*k,.073],.006)
    }
    for(const s of [-1,1]){
      ball(navy,s*.168,.693,.491,.044,.064,.03)
      ball(milk,s*.166,.716,.516,.013)
      ball(pink,s*.269,.595,.435,.072,.038,.021)
      rod(navy,[0,.54,.498],[s*.066,.591,.504],.013)
    }
  },1.157)
},1)
at(1.55,0,-5.025,0,()=>{
  // Lake and islet
  const lake=Array.from({length:48},(_,i)=>{
    const a=i*pi/24
    return [2.29*cos(a)*(1+.066*sin(4*a)),.421+1.985*sin(a)*(1+.096*cos(5*a))]
  })
  shape(0xe6d995,lake,.023,.045,.043)
  shape(0x139fb3,lake,.071,.045)
  shape(0x25c5cf,lake.map(([x,z])=>[.924*x,z*.909+.021]),.117,.012)
  for(const r of [1.109,1.251]) rim(0x5de4dc,0,.128,.352,r,.012,[pi/2,0,0],42)
  for(let i=0;i<41;i++) {
    const x=rand()*4-2,z=rand()*3.56-1.38
    if(x*x/3.9+(z-.42)**2/2.89<1)box(0x95f4e9,x,.13,z,.055+rand()*.196,.009,.024)
  }
  for(let i=0;i<11;i++){
    const a=i*pi/9-.48,x=cos(a)*1.78,z=sin(a)*1.53+.41
    trunk(jade,x,.144,z,.107,.023,.116)
    if(i%2)for(let j=0;j<5;j++)ball(j===1?milk:pink,x+.049*cos(j*1.26),.194,z+.049*sin(j*1.26),.044,.066,.039,5)
  }
  at(0,.143,.352,0,()=>{
    trunk(0x99674f,0,.04,0,1.048,.136,1,21)
    trunk(0x8ed249,0,.119,0,1.014,.061,.989,21)
    const stone=0xffdfa8, tileRoof=0x446581
    for(let j=0;j<3;j++){
      const y=.147+j*.418,w=[1.331,1.12,.713][j],d=w*.697
      box(stone,0,y+.186,0,w,.368,d,null,.073)
      for(let o=0;o<4;o++)at(0,0,0,o*pi/2,()=>{
        const n=o%2?(j===2?1:3):(j===2?3:5), span=(o%2?d:w), z=(o%2?w:d)*.5
        for(let i=0;i<n;i++){
          const x=span*.91*((i+.5)/n-.5),r=Math.min(.084,span/n*.31)
          glow(185,()=>{
            box(0x473638,x,y+.142,z,r*2,.211,.023)
            trunk(0x473638,x,y+.241,z,r,.026,r,12,[pi/2,0,0])
          })
        }
        box(tileRoof,0,y+.317,z,span+.029,.032,.046)
      })
      box(0xffe8bf,0,y+.37,0,w+.095,.064,d+.1)
      box(tileRoof,0,y+.405,0,w+.135,.048,d+.115,null,.083)
      for(const dir of [-1,1]){
        const count=12-j*2
        for(let k=0;k<count;k++)box(0x739199,(w+.095)*((k+.5)/count-.5),y+.433,dir*(d*.5-.02),.017,.018,.144)
      }
      for(const s of [-1,1]) for(const t of [-1,1])
        rod(tileRoof,[w*.456*s,y+.407,d*.46*t],[(w*.5+.11)*s,y+.487,(d*.5+.081)*t],.054,.015)
    }
    trunk(tileRoof,0,1.483,0,.367,.178,.152,8)
    ball(gold,0,1.596,0,.073)
    for(const s of [-1,1]) ball(green,s*.658,.237,.426,.16,.167,.149)
    for(let j=0;j<9;j++){
      const a=.7+j*.224
      ball(j%2?0x69c42e:0xa4dc31,.845*cos(a),.159,.85*sin(a),.121,.099,.102)
      ball(j%3?pink:gold,.843*cos(a),.233,.856*sin(a),.053)
    }
  })
  for(const sx of [-.78,.78]) for(const sz of [-.22,.92]) emit(sx,.36,sz,1.0,.76,.36,2.15,.78)
  emit(1.35,.48,-.78,1.0,.48,.20,1.85,.72)
  // Red lacquer footbridge
  at(1.346,.14,-.782,-.607,()=>{
    for(let i=-7;i<=7;i++){
      const y=.184*(1-i*i/53)
      box(roof,.106*i,y,0,.111,.079,.439)
      if(i%2) for(const s of [-1,1])box(red,.106*i,y+.088,s*.192,.037,.239,.037)
      if(i!==7)for(const s of [-1,1])rod(red,[.106*i,y+.192,s*.192],[.106*(i+1),.376-.184*(i+1)**2/53,s*.192],.023)
    }
  })
  for(const x of [-1.555,1.554]) tree(x,2.551,.739,x<0?2:0)
  for (const s of [-1,1]){
    for (let k=0;k<6;k++){
      const x=s*(.89+k*.261)
      ball(0x4dc248,x,.116,2.966,.181,.168,.162)
      ball(k%2?0xff9c1f:0xff6180,x,.248,2.976,.073,.064,.071)
    }
    for(const k of [0,1,2,3]) grassTuft(s*(2.016+k*.16),1.589+k*.044)
  }
  for(const x of [-1.069,1.069]) lamp(x,2.764,.533)
  for(let i=0;i<10;i++)box(wood,-.447+.099*i,.117,2.61,.089,.069,.862)
  for(const x of [-.402,.402])trunk(shadow,x,.116,2.34,.066,.3)
},0.917)
// A boulevard stitched across the five districts, with tree-lined pavements and crossings.
slab(walk,0,.016,0,22.87,.041,2.11,.29,.009)
box(walk,0,.0185,0,22.25,.041,2.00,null,.20)
slab(0x566080,0,.042,.055,22.885,.035,1.245,.21,.012)
box(0x566080,0,.0445,.055,22.35,.035,1.16,null,.14)
for(const z of [-.48,.59]) box(milk,0,.065,z,22.51,.012,.03)
for(let i=-22;i<=22;i++)box(0xffe389,i*.504,.066,.055,.266,.01,.045)
for(const x of [-9.49,-4.374,.191,4.084,8.1]){
  for(let k=0;k<7;k++)box(milk,x,.079,-.397+k*.152,.448,.021,.075)
  for(const s of [-1,1])lamp(x+s*.361,s*.887)
}
for(const [x,z,k] of [[-10.482,.30,gold],[-6.773,-.206,blue],[-5.764,.33,red],[1.74,.327,0xff6277],
  [3.032,-.211,0x58d8b4],[6.997,.338,gold],[9.49,-.226,red],[10.86,.354,blue]]) at(x,.044,z,z<0?pi:0,()=>car(0,0,k),1.23)
for(const x of [-10.7,-8.668,-6.16,-4.948,.87,2.345,3.405,5.442,7.169,9.51,11.1]) {
  for(const s of [1,-1]) {
    if(s>0 && x>8)continue
    hedge(x,s*.912,.45,.22,jade,.148)
    for(let j=-1;j<=1;j++) ball(j%2?pink:gold,x+.12*j,.169,s*.917,.076,.068,.08)
  }
}
for(let j=0;j<26;j++){
  const x=-11.19+j*.89
  if(x<-9.518 || x>7.77 || (x>-.58&&x<3.57) ||(x>-7.89&&x<-4.11) || (x>-4.1&&x<-.4)) continue
  tree(x,1.57+rand()*.29,.776+rand()*.563,j%4)
  if(j%2)hedge(x+.425,1.75,.33,.43)
}
for(let j=0;j<11;j++) {
  const x=-4.433+j*1.041
  if((x>-.62&&x<3.66) || (x>-4.1&&x<-.4))continue
  tree(x,-1.64,.73+rand()*.62,(j+2)%4)
  hedge(x+.385,-1.833,.347,.73)
}
// Nhà tù Hỏa Lò: French-colonial ochre prison landmark in the central plaza with open barred yard for jailed pawns.
at(-2.30,0,-0.15,0,()=>{
  const ochre=0xe8b94d,trim=0xf6df9b,stone=0xd5c9b0,curb=0xa99272,tileR=0xc84d31,iron=0x27303d,dark=0x26222d
  // Stepped courtyard plinth (top surface at y = 0.20)
  slab(curb,0,.095,.02,2.84,.11,2.50,.11,.02)
  slab(stone,0,.168,.02,2.66,.068,2.32,.07,.012)
  box(stone,0,.1705,.02,2.54,.068,2.20,null,.14)
  for(let k=-1;k<=1;k++)box(0xbca98b,k*.64,.203,.12,.03,.008,1.58)
  for(const z of [-.22,.36])box(0xbca98b,0,.203,z,2.18,.008,.03)
  // Rear historic Hỏa Lò cellblock facade with barred arched windows and tiled roof
  box(0x9a5b3c,0,.27,-.86,2.56,.14,.56)
  box(ochre,0,.64,-.86,2.52,.64,.52,null,.16)
  box(trim,0,.97,-.86,2.60,.065,.58)
  for(const px of [-1.24,-.42,.42,1.24])box(trim,px,.62,-.59,.11,.66,.06)
  for(const wx of [-.84,0,.84]){
    glow(162,()=>{
      box(dark,wx,.66,-.59,.30,.34,.04)
      trunk(dark,wx,.82,-.59,.15,.04,.15,12,[pi/2,0,0])
    })
    emit(wx,.68,-.48,1.0,.64,.24,1.85,.62)
    for(const bx of [-.08,0,.08])rod(iron,[wx+bx,.50,-.565],[wx+bx,.93,-.565],.014)
    box(trim,wx,.49,-.57,.34,.04,.07)
  }
  for(const f of [-1,1])box(tileR,0,1.12,-.86+f*.16,2.68,.085,.42,[f*.46,0,0])
  box(0x9b3622,0,1.24,-.86,2.72,.075,.09)
  // Corner guard watchtower at back-left
  at(-1.12,0,-.94,0,()=>{
    box(0x9a5b3c,0,.32,0,.56,.26,.56)
    box(ochre,0,.90,0,.50,.92,.50,null,.18)
    box(trim,0,1.34,0,.58,.08,.58)
    glow(162,()=>{
      box(dark,0,1.19,.245,.30,.20,.04)
      box(dark,.245,1.19,0,.04,.20,.30)
    })
    emit(0,1.18,.36,1.0,.68,.28,1.95,.65)
    trunk(tileR,0,1.56,0,.44,.36,.04,4,[0,pi/4,0])
    ball(gold,0,1.76,0,.055)
  })
  // Side ochre perimeter walls with terracotta coping
  for(const s of [-1,1]){
    box(0x9a5b3c,s*1.26,.26,.22,.16,.14,1.72)
    box(ochre,s*1.26,.54,.22,.14,.46,1.68,null,.18)
    box(tileR,s*1.26,.80,.22,.20,.08,1.74)
    box(trim,s*1.26,.56,1.06,.22,.72,.22)
    box(tileR,s*1.26,.95,1.06,.26,.07,.26)
  }
  // Front low wall + dark iron vertical prison bars so jailed pawns stand visibly behind bars
  for(const s of [-1,1]){
    box(ochre,s*.86,.30,1.06,.72,.22,.14)
    box(trim,s*.86,.42,1.06,.76,.045,.18)
    box(iron,s*.86,.86,1.06,.74,.035,.04)
    box(iron,s*.86,.64,1.06,.74,.025,.03)
    for(let k=0;k<5;k++)rod(iron,[s*(.54+k*.145),.43,1.06],[s*(.54+k*.145),.88,1.06],.019)
  }
  // Iconic central arched Hỏa Lò gatehouse + sign pediment (facing +Z)
  for(const s of [-1,1]){
    box(ochre,s*.46,.66,1.06,.20,.92,.22)
    box(trim,s*.46,1.08,1.06,.25,.07,.27)
    // French-colonial iron-bracket amber gate lanterns
    rod(iron,[s*.46,.96,1.16],[s*.46,.96,1.24],.013)
    box(iron,s*.46,.99,1.24,.105,.03,.105)
    glow(250,()=>box(0xffe28a,s*.46,.91,1.24,.085,.11,.085))
    box(iron,s*.46,.845,1.24,.095,.022,.095)
    emit(s*.46,.89,1.28,1.0,.74,.32,2.35,.98)
  }
  emit(0,.82,.88,1.0,.70,.30,2.15,.82)
  box(ochre,0,1.14,1.06,1.38,.36,.22)
  box(trim,0,1.34,1.06,1.46,.07,.26)
  box(tileR,0,1.43,1.06,1.52,.11,.30)
  // Iron barred gate across entrance
  box(iron,0,.86,1.06,.76,.035,.04)
  box(iron,0,.58,1.06,.76,.025,.03)
  for(let k=-2;k<=2;k++)rod(iron,[k*.145,.22,1.06],[k*.145,.90,1.06],.018)
})
for(const x of [-11.22,-10.214,-5.285,6.938,11.157])tree(x,-1.721,.938,1)
for(const x of [-9.159,-6.33,1.044,2.188])lamp(x,-1.304,.746)
for(const x of [-4.106,1.772])flag(x,1.974,1.42,.66)
// Village gardens and the road-side produce stand.
for(let j=0;j<4;j++) {
  const x=-7.774+j*1.051
  box(j%2?0xffc634:0x72ca2d,x,.028,2.294,1.005,.06,1.833,null,.18)
  for(let k=0;k<6;k++)box(j%2?0xffe757:0x98e133,x,.079,1.652+.266*k,.988,.053,.127)
}
house(-5.533,2.179,1.052,.792,0xffd169,0x408685)
tree(-7.869,2.249,1.05,0);tree(-4.451,2.264,1.162,2)
for(const x of [-8.161,-4.262,1.128,4.998])tree(x,5.395,.838,1)
for(const x of [-7.71,-6.421,-5.046])hedge(x,6.568,1.133,.383,0x65bd24)
for(const x of [1.84,4.36])hedge(x,6.457,1.244,.454,jade)
for(const x of [1.476,4.772])lamp(x,6.33,.89)
for(let j=0;j<3;j++){
  const x=1.863+j*1.128
  house(x,1.762,1.01,.883,[0xffd247,0xff8d61,0xffba3d][j],j===1?red:0x167777)
}
tree(1.053,2.348,.927,0);tree(4.852,2.448,.887,2)
for(const [x,z] of [[-9.45,-6.424],[-6.096,-6.424],[-.29,-6.448],[3.43,-6.348],[.19,-2.314],[3.063,-2.158]]){
  tree(x,z,.903,1);grassTuft(x+.119,z+.19,.141)
}
for(const x of [-9.169,-6.23]) {
  hedge(x,-2.059,1.076,.829,0x70c94b,.073)
  for(const k of [-1,0,1])ball(red,x+k*.301,.162,-1.936,.152,.143,.133)
}
for(const x of [-.066,3.08]) hedge(x,-1.655,1.046,.502,0x82bd2d)
for(let i=0;i<7;i++) box(0xeccf8c,1.55,.03,-2.46+i*.135,1,.037,.117)
for(let i=0;i<5;i++) box(cream,-7.75,.02,-2.868+i*.342,1.22,.035,.293)
// Pavement bánh mì cart, with a glass case, glazed bread and scalloped awning.
at(-10.427,0,1.592,0,()=>{
  for(const x of [-.731,.731]) {
    for(const z of [-.288,.288]){
      trunk(navy,x,.196,z,.191,.079,.191,14,[pi/2,0,0])
      trunk(cream,x,.196,z,.134,.09,.134,14,[pi/2,0,0])
      trunk(blue,x,.196,z,.063,.105,.063,12,[pi/2,0,0])
    }
    for(const z of [-.31,.31]) trunk(0x684637,x,.822,z,.033,1.22)
  }
  box(0xffb421,0,.514,0,1.636,.443,.677)
  box(0xe95727,0,.357,0,1.673,.077,.688)
  box(cream,0,.753,0,1.701,.065,.733)
  glow(175,()=>box(0x58afc9,0,.978,-.291,1.429,.402,.043))
  glow(250,()=>ball(0xfff3b0,0,1.16,.16,.052))
  emit(0,1.10,.28,1.0,.76,.36,2.05,.95)
  box(0xe7c289,0,.924,-.067,1.498,.039,.464)
  for(let i=-2;i<=2;i++){
    ball(0xe98924,.229*i,1.067,-.014,.101,.09,.143,8,[-.41,0,.21])
    ball(green,.226*i,.838,.199,.116,.052,.121)
  }
  for(let i=-4;i<=4;i++) {
    const c=i%2?cream:red
    box(c,i*.204,1.323,0,.206,.081,.944,[.279,0,0])
    ball(c,i*.204,1.171,.447,.105,.112,.035)
  }
  // Baguette roof ornament
  at(0,1.569,0,0,()=>{
    ball(0xf78b22,0,0,0,.675,.231,.217,14)
    ball(0xffc34b,0,.043,.012,.658,.213,.218,14)
    for(let j=-1;j<=1;j++)ball(cream,j*.263,.152,.139,.052,.135,.064,9,[.61,0,-.581])
  })
})
tree(-11.148,1.112,.772,1)
tree(-9.216,1.135,.659,0)
// Wooden posts for the lake and market nameboards.
for(const x of [1.017,2.095])trunk(wood,x,.206,-2.597,.034,.427)
for(const x of [-7.062,-5.338])trunk(wood,x,.204,6.186,.041,.458)
// Enamel plate bolted to a single striped post beside the avenue.
trunk(0x62677b,9.419,.134,1.949,.126,.269,.094,12)
for(let j=0;j<8;j++)trunk(j%2?red:milk,9.419,.185+j*.164,1.949,.068,.165,.068,12)
box(0x074092,9.419,1.469,1.949,2.865,.984,.083,[-.26,0,0])
box(0x27303d,9.419,2.02,2.08,.65,.04,.18)
glow(250,()=>box(0xfff6d0,9.419,1.99,2.11,.56,.032,.08))
emit(9.419,1.85,2.28,.95,.92,.78,1.95,.82)
for(const x of [8.157,10.696]){
  hedge(x,1.854,.679,.57,jade)
  tree(x,1.662,.708,3)
}
// Flowering edges by the corners of the route.
for(let i=0;i<stops.length;i++){
  const [x,z]=stops[i].pos, [u,v]=stops[(i+1)%stops.length].pos
  const dx=Math.sign(u-x), dz=Math.sign(v-z)
  if((i%8===2 || i%8===4) && i!==60)continue
  const a=x+dx*.14-dz*.886,b=z+dz*.14+dx*.886
  if(stops.some(s=>Math.hypot(s.pos[0]-a,s.pos[1]-b)<.788))continue
  const r=.08+rand()*.057
  ball(i%3?green:0x70bf35,a,.013,b,r*1.27,r*.78,r)
  ball(i%2?milk:gold,a,r*.72,b,.046)
}
// Shallows with rocky green skerries, moored basket boats and foamy wavelets
for(const [x,z,k] of [[-15.6,-3.5,1.21],[15.46,3.014,1.242],[11.116,-7.09,1.36],[-13.59,6.27,1.24],
  [-3.08,-7.68,.765],[9.24,7.15,.944],[-1.55,7.73,.734],[-12.605,-9.437,1.13],
  [2.41,12.48,1.26],[8.83,-12.389,1.22],[-8.17,11.91,.94]]) {
  at(x,-.742,z,.4,()=>{
    ball(0x5de6de,0,0,0,1.26,.073,.891,20)
    ball(0xffdc87,0,.013,0,1.039,.236,.759,18)
    ball(0x79cc4c,0,.133,0,.731,.185,.651,16)
    tree(.113,-.177,1.32,1);tree(-.396,.04,.999,0)
    for(let i=0;i<3;i++)ball(0x77a7aa,.38+i*.133,.201,.345,.211,.221-i*.05,.195)
  },k)
}
for(let i=0;i<650;i++){
  const x=rand()*46-23,z=rand()*42-21
  if(Math.abs(x)<13.49&&Math.abs(z)<4.24)continue
  box(pick([0x70e8e3,0xa2f6f1,0x6addde]),x,-.757,z,.061+rand()*.32,.003,.02+rand()*.022)
}
for(const [x,z,ang] of [[-14.8,.52,.62],[14.71,-1.179,-.5],[-11.67,7.831,.2],[7.83,-5.69,-.6],[-1.62,5.33,.41],[11.21,5.39,.47],[-3.067,-5.501,-.45]])at(x,-.747,z,ang,()=>{
  slab(red,0,.075,0,1.01,.17,.37,.173,.015)
  slab(milk,0,.18,0,1.046,.072,.38,.176,.013)
  trunk(shadow,0,.61,0,.02,1.04)
  const sail = new T.Shape([new T.Vector2(0,0),new T.Vector2(.416,0),new T.Vector2(0,.78)])
  add(new T.ExtrudeGeometry(sail,{depth:.02,bevelEnabled:false}),milk,.041,.294,0,1,1,1)
  add(new T.ExtrudeGeometry(sail,{depth:.02,bevelEnabled:false}),gold,-.037,.297,.03,-.862,.85,1)
})

start('train')
for(const i of [-1,1]) {
  const x=i*.477
  slab(0xcc3833,x,.258,0,.879,.39,.429,.067,.029)
  box(0xffe5b0,x,.295,0,.889,.162,.473)
  for(const side of [-1,1]) {
    glow(185,()=>{ for(let k=-2;k<=2;k++) box(0x175073,x+.151*k,.328,side*.244,.113,.126,.035) })
    box(0x2271ae,x,.152,side*.224,.902,.076,.044)
    for(const s of [-1,1])trunk(navy,x+.27*s,.048,side*.169,.088,.043,.09,9,[pi/2,0,0])
  }
  slab(milk,x,.487,0,.912,.092,.465,.077,.026)
  box(navy,x+i*.467,.307,0,.033,.167,.333)
  glow(250,()=>{ for(const s of [-1,1])ball(0xffdd61,x+i*.482,.176,.12*s,.037) })
}
start('duck')
// Paddle boat
ball(milk,0,0,0,.214,.115,.132,11)
ball(milk,.137,.11,0,.076,.145,.07)
ball(milk,.156,.207,0,.094,.087,.092)
ball(gold,.239,.192,0,.064,.03,.036)
for(const s of [-1,1])ball(navy,.182,.231,s*.078,.015)
start('pawn')
// The lucky piggy bank, with a red neckerchief and a conical hat.
trunk(0xbd3c28,0,.054,0,.47,.099,.47,24)
trunk(gold,0,.117,0,.462,.054,.446,24)
for(const s of [-1,1]){
  ball(brown,s*.145,.217,.04,.097,.11,.121)
  ball(0xff8696,s*.242,.454,.05,.088,.152,.101,8,[0,0,s*.43])
}
ball(0xff6846,0,.44,0,.263,.276,.233,13)
rim(red,0,.617,0,.226,.052)
ball(gold,0,.442,.231,.079,.079,.041)
ball(0xff99a2,0,.884,0,.414,.365,.362,22)
for(const s of [-1,1]) {
  ball(0xff7597,s*.316,1.091,-.01,.138,.174,.097,11,[0,0,-s*.49])
  ball(0x44283a,s*.167,.926,.334,.038,.052,.023,9)
  ball(milk,s*.167+.007,.945,.353,.011)
  ball(0xfe546a,s*.236,.839,.295,.065,.029,.021)
}
ball(0xff6579,0,.829,.359,.139,.093,.058,15)
for(const s of [-1,1])ball(0x913a45,s*.049,.837,.414,.018,.027,.013)
trunk(0xffda66,0,1.341,0,.492,.36,.018,23)
rim(0xcf6d2c,0,1.17,0,.478,.021)
trunk(red,0,1.467,0,.129,.087,.021,20)

require('./heroes.cjs')({loft,start,at,box,ball,trunk,rod,rim})
const chunks=[], info=[]
for(const [name,{v,n,rgb,em,i}] of Object.entries(assets)){
  info.push([name,v.length/3,i.length])
  chunks.push(Buffer.from(Float32Array.from(v).buffer),Buffer.from(Float32Array.from(n).buffer),
    Buffer.from(Uint8Array.from(rgb).buffer),Buffer.from(Uint8Array.from(em).buffer),
    Buffer.from(Uint32Array.from(i).buffer))
}
fs.mkdirSync('build/typhu',{recursive:true})
fs.writeFileSync('build/typhu/meshes.json',JSON.stringify(info))
fs.writeFileSync('build/typhu/meshes.bin',Buffer.concat(chunks))
fs.writeFileSync('build/typhu/lights.json',JSON.stringify(lights))
console.log(info, 'lights:', lights.length)

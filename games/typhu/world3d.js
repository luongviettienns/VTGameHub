'use strict'
// 3D WebGL world: Three.js scene, day/night shaders, baked city/hero meshes, enamel signs, water.
const T = window.EMBER_THREE
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.1,120)
const models = {}
let stageMat = null, signMat = null
const worldUniforms={
  uTime:{value:0},uQuality:{value:2},uDusk:{value:0},uTrainX:{value:3.084},
  uTurnPos:{value:new T.Vector3(0,-99,0)},uTurnCol:{value:new T.Vector3(1,.92,.62)},uTurnOn:{value:0},
}
const seatGlow=[[1,.78,.68],[.72,.90,1],[.74,1,.80],[.92,.78,1]]
function targetDusk(){
  if(!game||game.phase==='pick')return 0
  const p=clamp((PhoGame.round(game)-1)/Math.max(1,PhoRules.rounds(game)-1),0,1)
  const u=clamp((p-.25)/.75,0,1)
  return u*u*(3-2*u)
}
// Tiles and physical nameplates open the same place card.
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

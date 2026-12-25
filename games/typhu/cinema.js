'use strict'
// One renderer, one scene at a time. The dice are posed from the recorded roll,
// never sampled from the physics or from the still-secret contents of the bowl.
const porcelain=new Image()
porcelain.src=porcelainArt
const Show=(()=>{
  const PI=Math.PI,sin=Math.sin,cos=Math.cos
  const unit=v=>Math.max(0,Math.min(1,v))
  const smooth=x=>unit(x)**2*(3-2*unit(x))
  const ramp=(t,start,length)=>smooth((t-start)/length)
  let rig
  const dieSides=[3,4,1,6,2,5] // normals of BoxGeometry in +X,-X,+Y,-Y,+Z,-Z order
  function rounded(segments){
    const g=new T.BoxGeometry(1,1,1,segments,segments,segments)
    const {position:p,normal:n,uv}=g.attributes
    const v=new T.Vector3(),b=new T.Vector3()
    // Concentrate vertices on the bevels, leaving the six flat faces planar.
    const bevel=x=>x===0?0:Math.sign(x)*(.37+.13*Math.abs(x)*2)
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i)
      const face=dieSides[Math.floor(i/((segments+1)**2))]
      const u=bevel(uv.getX(i)-.5)+.5,w=bevel(uv.getY(i)-.5)+.5
      uv.setXY(i,(face-1)*160+4+152*u,4+152*(1-w))
      v.set(bevel(v.x),bevel(v.y),bevel(v.z))
      b.copy(v).clampScalar(-.37,.37)
      v.sub(b).normalize()
      n.setXYZ(i,v.x,v.y,v.z)
      b.addScaledVector(v,.13)
      p.setXYZ(i,b.x,b.y,b.z)
    }
    g.clearGroups()
    return g
  }
  function ceramic(profile,n,wrapped){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n)
    const {uv,position}=g.attributes
    for(let j=0;j<uv.count;j++){
      if(wrapped){
        const f=profile[j%profile.length][2]
        uv.setXY(j,4+2040*uv.getX(j),f)
      }else uv.setXY(j,512+position.getX(j)*166,1024+position.getZ(j)*166)
    }
    return g
  }
  const vertexShader=`
    varying vec2 coord;
    varying vec3 N,P;
    uniform vec2 origin;
    void main(){
      coord=(uv+origin)/2048.;
      coord.y=1.-coord.y;
      N=mat3(modelMatrix)*normal;
      P=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`
  const fragmentShader=`
    varying vec2 coord;
    varying vec3 N,P;
    uniform sampler2D art;
    uniform vec3 eye;
    uniform float grade,gain;
    uniform vec4 shade[4];
    void main(){
      vec3 n=normalize(N);
      if(dot(n,eye)<0.)n=-n;
      vec3 light=normalize(vec3(-.48,.85,.32));
      float key=max(dot(n,light),0.);
      vec3 tex=texture2D(art,coord).rgb;
      vec3 color=tex*(vec3(.49,.48,.58)+key*vec3(.56,.55,.45)+.085*max(0.,n.y));
      vec3 ref=reflect(-eye,n);
      float gloss=max(0.,dot(ref,light));
      color+=vec3(1.,.92,.72)*(.16*pow(gloss,14.)+.41*pow(gloss,91.));
      float rim=pow(max(0.,1.-abs(dot(n,eye))),3.);
      color+=rim*vec3(.27,.36,.46);
      if(grade>.5){
        float edge=max(dot(n,normalize(vec3(.55,.44,-.77))),0.);
        color+=vec3(.32,.22,.12)*edge*edge;
        if(grade>1.5){
          float strip=abs(ref.x+.73+.12*ref.z);
          color+=.25*(1.-smoothstep(.04,.085,strip))*smoothstep(.12,.61,ref.y);
        }
      }
      #ifdef TABLE_TOP
        float shadow=0.;
        for(int i=0;i<4;i++){
          vec2 d=(P.xz-shade[i].xy)*shade[i].z;
          float v=dot(d,d);
          shadow+=shade[i].w*(1.-smoothstep(.06,1.25,v));
        }
        color*=1.-min(shadow,.64)*vec3(1.,.94,.82);
      #endif
      gl_FragColor=vec4(color*gain,1.);
    }`
  function build(){
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,50)
    const texture=new T.Texture(porcelain)
    texture.needsUpdate=true
    const shadows=Array.from({length:4},()=>new T.Vector4(0,0,1,0))
    const shared={eye:{value:new T.Vector3()},grade:{value:0},art:{value:texture},shade:{value:shadows}}
    function mesh(g,table=false){
      const m=new T.Mesh(g,new T.ShaderMaterial({
        side:T.DoubleSide,vertexShader,fragmentShader,defines:table?{TABLE_TOP:1}:{},
        uniforms:{...shared,origin:{value:new T.Vector2()},gain:{value:1}}
      }))
      scene.add(m)
      return m
    }
    const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{...shared,view:{value:new T.Vector4()},tint:{value:new T.Vector3()}},
      vertexShader:`varying vec2 v;
        void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}`,
      fragmentShader:`varying vec2 v;
        uniform vec4 view;
        uniform vec3 tint;
        uniform sampler2D art;
        uniform float grade;
        void main(){
          vec2 p=(v-view.zw)*view.xy;
          float r=length(p);
          float t=texture2D(art,vec2(.469,.125)+fract(p*.48)*.124).r;
          float light=1.-smoothstep(.6,6.8,r);
          vec3 col=tint*(.42+light*.71+t*.27)+vec3(.041,.012,.053);
          float a=atan(p.y,p.x+.0001);
          if(grade>.5)col+=.036*light*max(0.,cos(a*28.+r*.5));
          float vignet=1.-.24*dot(v,v);
          col*=vignet;
          float ring=length(vec2(p.x,p.y*1.28));
          col*=.68+.32*smoothstep(2.85,3.46,ring);
          gl_FragColor=vec4(col,1.);
        }`,
      depthTest:false,depthWrite:false
    }))
    screen.frustumCulled=false;screen.renderOrder=-5
    scene.add(screen)
    const plate=mesh(undefined,true),bowl=mesh(undefined),dice=[mesh(undefined),mesh(undefined),mesh(undefined)]
    return {scene,camera,shared,screen,plate,bowl,dice,shadows,level:-1}
  }
  function prepare(){
    if(!rig)rig=build()
    if(rig.level===quality)return rig
    const n=[40,72,112][quality]
    const {plate,bowl,dice}=rig
    if(rig.level>=0){
      plate.geometry.dispose();bowl.geometry.dispose();dice[0].geometry.dispose()
    }
    const cube=rounded([4,8,12][quality])
    dice.forEach(d=>d.geometry=cube)
    plate.geometry=ceramic([[0,0],[2.04,0],[2.18,.013],[2.36,.072],[2.7,.207],[2.9,.25],
      [2.98,.27],[3.037,.251],[3.05,.217],[3.02,.152],[2.89,.04],[2.68,-.08],[2.35,-.15],[0,-.15]],n,false)
    // Profile from the foot ring of the inverted bowl down to the rolled lip, then the interior.
    bowl.geometry=ceramic([[0,1.54,26],[.52,1.54,26],[.58,1.565,14],[.586,1.67,12],[.61,1.698,53],
      [.673,1.7,66],[.706,1.664,75],[.71,1.576,92],[.77,1.527,96],[.96,1.485,126],
      [1.12,1.42,161],[1.28,1.33,204],[1.436,1.204,251],[1.568,1.04,302],
      [1.68,.846,348],[1.781,.62,383],[1.89,.327,426],[1.96,.106,476],
      [1.978,.06,493],[1.966,.017,503],[1.931,0,506],[1.88,.007,490],
      [1.815,.148,482],[1.59,.75,379],[1.27,1.18,379],[.73,1.419,379],[0,1.419,379]],n,true)
    rig.shared.grade.value=rig.level=quality
    return rig
  }
  function setup(cx,cy,scale,pitch,tint,china){
    const r=prepare(),{screen,shared,camera,plate,dice,bowl,shadows}=r
    if(r.figures)for(const m of r.figures)m.visible=false
    const u=screen.material.uniforms
    u.view.value.set(W/(2*scale),H/(2*scale),cx*2/W-1,1-cy*2/H)
    u.tint.value.set(...tint)
    camera.left=-cx/scale;camera.right=(W-cx)/scale
    camera.top=cy/scale;camera.bottom=(cy-H)/scale
    shared.eye.value.set(0,sin(pitch),cos(pitch))
    camera.position.copy(shared.eye.value).multiplyScalar(15)
    camera.lookAt(0,0,0);camera.updateProjectionMatrix()
    plate.visible=true;plate.position.set(0,0,0);plate.scale.setScalar(1)
    plate.material.uniforms.origin.value.x=china?0:1024
    bowl.visible=false
    dice.forEach(d=>d.visible=false)
    shadows.forEach(s=>s.w=0)
    return r
  }
  function die(i,face,row,x,z,height,scale,yaw,spinX=0,spinZ=0,gain=1){
    const d=rig.dice[i]
    d.visible=true
    d.scale.setScalar(scale)
    d.material.uniforms.origin.value.y=1536+160*row
    d.material.uniforms.gain.value=gain
    // End with the recorded face pointing up. Offset the centre by the current
    // support distance of the rounded cube, so no corner intersects the dish.
    d.rotation.set(spinX,yaw,spinZ,'YXZ')
    if(face===6)d.rotateX(PI)
    if(face===2||face===5)d.rotateX(face===2?-PI/2:PI/2)
    if(face===3||face===4)d.rotateZ(face===3?PI/2:-PI/2)
    d.updateMatrix()
    const m=d.matrix.elements
    const support=(Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]))*.37+.13*scale
    d.position.set(x,height+support,z)
    rig.shadows[i].set(x+.07+.21*height,z+.045-.17*height,1/(.91*scale+.18*height),.63/(1+height*1.4))
  }
  const air=t=>4*unit(t)*(1-unit(t))
  function roll(now){
    const t=Math.max(0,now-rolling.start),plain=rolling.mode==='P'||rolling.mode==='E'
    const size=Math.max(18,Math.min((W-12)/6.52,(H-92)/5.9,126))
    const cx=W/2,cy=H*.5+size*.24
    const pitch=.86+.25*ramp(t,80,655)
    const r=setup(cx,cy,size*(.92+.08*ramp(t,0,230)),pitch,[.025,.31,.35],false)
    for(let i=0;i<(plain?1:2);i++){
      const s=i?1:-1,value=i?rolling.b:rolling.a
      const local=t-i*43
      const v=unit(local/680),rest=1-ramp(local,520,174)
      const h=1.61*(1-unit(local/318)**2)+.367*air((local-318)/212)+.084*air((local-530)/147)
      const x=plain?0:s*(.88+.12*(1-ramp(v,.65,.35))+.12*(1-v)**2+.045*sin(v*PI))
      const z=-.72+1.5*(1-(1-v)**3)-.78*ramp(v,.36,.97)-s*.084
      const off=!plain&&rolling.mode!=='Y'&&rolling.mode!==(i?'B':'R')
      const spin=(1-v)**1.58
      die(i,value,plain?2:i,x,z,h,plain?1.5:1.26,-s*.135+spin*4.37,
        spin*(8.8+value*.42)+.102*rest*sin(local*.053),s*(7.67+i)*spin,off?1-.53*ramp(t,565,143):1)
    }
    renderer.render(r.scene,r.camera)
    regions=[]
    // A small contact burst, placed at the projected bottom of each die.
    if(quality&&!reduced.matches)for(let i=0;i<(plain?1:2);i++){
      const p=unit((t-318-43*i)/224)
      if(p>0&&p<1){
        const d=r.dice[i].position
        const j=quality*4
        for(let k=0;k<j;k++){
          const angle=2*PI*k/j
          const offset=.71+p*.46
          const sx=cx+size*(d.x+cos(angle)*offset)
          const sy=cy+size*((d.z+sin(angle)*offset)*sin(pitch)-.37*sin(PI*p))
          put('spark',sx,sy,size*.197*sin(p*PI),angle+p)
        }
      }
    }
    const mark=Math.min(1.24,W/348,H/412)
    const top=cy-2.8*size-26*mark
    put('roll'+rolling.mode,cx,top,199*mark)
    if(game)Book.badge(game.current,cx,Math.max(safe[0]+18,top-35*mark),14.5*mark,190*mark,true)
    const locked=ramp(t,674,118)
    if(locked>0){
      const result=rolling.steps??(rolling.mode==='R'||plain?rolling.a:rolling.mode==='B'?rolling.b:rolling.a+rolling.b)
      if(rolling.mode==='E'&&result===0)put('stayJail',cx,cy+size*2.25,mark*208*locked)
      else put('go'+result,cx,cy+size*2.25,mark*118*locked)
    }
    if(quality){
      for(let i=0;i<(plain?1:2);i++){
        const p=unit((t-630-56*i)/450)
        if(p>0&&p<1)put('spark',cx+size*(plain?.78:i?1.47:-1.43),cy-size*1.04,41*mark*sin(PI*p),p*1.57)
      }
    }
  }
  let began=0,previousStage,coinsAt=0,coins=[],rpsBeatPlayed=-1,rpsRevealPlayed=false
  let hoaGuide=false
  function resetGuide(){hoaGuide=false}
  function hoaInput(action){
    if(!game?.hoa)return false
    if(action==='hoaHelp'||action==='help'){
      hoaGuide=!hoaGuide;return true
    }
    if(!hoaGuide)return false
    if(['hoaGo','close','roll',''].includes(action)){hoaGuide=false;return true}
    return true
  }
  function enter(old,current,now){
    const h=current?.hoa,last=old?.hoa,r=current?.rps,lastR=old?.rps
    if(!h)hoaGuide=false
    if(h?.stage!==last?.stage||r?.stage!==lastR?.stage||!old||old.turn!==current?.turn||old.phase!==current?.phase){
      previousStage=last?.stage
      began=now
      coins=[]
      rpsBeatPlayed=-1
      rpsRevealPlayed=false
    }
    if(h&&last&&h.paid&&h.stage!=='result'){
      const changes=current.bank.map((v,k)=>({k,n:old.bank[k]-v})).filter(p=>p.n)
      if(changes.length){coins=changes;coinsAt=now}
    }
  }
  function live(now){
    if(reduced.matches)return false
    if(game?.phase==='end')return now-began<3250
    if(game?.rps)return game.rps.stage==='result'?now-began<2800:now-began<900
    if(!game?.hoa)return false
    const stage=game.hoa.stage
    const length=stage==='result'?2050:stage==='shake'||stage==='bet'&&!room?1100:stage==='peek'?520:0
    return now-began<length||coins.length&&now-coinsAt<660
  }
  function placement(){
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const wide=w>h*1.35
    const s=Math.min(1.36,(wide?w*.53:w-8)/427,h/(wide?345:548))
    const field=wide?w*.47:w
    const size=Math.min(field/6.6,(wide?h-28:h-308*s)/5.73,139)
    const x=safe[3]+field*.5,y=safe[0]+(wide?h*.5:(h-155*s)*.5)
    const cx=wide?safe[3]+w*.73:x
    const cy=wide?safe[0]+h*.5+37*s:y+2.85*size+115*s
    return {wide,s,size,x,y,cx,cy,top:wide?cy-155*s:y-size*2.78-41*s}
  }
  function porcelainSet(h,t,frame){
    const {x,y,size}=frame
    const isResult=h.stage==='result',peek=h.stage==='peek'
    const start=h.stage==='shake'||h.stage==='bet'&&!room
    const raised=isResult&&previousStage==='peek'
    const peel=peek?ramp(t,0,385):raised?1:0
    const reveal=isResult?ramp(t,172,610):0
    const press=isResult?sin(unit(t/240)*PI):0
    const shake=start?sin(unit(t/930)*PI)*(1-ramp(t,610,335)):0
    const pitch=.73+.20*peel+(.3-.20*peel)*reveal
    const zoom=1+.018*peel+.046*reveal+.035*press
    const unitSize=size*zoom
    const r=setup(x,y+size*(.38-.24*reveal),unitSize,pitch,[.59,.068,.135],true)
    const {plate,bowl,shadows}=r
    const dx=sin(t*.037)*.16*shake,dz=cos(t*.027)*.136*shake
    plate.position.set(dx,0,dz)
    bowl.visible=reveal<1
    const tilt=.293*peel-.075*press+.49*reveal+.105*shake*sin(t*.037+.83)
    const slide=1.16*peel-.089*press+2.43*reveal
    const lift=1.97*sin(Math.abs(tilt))+.25*peel+4.25*reveal
    bowl.position.set(dx+slide,lift+shake*.048,dz-1.78*reveal)
    bowl.rotation.set(.12*shake*cos(t*.03)-.47*reveal,.36+sin(t*.021)*shake*.57-.99*reveal,-tilt,'ZXY')
    shadows[3].set(dx+slide+.09,dz+.035,.38,.64*(1-.4*peel)*(1-reveal))
    // Only the dice in the public payload exist. Never invent the other two for a peek.
    if(h.dice){
      h.dice.forEach((v,i)=>{
        if(i>0&&reveal===0)return
        const gain=.49+.51*(i===0?Math.max(peel,reveal):reveal)
        const pulse=isResult?sin(PI*unit((t-688-67*i)/295)):0
        die(i,v,2,[-1.19,.09,1.16][i],i===1?-.27:.074,.078*pulse,.858+.045*pulse,(i-1)*.142+.057,0,0,gain)
      })
    }
    renderer.render(r.scene,r.camera)
  }
  function coinStream(from,to,t,n,scale){
    const count=Math.min(Math.max(1,Math.round(n/PhoRules.unit)),[2,5,8][quality])
    for(let j=0;j<count;j++){
      const k=unit((t-j*144/Math.max(count-1,1))/465)
      if(!k||k===1)continue
      const u=smooth(k),arc=sin(PI*k)
      const x=from[0]+u*(to[0]-from[0])+arc*(j-count*.5)*9*scale
      const y=from[1]+u*(to[1]-from[1])-arc*65*scale
      ctx.save();ctx.translate(x,y);ctx.scale(.25+.75*Math.abs(cos(k*PI*2)),1)
      put('chip',0,0,scale*(17+16*arc),k*PI*.27);ctx.restore()
    }
  }
  function drawHoaSteps(cx,y,maxW,s,stage){
    const idx={shake:0,bet:0,raise:1,peek:2,result:3}[stage]??0
    const labels=['1. Chọn cửa','2. Tăng +3tr','3. Hé 1 viên','4. Mở bát']
    const totalW=Math.min(maxW,406*s),gap=4.5*s,pw=(totalW-gap*3)/4,ph=22*s
    ctx.save()
    for(let k=0;k<4;k++){
      const px=cx-totalW/2+pw/2+k*(pw+gap),cur=k===idx,done=k<idx
      ctx.beginPath();ctx.roundRect(px-pw/2,y-ph/2,pw,ph,ph/2)
      if(cur){
        const g=ctx.createLinearGradient(0,y-ph/2,0,y+ph/2)
        g.addColorStop(0,'#ffeb7a');g.addColorStop(1,'#f59e0b')
        ctx.fillStyle=g;ctx.fill()
        ctx.lineWidth=2*s;ctx.strokeStyle='#48284a';ctx.stroke()
      }else if(done){
        ctx.fillStyle='#1c9762';ctx.fill()
        ctx.lineWidth=1.4*s;ctx.strokeStyle='#fff6d6';ctx.stroke()
      }else{
        ctx.fillStyle='rgba(36,7,19,.58)';ctx.fill()
        ctx.lineWidth=1.2*s;ctx.strokeStyle='rgba(255,224,150,.36)';ctx.stroke()
      }
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.font='bold '+(11.4*s)+'px Arial, sans-serif'
      ctx.fillStyle=cur?'#3b1224':done?'#ffffff':'rgba(255,244,214,.76)'
      ctx.fillText((done?'✓ ':'')+labels[k],px,y+.5*s,pw-8*s)
    }
    ctx.restore()
  }
  function drawHoaArt(step,x,y,w,h,s){
    ctx.save()
    ctx.beginPath();ctx.roundRect(x,y,w,h,10*s)
    const bg=ctx.createLinearGradient(0,y,0,y+h)
    bg.addColorStop(0,'#7b1128');bg.addColorStop(1,'#470918')
    ctx.fillStyle=bg;ctx.fill()
    ctx.lineWidth=1.6*s;ctx.strokeStyle='#e3be68';ctx.stroke()
    ctx.clip()
    const cx=x+w/2,cy=y+h/2,u=Math.min(w/100,h/70)
    const pill=(px,py,pw,ph,c1,c2,txt,ts)=>{
      const g=ctx.createLinearGradient(0,py-ph/2,0,py+ph/2)
      g.addColorStop(0,c1);g.addColorStop(1,c2)
      ctx.beginPath();ctx.roundRect(px-pw/2,py-ph/2,pw,ph,ph/2)
      ctx.fillStyle=g;ctx.fill()
      ctx.lineWidth=1.5*u;ctx.strokeStyle='#fff6d6';ctx.stroke()
      Book.label(txt,px,py+.4*u,ts*u,pw-6*u,'white')
    }
    if(step===0){
      pill(cx-24*u,cy-12*u,42*u,21*u,'#46dfff','#1865c4','XỈU',11.5)
      pill(cx+24*u,cy-12*u,42*u,21*u,'#ff8c66','#d92638','TÀI',11.5)
      for(let j=-1;j<=1;j++)put('chip',cx+j*16*u,cy+15*u,18*u)
      Book.label('1–3tr',cx,cy+15*u,10.5*u,40*u,'white')
    }else if(step===1){
      // Two alternating curved arrows around a glowing +3tr chip
      ctx.strokeStyle='#ffdf59';ctx.lineWidth=2.6*u;ctx.lineCap='round'
      ctx.beginPath();ctx.arc(cx,cy,21*u,PI*1.12,PI*1.88);ctx.stroke()
      ctx.beginPath();ctx.arc(cx,cy,21*u,PI*.12,PI*.88);ctx.stroke()
      ctx.fillStyle='#ffdf59'
      ctx.beginPath();ctx.moveTo(cx+22*u,cy-7*u);ctx.lineTo(cx+14*u,cy-11*u);ctx.lineTo(cx+19*u,cy-17*u);ctx.fill()
      ctx.beginPath();ctx.moveTo(cx-22*u,cy+7*u);ctx.lineTo(cx-14*u,cy+11*u);ctx.lineTo(cx-19*u,cy+17*u);ctx.fill()
      put('chip',cx-12*u,cy,23*u)
      pill(cx+11*u,cy,36*u,20*u,'#83ee6a','#169960','+3tr',11)
    }else if(step===2){
      // Porcelain plate + tilted bowl revealing 1 die + Giữ/Rút badges
      ctx.fillStyle='#eef6ff';ctx.strokeStyle='#1d68b8';ctx.lineWidth=2*u
      ctx.beginPath();ctx.ellipse(cx,cy+10*u,36*u,11*u,0,0,PI*2);ctx.fill();ctx.stroke()
      put('die5',cx-9*u,cy+1*u,20*u,-.12)
      ctx.save();ctx.translate(cx+7*u,cy-4*u);ctx.rotate(.36)
      ctx.fillStyle='#f8fbff';ctx.strokeStyle='#1d68b8';ctx.lineWidth=2*u
      ctx.beginPath();ctx.arc(0,4*u,22*u,PI,0);ctx.closePath();ctx.fill();ctx.stroke()
      ctx.strokeStyle='#3989d6';ctx.lineWidth=2.2*u
      ctx.beginPath();ctx.arc(0,4*u,15*u,PI*1.15,PI*1.85);ctx.stroke()
      ctx.restore()
      pill(cx-22*u,cy+23*u,34*u,15*u,'#83ee6a','#169960','Giữ',9.5)
      pill(cx+22*u,cy+23*u,34*u,15*u,'#ff9570','#e03445','Rút',9.5)
    }else{
      // Open dish with 3 dice + sparkles + gold chips
      ctx.fillStyle='#eef6ff';ctx.strokeStyle='#1d68b8';ctx.lineWidth=2*u
      ctx.beginPath();ctx.ellipse(cx,cy+9*u,38*u,13*u,0,0,PI*2);ctx.fill();ctx.stroke()
      put('die2',cx-19*u,cy+4*u,18*u,-.18)
      put('die5',cx,cy-1*u,19*u,.06)
      put('die6',cx+19*u,cy+4*u,18*u,.15)
      put('spark',cx-28*u,cy-17*u,17*u,.3)
      put('spark',cx+28*u,cy-16*u,15*u,-.2)
      put('chip',cx-10*u,cy-19*u,14*u);put('chip',cx+10*u,cy-20*u,14*u)
      pill(cx,cy+23*u,66*u,15*u,'#ffdf59','#d97706','THẮNG ĂN TIỀN',8.5)
    }
    ctx.restore()
  }
  function paintHoaGuide(now){
    dimTable()
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const landscape=w>h*1.12
    const pw=landscape?588:384,ph=landscape?356:498
    const s=Math.min(1.34,(w-12)/pw,(h-12)/ph)
    const cx=safe[3]+w/2,cy=safe[0]+h/2
    const left=cx-pw*s/2,top=cy-ph*s/2,W0=pw*s,H0=ph*s
    const steps=[
      ['Bước 1 · Chọn Xỉu hoặc Tài','Đặt 1–3tr vào Xỉu (3–10) hoặc Tài (11–18)','Không chơi ván này thì bấm Bỏ qua'],
      ['Bước 2 · Cược thêm +3tr','Hai bên lần lượt chọn thêm +3tr','Thấy đủ rồi thì bấm Dừng'],
      ['Bước 3 · Mở hé 1 viên','Xem trước 1 viên trong bát rồi quyết định','Chọn Giữ để theo tiếp, hoặc Rút (mất nửa cược)'],
      ['Bước 4 · Mở bát chia tiền','Cộng 3 viên: 3–10 là Xỉu · 11–18 là Tài','Bên thắng ăn hết tiền thua và tiền rút'],
    ]
    ctx.save()
    // Warm parchment card frame
    ctx.fillStyle='#562c42'
    ctx.beginPath();ctx.roundRect(left,top+4*s,W0,H0,24*s);ctx.fill()
    const bg=ctx.createLinearGradient(0,top,0,top+H0)
    bg.addColorStop(0,'#fffbe9');bg.addColorStop(1,'#ffde91')
    ctx.beginPath();ctx.roundRect(left,top,W0,H0,22*s)
    ctx.fillStyle=bg;ctx.fill()
    ctx.lineWidth=3*s;ctx.strokeStyle='#48284a';ctx.stroke()
    // Festive crimson header ribbon
    const hg=ctx.createLinearGradient(0,top+10*s,0,top+54*s)
    hg.addColorStop(0,'#cf203d');hg.addColorStop(1,'#8d1029')
    ctx.beginPath();ctx.roundRect(left+12*s,top+10*s,W0-24*s,44*s,16*s)
    ctx.fillStyle=hg;ctx.fill()
    ctx.lineWidth=2.2*s;ctx.strokeStyle='#ffde59';ctx.stroke()
    Book.label('LUẬT CHIẾU HOA · 4 BƯỚC',cx-(room?0:12*s),top+32*s,(landscape?19:16.5)*s,W0-(room?118:84)*s,'white')
    if(room)stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),left+36*s,top+32*s,17*s)
    // 4 illustrated step cards (2x2 on landscape, 4 stacked rows on portrait)
    steps.forEach(([title,l1,l2],k)=>{
      let rx,ry,rw,rh,ax,ay,aw,ah,tx,ty,tw
      if(landscape){
        const col=k%2,row=Math.floor(k/2)
        rw=(W0-38*s)/2;rh=114*s
        rx=left+14*s+col*(rw+10*s);ry=top+62*s+row*(rh+9*s)
        aw=104*s;ah=rh-14*s;ax=rx+7*s;ay=ry+7*s
        tx=ax+aw+10*s;ty=ry+25*s;tw=rw-aw-24*s
      }else{
        rw=W0-28*s;rh=87*s
        rx=left+14*s;ry=top+62*s+k*(rh+8*s)
        aw=100*s;ah=rh-12*s;ax=rx+6*s;ay=ry+6*s
        tx=ax+aw+10*s;ty=ry+22*s;tw=rw-aw-22*s
      }
      ctx.beginPath();ctx.roundRect(rx,ry,rw,rh,13*s)
      ctx.fillStyle=k%2?'#fff9e2':'#ffefb9';ctx.fill()
      ctx.lineWidth=1.5*s;ctx.strokeStyle='#e3be68';ctx.stroke()
      drawHoaArt(k,ax,ay,aw,ah,s)
      ctx.textAlign='left';ctx.textBaseline='middle'
      ctx.font='bold '+((landscape?14.5:14)*s)+'px Arial, sans-serif'
      ctx.fillStyle='#8f142c'
      ctx.fillText(title,tx,ty,tw)
      ctx.font='600 '+((landscape?12.6:12.4)*s)+'px Arial, sans-serif'
      ctx.fillStyle='#243b55'
      ctx.fillText(l1,tx,ty+(landscape?26:22)*s,tw)
      ctx.fillStyle='#684d2a'
      ctx.fillText(l2,tx,ty+(landscape?46:40)*s,tw)
    })
    ctx.restore()
    regions.push({action:'hoaGuideCard',x:cx,y:cy,w:W0,h:H0})
    button('close','close',left+W0-32*s,top+32*s,34*s,36)
    // Primary CTA button at bottom
    const bw=214*s,bh=38*s,by=top+H0-26*s,hot=hover==='hoaGo'
    const dw=bw*(hot?1.04:1),dh=bh*(hot?1.04:1)
    ctx.save()
    ctx.fillStyle='#562c42'
    ctx.beginPath();ctx.roundRect(cx-dw/2,by-dh/2+3*s,dw,dh,dh/2);ctx.fill()
    const bg2=ctx.createLinearGradient(0,by-dh/2,0,by+dh/2)
    bg2.addColorStop(0,'#83ee6a');bg2.addColorStop(1,'#169960')
    ctx.beginPath();ctx.roundRect(cx-dw/2,by-dh/2,dw,dh,dh/2)
    ctx.fillStyle=bg2;ctx.fill()
    ctx.lineWidth=2.4*s;ctx.strokeStyle='#48284a';ctx.stroke()
    ctx.beginPath();ctx.roundRect(cx-dw/2+2*s,by-dh/2+2*s,dw-4*s,dh-4*s,dh/2-2*s)
    ctx.lineWidth=1.4*s;ctx.strokeStyle='#fff6d6';ctx.stroke()
    Book.label('Đóng hướng dẫn',cx,by+.5*s,16*s,dw-20*s,'white')
    ctx.restore()
    regions.push({action:'hoaGo',x:cx,y:by,w:Math.max(dw,44),h:Math.max(dh,38)})
  }
  function hoa(now){
    regions=[]
    const frame=placement()
    const {wide,s,cx,cy,top,x,y,size}=frame
    const h=game.hoa,t=reduced.matches?5000:Math.max(0,now-began)
    const elapsed=reduced.matches?5000:Math.max(0,now-coinsAt)
    const stage=h.stage,bet=stage==='bet',peek=stage==='peek',result=stage==='result'
    const open=result&&t>=810
    const art=(key,u,v,w)=>put(key,cx+u*s,cy+v*s,w*s)
    const tap=(key,u,v,w)=>button(key,key,cx+u*s,cy+v*s,w*s)
    const lane=k=>(k-(game.count-1)/2)*100
    porcelainSet(h,t,frame)
    if(hoaGuide){paintHoaGuide(now);return}
    put('hoaTitle',cx,top,249*s)
    if(room){
      Book.seatAvatar(me,Math.max(safe[3]+22,cx-163*s),top,38*s)
      stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),cx+163*s,top,23*s)
    }
    drawHoaSteps(cx,cy-114*s,wide?(W-safe[1]-safe[3])*.49:W-safe[1]-safe[3]-16,s,stage)
    Book.helpButton(W-safe[1]-24,safe[0]+24,36,'hoaHelp')
    if(stage==='shake'){art('shake',0,-18,171);return}
    if(cover){
      art('private',0,-78,224)
      Book.label(peek?'Xem 1 viên đã hé rồi chọn Giữ hay Rút':'Chọn cửa Xỉu / Tài và mức cược muốn đặt',cx,cy-46*s,13.5*s,340*s,'#ffe9b8')
      Book.badge(me,cx,cy-4*s,18*s,190*s,true)
      tap('show',0,68,166)
      return
    }
    if(result&&!open){
      if(previousStage!=='peek')art('shake',0,-80,162)
      return
    }
    if(open){
      const sum=h.dice.reduce((a,b)=>a+b,0)
      const pop=1+.16*sin(unit((t-810)/340)*PI)
      art('result'+h.win,-21,-79,161*pop)
      stripNumber(sum,cx+92*s,cy-79*s,25*s*pop)
      if(quality)for(let i=0;i<quality*6;i++){
        const f=unit((t-790-(i*37)%360)/793),a=i*2.4
        if(f>0&&f<1)put('spark',x+size*cos(a)*(1.85+f),y+size*sin(a)*(1+f),32*s*sin(f*PI),a+f)
      }
    }else{
      art(bet?'secret':peek?'peek':'plus3',0,-81,bet?246:peek?282:294)
    }
    if(!bet){
      game.bank.forEach((_,k)=>{
        const u=lane(k)
        Book.badge(k,cx+u*s,cy-51*s,11.5*s,90*s,k===h.actor)
        if(h.sides[k]<0){art('absent',u,6,96);return}
        art('door'+h.sides[k],u,-26,55)
        const v=open?h.delta[k]:h.paid[k]
        art('chip',u-26,5,21)
        const vTxt=open?PhoRules.moneySigned(v):PhoRules.money(v)
        const vCol=open?(v>0?'#86efac':v<0?'#fca5a5':'#fff4bd'):'white'
        Book.label(vTxt,cx+(u+11)*s,cy+5*s,14*s,62*s,vCol)
        if(k===h.pending)art('pending',u,34,78)
        if(open&&h.fold[k])art('passed',u,34,68)
        if(open&&v>0&&t<1820){
          coinStream([x,y],[cx+u*s,cy+6*s],t-982,v,s)
        }
      })
      if(!open&&elapsed<660)for(const {k,n} of coins){
        const a=[cx+lane(k)*s,cy+4*s],b=[x,y+size*.89]
        coinStream(n>0?b:a,n>0?a:b,elapsed,Math.abs(n),s)
      }
    }
    if(open){
      if(me===game.current)tap('resume',0,82,149)
    }else if(h.submitted)art('chose',0,73,142)
    else if(bet){
      const max=Math.min(Math.floor(game.bank[me]/PhoRules.unit),3)
      for(let n=1;n<=max;n++){
        ctx.globalAlpha=stake===n*PhoRules.unit?1:.58
        tap('stake'+n,(n-(max+1)/2)*106,-15,stake===n*PhoRules.unit?106:95)
        ctx.globalAlpha=1
      }
      tap('xiu',-133,61,149);tap('skip',0,61,105);tap('tai',133,61,149)
      art('chip',-22,107,22)
      Book.label(PhoRules.money(game.bank[me]),cx+18*s,cy+107*s,15.5*s,82*s,'#fff6d6')
    }else if(peek){
      art('fee',-144,78,82)
      Book.label(PhoRules.money(Math.floor(h.paid[me]/2/PhoRules.step)*PhoRules.step),cx-76*s,cy+78*s,15.5*s,68*s,'#ffe885')
      tap('fold',5,78,113);tap('keep',125,78,118)
    }else{
      if(room?.names)Book.turnTag(h.actor,cx-127*s,cy+78*s,13*s,108*s)
      else art('your'+h.actor,-127,78,100)
      if(me===h.actor){tap('stop',-12,78,106);tap('add',117,78,138)}
      else art('waiting',54,78,211)
    }
  }
  const rpsMoves=[
    {icon:'✌️',name:'Kéo',top:'#f43f5e',bot:'#9f1239',rim:'#fecdd3'},
    {icon:'✊',name:'Búa',top:'#f59e0b',bot:'#b45309',rim:'#fef08a'},
    {icon:'🖐️',name:'Bao',top:'#3b82f6',bot:'#1d4ed8',rim:'#bfdbfe'},
  ]
  function rps(now){
    const d=game.rps
    const t=reduced.matches?5000:Math.max(0,now-began)
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const wide=w>h*1.25
    const s=Math.min(1.22,wide?w/680:w/390,h/(wide?420:620))
    const cx=safe[3]+w/2
    const stageY=safe[0]+(wide?h*.56:h*.45)
    const unitSize=Math.min(wide?w*.155:w*.235,wide?h*.25:h*.175,112)
    const r=setup(cx,stageY,unitSize,.26,[.16,.14,.42],false)
    if(!r.figures){
      r.figures=Array.from({length:4},()=>{
        const clone=models.pawn.clone()
        clone.material=stageMat
        r.scene.add(clone)
        return clone
      })
    }
    for(let k=0;k<r.figures.length;k++)r.figures[k].visible=false
    r.shadows.forEach(sh=>sh.w=0)
    const isResult=d.stage==='result'
    if(!isResult){rpsBeatPlayed=-1;rpsRevealPlayed=false}
    const revealed=isResult&&(reduced.matches||t>=1050)
    const shaking=isResult&&!revealed
    const beat=shaking?Math.min(2,Math.floor(t/350)):0
    if(shaking&&beat>rpsBeatPlayed){rpsBeatPlayed=beat;Sound.play('rpsBeat'+beat)}
    if(revealed&&!rpsRevealPlayed){rpsRevealPlayed=true;Sound.play(d.winner<0?'luck':'clash')}
    const beatPhase=shaking?sin(unit((t%350)/350)*PI):0
    const span=wide?1.72:1.18
    const duelists=[d.a,d.b]
    const figH=wide?1.35:1.18
    for(let j=0;j<2;j++){
      const seat=duelists[j],m=r.figures[j],side=j?1:-1
      let x=side*span,y=.04,rotY=-side*.46,rotZ=0
      if(shaking){
        x-=side*.22*beatPhase
        y+=.22*beatPhase
        rotZ=side*.16*beatPhase
      }else if(revealed){
        const u=Math.max(0,t-1050)
        if(d.winner<0||d.winner===seat){
          y+=air((u%700)/700)*.34*(1-ramp(u,1200,800))
          rotY=-side*.22+sin(u*.012)*.18*(1-ramp(u,1000,700))
        }else{
          x+=side*.26*ramp(u,0,260)
          rotZ=-side*.24*ramp(u,0,260)
        }
      }else if(!reduced.matches){
        y+=.04*sin(t*.0045+j*PI)
      }
      m.geometry=(models['hero'+game.hero[seat]]||models.pawn).geometry
      m.visible=true
      m.scale.setScalar(figH)
      m.position.set(x,y,0)
      m.rotation.set(0,rotY,rotZ)
      r.shadows[j].set(x,0,.95/figH,.6-.35*y)
    }
    renderer.render(r.scene,r.camera)
    regions=[]
    const topY=safe[0]+34*s
    const titleW=Math.min(w-(room?110*s:24),336*s),titleH=38*s
    Book.glass(cx-titleW/2,topY-titleH/2,titleW,titleH,titleH/2,{
      top:'#f59e0b',bot:'#b91c1c',sheen:.28,lw:1.8,rim:'rgba(18,12,32,.65)',inRim:'#fef08a'
    })
    Book.label('⚔️ ĐỤNG ĐỘ · KÉO BÚA BAO',cx,topY+.5,17*s,titleW-20,'white')
    if(stops[d.tile]){
      Book.label('Ô '+(d.tile+1)+' · '+stops[d.tile].name,cx,topY+29*s,12.5*s,titleW,'#ffe8a3')
    }
    if(room){
      Book.seatAvatar(me,Math.max(safe[3]+24,cx-titleW/2-30*s),topY,36*s)
      stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),Math.min(W-safe[1]-26,cx+titleW/2+32*s),topY,22*s)
    }
    // Duelist name badges & wallets beneath left/right 3D heroes
    const lx=cx-span*unitSize,rx=cx+span*unitSize,tagY=stageY+22*s
    for(let j=0;j<2;j++){
      const seat=duelists[j],px=j?rx:lx,won=revealed&&d.winner===seat
      Book.badge(seat,px,tagY,13*s,Math.min(126*s,w*.34),won)
      const val=revealed?d.delta[seat]:game.bank[seat]
      const txt=revealed?PhoRules.moneySigned(val):PhoRules.money(val)
      const col=revealed?(val>0?'#86efac':val<0?'#fca5a5':'#fff4bd'):'#ffe9a6'
      Book.label(txt,px,tagY+21*s,13*s,104*s,col)
    }
    // Center VS / 1-2-3 shake callout
    const midY=stageY-unitSize*.85
    if(shaking){
      const words=['KÉO!','BÚA!','BAO!']
      const pop=1+.28*beatPhase
      ctx.save();ctx.translate(cx,midY);ctx.scale(pop,pop)
      Book.label(words[beat],0,0,34*s,180*s,'#ffdf5e')
      ctx.restore()
    }else if(!revealed){
      const vr=22*s
      Book.glass(cx-vr,midY-vr,vr*2,vr*2,vr,{top:'#ef4444',bot:'#7f1d1d',sheen:.3,lw:1.8,rim:'#22132e',inRim:'#ffdf5e'})
      Book.label('VS',cx,midY+1,17*s,vr*1.6,'#fff8cc')
    }
    // Revealed hand cards + sparks + coins
    if(revealed){
      const revU=unit((t-1050)/260),pop=.5+.5*smooth(revU)
      const cw=Math.min(92*s,w*.26),ch=86*s
      const cyCard=wide?stageY-unitSize*1.05:stageY+118*s
      const cardXs=[cx-(wide?72*s:66*s),cx+(wide?72*s:66*s)]
      for(let j=0;j<2;j++){
        const seat=duelists[j],mv=rpsMoves[d.picks[j]]||rpsMoves[0],won=d.winner===seat||d.winner<0
        const bx=cardXs[j]
        ctx.save()
        ctx.translate(bx,cyCard);ctx.scale(pop*(won?1.08:.92),pop*(won?1.08:.92))
        Book.glass(-cw/2,-ch/2,cw,ch,16*s,{
          top:mv.top,bot:mv.bot,sheen:.28,lw:won?2.6:1.4,
          rim:won?'#ffdf5e':'rgba(15,23,42,.65)',inRim:won?'#fffbeb':mv.rim
        })
        Book.label(mv.icon,0,-ch*.12,30*s,cw*.8,'white')
        Book.label(mv.name,0,ch*.27,14.5*s,cw-10,'white')
        ctx.restore()
        if(quality&&won&&t<2200){
          for(let k=0;k<quality*3;k++){
            const f=unit((t-1050-(k*47)%320)/780),a=k*2.1+j
            if(f>0&&f<1)put('spark',bx+cw*(.55+f*.45)*cos(a),cyCard+ch*(.5+f*.45)*sin(a),24*s*sin(f*PI),a+f)
          }
        }
      }
      if(d.winner>=0&&t<2300){
        const wIdx=d.winner===d.a?0:1,lIdx=1-wIdx
        const amt=Math.max(1,d.delta[d.winner])
        coinStream([lIdx?rx:lx,tagY],[wIdx?rx:lx,tagY],t-1120,amt,s)
      }
    }
    const panelY=safe[0]+h-(wide?82:108)*s
    if(d.stage==='wait'){
      const bw=Math.min(w-24,270*s),bh=42*s
      Book.glass(cx-bw/2,panelY-bh/2,bw,bh,bh/2,{top:'rgba(16,52,88,.92)',bot:'rgba(9,28,52,.96)',sheen:.2,lw:1.5,rim:'rgba(255,223,94,.65)'})
      Book.label('Đang chuẩn bị đụng độ…',cx,panelY+.5,15*s,bw-20,'white')
      return
    }
    if(d.stage==='pick'&&cover){
      const bw=Math.min(w-24,332*s),bh=118*s,by=panelY-14*s
      Book.glass(cx-bw/2,by-bh/2,bw,bh,20*s,{top:'rgba(14,44,78,.94)',bot:'rgba(8,22,44,.97)',sheen:.16,lw:1.8,rim:'#ffdf5e'})
      Book.badge(me,cx,by-32*s,15*s,180*s,true)
      Book.label('Chọn kín Kéo / Búa / Bao & cược thêm',cx,by-2*s,13*s,bw-24,'#ffe9b8')
      button('show','show',cx,by+34*s,156*s)
      return
    }
    if(d.stage==='pick'){
      const active=me===d.a||me===d.b
      if(!active||d.submitted){
        const bw=Math.min(w-24,300*s),bh=44*s
        Book.glass(cx-bw/2,panelY-bh/2,bw,bh,bh/2,{top:'rgba(16,52,88,.92)',bot:'rgba(9,28,52,.96)',sheen:.2,lw:1.5,rim:'rgba(218,244,255,.55)'})
        const msg=active?'Đã khóa tay · Chờ đối thủ chọn…':'Đang xem kèo đấu giữa hai đối thủ…'
        Book.label(msg,cx,panelY+.5,14.5*s,bw-20,'#fff6d6')
        return
      }
      // Extra bet selector pills (+0đ / +1tr / +2tr)
      const maxExtra=Math.min(2*PhoRules.unit,Math.max(0,game.bank[me]-PhoRules.unit))
      const extraY=panelY-50*s,pillW=58*s,pillH=28*s,gap=8*s
      Book.label('Cược thêm (cơ bản 1tr):',cx-110*s,extraY+.5,12.5*s,158*s,'#ffe9b8')
      for(let ex=0;ex<=2;ex++){
        const px=cx+(ex-1)*(pillW+gap)+76*s,val=ex*PhoRules.unit,ok=val<=maxExtra,sel=rpsExtra===val
        const act='rpsExtra'+ex,hot=ok&&hover===act
        ctx.save()
        if(!ok)ctx.globalAlpha=.4
        Book.glass(px-pillW/2,extraY-pillH/2,pillW,pillH,pillH/2,{
          top:sel?'#f59e0b':hot?'rgba(30,96,154,.94)':'rgba(16,52,88,.9)',
          bot:sel?'#b45309':hot?'rgba(14,52,92,.96)':'rgba(9,28,52,.95)',
          sheen:sel?.28:.16,lw:sel?1.8:1.2,rim:sel?'#ffdf5e':'rgba(218,244,255,.5)'
        })
        Book.label(ex?'+'+ex+'tr':'+0đ',px,extraY+.5,13*s,pillW-8,'white')
        ctx.restore()
        if(ok)regions.push({action:act,x:px,y:extraY,w:Math.max(pillW,40),h:Math.max(pillH,36)})
      }
      // 3 tactile Kéo / Búa / Bao buttons
      const bw=Math.min(116*s,(w-34)/3),bh=66*s,bgap=10*s,btnY=panelY+14*s
      for(let m=0;m<3;m++){
        const mv=rpsMoves[m],bx=cx+(m-1)*(bw+bgap),act='rps'+m
        const pressed=downAction===act,hot=hover===act&&!pressed,sc=pressed?.95:hot?1.05:1
        ctx.save()
        ctx.translate(bx,btnY+(pressed?2:0));ctx.scale(sc,sc)
        Book.glass(-bw/2,-bh/2,bw,bh,16*s,{
          top:mv.top,bot:mv.bot,sheen:.28,lw:hot?2.2:1.6,
          rim:hot?'#ffdf5e':'rgba(18,12,32,.62)',inRim:mv.rim
        })
        Book.label(mv.icon,0,-bh*.14,25*s,bw*.8,'white')
        Book.label(mv.name,0,bh*.25,14.5*s,bw-12,'white')
        ctx.restore()
        regions.push({action:act,x:bx,y:btnY,w:Math.max(bw,48),h:Math.max(bh,48)})
      }
      return
    }
    if(revealed){
      const bw=Math.min(w-24,360*s),bh=52*s,by=panelY-28*s
      const tie=d.winner<0
      Book.glass(cx-bw/2,by-bh/2,bw,bh,18*s,{
        top:tie?'#059669':'#d97706',bot:tie?'#065f46':'#991b1b',
        sheen:.24,lw:1.8,rim:'#ffdf5e',inRim:'rgba(255,255,255,.5)'
      })
      const wName=tie?'':(room?.names?.[d.winner]||'P'+(d.winner+1))
      const head=tie?'HÒA VUI VẺ! CẢ HAI +1TR':wName+' THẮNG! +'+PhoRules.money(d.delta[d.winner]).toUpperCase()
      const sub=tie?'Hòa tay ngoài phố · Ngân hàng thưởng mỗi bên +1tr':
        d.matched>0?'Cược khớp: 1tr cơ bản + '+PhoRules.money(d.matched)+' thêm = '+PhoRules.money(PhoRules.unit+d.matched):'Mức cược cơ bản 1tr'
      Book.label(head,cx,by-9*s,16*s,bw-20,'white')
      Book.label(sub,cx,by+12*s,11.5*s,bw-20,'#fff6d6')
      if(me===game.current)button('resume','resume',cx,panelY+28*s,146*s)
    }
  }
  function celebrate(now){
    const t=reduced.matches?5000:Math.max(0,now-began)
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const wide=w>h*1.42
    const s=Math.min(1.3,wide?w/730:w/405,h/(wide?352:553))
    const unitSize=Math.min(w*(wide?.58:.99)/6.35,(wide?h-16:h-240*s)/5.96,125)
    const cx=safe[3]+w*(wide?.303:.5),cy=safe[0]+(wide?h*.781:h*.5+unitSize*1.935-64.5*s)
    const px=wide?safe[3]+w*.783:cx,py=wide?safe[0]+h*.5:cy+unitSize*1.045+63*s
    const rows=PhoRules.ranking(game),winners=rows.filter(row=>row.winner)
    const n=winners.length,one=n===1
    const r=setup(cx,cy,unitSize,.29,[.275,.118,.52],false)
    if(!r.figures){
      r.figures=Array.from({length:4},()=>{
        const clone=models.pawn.clone()
        clone.material=stageMat
        r.scene.add(clone)
        return clone
      })
    }
    const span=[0,0,2.57,1.86,1.48][n]||0
    const height=[1,1.87,1.42,1.09,.881][n]||1
    const tops=[]
    for(let j=0;j<n;j++){
      const {i}=winners[j]
      const m=r.figures[j]
      const u=Math.max(0,t-57*j)
      const x=(j-(n-1)/2)*span
      const turn=ramp(u,40,722)
      const bounce=air((u-350)/472)*.49+air((u-917)/406)*.25+air((u-1455)/353)*.117
      const tilt=sin(u*.012)*.138*(1-ramp(u,1080,818))
      m.geometry=(models['hero'+game.hero[i]]||models.pawn).geometry
      m.visible=true
      m.scale.setScalar(height)
      m.position.set(x,bounce+.05+Math.abs(x)*.07,0)
      m.rotation.set(0,-.076+(1-turn)*(-PI*.88)+sin(u*.007)*.28*(1-ramp(u,1050,950)),tilt)
      r.shadows[j].set(x,0,.96/height,.65-.47*bounce)
      tops.push([cx+(x-tilt*1.66*height)*unitSize,cy-(1.89*height+m.position.y)*unitSize])
    }
    renderer.render(r.scene,r.camera)
    regions=[]
    // Two bursts from opposite wings. The count varies with the rendering preset.
    if(t<3230){
      const count=[12,32,62][quality]
      for(let j=0;j<count;j++){
        const f=unit((t-370-(j*83)%891)/1860),dir=j%2?1:-1
        if(!f||f===1)continue
        const spread=3.67+(j*7%17)*.21
        const x=cx+unitSize*dir*(2.75-f*spread+.23*sin(f*8+j))
        const y=cy+unitSize*(6.56*f*f-(8.65+j*17%19*.173)*f-.46)
        ctx.save()
        ctx.globalAlpha=1-ramp(f,.72,.27)
        ctx.translate(x,y);ctx.scale(.24+.76*Math.abs(cos(j+f*13)),1)
        put(j%6?'paper'+j%4:'spark',0,0,(j%6?11:23)*s,j+f*10)
        ctx.restore()
      }
    }
    for(let j=0;j<n;j++){
      const [x,y]=tops[j]
      const arrival=ramp(t-57*j,476,372)
      if(arrival>0){
        const cw=unitSize*height*.529
        const crownY=y-(1-arrival)*unitSize*1.45-5*s
        put('crown',x,crownY,cw*arrival,-.13+.37*(1-arrival))
        if(quality&&t<2150){
          const size=26*s*pulseSpark(t,j)
          if(size>0)put('spark',x+cw*.41,crownY-cw*.22,size,t*.003)
        }
      }
      Book.badge(winners[j].i,x,cy+unitSize*.38,Math.max(11.5,14.5*s),Math.max(72,unitSize*1.45),true)
    }
    const by=wide?py-119*s:cy-4.91*unitSize
    put(one?'champ':'tied',px,by,Math.min((wide?224:277)*s,w*.74)*(.8+.2*ramp(t,60,302)))
    if(room&&one)Book.nick(winners[0].i,px,py-(wide?60:43)*s,24*s,179*s)
    else put(one?'win'+winners[0].i:'total',px,py-(wide?60:43)*s,(one?151:95)*s)
    const columns=wide?2:game.count
    const cell=Math.min(104*s,(wide?w*.38:w-10)/columns)
    if(wide){
      for(let k=0;k<game.count;k++){
        const sx=px+(k%2-.5)*cell,sy=py+(-6+Math.floor(k/2)*49)*s
        drawFund(k,sx,sy,cell,rows)
      }
    }else drawFunds(px-cell*(columns-1)/2,py+10*s,cell)
    if(!room||me===room.host)button('again',room?'lobby':'again',px,py+(wide?109:75)*s,145*s)
    button('book','manual',safe[3]+(room?113:30),safe[0]+28,46)
    if(room)button('room','room',safe[3]+43,safe[0]+28,79)
    button('home','home',W-safe[1]-27,safe[0]+27,44)
  }
  function pulseSpark(t,j){
    return sin(PI*unit((t-793-j*108)/580))
  }
  function prime(){
    if(rig||reduced.matches)return
    const r=prepare()
    renderer.initTexture(r.shared.art.value)
    renderer.compile(r.scene,r.camera)
  }
  return {prime,roll,hoa,rps,celebrate,enter,live,coinStream,hoaInput,resetGuide,arrive(now){began=now},get hoaGuideOpen(){return hoaGuide}}
})()

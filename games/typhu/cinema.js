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
    const t=Math.max(0,now-rolling.start),plain=rolling.mode==='P'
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
      const result=rolling.mode==='R'||plain?rolling.a:rolling.mode==='B'?rolling.b:rolling.a+rolling.b
      put('go'+result,cx,cy+size*2.25,mark*118*locked)
    }
    if(quality){
      for(let i=0;i<(plain?1:2);i++){
        const p=unit((t-630-56*i)/450)
        if(p>0&&p<1)put('spark',cx+size*(plain?.78:i?1.47:-1.43),cy-size*1.04,41*mark*sin(PI*p),p*1.57)
      }
    }
  }
  let began=0,previousStage,coinsAt=0,coins=[]
  function enter(old,current,now){
    const h=current?.hoa,last=old?.hoa
    if(h?.stage!==last?.stage||!old||old.turn!==current?.turn||old.phase!==current?.phase){
      previousStage=last?.stage
      began=now
      coins=[]
    }
    if(h&&last&&h.paid&&h.stage!=='result'){
      const changes=current.bank.map((v,k)=>({k,n:old.bank[k]-v})).filter(p=>p.n)
      if(changes.length){coins=changes;coinsAt=now}
    }
  }
  function live(now){
    if(reduced.matches)return false
    if(game?.phase==='end')return now-began<3250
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
    const count=Math.min(n,[2,5,8][quality])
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
  function hoa(now){
    regions=[]
    const frame=placement()
    const {s,cx,cy,top,x,y,size}=frame
    const h=game.hoa,t=reduced.matches?5000:Math.max(0,now-began)
    const elapsed=reduced.matches?5000:Math.max(0,now-coinsAt)
    const stage=h.stage,bet=stage==='bet',peek=stage==='peek',result=stage==='result'
    const open=result&&t>=810
    const art=(key,u,v,w)=>put(key,cx+u*s,cy+v*s,w*s)
    const tap=(key,u,v,w)=>button(key,key,cx+u*s,cy+v*s,w*s)
    const lane=k=>(k-(game.count-1)/2)*100
    porcelainSet(h,t,frame)
    put('hoaTitle',cx,top,249*s)
    if(room){
      Book.seatAvatar(me,Math.max(safe[3]+22,cx-163*s),top,38*s)
      stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),cx+163*s,top,23*s)
    }
    if(stage==='shake'){art('shake',0,-18,171);return}
    if(cover){
      art('private',0,-78,224);Book.badge(me,cx,cy-11*s,18*s,190*s,true);tap('show',0,73,145)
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
      art(bet?'secret':peek?'peek':'plus3',0,-81,bet?200:peek?259:314)
    }
    if(!bet){
      game.bank.forEach((_,k)=>{
        const u=lane(k)
        Book.badge(k,cx+u*s,cy-51*s,11.5*s,90*s,k===h.actor)
        if(h.sides[k]<0){art('absent',u,6,94);return}
        art('door'+h.sides[k],u,-26,55)
        const v=open?h.delta[k]:h.paid[k]
        art('chip',u-22,5,23)
        stripNumber(v>0&&open?'+'+v:v,cx+(u+9)*s,cy+5*s,21*s)
        if(k===h.pending)art('pending',u,34,69)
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
    }else if(h.submitted)art('chose',0,73,126)
    else if(bet){
      const max=Math.min(game.bank[me],3)
      for(let n=1;n<=max;n++){
        ctx.globalAlpha=stake===n?1:.58
        tap('stake'+n,(n-(max+1)/2)*106,-15,stake===n?106:95)
        ctx.globalAlpha=1
      }
      tap('xiu',-133,61,149);tap('skip',0,61,105);tap('tai',133,61,149)
      art('chip',-15,107,23)
      stripNumber(game.bank[me],cx+14*s,cy+107*s,18*s)
    }else if(peek){
      art('fee',-144,78,82);stripNumber(Math.floor(h.paid[me]/2),cx-82*s,cy+78*s,20*s)
      tap('fold',5,78,113);tap('keep',125,78,113)
    }else{
      if(room?.names)Book.turnTag(h.actor,cx-127*s,cy+78*s,13*s,108*s)
      else art('your'+h.actor,-127,78,100)
      if(me===h.actor){tap('stop',-12,78,106);tap('add',117,78,138)}
      else art('waiting',54,78,211)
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
  return {prime,roll,hoa,celebrate,enter,live,coinStream,arrive(now){began=now}}
})()

'use strict'
// 2D Canvas HUD layer: sprite drawing/hit-testing, top wallet bar, turn action bar, quality toast.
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
function drawFunds(x,y,step,now){
  const scores=game.phase==='end'?PhoRules.ranking(game):null
  for(let i=0;i<game.count;i++)drawFund(i,x+i*step,y,step,scores,now)
}
function drawFund(i,cx,y,step,scores,now=performance.now()){
  const over=!!scores
  const active=!over&&game.current===i
  const amount=PhoRules.money(over?scores.find(row=>row.i===i).total:(travel?.before||game).bank[i])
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
    Book.label(amount,cx+20*k,y+10*k,15.5*k,48*k,'white')
    if(game.hero[i]>=0)regions.push({action:'inspect'+i,x:cx,y,w:step,h:wh})
    if(game.out[i]||!room.connected[i])put(game.out[i]?'suspended':'offline',cx,y+19*k,78*k)
  }else{
    put((active?'turn':'funds')+i,cx,y,step)
    if(game.hero[i]>=0){
      HeroArt.face(game.hero[i],cx-46*k,y-14*k,29*k)
      regions.push({action:'inspect'+i,x:cx,y,w:step,h:wh})
    }
    if(game.out[i]||room&&!room.connected[i])put(game.out[i]?'suspended':'offline',cx,y+21*k,82*k)
    Book.label(amount,cx+27*k,y+.5,15*k,43*k,'white')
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
      const seatY=seats>1?bottom-168*s:bottom-112*s
      if(seats>1)put('your'+first,mid,bottom-214*s,100*s)
      const slot=Math.min(111*s,width/4)
      for(let n=1;n<=4;n++)
        button('seat'+n,(seats===n?'seat':'idle')+n,mid+(n-2.5)*slot,seatY,slot)
      if(seats>1){
        paintRoundPicker(mid,bottom-119*s,Math.min(s,(width-8)/348),matchRounds,true)
        paintVariantPicker(mid,bottom-85*s,Math.min(s,(width-8)/332),matchVariant,true)
      }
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
    if(!game&&seats>1){button('draft','draft',mid,bottom-36*s,220*s);return}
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
  if(PhoRules.canBuy(game))slots.push(['buy','buy'])
  if(game.owner.some((_,x)=>PhoRules.canBuild(game,x)))slots.push(['build','build'])
  slots.push(['done','done'])
  const dx=Math.min(127*s,width/slots.length)
  slots.forEach(([action,key],i)=>{
    const bx=mid+(i-(slots.length-1)/2)*dx
    if(key==='buy'){
      const bp=PhoRules.buyPrice(game),bh=dx*(112/244)
      const pressed=downAction==='buy',sc=pressed?.955:hover==='buy'?1.045:1,by=cy+(pressed?1.5:0)
      Book.glass(bx-dx*.47*sc,by-bh*.47*sc,dx*.94*sc,bh*.94*sc,bh*.45*sc,{top:'#46d8f8',bot:'#126ec4',sheen:.28,lw:1.6,rim:'rgba(12,24,42,.58)',inRim:'#dff6ff'})
      Book.label('Mua · '+PhoRules.money(bp),bx,by+.5,16*s*sc,dx*.82*sc,'white')
      regions.push({action:'buy',x:bx,y:cy,w:Math.max(dx,44),h:Math.max(bh,44)})
    }else if(key==='done'&&typeof autoDone!=='undefined'&&autoDone?.at&&!autoDone.cancelled){
      const rem=clamp(Math.ceil((2000-(now-autoDone.at))/1000),1,2),bh=dx*(112/244)
      const pressed=downAction==='done',sc=pressed?.955:hover==='done'?1.045:1,by=cy+(pressed?1.5:0)
      Book.glass(bx-dx*.47*sc,by-bh*.47*sc,dx*.94*sc,bh*.94*sc,bh*.45*sc,{top:'#4ade80',bot:'#15803d',sheen:.28,lw:1.6,rim:'rgba(12,24,42,.58)',inRim:'#dcfce7'})
      Book.label('Xong · '+rem+'s',bx,by+.5,16*s*sc,dx*.82*sc,'white')
      regions.push({action:'done',x:bx,y:cy,w:Math.max(dx,44),h:Math.max(bh,44)})
    }else button(action,key,bx,cy,dx)
  })
  if(TownFx.caption(mid,cy-52*s))return
  const move=game.last,tags=[['art','your'+game.current]]
  if(move.stolen)tags.push(['pill','Cướp +'+PhoRules.money(move.stolen),'good'])
  if(move.bonus)tags.push(['pill','Thưởng +'+PhoRules.money(move.bonus),'good'])
  if(move.lap)tags.push(['pill','Qua đích +'+PhoRules.money(move.lap),'good'])
  if(move.rent!==undefined)tags.push(['pill',move.rent>0?'Thuê −'+PhoRules.money(move.rent):'Miễn thuê',move.rent>0?'bad':'good'])
  if(move.gold&&move.rent>0&&!move.capped)tags.push(['pill','Khu Vàng +1tr','bad'])
  if(move.end===30)tags.push(['pill','Phố đêm −2tr','bad'])
  if(move.end===42)tags.push(['pill','Xin lộc +3tr','good'])
  if(move.event)tags.push(['pill',PhoRules.moneySigned(move.event),move.event>0||move.ev?.cd?'good':'bad'])
  else if(move.ev?.id==='lotto0')tags.push(['pill','Vé trượt · 0đ','bad'])
  else if(move.ev?.id==='postCodFree')tags.push(['pill','Hoàn COD · 0đ','good'])
  if(move.ev?.cd)tags.push(['pill','−1V hồi chiêu','good'])
  if(move.ev?.id==='hmLantern')tags.push(['pill','Giảm 2tr xây','good'])
  if(move.stopped)tags.push(['art','tagbanana'])
  if(game.notice?.kind==='shield')tags.push(['art','blocked'])
  if(move.end===7)tags.push(['art','shielded'])
  if(move.end===54)tags.push(['art','immune'])
  if(move.policeDuty)tags.push(['pill','Trực chốt +'+PhoRules.money(move.policeDuty),'good'])
  if(move.jailed)tags.push(['art','jailed'])
  if(move.escaped)tags.push(['art','escaped'])
  if(move.jailedTurn)tags.push(['art','stayJail'])
  if(move.drew)tags.push(['art','newCard'])
  const gap=Math.min(135*s,width/tags.length)
  tags.forEach(([kind,val,tone],i)=>{
    const tx=mid+(i-(tags.length-1)/2)*gap,ty=cy-52*s
    if(kind==='art'){
      if(stickers[val])put(val,tx,ty,Math.min(gap,stickers[val][2]*s/2))
    }else{
      const pw=Math.min(gap-4,Math.max(84*s,val.length*7.8*s+22*s)),ph=28*s
      const topC=tone==='bad'?'rgba(190,28,58,.92)':'rgba(16,84,116,.92)'
      const botC=tone==='bad'?'rgba(116,14,38,.95)':'rgba(10,44,72,.95)'
      Book.glass(tx-pw/2,ty-ph/2,pw,ph,ph/2,{shadow:'rgba(6,16,32,.34)',dy:2,top:topC,bot:botC,sheen:.2,lw:1.3,rim:'rgba(12,24,42,.56)',inRim:tone==='bad'?'#fecdd3':'#d9f2ff'})
      Book.label(val,tx,ty+.5,13*s,pw-12,'white')
    }
  })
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
function paintVariantPicker(cx,y,s,currentVariant,interactive){
  const v=PhoRules.validVariant(currentVariant,true)?currentVariant:PhoRules.defaultVariant
  const h=Math.max(18,Math.min(27,25*s)),r=h/2,fs=clamp(h*.45,9.2,12.5)
  if(!interactive){
    const meta=TownLore.variantMeta[v]||TownLore.variantMeta.classic
    const w=Math.max(150,188*s)
    ctx.save()
    Book.glass(cx-w/2,y-h/2,w,h,r,{shadow:'rgba(6,16,32,.28)',dy:2,top:'rgba(16,58,96,.84)',bot:'rgba(9,32,58,.92)',sheen:.16,lw:1.3,rim:'rgba(12,24,42,.54)',inRim:'rgba(218,244,255,.45)',inLw:1,inPad:1.1})
    Book.label('Luật Phố: '+meta.short,cx,y+.5,fs,w-16,'#fffbe6')
    ctx.restore()
    return
  }
  const defs=[['classic','Chuẩn',54],['gold','Khu Vàng',70],['fast','Chiêu 4V',68],['combo','Combo +2tr',80],['random','🎲',34]]
  const gap=4*s,totalW=defs.reduce((a,d)=>a+d[2]*s,0)+(defs.length-1)*gap
  const hitH=Math.min(32,Math.round(h+Math.min(5,4*s)))
  let xCur=cx-totalW/2
  defs.forEach(([id,label,baseW])=>{
    const w=baseW*s,px=xCur+w/2,act='variant'+id,active=v===id
    const pressed=downAction===act,hot=!active&&hover===act&&!pressed,py=y+(pressed?1.2:0)
    ctx.save()
    if(pressed){ctx.translate(px,py);ctx.scale(.96,.96);ctx.translate(-px,-py)}
    const top=active?'#f59e0b':hot?'rgba(28,92,146,.92)':'rgba(16,58,96,.86)'
    const bot=active?'#c9620a':hot?'rgba(14,50,86,.96)':'rgba(9,32,58,.93)'
    const inRim=active?'#fff2a8':hot?'rgba(255,244,200,.72)':'rgba(218,244,255,.45)'
    Book.glass(px-w/2,py-h/2,w,h,r,{shadow:'rgba(6,16,32,.28)',dy:2,top,bot,sheen:active?.26:.16,lw:1.3,rim:'rgba(12,24,42,.56)',inRim,inLw:active?1.4:1,inPad:1.1})
    Book.label(label,px,py+.5,fs,w-8,active?'#fffdf0':'#f2f7ff')
    ctx.restore()
    regions.push({action:act,x:px,y,w:Math.max(w,28),h:hitH})
    xCur+=w+gap
  })
}
function paintEmoteUi(now){
  if(!room||!game||game.phase==='end'||game.out?.[me]||cover||Entry.visible||Book.open||MatchHud.open||menu||gallery>=0||travel||rolling||Show.hoaGuideOpen)return
  const board=!['pick','hoa','rps'].includes(game.phase),pick=game.phase==='pick'
  const bx=W-safe[1]-29
  const by=pick?H-safe[2]-26:board&&portrait?H-safe[2]-166*scale:board?safe[0]+walletLayout().bottom+16:safe[0]+68
  const cooling=now<emoteUntil,pressed=downAction==='emoteToggle',hot=hover==='emoteToggle'&&!pressed
  const sz=34*(pressed?.95:hot?1.05:1)
  ctx.save()
  if(cooling)ctx.globalAlpha=.55
  Book.glass(bx-sz/2,by-sz/2,sz,sz,sz/2,{shadow:'rgba(6,16,32,.36)',dy:2,top:emoteOpen?'#f59e0b':'rgba(18,68,112,.9)',bot:emoteOpen?'#b45309':'rgba(10,34,62,.94)',sheen:.22,lw:1.4,rim:'rgba(12,24,42,.58)',inRim:emoteOpen?'#fef08a':'rgba(218,244,255,.55)'})
  Book.label('💬',bx,by+.5,16,28,'white')
  ctx.restore()
  regions.push({action:'emoteToggle',x:bx,y:by,w:44,h:44})
  if(!emoteOpen)return
  const keys=['haha','salty','mercy','gg'],pw=104,ph=30,gap=6
  const sx=Math.max(safe[3]+8,bx-26-(pw*2+gap)),up=(board&&portrait)||pick,sy=up?by-(ph+gap):by
  keys.forEach((k,idx)=>{
    const col=idx%2,row=Math.floor(idx/2)
    const cx=sx+col*(pw+gap)+pw/2,cy=sy+row*(ph+gap)
    const spec=EMOTE_UI[k],act='emote:'+k
    const pr=downAction===act,ht=hover===act&&!pr,sc=pr?.95:ht?1.04:1
    ctx.save()
    if(cooling)ctx.globalAlpha=.55
    Book.glass(cx-pw*sc/2,cy-ph*sc/2,pw*sc,ph*sc,ph*sc/2,{shadow:'rgba(6,16,32,.4)',dy:2,top:spec.top,bot:spec.bot,sheen:.24,lw:1.4,rim:'rgba(12,24,42,.6)',inRim:spec.rim})
    Book.label(spec.label,cx,cy+.5,12.5*sc,pw-12,'white')
    ctx.restore()
    regions.push({action:act,x:cx,y:cy,w:Math.max(pw,44),h:Math.max(ph,36)})
  })
}
function paintEmoteBubbles(now){
  if(!game||game.phase==='end'||Entry.visible||Book.open||gallery>=0||Show.hoaGuideOpen)return
  const hasTopWallets=!['hoa','rps'].includes(game.phase)
  const wl=hasTopWallets?walletLayout():null,left=safe[3]+9
  for(let i=0;i<game.count;i++){
    const em=emotes[i]
    if(!em||game.out?.[i])continue
    const t=now-em.start
    if(t<0||t>=em.dur){emotes[i]=null;continue}
    const spec=EMOTE_UI[em.kind]
    if(!spec)continue
    const a=reduced.matches?1:Math.min(1,t/140,(em.dur-t)/280)
    const pop=reduced.matches||t>200?1:.8+.2*(t/200)
    const txt=(hasTopWallets?'':room?.names?.[i]?room.names[i]+': ':'')+spec.label
    ctx.save()
    ctx.font='bold 12px Arial, sans-serif'
    const pw=Math.min(148,ctx.measureText(txt).width+20),ph=26
    const rawX=hasTopWallets?left+wl.offset+(i+.5)*wl.cell:safe[3]+(W-safe[1]-safe[3])*(i+.5)/game.count
    const bx=clamp(rawX,safe[3]+pw/2+4,W-safe[1]-pw/2-4)
    const by=hasTopWallets?safe[0]+wl.bottom+ph*.5+2:safe[0]+(H<=400?54:78)
    ctx.globalAlpha=Math.max(0,a)
    ctx.translate(bx,by);ctx.scale(pop,pop)
    Book.glass(-pw/2,-ph/2,pw,ph,ph/2,{shadow:'rgba(6,16,32,.36)',dy:2,top:spec.top,bot:spec.bot,sheen:.22,lw:1.3,rim:'rgba(12,24,42,.58)',inRim:spec.rim})
    Book.label(txt,0,.5,12,pw-10,'white')
    ctx.restore()
  }
}

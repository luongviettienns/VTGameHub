'use strict'
// Server snapshots and same-device play use the same view, including sealed votes.
let gallery=-1,displayStage,heading=0
let room=null,localGame=null,me=0,busy='',request=0,closeAt=0,lastSecond=-1
let menu='',menuAt=0,aim=null,cover=false,stake=1,problem=0
const extras=new Image()
extras.src='extras.webp'
function watchRoom(){
  if(location.protocol==='file:')return
  try {room=JSON.parse(sessionStorage.getItem('vt.room'))}catch{}
  Live.ready()
  if(room?.mode!=='typhu'){room=null;Entry.open();return}
  connectTable()
  sendRoom('sync')
}
function connectTable(){
  Live.watch('typhu',()=>room,()=>{
    if(busy)return false
    sendRoom('sync')
    return true
  })
}
async function sendRoom(op,args={}){
  const entering=op==='create'||op==='join'
  if((!room&&!entering)||busy&&!(busy==='sync'&&op!=='sync'))return
  const id=++request
  busy=op
  try{
    const data=await Live.rpc('/typhu-api',{code:room?.code,key:room?.key,match:room?.match,op,...args})
    if(id!==request)return
    if(data.left||data.error&&op==='sync'){
      Live.close();room=null;sessionStorage.removeItem('vt.room');location.replace('../../');return
    }
    if(data.error)throw Error(data.error)
    if(VT.followRoom(data,'typhu'))return
    const changed=room?.match!==data.match
    room=data;me=data.i
    if(entering){Entry.close();connectTable()}
    Live.tools(room,sendRoom)
    if(changed){game=null;menu='';cover=false;aim=null;MatchHud.close();Show.resetGuide()}
    receive(data.state)
  }catch(err){
    if(id!==request)return
    if(entering){Entry.error(err.message);return}
    guide.textContent=err.message
    problem=performance.now()+1900;dirty=true
    setTimeout(()=>sendRoom('sync'),900)
  }finally{if(id===request)busy=''}
}
// Use the same stored profile and session as the Hub. All input is on the game canvas.
const Entry=(()=>{
  let screen='',code='',message='',openedAt=0
  const keys='0123456789ABCDEF'
  const open=()=>{screen='main';code=message='';openedAt=performance.now();dirty=true}
  function animating(now){return !!(screen&&quality&&!reduced.matches&&now-openedAt<210)}
  function input(action){
    if(action==='entryMenu'){picking=false;overview();open();return true}
    if(!screen)return false
    if(busy)return true
    if(action==='home')return false
    message=''
    if(action==='close'||action==='back')open()
    if(action==='exploreMap'||action==='passPlay'){
      screen=''
      seats=1;first=0
      if(action==='passPlay'){
        seats=4;first=Math.floor(Math.random()*4);picking=true
        queueCinema()
      }
      overview()
    }
    if(action==='joinRoom'){screen='code';openedAt=performance.now()}
    if(action==='erase')code=code.slice(0,-1)
    if(/^key[0-9A-F]$/.test(action)&&code.length<6)code+=action.slice(3)
    if(action==='createRoom'||action==='connect'){
      const join=action==='connect'
      if(join&&code.length!==6){message='Nhập đủ 6 ký tự';return true}
      sendRoom(join?'join':'create',{code:join?code:undefined,name:VT.name,
        character:join&&!VT.chosen?null:VT.cast})
    }
    return true
  }
  function paintGlassCard(cx,cy,cw,ch,rad,now){
    const l=cx-cw/2,t=cy-ch/2
    ctx.save()
    Book.glass(l,t,cw,ch,rad,{shadow:'rgba(5,14,30,.46)',dy:6,top:'rgba(16,46,82,.78)',mid:'rgba(10,30,58,.82)',bot:'rgba(7,20,42,.88)',sheen:.16,sheenH:.44,lw:1.5,rim:'rgba(218,244,255,.42)'})
    // High-tier subtle moving glass sheen sweep + warm top hairline
    if(quality&&quality>=2&&!reduced.matches){
      const p=((now%4200)/4200)
      if(p<.24){
        ctx.save()
        ctx.beginPath();ctx.roundRect(l+1,t+1,cw-2,ch-2,Math.max(4,rad-1));ctx.clip()
        const sx=l-cw*.3+(p/.24)*(cw*1.6)
        ctx.translate(sx,cy);ctx.rotate(.36)
        const sw=ctx.createLinearGradient(-34,0,34,0)
        sw.addColorStop(0,'rgba(255,255,255,0)');sw.addColorStop(.5,'rgba(255,255,255,.11)');sw.addColorStop(1,'rgba(255,255,255,0)')
        ctx.fillStyle=sw;ctx.fillRect(-34,-ch,68,ch*2)
        ctx.restore()
      }
    }
    ctx.beginPath();ctx.moveTo(l+rad,t+1.5);ctx.lineTo(l+cw-rad,t+1.5)
    ctx.lineWidth=1.4;ctx.strokeStyle='rgba(255,244,200,.52)';ctx.stroke()
    ctx.restore()
  }
  function paint(now=performance.now()){
    if(!screen)return
    regions=[]
    ctx.save()
    ctx.fillStyle='rgba(8,22,46,.52)'
    ctx.fillRect(0,0,W,H)
    ctx.restore()
    const k=quality&&!reduced.matches?Math.min(1,Math.max(0,(now-openedAt)/180)):1
    const ease=1-(1-k)**3
    const s=Math.min(1.24,(W-safe[1]-safe[3]-18)/416,(H-safe[0]-safe[2]-22)/388)
    const x=(W+safe[3]-safe[1])/2,y=(H+safe[0]-safe[2])/2
    const cw=(screen==='main'?402:406)*s,ch=(screen==='main'?350:326)*s
    ctx.save()
    ctx.globalAlpha=ease
    ctx.translate(x,y+(1-ease)*12*s)
    ctx.scale(.94+.06*ease,.94+.06*ease)
    ctx.translate(-x,-y)
    paintGlassCard(x,y+8*s,cw,ch,26*s,now)
    function btn(k,dx,dy,w,key=k){
      button(k,key,x+dx*s,y+dy*s,w*s,Math.min(44,46*s))
    }
    if(screen==='main'){
      // 4 Blender 3D hero cutouts warmly flanking the logo!
      const narrow=W<480
      const hSz=(narrow?64:84)*s
      const bob=i=>quality&&!reduced.matches?Math.sin(idleTime*2.3+i*1.4)*3.2*s:0
      const casts=[
        [0,x-(narrow?156:172)*s,y-92*s+bob(0),-.10,false],
        [1,x-(narrow?118:132)*s,y-116*s+bob(1),-.04,false],
        [2,x+(narrow?118:132)*s,y-116*s+bob(2),.04,true],
        [3,x+(narrow?156:172)*s,y-92*s+bob(3),.10,true],
      ]
      for(const [id,hx,hy,rot,flip] of casts){
        ctx.save()
        ctx.translate(hx,hy)
        ctx.fillStyle='rgba(255,244,200,.14)'
        ctx.beginPath();ctx.arc(0,0,hSz*.40,0,Math.PI*2);ctx.fill()
        ctx.rotate(rot)
        if(flip)ctx.scale(-1,1)
        put('cut'+id,0,0,hSz)
        ctx.restore()
      }
      put('logo',x,y-108*s,244*s)
      btn('createRoom',-89,-10,174)
      btn('joinRoom',89,-10,174)
      btn('passPlay',-72,52,198)
      btn('book',100,52,140,'guideBook')
      btn('exploreMap',0,113,226,'explore')
    }else{
      put('banner',x,y-110*s,292*s)
      Book.label('Mã phòng  '+code.padEnd(6,'·').split('').join(' '),x,y-110*s,21*s,270*s,'white')
      for(let i=0;i<16;i++)btn('key'+keys[i],(i%8-3.5)*47,-40+Math.floor(i/8)*54,47)
      btn('back',-145,92,50)
      btn('erase',-57,92,98)
      btn('connect',81,92,161)
    }
    const note=busy?'Đang kết nối…':message||(screen==='main'&&portrait&&touchScreen.matches?'Xoay ngang để nhìn rõ bàn cờ':'')
    if(note)Book.label(note,x,y+162*s,16*s,354*s,'white')
    ctx.restore()
    if(screen==='main')button('home','home',W-safe[1]-29,safe[0]+29,44)
  }
  addEventListener('paste',e=>{
    if(screen!=='code'||busy)return
    const text=e.clipboardData.getData('text').trim().toUpperCase()
    if(/^[0-9A-F]{6}$/.test(text)){code=text;message='';dirty=true}
  })
  return {open,input,paint,paintGlassCard,animating,close(){screen=''},get visible(){return !!screen},
    error(text){message=text;dirty=true},
    key(k){return screen==='code'&&({Backspace:'erase',Enter:'connect'}[k]||(/^[0-9a-f]$/i.test(k)?'key'+k.toUpperCase():''))}}
})()

function localView(){
  const g=localGame,h=g.hoa
  me=g.current
  if(h?.stage==='bet')me=h.bets.indexOf(null)
  if(h?.stage==='peek')me=h.fold.indexOf(null)
  if(h?.stage==='raise')me=h.actor
  cover=h?.stage==='bet'||h?.stage==='peek'
  stake=1
  receive(structuredClone(PhoGame.view(g,me)))
}
function receive(snapshot){
  const old=game,now=performance.now()
  if(!snapshot||snapshot.phase==='hoa'||snapshot.phase==='end'){Book.close();MatchHud.close()}
  else if(old?.turn!==snapshot?.turn||old?.phase!==snapshot?.phase){Book.close(false);MatchHud.close()}
  Sound.change(old,snapshot)
  Show.enter(old,snapshot,now)
  TownFx.change(old,snapshot,now)
  game=snapshot
  if(!game||old?.turn!==game.turn||old.phase!==game.phase)gallery=-1
  if(!game){
    picking=building=false;travel=rolling=null;player=0;seats=1;dirty=true;overview();return
  }
  if(!old)queueCinema()
  closeAt=now+game.ms
  const same=old&&old.rev===game.rev&&old.turn===game.turn
  if(!same){
    aim=null;menu='';building=false;stake=1
    picking=game.phase==='choose'
    rolling=travel=null
    player=game.pos[game.current]
    if(game.last&&old?.phase==='choose'&&old.turn===game.turn&&game.last.seq===game.turn){
      player=game.last.start
      rolling={...game.last,start:now-(game.elapsed||0),before:old}
    }
    if(!old||old.turn!==game.turn||rolling||old.phase==='pick')overview()
    else setCamera()
    guide.textContent=rolling?'Đang tung xúc xắc':'P'+(game.current+1)+' · '+stops[player].name+' · '+game.bank[game.current]+' vàng'
  }
  dirty=true
}
function submit(op,fields={}){
  const action={op,...fields}
  if(room)return sendRoom('act',{action,rev:game.rev})
  if(PhoGame.act(localGame,me,action))localView()
}
function playAction(key){
  if(key==='room'){
    const panel=document.getElementById('room-tools')
    if(panel){
      const next=!panel.open
      panel.open=next
      if(next){
        const guard=e=>{if(!panel.contains(e.target))e.stopImmediatePropagation()}
        document.addEventListener('click',guard,{capture:true,once:true})
        setTimeout(()=>document.removeEventListener('click',guard,{capture:true}),250)
      }
    }
    return
  }
  if(room&&!game){
    if(key==='invite')VT.copyInvite(room.code,guide)
    if(key==='startGame')sendRoom('start')
    if(room.host===me){
      const cur=room.rounds??PhoRules.defaultRounds
      const [minR,maxR]=PhoRules.roundRange
      let next=cur
      if(key==='roundsDec')next=Math.max(minR,cur-1)
      else if(key==='roundsInc')next=Math.min(maxR,cur+1)
      else if(/^rounds(\d+)$/.test(key))next=Number(key.slice(6))
      if(PhoRules.validRounds(next)&&next!==cur)sendRoom('rounds',{rounds:next})
    }
    return
  }
  if(!game)return
  if(/^inspect[0-3]$/.test(key)){
    gallery=Number(key.slice(7));heading=-.097
    return
  }
  if(key==='again'){
    if(room)return sendRoom('lobby')
    localGame=game=null;player=0;picking=true;seats=1;first=0;MatchHud.close();Show.resetGuide();overview();return
  }
  if(cover){if(key==='show')cover=false;return}
  if(game.phase==='hoa'){
    if(key.startsWith('stake'))stake=Number(key.slice(5))
    if(['tai','xiu','skip'].includes(key))submit('bet',{side:key==='skip'?-1:Number(key==='tai'),n:key==='skip'?0:stake})
    if(['keep','fold','stop','add','resume'].includes(key))submit(key)
    return
  }
  const tile=key.startsWith('tile')?Number(key.slice(4)):-1
  if(tile>=0&&!building&&!aim&&!menu&&(me!==game.current||!['swap','fly'].includes(game.phase))){
    TownFx.inspect(tile)
    return
  }
  if(me!==game.current)return
  if(key==='cancel'||key==='close'){aim=null;menu='';building=false;return}
  if(game.phase==='pick'){
    if(/^hero[0-3]$/.test(key))submit('pick',{target:Number(key.slice(4))})
    return
  }
  if(key==='skip'){submit('skip');return}
  if(aim||['swap','fly'].includes(game.phase)){
    const t=key.startsWith('rival')?Number(key.slice(5)):tile
    if(PhoGame.targets(game,aim?.kind||game.phase).includes(t)&&
       (tile>=0)===tileAim())submit(aim?.op||game.phase,{target:t,card:aim?.kind})
    return
  }
  if(building){
    if(PhoRules.canBuild(game,tile))submit('build',{target:tile})
    return
  }
  if(['hand','skill'].includes(key)){if(key==='hand')TownFx.seenHand(me);menu=key;menuAt=performance.now();return}
  if(key==='use'||key.startsWith('cardUse')){
    const op=key==='use'?'skill':'card'
    const kind=op==='skill'?PhoGame.powers[game.hero[me]]:game.hand[me][Number(key.slice(7))]
    if(['donate','reverse'].includes(kind))submit(op)
    else if(PhoGame.targets(game,kind).length){aim={kind,op};menu=''}
    return
  }
  if(menu)return
  if(key==='build')building=true
  if(['buy','done'].includes(key))submit(key)
  if(/^go[0-2]$/.test(key)&&game.phase==='choose'&&!game.plain[me])submit('roll',{mode:PhoRules.modes[Number(key.slice(2))]})
  if(key==='plain'&&game.phase==='choose'&&game.plain[me])submit('roll',{mode:'P'})
}
function tileAim(){
  return ['fly','banana','deal','bomb'].includes(aim?.kind||game?.phase)
}
function stripNumber(value,x,y,size){
  const str=String(value)
  for(let j=0;j<str.length;j++)put('digit'+str[j],x+(j-(str.length-1)/2)*size*.83,y,size)
}
function dimTable(){
  regions=[]
  ctx.save()
  ctx.fillStyle='rgba(8,22,46,.56)'
  ctx.fillRect(0,0,W,H);ctx.restore()
}
function paintRoundPicker(cx,y,s,currentRounds,interactive){
  const h=Math.max(24,28*s),r=h/2,fs=clamp(h*.48,10.5,13.5)
  if(!interactive){
    const w=Math.max(132,154*s)
    ctx.save()
    Book.glass(cx-w/2,y-h/2,w,h,r,{shadow:'rgba(6,16,32,.28)',dy:2,top:'rgba(16,58,96,.84)',bot:'rgba(9,32,58,.92)',sheen:.16,lw:1.3,rim:'rgba(12,24,42,.54)',inRim:'rgba(218,244,255,.45)',inLw:1,inPad:1.1})
    Book.label('Số vòng: '+currentRounds+' vòng',cx,y+.5,fs,w-16,'#fffbe6')
    ctx.restore()
    return
  }
  const presets=PhoRules.roundPresets,[minR,maxR]=PhoRules.roundRange
  const pw=40*s,g=5*s,gg=10*s,bw=28*s,vw=74*s,sg=4*s
  const totalW=presets.length*pw+(presets.length-1)*g+gg+bw*2+vw+sg*2
  const hitH=Math.max(34,h+6)
  let xCur=cx-totalW/2
  const drawPill=(w,text,active,action,disabled=false)=>{
    const px=xCur+w/2
    const pressed=!!(action&&!disabled&&typeof downAction!=='undefined'&&downAction===action)
    const hot=!!(action&&!disabled&&hover===action&&!pressed)
    const py=y+(pressed?1.2:0)
    ctx.save()
    if(disabled)ctx.globalAlpha=.45
    if(pressed){ctx.translate(px,py);ctx.scale(.96,.96);ctx.translate(-px,-py)}
    const top=active?'#f59e0b':hot?'rgba(28,92,146,.92)':'rgba(16,58,96,.86)'
    const bot=active?'#c9620a':hot?'rgba(14,50,86,.96)':'rgba(9,32,58,.93)'
    const inRim=active?'#fff2a8':hot?'rgba(255,244,200,.72)':'rgba(218,244,255,.45)'
    Book.glass(px-w/2,py-h/2,w,h,r,{shadow:'rgba(6,16,32,.28)',dy:2,top,bot,sheen:active?.26:.16,lw:1.3,rim:'rgba(12,24,42,.56)',inRim,inLw:active?1.4:1,inPad:1.1})
    Book.label(text,px,py+.5,fs,w-8,active?'#fffdf0':'#f2f7ff')
    ctx.restore()
    if(action&&!disabled)regions.push({action,x:px,y,w:Math.max(w,28),h:hitH})
    xCur+=w
  }
  presets.forEach((n,idx)=>{
    if(idx)xCur+=g
    drawPill(pw,String(n),currentRounds===n,'rounds'+n)
  })
  xCur+=gg
  drawPill(bw,'−',false,'roundsDec',currentRounds<=minR)
  xCur+=sg
  drawPill(vw,currentRounds+' vòng',!presets.includes(currentRounds),'')
  xCur+=sg
  drawPill(bw,'+',false,'roundsInc',currentRounds>=maxR)
}
function roomHud(now=performance.now()){
  dimTable()
  const s=Math.min((W-20)/460,(H-20)/426,1.22),cx=W/2,cy=H/2
  Entry.paintGlassCard(cx,cy+16*s,446*s,404*s,26*s,now)
  put('logo',cx,cy-128*s,256*s)
  if(!room.names){put('join',cx,cy,199*s);return}
  put('yourRoom',cx-69*s,cy-60*s,118*s)
  stripNumber(room.code,cx+62*s,cy-60*s,22*s)
  const n=room.names.length
  for(let i=0;i<n;i++){
    const x=cx+(i-(n-1)/2)*105*s
    Book.avatar(i,x,cy-12*s,48*s)
    Book.nick(i,x,cy+22*s,17*s,99*s)
    put(!room.connected[i]?'offline':!room.ready[i]?'waiting':me===i?'me':'readySeat',x,cy+47*s,99*s)
  }
  paintRoundPicker(cx,cy+80*s,s,room.rounds??PhoRules.defaultRounds,room.host===me)
  button('book','manual',safe[3]+29,safe[0]+29,46)
  button('invite','invite',cx-119*s,cy+122*s,125*s)
  button('room','room',cx,cy+122*s,105*s)
  button('home','home',cx+106*s,cy+119*s,54*s)
  if(room.host===me&&Live.canStart(room))button('startGame','startGame',cx,cy+176*s,158*s)
  else put('waiting',cx,cy+174*s,201*s)
}
function draftHud(){
  dimTable()
  const cols=W/H>1.27?4:2,rows=4/cols
  const w=Math.min((W-safe[1]-safe[3]-12)/cols,(H-safe[0]-safe[2]-94)/(rows*1.5),298)
  const y=H/2-w*.75*rows+8,s=Math.min(1.2,W/391,H/365)
  put('selectHero',W/2-51*s,y-30*s,179*s)
  if(room)Book.nick(game.current,W/2+92*s,y-30*s,18*s,109*s)
  else put('your'+game.current,W/2+95*s,y-30*s,99*s)
  for(let i=0;i<4;i++){
    const x=W/2+(i%cols-(cols-1)/2)*w,cy=y+(Math.floor(i/cols)+.5)*w*1.5
    const taken=game.hero.indexOf(i)
    if(taken<0&&game.current===me)button('hero'+i,'hero'+i,x,cy,w*.969)
    else{
      ctx.globalAlpha=taken<0?1:.55;put('hero'+i,x,cy,w*.969);ctx.globalAlpha=1
      if(taken>=0)Book.badge(taken,x,cy,Math.max(12,w*.095),w*.86,false)
    }
  }
  put('hintHero',W/2,y+rows*w*1.5+19*s,Math.min(W-14,465*s))
}
function inventory(now=performance.now()){
  dimTable()
  const i=game.current,skill=menu==='skill'
  const data=skill?['hero'+game.hero[i]]:game.hand[i].map(k=>'card'+k)
  const n=data.length,cx=W/2,cy=H/2
  const w=Math.min((W-16)/Math.max(1,n),(H-118)/(skill?1.5:1.18),262)
  const row=cy+w*(skill?.75:.59)
  const k=quality&&!reduced.matches?Math.min(1,Math.max(0,(now-menuAt)/180)):1
  const ease=1-(1-k)**3
  ctx.save()
  ctx.globalAlpha=ease
  ctx.translate(cx,cy+(1-ease)*12)
  ctx.scale(.93+.07*ease,.93+.07*ease)
  ctx.translate(-cx,-cy)
  if(!n)put('emptyHand',cx,cy-41,157)
  data.forEach((key,j)=>{
    const x=cx+(j-(n-1)/2)*w,kind=skill?PhoGame.powers[game.hero[i]]:game.hand[i][j]
    put(key,x,cy-27,w*.96)
    if(!skill){
      const src=TownFx.cardSource(i,j)
      if(src){
        const tag='Từ: '+src
        const fs=Math.max(10.5,Math.min(13,w*.058))
        const py=Math.max(safe[0]+15,cy-27-w*.555-12)
        ctx.save()
        ctx.font='bold '+fs+'px Arial, sans-serif'
        const pw=Math.min(w*.94,ctx.measureText(tag).width+18),ph=fs*1.62
        ctx.fillStyle='rgba(12,38,68,.92)'
        ctx.beginPath();ctx.roundRect(x-pw/2,py-ph/2,pw,ph,ph/2);ctx.fill()
        ctx.lineWidth=1.2;ctx.strokeStyle='rgba(255,232,140,.72)';ctx.stroke()
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4bd'
        ctx.fillText(tag,x,py+.5,pw-12)
        ctx.restore()
      }
    }
    let reason=''
    if(kind==='shield')reason='shielded'
    else if(game.spent||game.plain[i])reason='taken'
    else if(skill&&!PhoGame.unlocked(game,i))reason=game.uses[i]===2?'taken':PhoGame.round(game)-game.usedAt[i]<=1?'cool':'unlock'
    else if(!['reverse','donate'].includes(kind)&&!PhoGame.targets(game,kind).length)reason='noTarget'
    if(reason)put(reason,x,row,Math.min(w-5,stickers[reason][2]/2))
    else button(skill?'use':'cardUse'+j,'use',x,row,Math.min(127,w))
  })
  button('cancel','cancel',cx,n?row+50:cy+34,106)
  ctx.restore()
}
function targetHud(mid,bottom,s,width){
  const kind=aim?.kind||game.phase,list=PhoGame.targets(game,kind)
  const y=bottom-32*s,tiles=tileAim()
  const label=kind==='fly'?'fly':kind==='swap'&&!aim?'swap':tiles?'choosePlot':'chooseSeat'
  put(label,mid,y-52*s,Math.min(width,stickers[label][2]*s/2))
  const dx=Math.min(102*s,width/(tiles?1:list.length+1))
  if(!tiles)list.forEach((k,j)=>{
    const x=mid+(j-list.length/2)*dx
    button('rival'+k,'face'+game.hero[k],x,y,58*s)
    Book.badge(k,x,y+22*s,11.5*s,Math.max(58*s,dx*.94),false)
  })
  const cancel=aim?'cancel':'skip'
  button(cancel,cancel,mid+(tiles?0:list.length*dx/2),y,dx)
}
function overlay(now){
  if(!game&&!room)return
  if(gallery>=0){portraitHud(now);return}
  if(!game)roomHud(now)
  else if(!travel&&!rolling){
    if(game.phase==='pick')draftHud()
    else if(menu)inventory(now)
  }
  if(room&&game){
    if(game.phase==='pick')Book.seatAvatar(me,safe[3]+23,safe[0]+27,36)
    const y=safe[0]+25,x=safe[3]+28
    if(!['pick','hoa'].includes(game.phase)&&!menu){
      button('room','room',x+9,y,71)
      Book.seatAvatar(me,x+64,y,34)
    }
    if(game.phase!=='end')stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),
      game.phase==='pick'||game.phase==='hoa'||menu?W-safe[1]-23:x+101,y,17)
  }
  if(problem>now)put('error',W/2,H/2,Math.min(282,W-10))
}


// The detail viewer reuses the same vertex buffers. It replaces the world pass while open.
function renderPortrait(){
  const id=game.hero[gallery]
  if(!displayStage){
    const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{ratio:{value:1},tint:{value:new T.Color()},height:{value:1}},
      vertexShader:`varying vec2 p;
        void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
      fragmentShader:`varying vec2 p;
        uniform vec3 tint;
        uniform float ratio,height;
        void main(){
          vec2 q=p*vec2(ratio,1.)*height;
          float d=length(q);
          float rays=smoothstep(-.09,.09,sin(18.*atan(q.y,q.x+.0001)+d*.45));
          vec3 c=mix(vec3(1.,.91,.62),tint,smoothstep(.08,1.5,d));
          c=mix(c,vec3(1.,.96,.7),.14*rays);
          float floorDist=length((q+vec2(0.,.984))*vec2(1.,5.9));
          c=mix(c,vec3(1.,.927,.69),.9*(1.-smoothstep(.91,.93,floorDist)));
          c=mix(c,tint,.52*(1.-smoothstep(.81,.83,floorDist)));
          c=mix(c,vec3(.3,.14,.29),.4*(1.-smoothstep(.31,.71,floorDist)));
          gl_FragColor=vec4(c,1.);
        }`,
      depthWrite:false,depthTest:false
    }))
    backdrop.frustumCulled=false;backdrop.renderOrder=-10
    const figure=models.hero0.clone(),stage=new T.Scene()
    stage.add(backdrop,figure)
    displayStage={stage,figure,uniforms:backdrop.material.uniforms,cam:new T.OrthographicCamera(-1,1,1,-1,.1,30)}
  }
  const {stage,figure,uniforms,cam}=displayStage
  const aspect=W/H,h=H/Math.max(80,Math.min(H-170,W*1.05))*1.07
  const center=1.015-18*h/H
  cam.left=-h*aspect;cam.right=h*aspect;cam.top=h;cam.bottom=-h
  cam.position.set(0,center+1.64,10);cam.lookAt(0,center,0);cam.updateProjectionMatrix()
  uniforms.height.value=h;uniforms.ratio.value=aspect
  uniforms.tint.value.setHex([0xff9f6e,0xf8a3ff,0xffce66,0x78daff][id])
  figure.geometry=models['hero'+id].geometry
  figure.position.set(0,0,0);figure.rotation.set(0,heading,0);figure.scale.setScalar(1);figure.visible=true
  renderer.render(stage,cam)
}
function portraitHud(now){
  const id=game.hero[gallery],cx=W/2,sz=Math.min(1.25,W/422,H/461)
  const s=Math.min(W*.32,(H-122)*.43)
  for(const [dx,dy,w] of [[-1.04,-.66,27],[.93,-.39,18],[-.96,.65,13],[1.09,.31,29]])
    put('spark',cx+dx*s,H/2+dy*s,w*sz)
  put('heroName'+id,cx,safe[0]+31*sz,267*sz)
  Book.badge(gallery,safe[3]+68,safe[0]+31,16.5*Math.min(1,sz),124,gallery===game.current)
  button('close','close',W-safe[1]-33,safe[0]+31,48)
  put('caption'+id,cx,H-safe[2]-49*sz,Math.min(W-8,356*sz))
  const d=Math.min(W*.42,344)
  button('back','back',cx-d,H*.48,Math.max(39,54*sz))
  button('next','next',cx+d,H*.48,Math.max(39,54*sz))
  if(W>600)put('drag',W-99,H-39,147*sz)
  if(room&&game.phase!=='end')stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),32,75,17)
}

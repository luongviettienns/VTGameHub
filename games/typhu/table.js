'use strict'
// Server snapshots and same-device play use the same view, including sealed votes.
let gallery=-1,displayStage,heading=0,draftFocus=0
let room=null,localGame=null,me=0,busy='',request=0,closeAt=0,lastSecond=-1
let menu='',menuAt=0,aim=null,cover=false,stake=PhoRules.unit,rpsExtra=0,problem=0
const EMOTE_UI={
  haha:{label:'Haha 😆',top:'#f59e0b',bot:'#b45309',rim:'#fef08a'},
  salty:{label:'Cay cú 😤',top:'#e11d48',bot:'#881337',rim:'#fecdd3'},
  mercy:{label:'Xin tha 🙏',top:'#0284c7',bot:'#1e3a8a',rim:'#bae6fd'},
  gg:{label:'Quá đỉnh 🔥',top:'#16a34a',bot:'#14532d',rim:'#bbf7d0'},
}
const emotes=[null,null,null,null]
let emoteOpen=false,emoteUntil=0
function clearEmotes(){emotes.fill(null);emoteOpen=false;emoteUntil=0}
function triggerEmote(i,kind,now=performance.now()){
  if(!game||game.phase==='end'||game.out?.[i]||!Object.hasOwn(EMOTE_UI,kind))return false
  emotes[i]={kind,start:now,dur:2200}
  dirty=true
  return true
}
function sendEmote(kind){
  const now=performance.now()
  emoteOpen=false
  if(!room||!game||game.phase==='end'||game.out?.[me]||now<emoteUntil||!Object.hasOwn(EMOTE_UI,kind))return
  emoteUntil=now+3000
  triggerEmote(me,kind,now)
  Live.rpc('/typhu-api',{code:room.code,key:room.key,match:room.match,op:'emote',action:kind}).catch(()=>{})
}
const extras=new Image()
extras.src='extras.webp'
const HeroArt=(()=>{
  const list=[
    {id:0,power:'reverse',name:'Boy Phố',short:'Boy Phố',role:'Tốc độ',tag:'BP',icon:'🏍',skill:'Bốc đầu',hint:'Đi lùi · miễn thuê (kể cả Lv2)',tip:'Thêm luân phiên 3tr và 2tr',hi:'#ff7040',lo:'#c32546',tint:0xff9f6e,roleCol:'#f97316'},
    {id:1,power:'donate',name:'Streamer Khô Gà',short:'Khô Gà',role:'Kinh tế',tag:'KG',icon:'🎙',skill:'Livestream xin donate',hint:'Nhận 2tr · lượt lẻ lấy 1tr',tip:'Từ người giàu nhất (Khiên chặn)',hi:'#f974d4',lo:'#753ac4',tint:0xf8a3ff,roleCol:'#d946ef'},
    {id:2,power:'rob',name:'Tên Cướp 36',short:'Cướp 36',role:'Phá đám',tag:'36',icon:'💰',skill:'Việc nhẹ lương cao',hint:'Cướp 3tr (2p: 2tr) trong 12 ô',tip:'Bàn 3–4p phải đổi mục tiêu',hi:'#ffc22e',lo:'#e35b24',tint:0xffce66,roleCol:'#ef4444'},
    {id:3,power:'deal',name:'Shark Water',short:'Shark Water',role:'Bất động sản',tag:'SW',icon:'🦈',skill:'Chốt deal',hint:'Lấy đất 9 ô tới · hết đất nâng nhà',tip:'Xây tiếp từ lượt sau',hi:'#49daff',lo:'#1764c0',tint:0x78daff,roleCol:'#0ea5e9'},
    {id:4,power:'scare',name:'Trần Tiger',short:'Trần Tiger',role:'Khống chế',tag:'TT',icon:'🐯',skill:'Đứng Lại!',hint:'Hù ≤12 ô: đẩy lùi 3 ô + rơi 2tr (2p: 1tr)',tip:'Thêm +1tr tiên tri · Khiên chặn được',hi:'#ff982e',lo:'#b9380c',tint:0xffae52,roleCol:'#ef4444'},
    {id:5,power:'cap5',name:'Jack J97',short:'Jack J97',role:'Phòng thủ',tag:'J97',icon:'✨',skill:'Định Mức 5 Củ',hint:'Nhận +2tr quỹ Đom Đóm',tip:'Khóa trần 1 lần tiền thuê tối đa 1tr',hi:'#2dd4bf',lo:'#0f766e',tint:0x6ef2df,roleCol:'#14b8a6'},
    {id:6,power:'hustle',name:'Huấn Hoa Hồng',short:'Thầy Huấn',role:'Bất động sản',tag:'HH',icon:'📕',skill:'Có Làm Mới Có Ăn',hint:'Nhận 1tr + giảm 2tr xây / 1tr mua đất',tip:'Lượt lẻ thu thêm 1tr người ít tài sản hơn',hi:'#f43f5e',lo:'#881337',tint:0xff7aa2,roleCol:'#eab308'},
    {id:7,power:'feast',name:'Bà Tân Vlog',short:'Bà Tân',role:'Bẫy địa hình',tag:'BT',icon:'🍜',skill:'Mâm Siêu To',hint:'Bày mâm 1 vòng trên đất mình (+1tr)',tip:'Đối thủ đi ngang nộp 2tr (2p: 1tr+1tr)',hi:'#fb7185',lo:'#c2410c',tint:0xff9c7d,roleCol:'#ec4899'},
    {id:8,power:'police',name:'Cảnh Sát GT',short:'CSGT',role:'Khống chế',tag:'GT',icon:'👮',skill:'Thổi Nồng Độ',hint:'Nhốt Hỏa Lò ≤12 ô (+1tr lượt lẻ)',tip:'Miễn chốt +2tr · +1tr tiền phạt tù',hi:'#facc15',lo:'#1d4ed8',tint:0xffe066,roleCol:'#eab308'},
  ]
  const get=id=>list[id]||list[0]
  const face=(id,x,y,w)=>put('face'+get(id).id,x,y,w)
  const cut=(id,x,y,w)=>put('cut'+get(id).id,x,y,w)
  const card=(id,x,y,w)=>put('hero'+get(id).id,x,y,w)
  const powerTag=(id,x,y,s=1)=>{const k='power'+get(id).id;put(k,x,y,stickers[k][2]*s/2)}
  const name=(id,x,y,w)=>put('heroName'+get(id).id,x,y,w)
  const caption=(id,x,y,w)=>put('caption'+get(id).id,x,y,w)
  return {list,get,face,cut,card,powerTag,name,caption}
})()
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
  Live.onEmote(({i,kind})=>{
    const now=performance.now()
    if(i===me&&emotes[i]?.kind===kind&&now-emotes[i].start<900)return
    triggerEmote(i,kind,now)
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
    if(changed){game=null;menu='';cover=false;aim=null;clearEmotes();MatchHud.close();Show.resetGuide()}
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
  const g=localGame,h=g.hoa,r=g.rps
  me=g.current
  if(h?.stage==='bet')me=h.bets.indexOf(null)
  if(h?.stage==='peek')me=h.fold.indexOf(null)
  if(h?.stage==='raise')me=h.actor
  if(r?.stage==='pick')me=r.picks[0]===null?r.a:r.b
  cover=h?.stage==='bet'||h?.stage==='peek'||r?.stage==='pick'
  stake=PhoRules.unit;rpsExtra=0
  receive(structuredClone(PhoGame.view(g,me)))
}
function receive(snapshot){
  const old=game,now=performance.now()
  if(!snapshot||snapshot.phase==='hoa'||snapshot.phase==='rps'||snapshot.phase==='end'){Book.close();MatchHud.close()}
  else if(old?.turn!==snapshot?.turn||old?.phase!==snapshot?.phase){Book.close(false);MatchHud.close()}
  Sound.change(old,snapshot)
  Show.enter(old,snapshot,now)
  const soldNote=TownFx.change(old,snapshot,now)
  game=snapshot
  if(!game||old?.turn!==game.turn||old.phase!==game.phase)gallery=-1
  if(!game){
    picking=building=false;travel=rolling=null;player=0;seats=1;dirty=true;overview();return
  }
  if(!old)queueCinema()
  closeAt=now+game.ms
  const same=old&&old.rev===game.rev&&old.turn===game.turn
  if(!same){
    aim=null;menu='';building=false;stake=PhoRules.unit;rpsExtra=0
    picking=game.phase==='choose'
    rolling=travel=null
    player=game.pos[game.current]
    if(game.last&&old?.phase==='choose'&&old.turn===game.turn&&game.last.seq===game.turn){
      player=game.last.start
      rolling={...game.last,start:now-(game.elapsed||0),before:old}
    }
    if(!old||old.turn!==game.turn||rolling||old.phase==='pick')overview()
    else setCamera()
    guide.textContent=rolling?'Đang tung xúc xắc':'P'+(game.current+1)+' · '+stops[player].name+' · '+PhoRules.money(game.bank[game.current])+(soldNote?' · '+soldNote:'')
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
      if(/^variant([a-z]+)$/.test(key)){
        const nextV=key.slice(7)
        if(PhoRules.validVariant(nextV,true)&&nextV!==(room.variant??PhoRules.defaultVariant))sendRoom('variant',{variant:nextV})
      }
    }
    return
  }
  if(!game)return
  if(key==='emoteToggle'){
    if(room&&game.phase!=='end'&&!game.out?.[me]){emoteOpen=!emoteOpen;dirty=true}
    return
  }
  if(key==='emoteClose'){emoteOpen=false;dirty=true;return}
  if(key.startsWith('emote:')){sendEmote(key.slice(6));return}
  if(/^inspect[0-3]$/.test(key)){
    gallery=Number(key.slice(7));heading=-.097
    return
  }
  if(key==='again'){
    clearEmotes()
    if(room)return sendRoom('lobby')
    localGame=game=null;player=0;picking=true;seats=1;first=0;MatchHud.close();Show.resetGuide();overview();return
  }
  if(cover){if(key==='show')cover=false;return}
  if(game.phase==='hoa'){
    if(key.startsWith('stake'))stake=Number(key.slice(5))*PhoRules.unit
    if(['tai','xiu','skip'].includes(key))submit('bet',{side:key==='skip'?-1:Number(key==='tai'),n:key==='skip'?0:stake})
    if(['keep','fold','stop','add','resume'].includes(key))submit(key)
    return
  }
  if(game.phase==='rps'){
    if(/^rpsExtra[0-2]$/.test(key)){rpsExtra=Number(key.slice(8))*PhoRules.unit;dirty=true;return}
    if(/^rps[0-2]$/.test(key))submit('rps',{move:Number(key.slice(3)),extra:rpsExtra})
    if(key==='resume')submit('resume')
    return
  }
  const tile=key.startsWith('tile')?Number(key.slice(4)):-1
  if(tile>=0&&!building&&!aim&&!menu&&(me!==game.current||!['swap','fly'].includes(game.phase))){
    TownFx.inspect(tile)
    return
  }
  if(game.phase==='pick'){
    if(/^hero\d+$/.test(key)){
      const id=Number(key.slice(4))
      if(id<0||id>=PhoGame.powers.length)return
      const taken=game.hero.includes(id)
      if(taken||me!==game.current){draftFocus=id;dirty=true;return}
      if(touchScreen.matches&&draftFocus!==id){draftFocus=id;dirty=true;return}
      submit('pick',{target:id})
      return
    }
    if(key==='pickFocus'){
      if(me===game.current&&!game.hero.includes(draftFocus))submit('pick',{target:draftFocus})
      return
    }
    if(key==='pickRandom'){
      if(me!==game.current)return
      const free=PhoGame.powers.map((_,i)=>i).filter(i=>!game.hero.includes(i))
      if(free.length)submit('pick',{target:free[Math.floor(Math.random()*free.length)]})
      return
    }
    return
  }
  if(me!==game.current)return
  if(key==='cancel'||key==='close'){aim=null;menu='';building=false;return}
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
  if(game.phase==='choose'&&game.jail?.[me]>0){
    if(key==='bail')submit('bail')
    else if(key==='escape')submit('escape')
    return
  }
  if(['hand','skill'].includes(key)){if(key==='hand')TownFx.seenHand(me);menu=key;menuAt=performance.now();return}
  if(key==='use'||key.startsWith('cardUse')){
    const op=key==='use'?'skill':'card'
    const kind=op==='skill'?PhoGame.powers[game.hero[me]]:game.hand[me][Number(key.slice(7))]
    const list=PhoGame.targets(game,kind)
    const selfOk=['donate','reverse','cap5'].includes(kind)||((kind==='hustle'||kind==='feast')&&!list.length)
    if(selfOk)submit(op)
    else if(list.length){aim={kind,op};menu=''}
    return
  }
  if(menu)return
  if(key==='build')building=true
  if(['buy','done'].includes(key))submit(key)
  if(/^go[0-2]$/.test(key)&&game.phase==='choose'&&!game.plain[me])submit('roll',{mode:PhoRules.modes[Number(key.slice(2))]})
  if(key==='plain'&&game.phase==='choose'&&game.plain[me])submit('roll',{mode:'P'})
}
function tileAim(){
  return ['fly','banana','deal','bomb','feast'].includes(aim?.kind||game?.phase)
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
  const h=Math.max(18,Math.min(28,26*s)),r=h/2,fs=clamp(h*.48,9.5,13.5)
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
  const hitH=Math.min(34,Math.round(h+Math.min(6,5*s)))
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
  const s=Math.min((W-20)/460,(H-20)/452,1.22),cx=W/2,cy=H/2
  Entry.paintGlassCard(cx,cy+16*s,446*s,434*s,26*s,now)
  put('logo',cx,cy-142*s,248*s)
  if(!room.names){put('join',cx,cy,199*s);return}
  put('yourRoom',cx-69*s,cy-72*s,118*s)
  stripNumber(room.code,cx+62*s,cy-72*s,22*s)
  const n=room.names.length
  for(let i=0;i<n;i++){
    const x=cx+(i-(n-1)/2)*105*s
    Book.avatar(i,x,cy-30*s,46*s)
    Book.nick(i,x,cy+4*s,16.5*s,99*s)
    put(!room.connected[i]?'offline':!room.ready[i]?'waiting':me===i?'me':'readySeat',x,cy+33*s,88*s)
  }
  paintRoundPicker(cx,cy+65*s,s,room.rounds??PhoRules.defaultRounds,room.host===me)
  paintVariantPicker(cx,cy+99*s,s,room.variant??PhoRules.defaultVariant,room.host===me)
  const bMin=Math.min(44,Math.round(44*s))
  button('book','manual',safe[3]+29,safe[0]+29,46)
  button('invite','invite',cx-119*s,cy+148*s,125*s,bMin)
  button('room','room',cx,cy+148*s,105*s,bMin)
  button('home','home',cx+106*s,cy+145*s,54*s,bMin)
  if(room.host===me&&Live.canStart(room))button('startGame','startGame',cx,cy+201*s,158*s,bMin)
  else put('waiting',cx,cy+199*s,201*s)
}
function draftHud(){
  dimTable()
  const total=PhoGame.powers.length
  if(draftFocus<0||draftFocus>=total)draftFocus=0
  if(hover&&/^hero\d+$/.test(hover)&&!touchScreen.matches){
    const hid=Number(hover.slice(4))
    if(hid>=0&&hid<total)draftFocus=hid
  }else if(game.hero.includes(draftFocus)&&!hover){
    const firstFree=PhoGame.powers.findIndex((_,i)=>!game.hero.includes(i))
    if(firstFree>=0)draftFocus=firstFree
  }
  const padX=safe[3]+12,padR=safe[1]+12,padT=Math.max(safe[0]+56,(typeof walletLayout==='function'?walletLayout().bottom:safe[0]+56)+8),padB=safe[2]+10
  const s=Math.min(1.14,(W-safe[1]-safe[3])/760,(H-padT-padB)/460)
  const areaW=W-padX-padR,areaH=Math.max(240,H-padT-padB)
  const land=W/H>1.15
  const myTurn=game.current===me
  // Header bar (clears top wallets/icons)
  const headH=Math.max(32,38*s),headY=padT+headH/2
  const hx=padX+areaW/2
  put('selectHero',hx-(myTurn?84:52)*Math.max(.72,s),headY,Math.min(164*Math.max(.75,s),areaW*.40))
  if(room)Book.nick(game.current,hx+(myTurn?32:66)*Math.max(.72,s),headY,Math.max(13,16.5*s),100*Math.max(.75,s))
  else put('your'+game.current,hx+(myTurn?34:70)*Math.max(.72,s),headY,Math.min(90*Math.max(.75,s),areaW*.23))
  if(myTurn){
    const rw=Math.max(82,94*s),rh=Math.max(26,28*s),rx=Math.min(W-padR-rw/2-6,hx+144*Math.max(.72,s))
    const hot=hover==='pickRandom'
    Book.glass(rx-rw/2,headY-rh/2,rw,rh,rh/2,{top:hot?'#f59e0b':'rgba(26,84,136,.92)',bot:hot?'#c9620a':'rgba(12,42,76,.96)',sheen:.22,lw:1.3,rim:'rgba(12,24,42,.55)',inRim:hot?'#fff2a8':'rgba(218,244,255,.5)'})
    Book.label('🎲 Ngẫu nhiên',rx,headY+.5,Math.max(10.5,12*s),rw-10,'white')
    regions.push({action:'pickRandom',x:rx,y:headY,w:rw,h:Math.max(36,rh+6)})
  }
  const footH=Math.max(22,26*s)
  const bodyTop=padT+headH+8,bodyH=Math.max(180,areaH-headH-footH-14)
  const gap=Math.max(10,14*s)
  const cols=total===9?3:4,rows=Math.ceil(total/cols)
  const cellGap=Math.max(7,9*s)
  let gx,gy,gw,gh,px,py,pw,ph
  if(land){
    const maxW=Math.min(areaW,960),ox=padX+(areaW-maxW)/2
    gw=maxW*.58;pw=maxW-gw-gap
    const cwTmp=(gw-cellGap*(cols-1))/cols
    const idealH=Math.min(bodyH,rows*Math.min(cwTmp*1.42,220)+cellGap*(rows-1))
    const topY=bodyTop+(bodyH-idealH)/2
    gx=ox;gy=topY;gh=idealH
    px=ox+gw+gap;py=topY;ph=idealH
  }else{
    const maxW=Math.min(areaW,540),ox=padX+(areaW-maxW)/2
    ph=Math.min(bodyH*.38,196)
    const cwTmp=(maxW-cellGap*(cols-1))/cols
    const idealGh=Math.min(bodyH-ph-gap,rows*Math.min(cwTmp*1.55,190)+cellGap*(rows-1))
    const topY=bodyTop+(bodyH-ph-gap-idealGh)/2
    px=ox;py=topY;pw=maxW
    gx=ox;gy=topY+ph+gap;gw=maxW;gh=idealGh
  }
  // 4x2 Hero Grid
  const cw=(gw-cellGap*(cols-1))/cols,ch=(gh-cellGap*(rows-1))/rows
  for(let i=0;i<total;i++){
    const col=i%cols,row=Math.floor(i/cols)
    const cx=gx+col*(cw+cellGap)+cw/2,cy=gy+row*(ch+cellGap)+ch/2
    const h=HeroArt.get(i),taken=game.hero.indexOf(i),focused=draftFocus===i
    const pressed=downAction==='hero'+i
    const sc=pressed?.95:focused?1.03:1
    ctx.save()
    ctx.translate(cx,cy);ctx.scale(sc,sc)
    if(taken>=0)ctx.globalAlpha=.58
    Book.glass(-cw/2,-ch/2,cw,ch,Math.min(16,cw*.14),{
      top:focused?h.hi:'rgba(18,52,88,.88)',bot:focused?h.lo:'rgba(10,30,56,.94)',
      sheen:focused?.26:.14,lw:focused?2.2:1.3,
      rim:focused?'#ffdf5e':'rgba(15,28,48,.58)',
      inRim:focused?'rgba(255,250,210,.88)':'rgba(218,244,255,.35)',inLw:focused?1.6:1
    })
    // Role color dot in top-right corner
    ctx.fillStyle=h.roleCol
    ctx.beginPath();ctx.arc(cw/2-Math.max(8,cw*.11),-ch/2+Math.max(8,ch*.11),Math.max(3.6,Math.min(5.5,cw*.05)),0,Math.PI*2);ctx.fill()
    ctx.lineWidth=1.1;ctx.strokeStyle='#fffbe6';ctx.stroke()
    const av=Math.min(cw*.64,ch*.56)
    HeroArt.face(i,0,-ch*.12,av)
    Book.label(h.short,0,ch*.30,Math.max(10.5,Math.min(14.5,cw*.135)),cw-10,'white')
    if(i>=4&&taken<0){
      const nw=Math.max(26,cw*.32),nh=Math.max(12,ch*.13)
      ctx.fillStyle='#dc2626'
      ctx.beginPath();ctx.roundRect(-cw/2+5,-ch/2+5,nw,nh,nh/2);ctx.fill()
      Book.label('MỚI',-cw/2+5+nw/2,-ch/2+5+nh/2+.4,Math.max(8,nh*.62),nw-4,'#fff8cc')
    }
    ctx.restore()
    if(taken>=0)Book.badge(taken,cx,cy+ch*.04,Math.max(11,Math.min(14,cw*.12)),cw*.88,false)
    regions.push({action:'hero'+i,x:cx,y:cy,w:Math.max(cw,40),h:Math.max(ch,40)})
  }
  // Right / Top Detail Preview Panel
  const fh=HeroArt.get(draftFocus),fTaken=game.hero.indexOf(draftFocus)
  Book.glass(px,py,pw,ph,Math.min(22,pw*.08),{
    top:'rgba(14,44,78,.92)',bot:'rgba(8,22,44,.96)',sheen:.16,sheenH:.36,
    lw:1.8,rim:'rgba(255,232,140,.65)',inRim:'rgba(218,244,255,.32)'
  })
  if(land){
    const pcx=px+pw/2
    const artSz=Math.min(pw*.52,ph*.36,138)
    const artY=py+artSz*.56+10
    ctx.save()
    const halo=ctx.createRadialGradient(pcx,artY,artSz*.08,pcx,artY,artSz*.56)
    halo.addColorStop(0,fh.hi+'66');halo.addColorStop(1,'rgba(255,255,255,0)')
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(pcx,artY,artSz*.56,0,Math.PI*2);ctx.fill()
    ctx.restore()
    HeroArt.cut(draftFocus,pcx,artY,artSz)
    const nameY=artY+artSz*.50+12
    Book.label(fh.name,pcx,nameY,Math.max(15,Math.min(21,pw*.078)),pw-20,'white')
    // Role pill
    const rpW=Math.min(pw*.62,124),rpH=Math.max(19,22*s),rpY=nameY+Math.max(18,21*s)
    Book.glass(pcx-rpW/2,rpY-rpH/2,rpW,rpH,rpH/2,{fill:fh.roleCol,sheen:.22,lw:1.1,rim:'rgba(15,28,48,.55)',inRim:'rgba(255,255,255,.45)'})
    Book.label(fh.role,pcx,rpY+.5,Math.max(10.5,12*s),rpW-12,'white')
    // Skill info box
    const sbTop=rpY+rpH/2+10,btnH=Math.max(36,42*s),btnY=py+ph-btnH/2-12
    const sbH=Math.max(58,btnY-btnH/2-sbTop-10)
    Book.glass(px+12,sbTop,pw-24,sbH,14,{top:'rgba(8,26,52,.78)',bot:'rgba(6,18,38,.86)',sheen:.1,lw:1.2,rim:'rgba(255,244,200,.34)'})
    Book.label('★ '+fh.skill,pcx,sbTop+sbH*.24,Math.max(12.5,Math.min(16,pw*.058)),pw-36,'#ffdf5e')
    Book.label(fh.hint,pcx,sbTop+sbH*.54,Math.max(11,Math.min(13.5,pw*.047)),pw-34,'white')
    Book.label(fh.tip,pcx,sbTop+sbH*.79,Math.max(10.5,Math.min(13,pw*.045)),pw-34,'#d8eeff')
    // Confirm CTA
    const canPick=myTurn&&fTaken<0
    const bw=Math.min(pw-28,216),hot=hover==='pickFocus'&&canPick
    Book.glass(pcx-bw/2,btnY-btnH/2,bw,btnH,btnH/2,{
      top:canPick?(hot?'#4ade80':'#22c55e'):'rgba(30,58,88,.72)',
      bot:canPick?(hot?'#15803d':'#168049'):'rgba(18,36,58,.84)',
      sheen:canPick?.26:.1,lw:1.6,rim:'rgba(12,24,42,.6)',inRim:canPick?'#dcfce7':'rgba(218,244,255,.28)'
    })
    const cta=fTaken>=0?'Đã chọn · '+(room?.names?.[fTaken]||'P'+(fTaken+1)):myTurn?'CHỌN NHÂN VẬT':'Chờ '+(room?.names?.[game.current]||'P'+(game.current+1))+'…'
    Book.label(cta,pcx,btnY+.5,Math.max(12.5,Math.min(15.5,pw*.056)),bw-16,'white')
    if(canPick)regions.push({action:'pickFocus',x:pcx,y:btnY,w:bw,h:Math.max(40,btnH)})
  }else{
    // Portrait compact horizontal preview
    const artSz=Math.min(ph*.72,pw*.28,104),ax=px+artSz*.55+10,ay=py+ph/2
    HeroArt.cut(draftFocus,ax,ay,artSz)
    const tx=ax+artSz*.54+10,tw=px+pw-tx-10,tcx=tx+tw/2
    Book.label(fh.name+' · '+fh.role,tcx,py+ph*.16,Math.max(12,Math.min(15.5,tw*.068)),tw,'white')
    Book.label('★ '+fh.skill,tcx,py+ph*.33,Math.max(11,Math.min(13.5,tw*.058)),tw,'#ffdf5e')
    Book.label(fh.hint,tcx,py+ph*.48,Math.max(9.8,Math.min(11.8,tw*.05)),tw,'white')
    Book.label(fh.tip,tcx,py+ph*.61,Math.max(9.5,Math.min(11.4,tw*.048)),tw,'#d8eeff')
    const canPick=myTurn&&fTaken<0,bh=Math.max(28,ph*.20),by=py+ph*.83,bw=Math.min(tw,176)
    Book.glass(tcx-bw/2,by-bh/2,bw,bh,bh/2,{
      top:canPick?'#22c55e':'rgba(30,58,88,.72)',bot:canPick?'#168049':'rgba(18,36,58,.84)',
      sheen:canPick?.24:.1,lw:1.4,rim:'rgba(12,24,42,.58)',inRim:canPick?'#dcfce7':'rgba(218,244,255,.28)'
    })
    const cta=fTaken>=0?'Đã có người chọn':myTurn?'CHỌN NHÂN VẬT':'Đang chờ lượt…'
    Book.label(cta,tcx,by+.5,Math.max(11.5,13*s),bw-12,'white')
    if(canPick)regions.push({action:'pickFocus',x:tcx,y:by,w:bw,h:Math.max(38,bh)})
  }
  put('hintHero',W/2,H-padB-footH/2,Math.min(areaW,430*Math.max(.85,s)))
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
    if(skill)HeroArt.card(game.hero[i],x,cy-27,w*.96)
    else put(key,x,cy-27,w*.96)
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
    const list=PhoGame.targets(game,kind)
    const selfOk=['reverse','donate','cap5'].includes(kind)||((kind==='hustle'||kind==='feast')&&!list.length)
    let reason=''
    if(kind==='shield')reason='shielded'
    else if(game.spent||game.plain[i])reason='taken'
    else if(skill&&!PhoGame.unlocked(game,i))reason=game.usedAt[i]>=0?'cool':'unlock'
    else if(!selfOk&&!list.length)reason='noTarget'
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
    const act='rival'+k,pressed=downAction===act,sc=pressed?.95:hover===act?1.06:1
    HeroArt.face(game.hero[k],x,y+(pressed?1.5:0),58*s*sc)
    regions.push({action:act,x,y,w:Math.max(58*s,44),h:Math.max(58*s,44)})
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
    if(!['pick','hoa','rps'].includes(game.phase)&&!menu){
      button('room','room',x+9,y,71)
      Book.seatAvatar(me,x+64,y,34)
    }
    if(game.phase!=='end')stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),
      game.phase==='pick'||game.phase==='hoa'||game.phase==='rps'||menu?W-safe[1]-23:x+101,y,17)
  }
  if(room&&game&&game.phase!=='end'){paintEmoteUi(now);paintEmoteBubbles(now)}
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
    figure.material=stageMat
    stage.add(backdrop,figure)
    displayStage={stage,figure,uniforms:backdrop.material.uniforms,cam:new T.OrthographicCamera(-1,1,1,-1,.1,30)}
  }
  const {stage,figure,uniforms,cam}=displayStage
  const aspect=W/H,h=H/Math.max(80,Math.min(H-170,W*1.05))*1.07
  const center=1.015-18*h/H
  cam.left=-h*aspect;cam.right=h*aspect;cam.top=h;cam.bottom=-h
  cam.position.set(0,center+1.64,10);cam.lookAt(0,center,0);cam.updateProjectionMatrix()
  uniforms.height.value=h;uniforms.ratio.value=aspect
  uniforms.tint.value.setHex(HeroArt.get(id).tint)
  figure.geometry=(models['hero'+id]||models.pawn).geometry
  figure.position.set(0,0,0);figure.rotation.set(0,heading,0);figure.scale.setScalar(1);figure.visible=true
  renderer.render(stage,cam)
}
function portraitHud(now){
  const id=game.hero[gallery],cx=W/2,sz=Math.min(1.25,W/422,H/461)
  const s=Math.min(W*.32,(H-122)*.43)
  for(const [dx,dy,w] of [[-1.04,-.66,27],[.93,-.39,18],[-.96,.65,13],[1.09,.31,29]])
    put('spark',cx+dx*s,H/2+dy*s,w*sz)
  HeroArt.name(id,cx,safe[0]+31*sz,267*sz)
  Book.badge(gallery,safe[3]+68,safe[0]+31,16.5*Math.min(1,sz),124,gallery===game.current)
  button('close','close',W-safe[1]-33,safe[0]+31,48)
  HeroArt.caption(id,cx,H-safe[2]-49*sz,Math.min(W-8,356*sz))
  const d=Math.min(W*.42,344)
  button('back','back',cx-d,H*.48,Math.max(39,54*sz))
  button('next','next',cx+d,H*.48,Math.max(39,54*sz))
  if(W>600)put('drag',W-99,H-39,147*sz)
  if(room&&game.phase!=='end')stripNumber(Math.max(0,Math.ceil((closeAt-now)/1000)),32,75,17)
}

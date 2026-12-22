'use strict'
// All controls and text share the board canvas and its safe area.
const Book=(()=>{
  let page=-1,helpPage=-1
  const portraits=new Map()
  const seatColors=['#dd394c','#1778df','#1c9762','#8944c6']
  const name=i=>room?.names?.[i]||'P'+(i+1)
  function fitText(value,size,maxWidth){
    ctx.save()
    ctx.font='bold '+size+'px Arial, sans-serif'
    let text=String(value)
    if(ctx.measureText(text).width>maxWidth){
      const chars=Array.from(text)
      while(chars.length>1&&ctx.measureText(chars.join('')+'…').width>maxWidth)chars.pop()
      text=chars.join('')+'…'
    }
    const width=Math.min(maxWidth,ctx.measureText(text).width)
    ctx.restore()
    return {text,width}
  }
  function measureTag(i,size,maxWidth,active=false,prefix=''){
    const padX=Math.max(6,size*.58)
    const raw=(active&&!prefix?'★ ':'')+prefix+name(i)
    const {text,width}=fitText(raw,size,Math.max(28,maxWidth-padX*2))
    const w=Math.max(size*2.5,width+padX*2)
    const h=Math.max(17,size*1.6)
    return {text,w,h}
  }
  function drawTag(i,x,y,w,h,size,text,active=false,tipX=null){
    const col=seatColors[i]||'#173c60'
    const r=h/2,left=x-w/2,top=y-h/2
    ctx.save()
    // Crisp solid drop shadow (zero shadowBlur cost)
    ctx.fillStyle='rgba(20,14,34,.42)'
    ctx.beginPath();ctx.roundRect(left,top+2,w,h,r);ctx.fill()
    // Pointer tail toward character head when provided
    if(tipX!=null){
      const tx=Math.max(left+r+3,Math.min(left+w-r-3,tipX))
      const tail=Math.max(4,h*.26)
      ctx.beginPath()
      ctx.moveTo(tx-tail,top+h-1);ctx.lineTo(tx+tail,top+h-1);ctx.lineTo(tx,top+h+tail)
      ctx.closePath()
      ctx.fillStyle=col;ctx.fill()
      ctx.lineWidth=2;ctx.strokeStyle='#48284a';ctx.stroke()
    }
    // Pill body + outer ink stroke + crisp inner border (gold on active turn)
    ctx.beginPath();ctx.roundRect(left,top,w,h,r)
    ctx.fillStyle=col;ctx.fill()
    ctx.lineWidth=Math.max(2.2,h*.14);ctx.strokeStyle='#48284a';ctx.stroke()
    ctx.beginPath();ctx.roundRect(left+1.4,top+1.4,w-2.8,h-2.8,Math.max(2,r-1.4))
    ctx.lineWidth=active?2.2:1.3;ctx.strokeStyle=active?'#ffde59':'#fff6d6';ctx.stroke()
    label(text,x,y+.5,size,w-8,'white')
    ctx.restore()
  }
  function badge(i,x,y,size,maxWidth,active=false,tipX=null,prefix=''){
    const {text,w,h}=measureTag(i,size,maxWidth,active,prefix)
    drawTag(i,x,y,w,h,size,text,active,tipX)
  }
  function turnTag(i,x,y,size,maxWidth){
    badge(i,x,y,size,maxWidth,true,null,'Lượt ')
  }
  function seatAvatar(i,x,y,w){
    const col=seatColors[i]||'#173c60'
    ctx.save()
    ctx.beginPath();ctx.arc(x,y,w/2,0,Math.PI*2)
    ctx.fillStyle=col;ctx.fill()
    ctx.lineWidth=2.5;ctx.strokeStyle='#48284a';ctx.stroke()
    ctx.beginPath();ctx.arc(x,y,w/2-2,0,Math.PI*2)
    ctx.lineWidth=1.8;ctx.strokeStyle='#fff6d6';ctx.stroke()
    ctx.restore()
    if(room?.cast)avatar(i,x,y,w-6)
    else label(name(i),x,y,w*.38,w-8,'white')
  }
  function label(value,x,y,size,width,color='#123651'){
    ctx.save()
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold '+size+'px Arial, sans-serif'
    if(color==='white'){
      ctx.lineWidth=Math.max(2,size*.18);ctx.lineJoin='round';ctx.strokeStyle='#16324f'
      ctx.strokeText(value,x,y,width)
    }
    ctx.fillStyle=color;ctx.fillText(value,x,y,width)
    ctx.restore()
  }
  function nick(i,x,y,size,width){
    const chars=Array.from(name(i)),max=Math.max(4,Math.floor(width/size*1.85))
    label(chars.length>max?chars.slice(0,max-1).join('')+'…':name(i),x,y,size,width,'white')
  }
  function avatar(i,x,y,w){
    const id=room.cast?.[i]
    if(id>=1&&id<=4&&!portraits.has(id)){
      const img=new Image()
      img.onload=()=>{dirty=true}
      img.src='../ember/cast-'+id+'.webp'
      portraits.set(id,img)
    }
    const img=portraits.get(id)
    if(!img?.naturalWidth)return put('seatPin'+i,x,y,w)
    ctx.save();ctx.beginPath();ctx.arc(x,y,w/2,0,Math.PI*2)
    ctx.fillStyle='#ffecac';ctx.fill();ctx.clip()
    const d=Math.min(img.naturalWidth,img.naturalHeight)
    ctx.drawImage(img,(img.naturalWidth-d)/2,0,d,d,x-w/2,y-w/2,w,w)
    ctx.restore()
  }
  const rules=(count=game?.count??Math.max(2,room?.names?.length??2))=>[
    ['Vòng đua phố Việt',
      ['Giàu nhất khi hết vòng là thắng','2 người chơi 14 vòng · 3–4 người chơi 12 vòng'],
      ['Chọn màu trước khi tung','Đỏ hoặc xanh đi 1–6 ô · Cộng cả hai đi 2–12 ô'],
      ['Mua đất 2 vàng · Xây nhà 2 vàng','Mỗi lượt xây 1 nhà · Thuê đất 1, thuê nhà 3'],
      ['Điểm = vàng + 2 mỗi đất + 2 mỗi nhà','Hòa điểm xét số đất rồi số nhà · Bấm › để đọc tiếp']],
    ['Ba cách tung · '+count+' người',
      ['Đỏ · Vượt mặt để lấy vàng',count===2?'Lấy 1 · Cách ≥8 ô, ra 4–6 được 1':'Trúng lấy 2, qua lấy 1 · Trượt ra 4–6 được 1'],
      ['Xanh · Mua đất chỉ 1 vàng','Miễn thuê đất · Thuê nhà '+(count===2?2:1)+' vàng'],
      ['Vàng · Cộng hai viên',count===2?'Trùng số hoặc tổng từ 11 được 1 vàng':'Tổng từ 10 được 1 vàng'],
      ['Qua Xuất phát theo chiều thuận','Nhận '+(count===4?2:3)+' vàng · Đi qua ô 33 để mở lại thưởng']],
    ['Phá đám',
      ['Trước khi tung, chọn thẻ hoặc kỹ năng','Kỹ năng mở ở vòng 2 và 7 · Không dùng liền lượt'],
      ['Bom phá nhà · Hóa gà ép đi một viên','Vỏ chuối chặn bước người đầu tiên đi qua'],
      ['Đổi chỗ · Nam châm kéo về đất mình','Khiên tự đỡ một đòn · Giữ tối đa 2 thẻ'],
      ['Chiếu Hoa · Dừng ở ô 14 từ vòng 2','Cả bàn cùng chơi · Nghỉ một vòng sau khi mở']],
    ['Chiếu Hoa',
      ['Cược kín 1–3 vàng hoặc bỏ qua','Xỉu 3–10 · Tài 11–18 · Tính cả bộ ba'],
      ['Hai cửa luân phiên tăng 3 vàng','Chỉ có một cửa thì mỗi người cược 1'],
      ['Hé một viên · Giữ hoặc rút','Rút mất nửa cược làm tròn xuống · Cược 1 tự giữ'],
      ['Chia tiền thua và phí rút cho bên thắng','Lãi ít nhất 1 và tối đa bằng phần cược đã khớp']]
  ]
  const verbs={roll:'Đi',card:'Thẻ',skill:'Chiêu',hoa:'Chiếu Hoa',buy:'Mua đất',build:'Xây nhà',fly:'Bay',swap:'Đổi chỗ',leave:'Rời bàn'}
  const details={R:'đỏ',B:'xanh',Y:'vàng',P:'một viên',reverse:'Bốc đầu',donate:'Donate',rob:'Cướp',deal:'Chốt đất',shield:'Khiên',bomb:'Bom',banana:'Chuối',magnet:'Nam châm',chicken:'Hóa gà',swap:'Đổi chỗ'}
  const signed=n=>n>0?'+'+n:String(n)
  function stats(){
    return ['Tài sản · '+(game.phase==='end'?'Chung cuộc':'Vòng '+(1+Math.floor(game.turn/game.count))),...PhoRules.ranking(game).map(r=>{
      const {i,land,houses,cash,total}=r
      return [name(i)+' · '+(game.out[i]?'Rời bàn':total+' điểm'),cash+' vàng     '+land+' đất     '+houses+' nhà']
    })]
  }
  function titles(){
    return ['Bảng phong thần',...game.stats.map(({steps,fees,cards,profit},i)=>{
      const title=profit>0?'Thần tài úp bát':fees>=4?'Trùm thu tô':cards>=2?'Thánh phá đám':steps>=60?'Phượt thủ':'Tay chơi phố nhỏ'
      return [name(i)+' · '+title,steps+' ô · '+fees+' tô · '+cards+' thẻ · Chiếu '+signed(profit)+'v']
    })]
  }
  function history(n){
    return ['Nhật ký · '+(n+1),...game.history.slice().reverse().slice(4*n,4*n+4).map(e=>{
      const event=[verbs[e.kind],details[e.detail],e.tile==null?'':'ô '+(e.tile+1)].filter(Boolean).join(' ')
      const changes=e.delta.map((v,i)=>v?name(i)+' '+signed(v)+'v':'').filter(Boolean)
      if(e.blockedBy!=null)changes.push(name(e.blockedBy)+' dùng Khiên')
      if(e.blockedBy==null&&changes.join(' ').length>36)changes.splice(0,changes.length,...e.delta.map((v,i)=>v?'P'+(i+1)+' '+signed(v)+'v':'').filter(Boolean))
      if(e.kind==='leave'&&e.assets?.length){
        const plots=e.assets.filter(a=>a.type==='land').length
        changes.push('Thu hồi '+plots+' đất · '+(e.assets.length-plots)+' nhà')
      }else for(const a of e.assets||[])changes.push((a.added?'+':'−')+(a.type==='land'?'đất ':'nhà ')+(a.tile+1))
      return ['L'+(e.turn+1)+' · '+name(e.i)+' · '+event,changes.join('   ')||'Vàng không đổi']
    })]
  }
  function pages(){
    const result=rules()
    if(game){
      result.push(stats())
      if(game.stats)result.push(titles())
      for(let n=0;n<game.history?.length/4;n++)result.push(history(n))
    }
    return result
  }
  function helpPages(count=game?.count??Math.max(2,room?.names?.length??2)){
    const duel=count===2
    return [
      [
        'Hướng dẫn · Cách chơi',
        [
          {title:'Mục tiêu · Giàu nhất là thắng',
            body:(duel?'14 vòng':'12 vòng')+' · Điểm = Vàng + 2×Đất + 2×Nhà · Thiếu vàng tự bán, không loại',dot:'#168851'},
          {title:'Đỏ · Gây sự (1–6 ô)',
            body:(duel?'Qua đối thủ cướp 1v · Cách ≥8 ô, ra 4–6 +1v':'Qua cướp 1v, trúng ô cướp 2v · Không gặp ai, ra 4–6 +1v'),dot:'#dd394c'},
          {title:'Xanh · Làm ăn (1–6 ô)',
            body:'Mua đất 1v (thường 2v) · Miễn thuê đất · Thuê nhà '+(duel?'2v':'1v')+' (thường 3v)',dot:'#1778df'},
          {title:'Vàng · Vít ga (2–12 ô)',
            body:'Đi tổng 2 viên · '+(duel?'Ra đôi hoặc tổng ≥11 được +1v':'Tổng từ 10 trở lên được +1v'),dot:'#ef9a15'},
        ],
      ],
      [
        'Hướng dẫn · Chiêu, Thẻ & Ô mốc',
        [
          {title:'4 Kỹ năng tướng (mở vòng 2 & 7 · cách 1 vòng)',
            body:'Boy Phố: lùi +3–4v · Khô Gà: +2v · Cướp 36: lấy 2v ≤10 ô · Shark: lấy 1 đất ≤6 ô',dot:'#8944c6'},
          {title:'Thẻ phá đám (dùng trước khi tung · giữ tối đa 2)',
            body:'Bom phá nhà · Hóa gà đi 1 viên · Chuối chặn · Đổi chỗ · Nam châm · Khiên tự đỡ',dot:'#e85d35'},
          {title:'Chiếu Hoa · Ô 14 (mở từ vòng 2 · nghỉ 1 vòng)',
            body:'Dừng bằng xúc xắc để cả bàn cược Xỉu (3–10) / Tài (11–18), hé 1 viên Giữ/Rút',dot:'#d71e44'},
          {title:'Ô đặc biệt trên bàn',
            body:'Qua Xuất phát +'+(count===4?'2v':'3v')+' · Ô 8 Khiên · Ô 20 Đổi chỗ · Ô 31 −2v · Ô 33 Bay · Ô 43 +3v · Ô 55 Bảo vệ',dot:'#147ec9'},
        ],
      ],
    ]
  }
  function helpButton(x,y,r){
    const hot=hover==='help'
    const sz=r*(hot?1.054:1),half=sz/2,rad=sz*.3
    ctx.save()
    // Match the warm beveled style of the adjacent HUD buttons
    ctx.fillStyle='#562c42'
    ctx.beginPath();ctx.roundRect(x-half,y-half+2.5,sz,sz,rad);ctx.fill()
    ctx.lineWidth=2.4;ctx.strokeStyle='#ffffff';ctx.stroke()
    const g=ctx.createLinearGradient(0,y-half,0,y+half)
    g.addColorStop(0,'#5ce3ff');g.addColorStop(1,'#1474c9')
    ctx.beginPath();ctx.roundRect(x-half,y-half,sz,sz-1,rad)
    ctx.fillStyle=g;ctx.fill()
    ctx.lineWidth=2.2;ctx.strokeStyle='#48284a';ctx.stroke()
    ctx.beginPath();ctx.roundRect(x-half+2.5,y-half+2,sz-5,sz-6,Math.max(3,rad-2))
    ctx.lineWidth=1.5;ctx.strokeStyle='#fff6d6';ctx.stroke()
    label('?',x,y+.5,sz*.56,sz*.7,'white')
    ctx.restore()
    regions.push({action:'help',x,y,w:Math.max(sz,44),h:Math.max(sz,44)})
  }
  function handle(key){
    if(key==='help'){
      if(rolling||travel||game?.hoa)return true
      page=-1
      helpPage=helpPage<0?0:-1
      return true
    }
    if(helpPage>=0){
      if(key==='close'||key==='helpClose'||key==='')helpPage=-1
      else if(key==='helpTab0')helpPage=0
      else if(key==='helpTab1')helpPage=1
      else if(key==='back'||key==='next')helpPage=1-helpPage
      return true
    }
    if(key==='book'){
      if(rolling||travel||game?.hoa)return true
      helpPage=-1
      page=game?.phase==='end'?rules().length:0
      return true
    }
    if(page<0)return false
    const n=pages().length
    if(key==='close')page=-1
    if(key==='back'||key==='next')page=(page+n+(key==='back'?-1:1))%n
    if(key==='audio')Sound.toggle()
    return true
  }
  function paintHelp(){
    dimTable()
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const pw=448,ph=348
    const s=Math.min(1.44,(w-12)/pw,(h-12)/ph)
    const cx=safe[3]+w/2,cy=safe[0]+h/2
    const left=cx-pw*s/2,top=cy-ph*s/2,W0=pw*s,H0=ph*s
    const list=helpPages(),[title,rows]=list[helpPage]||list[0]
    ctx.save()
    // Card frame matching Book paper style
    ctx.fillStyle='#562c42'
    ctx.beginPath();ctx.roundRect(left,top+4*s,W0,H0,26*s);ctx.fill()
    const bg=ctx.createLinearGradient(0,top,0,top+H0)
    bg.addColorStop(0,'#fffbe9');bg.addColorStop(1,'#ffde91')
    ctx.beginPath();ctx.roundRect(left,top,W0,H0,24*s)
    ctx.fillStyle=bg;ctx.fill()
    ctx.lineWidth=3*s;ctx.strokeStyle='#48284a';ctx.stroke()
    // Header ribbon
    ctx.beginPath();ctx.roundRect(left+12*s,top+12*s,W0-24*s,46*s,18*s)
    ctx.fillStyle='#11617e';ctx.fill()
    ctx.lineWidth=2.5*s;ctx.strokeStyle='#48284a';ctx.stroke()
    label(title,cx-14*s,top+35*s,20*s,W0-96*s,'white')
    // 4 concise cards
    rows.forEach((row,j)=>{
      const ry=top+(68+j*55)*s,rh=50*s,rx=left+16*s,rw=W0-32*s
      ctx.beginPath();ctx.roundRect(rx,ry,rw,rh,12*s)
      ctx.fillStyle=j%2?'#fff8dc':'#ffedb7';ctx.fill()
      ctx.lineWidth=1.4*s;ctx.strokeStyle='#e3be68';ctx.stroke()
      // Left color accent pill
      ctx.beginPath();ctx.roundRect(rx+7*s,ry+9*s,6*s,rh-18*s,3*s)
      ctx.fillStyle=row.dot;ctx.fill()
      ctx.textAlign='left';ctx.textBaseline='middle'
      ctx.font='bold '+(15.5*s)+'px Arial, sans-serif'
      ctx.fillStyle='#123651'
      ctx.fillText(row.title,rx+20*s,ry+16*s,rw-28*s)
      ctx.font='600 '+(13.2*s)+'px Arial, sans-serif'
      ctx.fillStyle='#5c4527'
      ctx.fillText(row.body,rx+20*s,ry+35.5*s,rw-28*s)
    })
    ctx.restore()
    // Keep taps inside the card from dismissing; tapping the dimmed backdrop closes it
    regions.push({action:'helpCard',x:cx,y:cy,w:W0,h:H0})
    // Close button + 2 quick tab pills at bottom
    button('close','close',cx+pw*s/2-34*s,top+35*s,40*s)
    const tabY=top+H0-28*s,tabW=144*s,tabH=34*s
    for(let k=0;k<2;k++){
      const tx=cx+(k?84:-84)*s,active=helpPage===k
      const hot=hover==='helpTab'+k
      const tw=tabW*(hot?1.04:1),th=tabH*(hot?1.04:1)
      ctx.save()
      ctx.beginPath();ctx.roundRect(tx-tw/2,tabY-th/2,tw,th,th/2)
      ctx.fillStyle=active?'#147ec9':'#f4d88c';ctx.fill()
      ctx.lineWidth=2.2*s;ctx.strokeStyle=active?'#48284a':'#8e6b35';ctx.stroke()
      if(active){
        ctx.beginPath();ctx.roundRect(tx-tw/2+2*s,tabY-th/2+2*s,tw-4*s,th-4*s,th/2-2*s)
        ctx.lineWidth=1.4*s;ctx.strokeStyle='#ffde59';ctx.stroke()
      }
      label(k?'2 · Chiêu & Ô':'1 · Cách chơi',tx,tabY+.5*s,14*s,tw-14*s,active?'white':'#48284a')
      ctx.restore()
      regions.push({action:'helpTab'+k,x:tx,y:tabY,w:Math.max(tw,44),h:Math.max(th,44)})
    }
  }
  function paint(){
    if(helpPage>=0){paintHelp();return}
    if(page<0)return
    dimTable()
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const s=Math.min(1.48,w/408,h/328),x=safe[3]+w/2,y=safe[0]+h/2
    const list=pages(),[title,...rows]=list[page]||list[0]
    put('paper',x,y,408*s)
    label(title+'   '+(page+1)+'/'+list.length,x,y-128*s,21*s,276*s,'white')
    rows.forEach(([a,b],j)=>{
      label(a,x,y+(j*49-80)*s,18*s,361*s)
      label(b,x,y+(j*49-60)*s,16*s,360*s,'#655032')
    })
    button('close','close',x+163*s,y-128*s,46*s)
    const by=y+125*s
    button('back','back',x-146*s,by,49*s)
    button('audio',Sound.muted?'mute':'sound',x,by,49*s)
    button('next','next',x+146*s,by,49*s)
  }
  return {label,avatar,nick,measureTag,drawTag,badge,turnTag,seatAvatar,helpButton,handle,paint,close(all=true){page=-1;if(all)helpPage=-1},get open(){return page>=0||helpPage>=0}}
})()


// One lazily unlocked audio graph per table. No sound on snapshot replay.
const Sound=(()=>{
  let audio,master,noise,muted=false
  try{muted=localStorage.getItem('vt.typhu.mute')==='1'}catch{}
  function unlock(){
    if(muted||document.hidden||!window.AudioContext)return
    if(!audio){
      audio=new AudioContext()
      master=audio.createGain();master.gain.value=.38;master.connect(audio.destination)
      noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.4),audio.sampleRate)
      const a=noise.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }
  for(const e of ['pointerdown','keydown'])addEventListener(e,unlock,{capture:true})
  document.addEventListener('visibilitychange',()=>{
    if(!audio)return
    if(document.hidden)audio.suspend().catch(()=>{})
    else unlock()
  })
  function play(kind,elapsed=0){
    if(!audio||muted||document.hidden)return
    function note(delay,hz,duration,volume=.24,to=hz,type='sine'){
      if(delay<elapsed-.06)return
      const t=audio.currentTime+Math.max(0,delay-elapsed),gain=audio.createGain()
      const source=hz?audio.createOscillator():audio.createBufferSource()
      if(hz){
        source.type=type;source.frequency.setValueAtTime(hz,t)
        source.frequency.exponentialRampToValueAtTime(to,t+duration)
      }else source.buffer=noise
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.exponentialRampToValueAtTime(volume,t+.004)
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
      source.connect(gain);gain.connect(master)
      source.onended=()=>{source.disconnect();gain.disconnect()}
      source.start(t);source.stop(t+duration+.01)
    }
    if(kind==='dice'||kind==='bowl'){
      const bowl=kind==='bowl'
      for(const d of bowl?[0,.09,.19,.34,.41,.55,.69,.76,.85]:[.29,.331,.51,.57,.677,.77]){
        note(d,0,.042,.32);note(d,bowl?890:415,.091,.28,bowl?818:186,'triangle')
      }
      if(bowl)note(.91,312,.3,.34,210)
    }else if(kind==='bomb'){
      note(0,0,.39,.59);note(0,154,.39,.62,32)
    }else if(kind==='build'){
      note(0,180,.16,.41,70);note(.18,258,.19,.37,89)
    }else{
      const tune={win:[523,659,784,1047,988,1047,1319],coin:[1319,1760],peek:[784,988],reverse:[174,392,523],rob:[620,330,185],donate:[784,1047,1568],deal:[440,554,659]}[kind]||[392]
      tune.forEach((f,i)=>note(i*.104,f,.32,.25,f,'triangle'))
    }
  }
  function change(old,g){
    if(!old||!g||old.rev===g.rev)return
    if(g.phase==='end')return play('win')
    if(old.turn!==g.turn)return
    if(g.hoa&&old.hoa?.stage!==g.hoa.stage){
      if(g.hoa.stage==='peek')play('peek')
      if(g.hoa.stage==='result')play('coin')
    }
    if(old.phase==='choose'&&g.last?.seq===g.turn&&g.phase!=='choose')play('dice',reduced.matches?.62:g.elapsed/1000)
    else if(!old.spent&&g.spent)play(g.notice?.kind)
    else if(g.phase==='manage'&&old.phase==='manage')play(!old.built&&g.built?'build':'coin')
  }
  function toggle(){
    muted=!muted
    try{localStorage.setItem('vt.typhu.mute',Number(muted))}catch{}
    if(master)master.gain.value=muted?0:.38
    unlock();play('coin')
  }
  return {change,play,toggle,get muted(){return muted}}
})()

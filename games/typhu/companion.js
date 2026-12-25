'use strict'
// All controls and text share the board canvas and its safe area.
const Book=(()=>{
  let page=-1,helpPage=-1,openAt=0
  const portraits=new Map()
  const colors=['#dd394c','#1778df','#1c9762','#8944c6']
  function glass(x,y,w,h,r,o={}){
    const s=o.s??1
    ctx.fillStyle=o.shadow||'rgba(6,16,32,.40)'
    ctx.beginPath();ctx.roundRect(x,y+(o.dy??3*s),w,h,o.sr??r);ctx.fill()
    let bg=o.fill
    if(!bg){
      bg=ctx.createLinearGradient(0,y,0,y+h)
      bg.addColorStop(0,o.top||'rgba(16,52,88,.90)')
      if(o.mid)bg.addColorStop(.52,o.mid)
      bg.addColorStop(1,o.bot||'rgba(9,28,52,.94)')
    }
    ctx.beginPath();ctx.roundRect(x,y,w,h,r)
    ctx.fillStyle=bg;ctx.fill()
    if(o.sheen){
      const shH=h*(o.sheenH??.5)
      ctx.save()
      ctx.beginPath();ctx.roundRect(x+1,y+1,w-2,h-2,Math.max(2,r-1));ctx.clip()
      const sh=ctx.createLinearGradient(0,y,0,y+shH)
      sh.addColorStop(0,'rgba(255,255,255,'+o.sheen+')')
      sh.addColorStop(1,'rgba(255,255,255,'+(o.sheenEnd??0)+')')
      ctx.fillStyle=sh;ctx.fillRect(x,y,w,shH)
      ctx.restore()
    }
    ctx.beginPath();ctx.roundRect(x,y,w,h,r)
    ctx.lineWidth=o.lw??1.5*s;ctx.strokeStyle=o.rim||'rgba(218,244,255,.55)';ctx.stroke()
    if(o.inRim){
      const pad=o.inPad??1.4*s
      ctx.beginPath();ctx.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,Math.max(2,r-pad))
      ctx.lineWidth=o.inLw??1.2*s;ctx.strokeStyle=o.inRim;ctx.stroke()
    }
  }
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
    const col=colors[i]||'#173c60'
    const r=h/2,left=x-w/2,top=y-h/2
    ctx.save()
    // Pointer tail toward character head when provided
    if(tipX!=null){
      const tx=Math.max(left+r+3,Math.min(left+w-r-3,tipX))
      const tail=Math.max(4,h*.25)
      ctx.beginPath()
      ctx.moveTo(tx-tail,top+h-1);ctx.lineTo(tx+tail,top+h-1);ctx.lineTo(tx,top+h+tail)
      ctx.closePath()
      ctx.fillStyle=col;ctx.fill()
      ctx.lineWidth=1.2;ctx.strokeStyle='rgba(15,28,48,.6)';ctx.stroke()
    }
    // Tinted glass pill body + top sheen + thin crisp rim
    glass(left,top,w,h,r,{fill:col,shadow:'rgba(8,18,36,.36)',dy:2.2,sheen:.28,sheenH:.52,lw:1.35,rim:'rgba(15,28,48,.58)',inRim:active?'#ffdf5e':'rgba(255,255,255,.58)',inLw:active?1.9:1.1,inPad:1.2})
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
    const col=colors[i]||'#173c60'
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
  const ruleCfg=()=>{
    const raw=game?PhoRules.variantOf(game):(room?.variant??(typeof matchVariant==='string'?matchVariant:PhoRules.defaultVariant))
    const v=PhoRules.validVariant(raw,true)?raw:PhoRules.defaultVariant
    return {
      rounds:game?PhoRules.rounds(game):(room?.rounds??(typeof matchRounds==='number'?matchRounds:PhoRules.defaultRounds)),
      variant:v,
      cd:game?PhoGame.cooldown(game):(v==='fast'?{start:1,rounds:4}:{start:2,rounds:6}),
      comboAdd:v==='combo'?'2tr':'1tr',
    }
  }
  const rules=(count=game?.count??Math.max(2,room?.names?.length??2))=>{
    const cfg=ruleCfg()
    return [
    ['Vòng đua phố Việt',
      ['Giàu nhất khi hết vòng là thắng',game||room?.names?cfg.rounds+' vòng · Luật Phố: '+(game?TownLore.variantLabel(game):TownLore.variantMeta[cfg.variant].short):'Mặc định 36 vòng · Chủ phòng chọn số vòng ở sảnh'],
      ['Chọn màu trước khi tung','Đỏ hoặc xanh đi 4–9 ô · Vàng cộng hai viên đi 6–16 ô'],
      ['Mua đất 2tr · Xây nhà 2tr · Nâng cấp 2 tốn 3tr','Thuê đất 1tr, nhà 3tr, cấp 2 là 5tr · Đủ 3 ô cùng khu +'+cfg.comboAdd+' thuê'],
      ['Tài sản = tiền mặt + 2tr mỗi đất + 2tr mỗi cấp nhà','Hòa tài sản xét số đất rồi tổng cấp nhà · Bấm › để đọc tiếp']],
    ['Ba cách tung · '+count+' người',
      ['Đỏ · Vượt mặt để lấy tiền',count===2?'Lấy 1tr · Cách ≥10 ô, ra 4–6 được 1tr':'Trúng lấy 2tr, qua lấy 1tr · Trượt ra 4–6 được 1tr'],
      ['Xanh · Mua đất chỉ 1tr','Miễn thuê đất · Thuê nhà '+(count===2?'2tr':'1tr')+' · Cấp 2: '+(count===2?'4tr':'3tr')],
      ['Vàng · Cộng hai viên (+4 ô)','Trùng số hoặc tổng từ 11 được 2,5tr'],
      ['Qua Xuất phát theo chiều thuận','Nhận '+(count===4?'2tr':'3tr')+' · Đi qua ô 33 để mở lại thưởng']],
    ['Phá đám',
      ['Trước khi tung, chọn thẻ hoặc kỹ năng','Kỹ năng mở từ vòng '+cfg.cd.start+' · Hồi sau mỗi '+cfg.cd.rounds+' vòng'],
      ['Bom hạ 1 cấp nhà · Hóa gà ép đi một viên','Vỏ chuối chặn bước người đầu tiên đi qua'],
      ['Đổi chỗ · Nam châm kéo về đất mình · Còng số 8 vào Hỏa Lò','Khiên tự đỡ một đòn · Giữ tối đa 2 thẻ'],
      ['Chiếu Hoa (14, 27, 40, 54) · Chốt CSGT (49) · Đụng độ Kéo Búa Bao','Đứng chung ô đấu Kéo Búa Bao (cơ bản 1tr, cược thêm ≤2tr, hòa +1tr)']],
    ['Chiếu Hoa · 4 bước',
      ['1. Chọn cửa bí mật (1–3tr hoặc bỏ qua)','Xỉu 3–10 · Tài 11–18 · Tính cả bộ ba'],
      ['2. Hai cửa luân phiên tăng thêm +3tr','Không muốn tăng thì bấm Dừng · Một cửa thì cược 1tr'],
      ['3. Hé 1 viên xúc xắc — Giữ cược hoặc Rút lui','Rút mất nửa cược (bội 500k) · Cược 1tr tự giữ'],
      ['4. Mở bát 3 viên · Bên thắng chia tiền','Lãi ít nhất 1tr và tối đa bằng phần cược đã khớp']]
    ]
  }
  const verbs={roll:'Đi',card:'Thẻ',skill:'Chiêu',hoa:'Chiếu Hoa',rps:'Kéo Búa Bao',buy:'Mua đất',build:'Xây nhà',fly:'Bay',swap:'Đổi chỗ',bail:'Nộp phạt',escape:'Vượt ngục',leave:'Rời bàn'}
  const details={R:'đỏ',B:'xanh',Y:'vàng',P:'một viên',E:'vượt ngục',bail:'ra Hỏa Lò',reverse:'Bốc đầu',donate:'Donate',rob:'Cướp',deal:'Chốt đất',scare:'Đứng Lại!',cap5:'Định mức 5 củ',hustle:'Có làm mới có ăn',feast:'Mâm siêu to',police:'Thổi nồng độ',shield:'Khiên',bomb:'Bom',banana:'Chuối',magnet:'Nam châm',chicken:'Hóa gà',swap:'Đổi chỗ',cuff:'Còng số 8'}
  function stats(){
    return ['Tài sản · '+(game.phase==='end'?'Chung cuộc':'Vòng '+(1+Math.floor(game.turn/game.count))),...PhoRules.ranking(game).map(r=>{
      const {i,land,houses,cash,total}=r
      return [name(i)+' · '+(game.out[i]?'Rời bàn':PhoRules.money(total)),PhoRules.money(cash)+'     '+land+' đất     '+houses+' nhà']
    })]
  }
  function titles(){
    return ['Bảng phong thần',...game.stats.map(({steps,fees,cards,profit},i)=>{
      const title=profit>0?'Thần tài úp bát':fees>=4*PhoRules.unit?'Trùm thu tô':cards>=2?'Thánh phá đám':steps>=60?'Phượt thủ':'Tay chơi phố nhỏ'
      return [name(i)+' · '+title,steps+' ô · '+PhoRules.money(fees)+' tô · '+cards+' thẻ · Chiếu '+PhoRules.moneySigned(profit)]
    })]
  }
  function history(n){
    return ['Nhật ký · '+(n+1),...game.history.slice().reverse().slice(4*n,4*n+4).map(e=>{
      const event=[verbs[e.kind],details[e.detail],e.tile==null?'':'ô '+(e.tile+1)].filter(Boolean).join(' ')
      const changes=e.delta.map((v,i)=>v?name(i)+' '+PhoRules.moneySigned(v):'').filter(Boolean)
      if(e.blockedBy!=null)changes.push(name(e.blockedBy)+' dùng Khiên')
      if(e.blockedBy==null&&changes.join(' ').length>36)changes.splice(0,changes.length,...e.delta.map((v,i)=>v?'P'+(i+1)+' '+PhoRules.moneySigned(v):'').filter(Boolean))
      if(e.kind==='leave'&&e.assets?.length){
        const plots=e.assets.filter(a=>a.type==='land').length
        changes.push('Thu hồi '+plots+' đất · '+(e.assets.length-plots)+' nhà')
      }else for(const a of e.assets||[])changes.push((a.added?'+':'−')+(a.type==='land'?'đất ':'nhà ')+(a.tile+1))
      return ['L'+(e.turn+1)+' · '+name(e.i)+' · '+event,changes.join('   ')||'Tiền không đổi']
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
    const duel=count===2,cfg=ruleCfg()
    return [
      [
        'Hướng dẫn · Cách chơi',
        [
          {title:'Mục tiêu · Giàu nhất là thắng',
            body:cfg.rounds+' vòng · Tài sản = Tiền + 2tr×Đất + 2tr×Cấp nhà · Đủ 3 ô cùng khu +'+cfg.comboAdd+' thuê',dot:'#168851'},
          {title:'Đỏ · Gây sự (4–9 ô)',
            body:(duel?'Qua đối thủ cướp 1tr · Cách ≥10 ô, ra 4–6 +1tr':'Qua cướp 1tr, trúng ô cướp 2tr · Không gặp ai, ra 4–6 +1tr'),dot:'#dd394c'},
          {title:'Xanh · Làm ăn (4–9 ô)',
            body:'Mua đất 1tr (thường 2tr) · Miễn thuê đất · Thuê nhà '+(duel?'2tr / cấp 2: 4tr':'1tr / cấp 2: 3tr')+' (thường 3tr / 5tr)',dot:'#1778df'},
          {title:'Vàng · Vít ga (6–16 ô)',
            body:'Đi tổng 2 viên + 4 ô · Ra đôi hoặc tổng 2 viên ≥ 11 được +2,5tr',dot:'#ef9a15'},
        ],
      ],
      [
        'Hướng dẫn · Chiêu, Thẻ & Ô mốc',
        [
          {title:'9 Kỹ năng tướng (mở vòng '+cfg.cd.start+' · hồi sau '+cfg.cd.rounds+' vòng)',
            body:'Boy Phố · Khô Gà · Cướp 36 · Shark · Trần Tiger · Jack J97 · Thầy Huấn · Bà Tân · CSGT (Hỏa Lò)',dot:'#8944c6'},
          {title:'Thẻ phá đám (dùng trước khi tung · giữ tối đa 2)',
            body:'Bom · Hóa gà · Chuối · Đổi chỗ · Nam châm · Còng số 8 (vào Hỏa Lò) · Khiên tự đỡ',dot:'#e85d35'},
          {title:'Chiếu Hoa (14, 27, 40, 54) · Hỏa Lò (49) · Kéo Búa Bao',
            body:'Hỏa Lò: nộp 2tr hoặc tung 5–6 · Chung ô: đấu Kéo Búa Bao (1tr + cược khớp, hòa +1tr)',dot:'#d71e44'},
          {title:'Ô đặc biệt trên bàn',
            body:'Qua đích +'+(count===4?'2tr':'3tr')+' · 8 Khiên · 20 Đổi chỗ · 31 −2tr · 33 Bay · 43 +3tr · 55 Bảo vệ · 7 ô Sự kiện',dot:'#147ec9'},
        ],
      ],
    ]
  }
  function helpButton(x,y,r,action='help'){
    const pressed=typeof downAction!=='undefined'&&downAction===action
    const hot=hover===action&&!pressed
    const sc=pressed?.955:hot?1.048:1
    const sz=r*sc,half=sz/2,rad=sz*.34,by=y+(pressed?1.5:0)
    ctx.save()
    // Clean Tinted Glass icon button matching the rebuilt sprite buttons
    glass(x-half,by-half,sz,sz-1,rad,{shadow:'rgba(8,18,36,.34)',dy:3,top:'rgba(72,216,252,.94)',bot:'rgba(18,112,202,.96)',sheen:.32,sheenEnd:.02,lw:1.5,rim:'rgba(19,34,58,.58)',inRim:'rgba(255,255,255,.58)',inLw:1.2,inPad:1.5})
    label('?',x,by+.5,sz*.56,sz*.7,'white')
    ctx.restore()
    regions.push({action,x,y,w:Math.max(r,38),h:Math.max(r,38)})
  }
  function animating(now){return !!((page>=0||helpPage>=0)&&quality&&!reduced.matches&&now-openAt<210)}
  function handle(key){
    if(key==='help'){
      if(rolling||travel||game?.hoa||game?.rps)return true
      page=-1
      helpPage=helpPage<0?0:-1
      if(helpPage>=0)openAt=performance.now()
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
      if(rolling||travel||game?.hoa||game?.rps)return true
      helpPage=-1
      page=game?.phase==='end'?rules().length:0
      openAt=performance.now()
      return true
    }
    if(page<0)return false
    const n=pages().length
    if(key==='close')page=-1
    if(key==='back'||key==='next')page=(page+n+(key==='back'?-1:1))%n
    if(key==='audio')Sound.toggle()
    return true
  }
  function paintHelp(now=performance.now()){
    dimTable()
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const pw=448,ph=348
    const s=Math.min(1.44,(w-12)/pw,(h-12)/ph)
    const cx=safe[3]+w/2,cy=safe[0]+h/2
    const left=cx-pw*s/2,top=cy-ph*s/2,W0=pw*s,H0=ph*s
    const list=helpPages(),[title,rows]=list[helpPage]||list[0]
    const k=quality&&!reduced.matches?Math.min(1,Math.max(0,(now-openAt)/180)):1
    const ease=1-(1-k)**3
    ctx.save()
    ctx.globalAlpha=ease
    ctx.translate(cx,cy+(1-ease)*12*s)
    ctx.scale(.93+.07*ease,.93+.07*ease)
    ctx.translate(-cx,-cy)
    // Clean Glass frosted card
    glass(left,top,W0,H0,22*s,{s,shadow:'rgba(6,16,32,.44)',dy:5*s,sr:24*s,top:'rgba(255,253,245,.96)',bot:'rgba(255,235,186,.96)',lw:1.8*s,rim:'rgba(20,42,72,.52)',inRim:'rgba(255,255,255,.78)',inLw:1.2*s,inPad:1.6*s})
    // Sleek tinted-glass header ribbon
    const hg=ctx.createLinearGradient(0,top+12*s,0,top+58*s)
    hg.addColorStop(0,'#17739a');hg.addColorStop(1,'#0d4769')
    ctx.beginPath();ctx.roundRect(left+12*s,top+12*s,W0-24*s,46*s,16*s)
    ctx.fillStyle=hg;ctx.fill()
    ctx.lineWidth=1.4*s;ctx.strokeStyle='rgba(255,255,255,.38)';ctx.stroke()
    label(title,cx-14*s,top+35*s,19.5*s,W0-96*s,'white')
    // 4 clean translucent rows
    rows.forEach((row,j)=>{
      const ry=top+(68+j*55)*s,rh=50*s,rx=left+16*s,rw=W0-32*s
      ctx.beginPath();ctx.roundRect(rx,ry,rw,rh,12*s)
      ctx.fillStyle=j%2?'rgba(255,255,255,.74)':'rgba(255,244,212,.82)';ctx.fill()
      ctx.lineWidth=1.1*s;ctx.strokeStyle='rgba(192,158,88,.45)';ctx.stroke()
      ctx.beginPath();ctx.roundRect(rx+7*s,ry+9*s,5.5*s,rh-18*s,3*s)
      ctx.fillStyle=row.dot;ctx.fill()
      ctx.textAlign='left';ctx.textBaseline='middle'
      ctx.font='bold '+(15.2*s)+'px Arial, sans-serif'
      ctx.fillStyle='#10304a'
      ctx.fillText(row.title,rx+20*s,ry+16*s,rw-28*s)
      ctx.font='600 '+(13*s)+'px Arial, sans-serif'
      ctx.fillStyle='#564126'
      ctx.fillText(row.body,rx+20*s,ry+35.5*s,rw-28*s)
    })
    ctx.restore()
    regions.push({action:'helpCard',x:cx,y:cy,w:W0,h:H0})
    button('close','close',cx+pw*s/2-34*s,top+35*s,40*s)
    const tabY=top+H0-28*s,tabW=144*s,tabH=34*s
    for(let k=0;k<2;k++){
      const tx=cx+(k?84:-84)*s,active=helpPage===k
      const act='helpTab'+k
      const pressed=typeof downAction!=='undefined'&&downAction===act
      const hot=hover===act&&!pressed
      const tw=tabW*(pressed?.96:hot?1.04:1),th=tabH*(pressed?.96:hot?1.04:1)
      ctx.save()
      ctx.beginPath();ctx.roundRect(tx-tw/2,tabY-th/2,tw,th,th/2)
      const tg=ctx.createLinearGradient(0,tabY-th/2,0,tabY+th/2)
      if(active){tg.addColorStop(0,'#2eb2f2');tg.addColorStop(1,'#1162b3')}
      else{tg.addColorStop(0,'rgba(244,220,156,.9)');tg.addColorStop(1,'rgba(232,198,118,.9)')}
      ctx.fillStyle=tg;ctx.fill()
      ctx.lineWidth=1.4*s;ctx.strokeStyle=active?'rgba(255,255,255,.72)':'rgba(130,98,48,.48)';ctx.stroke()
      label(k?'2 · Chiêu & Ô':'1 · Cách chơi',tx,tabY+.5*s,14*s,tw-14*s,active?'white':'#3d2c1b')
      ctx.restore()
      regions.push({action:act,x:tx,y:tabY,w:Math.max(tw,44),h:Math.max(th,44)})
    }
  }
  function paint(now=performance.now()){
    if(helpPage>=0){paintHelp(now);return}
    if(page<0)return
    dimTable()
    const w=W-safe[1]-safe[3],h=H-safe[0]-safe[2]
    const s=Math.min(1.48,w/408,h/328),x=safe[3]+w/2,y=safe[0]+h/2
    const list=pages(),[title,...rows]=list[page]||list[0]
    const k=quality&&!reduced.matches?Math.min(1,Math.max(0,(now-openAt)/180)):1
    const ease=1-(1-k)**3
    ctx.save()
    ctx.globalAlpha=ease
    ctx.translate(x,y+(1-ease)*12*s)
    ctx.scale(.93+.07*ease,.93+.07*ease)
    ctx.translate(-x,-y)
    put('paper',x,y,408*s)
    label(title+'   '+(page+1)+'/'+list.length,x,y-128*s,21*s,276*s,'white')
    rows.forEach(([a,b],j)=>{
      label(a,x,y+(j*49-80)*s,18*s,361*s)
      label(b,x,y+(j*49-60)*s,16*s,360*s,'#655032')
    })
    ctx.restore()
    button('close','close',x+163*s,y-128*s,46*s)
    const by=y+125*s
    button('back','back',x-146*s,by,49*s)
    button('audio',Sound.muted?'mute':'sound',x,by,49*s)
    button('next','next',x+146*s,by,49*s)
  }
  return {colors,glass,label,avatar,nick,fitText,measureTag,drawTag,badge,turnTag,seatAvatar,helpButton,handle,paint,animating,close(all=true){page=-1;if(all)helpPage=-1},get open(){return page>=0||helpPage>=0}}
})()

// Smart compact Match Info HUD pill + tap-to-expand floating detail card.
const MatchHud=(()=>{
  let open=false,openAt=0
  const name=i=>room?.names?.[i]||'P'+(i+1)
  function visible(){
    return !!(game&&game.phase!=='pick'&&game.phase!=='end'&&!game.hoa&&!game.rps&&gallery<0&&!menu&&!Entry.visible&&!Book.open)
  }
  function animating(now){return !!(open&&quality&&!reduced.matches&&now-openAt<210)}
  function close(){if(open){open=false;dirty=true}}
  function handle(key){
    if(key==='matchInfo'){
      if(!visible()||rolling||travel)return true
      open=!open
      if(open)openAt=performance.now()
      dirty=true
      return true
    }
    if(!open)return false
    if(key==='matchCard')return true
    open=false
    dirty=true
    return !key||key==='close'||key.startsWith('tile')
  }
  function drawCrown(cx,cy,sz){
    ctx.save()
    ctx.translate(cx,cy)
    ctx.beginPath()
    ctx.moveTo(-sz*.55,sz*.38)
    ctx.lineTo(-sz*.62,-sz*.28)
    ctx.lineTo(-sz*.22,sz*.04)
    ctx.lineTo(0,-sz*.44)
    ctx.lineTo(sz*.22,sz*.04)
    ctx.lineTo(sz*.62,-sz*.28)
    ctx.lineTo(sz*.55,sz*.38)
    ctx.closePath()
    ctx.fillStyle='#ffde59';ctx.fill()
    ctx.lineWidth=Math.max(1.2,sz*.13);ctx.lineJoin='round';ctx.strokeStyle='#48284a';ctx.stroke()
    ctx.restore()
  }
  function paintPill(left,top,pill,now=performance.now()){
    if(!visible()||!pill)return
    const board=travel?.before||game
    const curRound=PhoGame.round(board),maxRounds=PhoRules.rounds(board)
    const urgent=maxRounds-curRound<=1
    const ranks=PhoRules.ranking(board),topRow=ranks[0]
    const tied=ranks.length>1&&ranks[1].winner
    const hoaReady=curRound>board.lastHoa+1
    const pressed=typeof downAction!=='undefined'&&downAction==='matchInfo'
    const cx=left+pill.x,cy=top+pill.y+(pressed?1.2:0),w=pill.w,h=pill.h,r=h/2
    const hot=hover==='matchInfo'&&!pressed
    const wide=w>=272,med=w>=198
    const fs=clamp(h*.44,10.5,13)
    ctx.save()
    if(pressed){ctx.translate(cx,cy);ctx.scale(.975,.975);ctx.translate(-cx,-cy)}
    // Soft Clean Glass shadow + sleek frosted translucent navy glass capsule
    Book.glass(cx-w/2,cy-h/2,w,h,r,{shadow:'rgba(6,16,32,.36)',dy:2.5,top:open||hot?'rgba(24,84,132,.88)':'rgba(16,58,96,.84)',bot:open||hot?'rgba(12,44,76,.93)':'rgba(9,32,58,.92)',sheen:.18,lw:1.5,rim:'rgba(12,24,42,.58)',inRim:open||urgent?'#ffdf5e':'rgba(218,244,255,.52)',inLw:open||urgent?1.5:1.1,inPad:1.2})

    const pad=6,chevW=14
    const innerL=cx-w/2+pad,innerR=cx+w/2-pad-chevW
    const chipH=h-7,chipR=chipH/2

    // 1. Round chip (left)
    const roundTxt=(wide?'Vòng ':'V')+curRound+'/'+maxRounds
    ctx.font='bold '+fs+'px Arial, sans-serif'
    const roundW=Math.min(w*.34,ctx.measureText(roundTxt).width+12)
    ctx.beginPath();ctx.roundRect(innerL,cy-chipH/2,roundW,chipH,chipR)
    ctx.fillStyle=urgent?'#e67e12':'#1b6b94';ctx.fill()
    ctx.lineWidth=1.1;ctx.strokeStyle='rgba(255,246,214,.45)';ctx.stroke()
    Book.label(roundTxt,innerL+roundW/2,cy+.5,fs,roundW-6,'white')

    // 3. Chiếu Hoa status chip (right, before chevron)
    const hoaTxt=wide?(hoaReady?'Mở':'Nghỉ'):med?(hoaReady?'Mở':'Nghỉ'):''
    const hoaIconSz=Math.max(13,chipH*.82)
    ctx.font='bold '+(fs*.93)+'px Arial, sans-serif'
    const hoaW=hoaTxt?hoaIconSz+ctx.measureText(hoaTxt).width+12:chipH+4
    const hoaL=innerR-hoaW
    ctx.beginPath();ctx.roundRect(hoaL,cy-chipH/2,hoaW,chipH,chipR)
    ctx.fillStyle=hoaReady?'#cf1e44':'rgba(54,75,102,.9)';ctx.fill()
    ctx.lineWidth=1.1;ctx.strokeStyle=hoaReady?'#ffde59':'rgba(255,255,255,.25)';ctx.stroke()
    if(hoaTxt){
      ctx.save();if(!hoaReady)ctx.globalAlpha=.55
      put('flower',hoaL+4+hoaIconSz/2,cy,hoaIconSz)
      ctx.restore()
      ctx.textAlign='left';ctx.textBaseline='middle'
      ctx.font='bold '+(fs*.93)+'px Arial, sans-serif'
      ctx.fillStyle=hoaReady?'#fffbe6':'rgba(220,232,245,.82)'
      ctx.fillText(hoaTxt,hoaL+6+hoaIconSz,cy+.5,hoaW-hoaIconSz-8)
    }else{
      ctx.save();if(!hoaReady)ctx.globalAlpha=.45
      put('flower',hoaL+hoaW/2,cy,hoaIconSz)
      ctx.restore()
    }

    // 2. Leader chip (center flexible area)
    const midL=innerL+roundW+5,midR=hoaL-5,midW=Math.max(24,midR-midL)
    const crownSz=Math.max(10,fs*.92)
    const leadRaw=tied?('Đồng #1 '+PhoRules.money(topRow.total)):(name(topRow.i)+' '+PhoRules.money(topRow.total))
    const {text:leadTxt,width:leadTW}=Book.fitText(leadRaw,fs,Math.max(20,midW-crownSz-12))
    const dotSz=tied?0:Math.max(6,fs*.52)
    const totalW=crownSz+4+(dotSz?dotSz+4:0)+leadTW
    let xCur=midL+(midW-totalW)/2
    drawCrown(xCur+crownSz/2,cy-.5,crownSz)
    xCur+=crownSz+4
    if(dotSz){
      ctx.beginPath();ctx.arc(xCur+dotSz/2,cy,dotSz/2,0,Math.PI*2)
      ctx.fillStyle=Book.colors[topRow.i]||'#ffde59';ctx.fill()
      ctx.lineWidth=1.2;ctx.strokeStyle='#fffbe6';ctx.stroke()
      xCur+=dotSz+4
    }
    ctx.textAlign='left';ctx.textBaseline='middle'
    ctx.font='bold '+fs+'px Arial, sans-serif'
    ctx.fillStyle='#fffbe6'
    ctx.fillText(leadTxt,xCur,cy+.5,Math.max(16,midR-xCur))

    // 4. Chevron indicator (far right)
    const chX=cx+w/2-pad-chevW/2+1,chS=3.4
    ctx.beginPath()
    if(open){ctx.moveTo(chX-chS,cy+1.6);ctx.lineTo(chX,cy-2.2);ctx.lineTo(chX+chS,cy+1.6)}
    else{ctx.moveTo(chX-chS,cy-1.6);ctx.lineTo(chX,cy+2.2);ctx.lineTo(chX+chS,cy-1.6)}
    ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#ffde59';ctx.stroke()
    ctx.restore()

    const hitH=pill.inline?Math.min(hudRadius()+1,Math.max(h+8,34)):h+4
    regions.push({action:'matchInfo',x:cx,y:cy,w,h:hitH})
  }
  function paintCard(now=performance.now()){
    if(!open||!visible()||rolling||travel){if(!visible())open=false;return}
    const board=game
    const curRound=PhoGame.round(board),maxRounds=PhoRules.rounds(board)
    const turnsLeft=Math.max(0,maxRounds*board.count-board.turn)
    const hoaReady=curRound>board.lastHoa+1
    const traps=board.trap.filter(t=>t>=0).length
    const ranks=PhoRules.ranking(board)
    const {pill}=walletLayout()
    const left=safe[3]+9,top=safe[0]+7
    const pillCx=left+pill.x,pillCy=top+pill.y,pillBot=pillCy+pill.h/2
    const availW=W-safe[1]-safe[3]-16
    const desiredTop=pillBot+5
    const spaceBelow=H-safe[2]-8-desiredTop
    const compact=spaceBelow<290||availW<360
    const cardW=Math.min(346,availW)
    const headH=compact?26:36
    const stripH=compact?22:28
    const rowH=compact?36:44
    const footH=compact?16:22
    const pad=compact?7:10
    const maxH=Math.max(180,spaceBelow)
    const cardH=Math.min(maxH,headH+stripH+ranks.length*rowH+footH+pad*2+12)
    const cardX=clamp(pillCx,safe[3]+8+cardW/2,W-safe[1]-8-cardW/2)
    const cardTop=Math.min(desiredTop,H-safe[2]-8-cardH)
    const cardL=cardX-cardW/2,cardY=cardTop+cardH/2
    const animK=quality&&!reduced.matches?Math.min(1,Math.max(0,(now-openAt)/180)):1
    const ease=1-(1-animK)**3

    ctx.save()
    // Soft translucent scrim keeps the board clearly visible while preventing accidental board clicks
    ctx.fillStyle='rgba(8,22,46,'+(.22*ease).toFixed(3)+')'
    ctx.fillRect(0,0,W,H)
    ctx.globalAlpha=ease
    ctx.translate(cardX,cardTop+(1-ease)*-8)
    ctx.scale(.95+.05*ease,.95+.05*ease)
    ctx.translate(-cardX,-cardTop)
    // Clean Glass frosted parchment card with subtle luminous border
    Book.glass(cardL,cardTop,cardW,cardH,16,{shadow:'rgba(6,16,32,.42)',dy:5,sr:18,top:'rgba(255,253,246,.96)',bot:'rgba(255,237,190,.96)',lw:1.8,rim:'rgba(18,40,68,.52)',inRim:'rgba(255,255,255,.78)',inLw:1.2,inPad:1.4})

    // Header bar
    const hdrL=cardL+pad,hdrT=cardTop+pad,hdrW=cardW-pad*2
    const hg=ctx.createLinearGradient(0,hdrT,0,hdrT+headH)
    hg.addColorStop(0,'#17739a');hg.addColorStop(1,'#0d4769')
    ctx.beginPath();ctx.roundRect(hdrL,hdrT,hdrW,headH,11)
    ctx.fillStyle=hg;ctx.fill()
    ctx.lineWidth=1.2;ctx.strokeStyle='rgba(255,255,255,.34)';ctx.stroke()
    const vTag=PhoRules.variantOf(board)!=='classic'?' · '+TownLore.variantLabel(board):''
    Book.label('VÒNG '+curRound+'/'+maxRounds+vTag,cardX-10,hdrT+headH/2,compact?12:14,hdrW-42,'white')
    // Close × badge on header right
    const xBtn=hdrL+hdrW-headH/2-1,yBtn=hdrT+headH/2,rBtn=headH*.34
    ctx.beginPath();ctx.arc(xBtn,yBtn,rBtn,0,Math.PI*2)
    ctx.fillStyle='#d9384a';ctx.fill()
    ctx.lineWidth=1.5;ctx.strokeStyle='#fffbe6';ctx.stroke()
    Book.label('×',xBtn,yBtn-.5,rBtn*1.35,rBtn*2,'white')

    // 3 quick match-status chips (weighted widths so 'Chiếu Hoa: Mở' breathes cleanly)
    const stY=hdrT+headH+5
    const chips=[
      {txt:'Còn '+turnsLeft+' lượt',bg:'#1b5e8a',fg:'#fffbe6',w:.31},
      {txt:hoaReady?'Chiếu Hoa: Mở':'Chiếu Hoa: Nghỉ',bg:hoaReady?'#cf1e44':'#5b6f87',fg:'#fffbe6',flower:true,w:.44},
      {txt:'Bẫy: '+traps,bg:traps?'#d97706':'#7b6b50',fg:'#fffbe6',w:.25},
    ]
    const gap=5,availChipW=hdrW-gap*2
    let cx0=hdrL
    chips.forEach(c=>{
      const cw=availChipW*c.w
      ctx.beginPath();ctx.roundRect(cx0,stY,cw,stripH,stripH/2)
      ctx.fillStyle=c.bg;ctx.fill()
      ctx.lineWidth=1.2;ctx.strokeStyle='#48284a';ctx.stroke()
      const fs=compact?9.8:11
      if(c.flower){
        const isz=stripH*.66
        put('flower',cx0+isz*.65+5,stY+stripH/2,isz)
        ctx.textAlign='center';ctx.textBaseline='middle'
        ctx.font='bold '+fs+'px Arial, sans-serif';ctx.fillStyle=c.fg
        ctx.fillText(c.txt,cx0+cw/2+isz*.48,stY+stripH/2+.5,cw-isz-14)
      }else{
        ctx.textAlign='center';ctx.textBaseline='middle'
        ctx.font='bold '+fs+'px Arial, sans-serif';ctx.fillStyle=c.fg
        ctx.fillText(c.txt,cx0+cw/2,stY+stripH/2+.5,cw-8)
      }
      cx0+=cw+gap
    })

    // Leaderboard rows
    const listTop=stY+stripH+5
    const actualRowH=Math.min(rowH,(cardTop+cardH-footH-pad-listTop)/Math.max(1,ranks.length))
    ranks.forEach((row,idx)=>{
      const i=row.i,ry=listTop+idx*actualRowH,rh=actualRowH-3.5
      const cur=i===board.current&&!board.out[i]
      ctx.beginPath();ctx.roundRect(hdrL,ry,hdrW,rh,10)
      ctx.fillStyle=cur?'#fff6cc':idx%2?'#fff9e4':'#ffefbe';ctx.fill()
      ctx.lineWidth=cur?2:1.2;ctx.strokeStyle=cur?'#e67e12':'#deb75c';ctx.stroke()

      // Left seat bar + rank pill
      ctx.beginPath();ctx.roundRect(hdrL+5,ry+4,5,rh-8,2.5)
      ctx.fillStyle=Book.colors[i]||'#173c60';ctx.fill()
      const rankX=hdrL+22,topLineY=ry+rh*.31,botLineY=ry+rh*.72
      if(idx===0)drawCrown(rankX,topLineY,compact?10.5:12.5)
      else Book.label('#'+(idx+1),rankX,topLineY,compact?10:11.5,18,'#6a4d2c')

      // Name + active/me marker
      const tag=(cur?'★ ':'')+name(i)+(room&&i===me?' (Bạn)':'')
      ctx.textAlign='left';ctx.textBaseline='middle'
      ctx.font='bold '+(compact?11:12.5)+'px Arial, sans-serif'
      ctx.fillStyle=board.out[i]?'#8c7a62':'#123651'
      ctx.fillText(tag,hdrL+34,topLineY,hdrW-132)

      // Right: Total net worth + Cash / Land / House breakdown
      const scoreTxt=board.out[i]?'Rời bàn':PhoRules.money(row.total)
      ctx.textAlign='right'
      ctx.font='900 '+(compact?11.5:13)+'px Arial, sans-serif'
      ctx.fillStyle=idx===0?'#b45309':'#123651'
      ctx.fillText(scoreTxt,hdrL+hdrW-8,topLineY,88)

      // Bottom line left: assets breakdown; right: public status pills
      ctx.textAlign='left'
      ctx.font='600 '+(compact?9.6:11)+'px Arial, sans-serif'
      ctx.fillStyle='#5c4527'
      const assetTxt=PhoRules.money(row.cash)+' · '+row.land+' đất · '+row.houses+' nhà · '+board.hand[i].length+' thẻ'
      ctx.fillText(assetTxt,hdrL+15,botLineY,hdrW*.56)

      // Public status badges (never leak opponent private shield cards in hand)
      const tags=[]
      if(board.guard[i]||(i===me&&board.hand[me].includes('shield')))tags.push({t:'Khiên',bg:'#0284c7'})
      if(board.safe[i])tags.push({t:'Miễn phá',bg:'#ca8a04'})
      if(board.plain[i])tags.push({t:'Hóa gà',bg:'#9333ea'})
      if(!board.out[i]){
        const cd=PhoGame.cooldown(board)
        if(PhoGame.unlocked(board,i))tags.push({t:'Chiêu sẵn',bg:'#15803d'})
        else{
          const nextR=board.usedAt[i]<0?cd.start:board.usedAt[i]+cd.rounds
          if(nextR<=maxRounds)tags.push({t:'Chiêu V'+nextR,bg:'#64748b'})
        }
      }
      let rx=hdrL+hdrW-7
      const tagH=compact?12.5:15,tagFs=compact?8.5:9.6
      ctx.font='bold '+tagFs+'px Arial, sans-serif'
      for(let k=tags.length-1;k>=0;k--){
        const tw=ctx.measureText(tags[k].t).width+8
        if(rx-tw<hdrL+hdrW*.54)break
        rx-=tw
        ctx.beginPath();ctx.roundRect(rx,botLineY-tagH/2,tw,tagH,tagH/2)
        ctx.fillStyle=tags[k].bg;ctx.fill()
        ctx.textAlign='center';ctx.textBaseline='middle'
        ctx.fillStyle='#fff'
        ctx.fillText(tags[k].t,rx+tw/2,botLineY+.3,tw-4)
        rx-=3
      }
    })

    // Subtle footer rule reminder
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='600 '+(compact?9.2:10.5)+'px Arial, sans-serif'
    ctx.fillStyle='#6c5230'
    ctx.fillText('Tài sản = Tiền + 2tr×Đất + 2tr×Nhà · Chạm ngoài để đóng',cardX,cardTop+cardH-footH/2-1.5,hdrW)
    ctx.restore()

    // While popover is open, suspend background hit regions so outside taps cleanly dismiss it
    regions=[]
    if(cardTop>pillBot)regions.push({action:'matchInfo',x:pillCx,y:pillCy,w:pill.w,h:pill.h+4})
    regions.push({action:'matchCard',x:cardX,y:cardY,w:cardW,h:cardH})
    regions.push({action:'matchInfo',x:xBtn,y:yBtn,w:Math.max(30,headH),h:Math.max(30,headH)})
  }
  return {handle,paintPill,paintCard,animating,close,get open(){return open}}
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
    }else if(kind==='clash'){
      note(0,0,.11,.42);note(0,220,.16,.44,78,'sawtooth');note(.11,880,.14,.26,1319,'triangle')
    }else if(kind==='shield'){
      [660,990,1320].forEach((f,i)=>note(i*.055,f,.28,.22,f*1.04,'sine'))
    }else if(kind==='slip'){
      note(0,640,.28,.28,165,'triangle');note(.24,135,.13,.36,55,'sine')
    }else if(kind==='chicken'){
      note(0,420,.11,.26,690,'triangle');note(.12,560,.14,.26,310,'triangle')
    }else if(kind==='fly'){
      note(0,0,.34,.18);note(0,310,.36,.22,820,'sine')
    }else if(kind==='luck'){
      [523,659,784,1047].forEach((f,i)=>note(i*.065,f,.26,.24,f,'triangle'))
    }else if(kind==='whistle'||kind==='police'){
      for(const [d,dur] of [[0,.15],[.20,.30]]){
        if(d<elapsed-.06)continue
        const t=audio.currentTime+Math.max(0,d-elapsed)
        const car=audio.createOscillator(),lfo=audio.createOscillator()
        const lfoG=audio.createGain(),gain=audio.createGain()
        car.type='sine';car.frequency.setValueAtTime(2920,t)
        lfo.type='sine';lfo.frequency.setValueAtTime(34,t)
        lfoG.gain.setValueAtTime(155,t)
        gain.gain.setValueAtTime(.0001,t)
        gain.gain.exponentialRampToValueAtTime(.22,t+.012)
        gain.gain.setValueAtTime(.20,t+dur-.035)
        gain.gain.exponentialRampToValueAtTime(.0001,t+dur)
        lfo.connect(lfoG);lfoG.connect(car.frequency)
        car.connect(gain);gain.connect(master)
        car.onended=()=>{car.disconnect();lfo.disconnect();lfoG.disconnect();gain.disconnect()}
        car.start(t);lfo.start(t);car.stop(t+dur+.01);lfo.stop(t+dur+.01)
        note(d,0,.045,.12)
      }
    }else if(kind==='rpsBeat0'||kind==='rpsBeat1'||kind==='rpsBeat2'){
      const b=Number(kind[7])||0
      const hi=[135,162,196][b],lo=[56,66,78][b]
      note(0,hi,.15,.46,lo,'triangle');note(0,0,.028,.24)
    }else if(kind==='combo'){
      [1047,1319,1568,1976,2093].forEach((f,i)=>{
        note(i*.055,f,.42,.21,f*1.005,'sine')
        note(i*.055,f*2,.28,.075,f*2.01,'sine')
      })
    }else{
      const tune={win:[523,659,784,1047,988,1047,1319],coin:[1319,1760],peek:[784,988],reverse:[174,392,523],rob:[620,330,185],donate:[784,1047,1568],deal:[440,554,659],scare:[494,370,220],cap5:[659,880,1047],hustle:[523,659,784],feast:[587,740,880]}[kind]||[392]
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

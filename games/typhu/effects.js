'use strict'
// Table effects only react to public, accepted state changes. Positions are
// projected on each frame so zoom, rotation and resizing don't move a hit off its tile.
const TownFx=(()=>{
  const pi=Math.PI,sin=Math.sin,cos=Math.cos
  const norm=v=>Math.max(0,Math.min(1,v))
  const ease=v=>1-(1-norm(v))**3
  const pop=v=>{const u=norm(v)-1;return 1+2.1*u**3+1.1*u**2}
  const pulse=v=>sin(pi*norm(v))
  let cue=null,receipt=null,rollNote=null,roundNote=null,tileCard=null,cutin=null,joltSeat=-1,joltStart=0
  const walletPops=[],walletBump=[0,0,0,0],dusts=[],cutinQueue=[],cardFlys=[],handNew=[0,0,0,0],dealtSeen=[false,false,false,false]
  let cardSources=[[],[],[],[]]
  const cardShort={shield:'Khiên',bomb:'Bom',chicken:'Hóa gà',banana:'Vỏ chuối',swap:'Đổi chỗ',magnet:'Nam châm',cuff:'Còng Số 8'}
  function cardSource(seat,idx){return cardSources[seat]?.[idx]||''}
  function seenHand(seat){if(handNew[seat]){handNew[seat]=0;dirty=true}}
  function hasNewCard(seat){return !!handNew[seat]}
  function syncCardSources(before,g){
    if(!g){cardSources=[[],[],[],[]];dealtSeen.fill(false);handNew.fill(0);cardFlys.length=0;cutinQueue.length=0;return}
    if(!before||g.phase==='pick'){
      const opening=g.turn===0||g.phase==='pick'
      cardSources=g.hand.map(h=>Array(h.length).fill(opening?'Đầu ván':''))
      dealtSeen.fill(false);handNew.fill(0);cardFlys.length=0;cutinQueue.length=0
      return
    }
    while(cardSources.length<g.count)cardSources.push([])
    if(before.phase==='choose'&&g.phase==='choose'&&!before.spent&&g.spent){
      const i=g.current
      if(g.hand[i].length<before.hand[i].length){
        let idx=before.hand[i].findIndex((c,k)=>g.hand[i][k]!==c)
        if(idx<0)idx=before.hand[i].length-1
        cardSources[i]?.splice(idx,1)
      }
    }
    if(g.notice?.kind==='shield'){
      const def=g.notice.k
      if(def>=0&&!before.guard?.[def]){
        const idx=before.hand[def]?.indexOf('shield')??-1
        if(idx>=0)cardSources[def]?.splice(idx,1)
        else if(g.hand[def].length<before.hand[def].length)cardSources[def]?.pop()
      }
    }
    if(before.phase==='choose'&&g.last?.drew&&g.last.seq===g.turn){
      cardSources[g.current]?.push('Ô '+(g.last.end+1)+' '+stops[g.last.end].name)
    }
    if(before.turn!==g.turn&&g.phase==='choose'&&g.count===2&&g.hand[g.current].length>before.hand[g.current].length){
      cardSources[g.current]?.push('Thưởng vòng '+PhoGame.round(g))
    }
    for(let k=0;k<g.count;k++){
      const s=cardSources[k]||(cardSources[k]=[])
      while(s.length>g.hand[k].length)s.pop()
      while(s.length<g.hand[k].length)s.push('')
    }
  }
  function walletDelta(before,g,now){
    if(!before||!g||!quality||reduced.matches)return
    for(let k=0;k<g.count;k++){
      const d=g.bank[k]-before.bank[k]
      if(d){
        walletPops.push({seat:k,delta:d,start:now,dur:1150})
        if(walletPops.length>12)walletPops.shift()
        walletBump[k]=now
        dirty=true
      }
    }
  }
  function walletScale(i,now){
    if(!quality||reduced.matches||!walletBump[i])return 1
    const u=(now-walletBump[i])/320
    if(u<=0||u>=1)return 1
    return 1+.11*pulse(u)
  }
  function stepDust(tile,now){
    if(!quality||reduced.matches)return
    dusts.push({tile,start:now,dur:quality>=2?540:380})
    if(dusts.length>12)dusts.shift()
    dirty=true
  }
  function hudFxLive(now){
    while(walletPops.length&&now-walletPops[0].start>=walletPops[0].dur)walletPops.shift()
    while(dusts.length&&now-dusts[0].start>=dusts[0].dur)dusts.shift()
    while(cardFlys.length&&now-cardFlys[0].start>=cardFlys[0].dur)cardFlys.shift()
    const bumpLive=quality&&!reduced.matches&&walletBump.some(t=>t&&now-t<320)
    const roundLive=!!(roundNote&&!reduced.matches&&now-roundNote.start<roundNote.dur)
    const cardAnim=!!(tileCard&&quality&&!reduced.matches&&now-tileCard.start<210)
    return !!(walletPops.length||dusts.length||cardFlys.length||bumpLive||roundLive||cardAnim)
  }
  const cutTheme={
    redSteal:{top:'#e11d48',bot:'#7f1028',acc:'#ffde59',icon:'impact',shake:true,jolt:true,coins:1,sfx:'clash',dur:2550},
    rob:{top:'#f59e0b',bot:'#9a3412',acc:'#fef08a',icon:'impact',shake:true,jolt:true,coins:1,dur:2550},
    shieldBlock:{top:'#06b6d4',bot:'#1d4ed8',acc:'#a5f3fc',icon:'propshield',shake:false,jolt:false,sfx:'shield',dur:2500},
    bananaHit:{top:'#facc15',bot:'#ea580c',acc:'#fff7cc',icon:'propbanana',shake:true,jolt:true,slip:true,sfx:'slip',dur:2500},
    bomb:{top:'#f97316',bot:'#991b1b',acc:'#fef08a',icon:'propbomb',shake:true,jolt:true,dur:2600},
    chicken:{top:'#9333ea',bot:'#4c1d95',acc:'#fde047',icon:'propchicken',shake:true,jolt:true,sfx:'chicken',dur:2500},
    magnet:{top:'#dc2626',bot:'#1e3a8a',acc:'#93c5fd',icon:'propmagnet',shake:true,jolt:true,coins:1,sfx:'clash',dur:2550},
    swap:{top:'#0284c7',bot:'#7e22ce',acc:'#fde047',icon:'propswap',shake:false,jolt:false,sfx:'fly',dur:2500},
    bigRent:{top:'#be123c',bot:'#581c3a',acc:'#ffde59',icon:'chip',shake:true,jolt:true,coins:1,sfx:'coin',dur:2550},
    fly:{top:'#38bdf8',bot:'#0369a1',acc:'#ffffff',icon:'plane',shake:false,jolt:false,fly:true,sfx:'fly',dur:2050},
    luck:{top:'#f59e0b',bot:'#b45309',acc:'#fef08a',icon:'tower',shake:false,jolt:false,hype:true,sfx:'luck',dur:2100},
    lap:{top:'#10b981',bot:'#047857',acc:'#fef08a',icon:'arrow',shake:false,jolt:false,hype:true,sfx:'luck',dur:2000},
    loss:{top:'#991b1b',bot:'#1e1b4b',acc:'#fda4af',icon:'streetPlate',shake:true,jolt:true,slip:true,sfx:'slip',dur:2100},
    shieldGain:{top:'#0ea5e9',bot:'#1e40af',acc:'#bae6fd',icon:'propshield',shake:false,jolt:false,hype:true,sfx:'shield',dur:2350},
    cardDraw:{top:'#7c3aed',bot:'#312e81',acc:'#fde047',icon:'gift',shake:false,jolt:false,hype:true,sfx:'luck',dur:2350},
    immuneGain:{top:'#eab308',bot:'#854d0e',acc:'#fef9c3',icon:'star',shake:false,jolt:false,hype:true,sfx:'shield',dur:2000},
    reverse:{top:'#ff5a1f',bot:'#9b1c1c',acc:'#fde047',icon:'propswap',shake:true,jolt:false,hype:true,dur:2550},
    donate:{top:'#ec4899',bot:'#6d28d9',acc:'#fef08a',icon:'chip',shake:false,jolt:false,hype:true,coins:1,dur:2550},
    deal:{top:'#0ea5e9',bot:'#0f4c81',acc:'#7dd3fc',icon:'star',shake:false,jolt:false,hype:true,dur:2500},
    scare:{top:'#f97316',bot:'#7c2d12',acc:'#fde047',icon:'impact',shake:true,jolt:true,coins:1,dur:2550},
    cap5:{top:'#14b8a6',bot:'#115e59',acc:'#fef08a',icon:'propshield',shake:false,jolt:false,hype:true,coins:1,dur:2500},
    hustle:{top:'#e11d48',bot:'#881337',acc:'#fde047',icon:'chip',shake:false,jolt:false,hype:true,coins:1,dur:2500},
    feast:{top:'#fb7185',bot:'#9a3412',acc:'#fef08a',icon:'star',shake:false,jolt:false,hype:true,coins:1,sfx:'feast',dur:2500},
    cuff:{top:'#334155',bot:'#0f172a',acc:'#fde047',icon:'propcuff',shake:true,jolt:true,sfx:'clash',dur:2550},
    police:{top:'#eab308',bot:'#1e3a8a',acc:'#fef08a',icon:'police',shake:true,jolt:true,coins:1,dur:2600},
    jail:{top:'#b91c1c',bot:'#1e293b',acc:'#fde047',icon:'propcuff',shake:true,jolt:true,slip:true,sfx:'whistle',dur:2550},
    bail:{top:'#f59e0b',bot:'#1e40af',acc:'#fef08a',icon:'chip',shake:false,jolt:false,hype:true,coins:1,sfx:'coin',dur:2250},
    escapeOk:{top:'#10b981',bot:'#065f46',acc:'#fef08a',icon:'star',shake:false,jolt:false,hype:true,sfx:'luck',dur:2350},
    escapeFail:{top:'#64748b',bot:'#0f172a',acc:'#fda4af',icon:'propcuff',shake:true,jolt:true,slip:true,sfx:'slip',dur:2350},
    policeDuty:{top:'#eab308',bot:'#1d4ed8',acc:'#fef08a',icon:'police',shake:false,jolt:false,hype:true,coins:1,sfx:'whistle',dur:2350},
    combo:{top:'#f59e0b',bot:'#92400e',acc:'#fef08a',icon:'star',shake:false,jolt:false,hype:true,sfx:'combo',dur:2550},
  }
  const cardMeta={
    shield:{kind:'shieldGain',title:'BỐC THẺ KHIÊN!',sub:'Tự đỡ 1 đòn phá đám · Không tốn lượt dùng',icon:'propshield'},
    bomb:{kind:'cardDraw',title:'BỐC THẺ BOM!',sub:'Phá 1 nhà đối thủ · Chủ vẫn giữ đất',icon:'propbomb'},
    chicken:{kind:'cardDraw',title:'BỐC THẺ HÓA GÀ!',sub:'Ép đối thủ đi 1 viên & khóa chiêu lượt tới',icon:'propchicken'},
    banana:{kind:'cardDraw',title:'BỐC VỎ CHUỐI!',sub:'Đặt bẫy chặn bước người đi qua đầu tiên',icon:'propbanana'},
    swap:{kind:'cardDraw',title:'BỐC THẺ ĐỔI CHỖ!',sub:'Đổi vị trí với 1 đối thủ bất kỳ',icon:'propswap'},
    magnet:{kind:'cardDraw',title:'BỐC NAM CHÂM!',sub:'Kéo đối thủ về đất mình gần nhất · thu 1v',icon:'propmagnet'},
    cuff:{kind:'cardDraw',title:'BỐC CÒNG SỐ 8!',sub:'Áp giải 1 đối thủ vào Nhà tù Hỏa Lò',icon:'propcuff'},
  }
  // Short, punchy Vietnamese meme stories tied to each real landmark event tile.
  const eventLore={
    9:{
      goodTitle:'SẦM SƠN ĐƯỢC MÙA! +1V',
      good:who=>who+' tắm biển Sầm Sơn gặp quán quen, ăn ngon lại nhặt được +1 đồng!',
      badTitle:'CHẶT CHÉM SẦM SƠN! -1V',
      bad:who=>who+' ăn hải sản Sầm Sơn quên hỏi giá, bị chặt đẹp mất 1 đồng!',
      toastGood:'Gặp quán quen Sầm Sơn · +1v',toastBad:'Ăn hải sản Sầm Sơn quên hỏi giá · -1v',
      badge:'Biển Sầm Sơn ±1v',
      rule:'Ăn hải sản Sầm Sơn: gặp quán quen +1 đồng, quên hỏi giá bị chặt -1 đồng!',
    },
    16:{
      goodTitle:'VỀ GA GẶP BẠN! +1V',
      good:who=>who+' ghé Ga Hà Nội gặp bạn cũ mời trà đá, lì xì luôn +1 đồng!',
      badTitle:'TRỄ TÀU GA HÀ NỘI! -1V',
      bad:who=>who+' mải check-in đường tàu nên lỡ chuyến, tốn 1 đồng mua vé mới!',
      toastGood:'Gặp bạn cũ ở Ga Hà Nội · +1v',toastBad:'Mải chụp ảnh lỡ tàu Ga Hà Nội · -1v',
      badge:'Ga Hà Nội ±1v',
      rule:'Chờ tàu ở Ga Hà Nội: gặp đồng hương +1 đồng, mải sống ảo lỡ tàu -1 đồng!',
    },
    24:{
      goodTitle:'XE BUÝT VIP! +1V',
      good:who=>who+' bắt trúng chuyến xe buýt máy lạnh có ghế, nhặt lộc +1 đồng!',
      badTitle:'TẮC ĐƯỜNG HÀ NỘI! -1V',
      bad:who=>who+' đợi xe buýt 45 phút tắc cứng, cay quá đặt xe ôm mất 1 đồng!',
      toastGood:'Bắt trúng xe buýt VIP · +1v',toastBad:'Tắc đường gọi xe ôm gấp · -1v',
      badge:'Trạm xe buýt ±1v',
      rule:'Đứng trạm giờ tan tầm: hên bắt xe VIP +1 đồng, xui tắc đường gọi xe ôm -1 đồng!',
    },
  }
  const drawLore={
    6:{story:'Bóc 10 lớp lá nem chua lòi ra',rule:'Bóc 10 lớp lá nem chua rớt ra 1 thẻ bí mật (giữ tối đa 2 thẻ)'},
    15:{story:'Lên tàu Bắc nhặt được túi đồ lạ',rule:'Đi chuyến tàu Bắc nhặt được 1 thẻ bất ngờ bỏ túi (tối đa 2 thẻ)'},
    21:{story:'Khui hộp blindbox Quà bất ngờ',rule:'Xé túi mù Quà bất ngờ nhận ngay 1 thẻ phá đám (tối đa 2 thẻ)'},
    36:{story:'Cào Vé may mắn trúng ngay',rule:'Cào vé số vỉa hè trúng ngay 1 thẻ bí mật (giữ tối đa 2 thẻ)'},
    44:{story:'Bưu điện Bờ Hồ giao kiện mật',rule:'Ký nhận bưu kiện lạ ở Bưu điện Bờ Hồ, bỏ túi 1 thẻ (tối đa 2 thẻ)'},
    46:{story:'Mở hộp Bánh cốm thấy kẹp sẵn',rule:'Mở hộp bánh cốm Hàng Than thấy kẹp sẵn 1 thẻ (giữ tối đa 2 thẻ)'},
    57:{story:'Lượn Hàng Mã tậu ngay "đồ chơi"',rule:'Dạo phố Hàng Mã sắm ngay 1 món thẻ "đồ chơi" (giữ tối đa 2 thẻ)'},
    62:{story:'Cắn ổ Bánh mì phố cổ trúng',rule:'Ăn bánh mì phố cổ trúng phiếu rút ngay 1 thẻ (giữ tối đa 2 thẻ)'},
    63:{story:'Đập Ống heo rớt ra món giấu kỹ',rule:'Đập ống heo đất cuối vòng rớt ra 1 thẻ giấu kỹ (tối đa 2 thẻ)'},
  }
  function wrapLines(text,maxW,maxLines=2){
    if(ctx.measureText(text).width<=maxW)return [text]
    const words=text.split(' '),lines=[]
    let cur=''
    for(const wd of words){
      const test=cur?cur+' '+wd:wd
      if(cur&&ctx.measureText(test).width>maxW&&lines.length<maxLines-1){
        lines.push(cur);cur=wd
      }else cur=test
    }
    if(cur)lines.push(cur)
    return lines
  }
  function triggerCardDraw(g,actor,now,prefix='',queue=false,tile=-1){
    const card=actor===me?g.hand[actor]?.at(-1):null
    const meta=card&&cardMeta[card]
    const dl=tile>=0?drawLore[tile]:null
    if(actor===me)handNew[actor]=now
    if(meta){
      const head=dl?dl.story+' '+cardShort[card]:prefix
      const sub=(head?head+' · ':'')+meta.sub
      return triggerCutin(meta.kind,meta.title,sub,actor,-1,now,{state:g,icon:meta.icon,cardSprites:['card'+card],cardCount:1,queue})
    }
    const sub=dl?seatName(actor)+' — '+dl.story+' 1 thẻ bí mật!':
      seatName(actor)+(prefix?' nhận +1 thẻ ('+prefix+')':' vừa rút 1 thẻ bí mật (+1 thẻ)')
    return triggerCutin('cardDraw','BỐC THẺ BÍ MẬT!',sub,actor,-1,now,{state:g,icon:'gift',cardCount:1,queue})
  }
  function triggerOpeningDeal(g,actor,now){
    const hand=g.hand[actor]
    if(!hand||!hand.length)return false
    if(actor===me)handNew[actor]=now
    const sprites=hand.map(k=>k?'card'+k:'gift')
    if(hand.length>=2){
      const names=hand.map(k=>cardShort[k]||'Thẻ').join(' + ')
      return triggerCutin('cardDraw','PHÁT THẺ ĐẦU VÁN!','Bàn 2 người · Nhận 2 thẻ: '+names,
        actor,-1,now,{state:g,icon:'gift',cardSprites:sprites,cardCount:hand.length,dur:2650})
    }
    const card=hand[0],meta=card&&cardMeta[card]
    const sub=(cardShort[card]||'Thẻ khởi đầu')+' · '+(meta?meta.sub:'Bấm nút Thẻ để xem & dùng')
    return triggerCutin(meta?meta.kind:'cardDraw','PHÁT THẺ ĐẦU VÁN!',sub,
      actor,-1,now,{state:g,icon:meta?meta.icon:'gift',cardSprites:sprites,cardCount:1,dur:2500})
  }
  function startCutinEntry(entry,now){
    entry.start=now
    cutin=entry
    if(entry.victim>=0&&entry.theme.jolt){joltSeat=entry.victim;joltStart=now}
    else if(entry.theme.slip&&entry.actor>=0){joltSeat=entry.actor;joltStart=now}
    if(!entry.silent&&entry.theme.sfx)Sound.play(entry.theme.sfx)
    dirty=true
  }
  function spawnCardFly(c,now){
    if(!c||(!c.cardCount&&c.kind!=='shieldGain'))return
    if(c.cardCount>0&&c.actor===me)handNew[c.actor]=now
    if(!quality||reduced.matches)return
    const sprites=c.cardSprites.length?c.cardSprites:['gift']
    const narrow=W<540,bh=Math.max(136,Math.min(226,H*(narrow?.31:.35)))
    const span=Math.min(W*(narrow?.34:.31),345)
    const fx=Math.min(W-44,W/2+span),fy=H*.47
    const badge=c.cardCount>1?'+'+c.cardCount+' Thẻ':c.cardCount===1?'+1 Thẻ':'+1 Khiên'
    const isShield=c.kind==='shieldGain'&&!c.cardCount
    sprites.forEach((sp,idx)=>{
      cardFlys.push({
        sprite:sp,seat:c.actor,isMe:c.actor===me&&!isShield,
        from:[fx+(idx-(sprites.length-1)/2)*bh*.16,fy],
        start:now+idx*110,dur:1120,badge:idx===0?badge:'',
        badgeCol:isShield?'rgba(2,132,199,.94)':'rgba(124,58,237,.94)',
      })
    })
    if(cardFlys.length>8)cardFlys.splice(0,cardFlys.length-8)
    dirty=true
  }
  function advanceCutin(now){
    if(!cutin)return false
    const finished=cutin
    cutin=null
    spawnCardFly(finished,now)
    if(cutinQueue.length){
      startCutinEntry(cutinQueue.shift(),now)
      return true
    }
    dirty=true
    return false
  }
  function cutinRemaining(now){
    let rem=cutin?Math.max(0,cutin.dur-(now-cutin.start)):0
    for(const q of cutinQueue)rem+=q.dur
    return rem
  }
  function triggerCutin(kind,title,sub,actor,victim,now,extra={}){
    const st=extra.state||game
    if(reduced.matches||!st||st.hoa||st.rps||st.phase==='end')return false
    const theme=cutTheme[kind]||cutTheme.luck
    const sprites=extra.cardSprites||(extra.cardSprite?[extra.cardSprite]:[])
    const entry={kind,theme,title,sub,actor,victim,start:now,dur:extra.dur||theme.dur||2350,
      actorHero:st.hero[actor]??0,victimHero:victim>=0?(st.hero[victim]??-1):-1,
      amount:extra.amount||0,extraIcon:extra.icon||theme.icon,cardSprites:sprites,
      cardCount:extra.cardCount||0,silent:!!extra.silent}
    if(extra.queue&&cutin&&now-cutin.start<cutin.dur){
      if(cutinQueue.length<2)cutinQueue.push(entry)
      dirty=true
      return true
    }
    cutinQueue.length=0
    startCutinEntry(entry,now)
    return true
  }
  const cutinHidden=()=>!cutin||!game||Book.open||Entry.visible||menu||gallery>=0||rolling||game.hoa||game.rps||game.phase==='end'
  function skipCutin(now){
    if(cutinHidden())return false
    if(now-cutin.start>=cutin.dur){advanceCutin(now);return false}
    advanceCutin(now)
    if(rollNote){
      const rem=cutinRemaining(now)
      if(rem>0)rollNote.start=now+Math.max(0,rem-120)
      else if(now<rollNote.start)rollNote.start=now
    }
    if(roundNote){
      const rem=cutinRemaining(now)
      if(rem>0)roundNote.start=now+Math.max(0,rem-120)
      else if(now<roundNote.start)roundNote.start=now
    }
    return true
  }
  function cutinLive(now){
    if(!cutin)return false
    if(reduced.matches){cutin=null;cutinQueue.length=0;return false}
    if(now-cutin.start>=cutin.dur)return advanceCutin(now)
    return true
  }
  function passBy(g,tr,now){
    if(!g||!tr||!tr.stolen||tr.victim<0)return false
    const actor=g.current,victim=tr.victim,exact=tr.stolen>=2
    joltSeat=victim;joltStart=now
    return triggerCutin('redSteal',
      (exact?'TÔNG THẲNG! +':'LƯỚT CƯỚP! +')+tr.stolen+'V',
      seatName(actor)+' cướp '+tr.stolen+' vàng của '+seatName(victim),
      actor,victim,now,{amount:tr.stolen})
  }
  const modeTheme={
    R:{tag:'Đỏ',top:'#f45b63',bot:'#ba1c36',rim:'#ffde59'},
    B:{tag:'Xanh',top:'#3aa8f8',bot:'#155ec2',rim:'#fff6d6'},
    Y:{tag:'Vàng',top:'#ffc42e',bot:'#d97706',rim:'#fff6d6'},
    P:{tag:'1 viên',top:'#a75de0',bot:'#672f9c',rim:'#fff6d6'},
    E:{tag:'Vượt ngục',top:'#38bdf8',bot:'#0369a1',rim:'#ffde59'},
  }
  const seatName=k=>room?.names?.[k]||'P'+(k+1)
  function rollSummary(g,move){
    const theme=modeTheme[move.mode]||modeTheme.Y
    const parts=[]
    if(move.stopped)parts.push('Dính vỏ chuối')
    if(move.jailedTurn)parts.push('Vượt ngục trượt (ra '+move.a+') · Ở lại Hỏa Lò')
    if(move.escaped)parts.push('Vượt ngục thành công (+'+move.steps+' ô)')
    if(move.policeDuty)parts.push('CSGT trực chốt · +'+move.policeDuty+'v')
    if(move.jailed)parts.push('Dính Chốt CSGT · Vào Hỏa Lò!')
    if(move.stolen>0)parts.push('Cướp +'+move.stolen+'v'+(move.victim>=0?' '+seatName(move.victim):''))
    if(move.bonus>0)parts.push('Thưởng +'+move.bonus+'v')
    if(move.lap>0)parts.push('Lĩnh lương qua Xuất phát +'+move.lap+'v')
    if(move.end===42)parts.push('Cụ Rùa ban lộc Tháp Rùa +3v')
    if(move.end===30)parts.push('Lạc động bàn tơ Trần Duy Hưng -2v')
    if(move.event){
      const ev=eventLore[move.end]
      parts.push(ev?(move.event>0?ev.toastGood:ev.toastBad):(move.event>0?'Sự kiện +1v':'Sự kiện -1v'))
    }
    if(move.feast)parts.push('Mâm Siêu To -'+move.feast.paid+'v'+(move.feast.owner>=0?' ('+seatName(move.feast.owner)+')':''))
    if(move.rent!==undefined){
      const o=g.owner[move.end]
      parts.push(move.rent>0?'Thuê -'+move.rent+'v'+(o>=0?' ('+seatName(o)+')':'')+(move.combo?' · Độc quyền +1v':''):'Miễn thuê')
    }
    if(g.notice?.kind==='shield')
      parts.push(g.notice.k===g.current?'Khiên đỡ bẫy':seatName(g.notice.k)+' đỡ Khiên')
    if(move.end===7)parts.push('Buff rau má · +1 Khiên')
    if(move.end===54)parts.push('Vào Lăng Bác · Miễn phá 1 vòng')
    if(move.drew){
      const drawn=g.current===me?g.hand[g.current]?.at(-1):null
      parts.push(drawn&&cardShort[drawn]?'+1 thẻ '+cardShort[drawn]:'+1 thẻ')
    }else if((move.end===62||PhoGame.draws.includes(move.end))&&g.hand[g.current]?.length>=2){
      parts.push('Tay đầy 2/2 thẻ')
    }
    if(g.phase==='swap')parts.push('Chọn đổi chỗ')
    if(g.phase==='fly')parts.push('Chọn ô bay')
    if(PhoGame.hoaTiles.includes(move.end)&&!g.hoa)parts.push('Chiếu Hoa đang nghỉ 1 vòng')
    if(!parts.length){
      const bp=PhoRules.buyPrice(g)
      if(PhoRules.canBuy(g))parts.push('Đất trống · Mua '+bp+'v')
      else if(g.owner[move.end]===g.current)parts.push(g.current===me?'Đất của bạn':'Đất của '+seatName(g.current))
      else if(PhoRules.plots[move.end]&&g.owner[move.end]===-1)parts.push('Đất trống (cần '+bp+'v)')
      else parts.push('An toàn · Còn '+g.bank[g.current]+'v')
    }
    const lastLog=g.history?.at(-1)
    const net=lastLog?.kind==='roll'&&lastLog.turn===g.turn?lastLog.delta[g.current]:
      (move.stolen||0)+(move.bonus||0)+(move.lap||0)+(move.end===42?3:0)+(move.event||0)-(move.end===30?2:0)-(move.rent||0)-(move.feast?.paid||0)
    const tone=move.stopped||move.jailed||move.jailedTurn||move.feast?.paid>0||net<0?'bad':net>0||move.drew||move.policeDuty||move.escaped||move.end===7||move.end===54||g.phase==='swap'||g.phase==='fly'?'good':'neutral'
    const text=parts.join(' · ')
    return {mode:move.mode,theme,sub:g.current===me?text:seatName(g.current)+': '+text,tone}
  }
  function tileInfo(g,tile){
    const stop=stops[tile]
    const duel=g.count===2
    let badge='Ô phố',badgeCol='#1b6b94',rule=stop.caption
    if(PhoRules.plots[tile]){
      const o=g.owner[tile]
      if(o>=0){
        const built=Number(g.house[tile])
        const cnt=PhoRules.districtCount(g,o,tile),combo=cnt>=3
        badge=(combo?'★ ':'')+(built===2?'Nhà cấp 2 · ':built?'Nhà của ':'Đất của ')+seatName(o)
        badgeCol=Book.colors[o]||'#1b6b94'
        const baseRule=built===2?'Thuê 5v (tung Xanh còn '+(duel?4:3)+'v) · Giá trị +6 điểm':
          built?'Thuê 3v (tung Xanh còn '+(duel?2:1)+'v) · Nâng cấp 2 tốn 3v · +4 điểm':
          'Thuê 1v (tung Xanh miễn thuê) · Xây nhà 2v · +2 điểm'
        rule=baseRule+' · Khu '+stop.district+' ('+cnt+'/5'+(combo?' · Độc quyền +1v thuê!':', đủ 3 ô +1v thuê')+')'
      }else{
        badge='Đất trống'
        badgeCol='#15803d'
        rule='Mua 2v (tung Xanh chỉ 1v) · Xây 2v / Cấp 2: 3v · Đủ 3 ô khu '+stop.district+' +1v thuê'
      }
    }else if(PhoGame.hoaTiles.includes(tile)){
      const ready=PhoGame.round(g)>g.lastHoa+1
      badge=ready?'Chiếu Hoa · Đang mở':'Chiếu Hoa · Đang nghỉ'
      badgeCol=ready?'#cf1e44':'#5b6f87'
      rule='Trải chiếu hoa hô cả bàn lắc bát Tài/Xỉu · 4 bước · Nghỉ 1 vòng giữa 2 sới'
    }else if(tile===0){
      const lap=g.count===4?2:3
      badge='Lĩnh lương +'+lap+'v';badgeCol='#d97706'
      rule='Đi trọn 1 vòng phố Việt (qua Ô 33 Sân bay) về tới đây lĩnh ngay +'+lap+' đồng'
    }else if(tile===7){
      badge='Buff Khiên 36';badgeCol='#0284c7'
      rule='Uống ly rau má giải nhiệt, nhận ngay 1 Khiên tự đỡ đòn phá đám & vỏ chuối'
    }else if(tile===19){
      badge='Chạy tàu đổi chỗ';badgeCol='#1d4ed8'
      rule='Còi tàu hú tới nơi! Nhanh chân đổi vị trí với 1 đối thủ bất kỳ (Khiên đỡ được)'
    }else if(tile===30){
      badge='Động bàn tơ −2v';badgeCol='#be123c'
      rule='Lạc vào phố đèn hồng Trần Duy Hưng, rút ví bay 2 đồng (không phải bán nhà)'
    }else if(tile===32){
      badge='Bay thương gia';badgeCol='#0369a1'
      rule='Ra Nội Bài bay thẳng tới ô bất kỳ · Mở khóa thưởng lĩnh lương qua Xuất phát'
    }else if(tile===42){
      badge='Cụ Rùa độ +3v';badgeCol='#ca8a04'
      rule='Ghé Tháp Rùa xin vía, Cụ Rùa ban ngay +3 đồng lộc trời cho từ ngân hàng'
    }else if(tile===54){
      badge='Vùng an toàn';badgeCol='#b45309'
      rule='Vào Lăng Bác nghiêm trang, đố ai dám cướp hay quăng thẻ phá tới lượt sau'
    }else if(tile===62||PhoGame.draws.includes(tile)){
      badge='Bốc thẻ';badgeCol='#7e22ce'
      rule=drawLore[tile]?.rule||'Rút ngẫu nhiên 1 thẻ phá đám (giữ tối đa 2 thẻ trên tay)'
    }else if(tile===PhoGame.jailTile){
      badge='Chốt CSGT · Hỏa Lò';badgeCol='#b91c1c'
      rule='Dừng đây bị áp giải vào Hỏa Lò (Khiên đỡ được) · Ra tù: nộp 2v hoặc tung 5–6 · CSGT trực chốt nhận +2v!'
    }else if(PhoGame.events.includes(tile)){
      badge=eventLore[tile]?.badge||'Sự kiện ±1v';badgeCol='#d97706'
      rule=eventLore[tile]?.rule||'Ngẫu nhiên nhận +1 đồng hoặc mất 1 đồng khi dừng chân'
    }
    const here=[]
    for(let k=0;k<g.count;k++)if(!g.out[k]&&g.pos[k]===tile)here.push(seatName(k))
    const trapped=g.trap.includes(tile)
    return {stop,badge,badgeCol,rule,here,trapped}
  }
  function inspect(tile,kind=''){
    if(!game||tile<0||tile>=stops.length)return
    const now=performance.now()
    if(kind){
      if(game.owner[tile]<0)return
      receipt={tile,kind,until:now+1650}
      dirty=true
      return
    }
    if(tileCard?.tile===tile){tileCard=null;dirty=true;return}
    tileCard={tile,start:now,until:now+7500}
    const info=tileInfo(game,tile)
    guide.textContent='Ô '+(tile+1)+' '+info.stop.name+'. '+info.badge+'. '+info.rule
    dirty=true
  }
  function closeTile(){
    if(!tileCard)return false
    tileCard=null;dirty=true;return true
  }
  function inspectedTile(){return tileCard?tileCard.tile:-1}
  function expired(now){
    let changed=false
    if(receipt&&now>=receipt.until){receipt=null;changed=true}
    if(tileCard&&now>=tileCard.until){tileCard=null;changed=true}
    if(roundNote&&now-roundNote.start>=roundNote.dur){roundNote=null;changed=true}
    if(rollNote&&now-rollNote.start>=rollNote.dur){rollNote=null;changed=true}
    if(cutin&&now-cutin.start>=cutin.dur){advanceCutin(now);changed=true}
    return changed
  }
  function caption(px,py){
    if(!receipt||!game||menu||aim||building||gallery>=0||rolling||travel)return
    const {tile,kind}=receipt,i=game.owner[tile]
    if(i<0)return
    const built=Number(game.house[tile]),label=kind==='build'?(built===2?'nâng cấp 2':'xây nhà'):kind==='deal'?(built?'chốt nâng nhà':'chốt đất'):kind==='buy'?'mua đất':built===2?'có nhà cấp 2':built?'có nhà':'sở hữu'
    const w=Math.min(288,W-safe[1]-safe[3]-12,260*scale)
    put('banner',px,py,w)
    put((built?'house':'plot')+i,px-w*.399,py,w*.125)
    const actor=room?.names?.[i]||'P'+(i+1)
    Book.label(actor+' '+label+' ô '+(tile+1),px+w*.052,py,w*.065,w*.745,'white')
    return true
  }
  function reaction(i,now){
    if(quality<2||reduced.matches)return 0
    if(i===joltSeat&&now-joltStart<540)return pulse((now-joltStart)/540)
    if(!cue)return 0
    const target=cue.kind==='bomb'?cue.before.owner[cue.tile]:cue.victim
    if(i!==target||!['bomb','rob','chicken','magnet','shield'].includes(cue.kind))return 0
    return pulse((now-cue.start-320)/440)
  }
  function change(before,g,now){
    syncCardSources(before,g)
    if(!before||!g||before.turn!==g.turn||g.phase==='end'||g.hoa||g.rps||(['fly','swap'].includes(before.phase)&&g.phase==='manage'))rollNote=null
    if(!before||!g||before.turn!==g.turn||before.phase!==g.phase||g.phase==='end'||g.hoa||g.rps)tileCard=null
    if(!before||!g||g.phase==='end'||g.hoa||g.rps){roundNote=null}
    else if(before.turn!==g.turn&&PhoGame.round(g)>PhoGame.round(before)){
      const r=PhoGame.round(g),maxR=PhoRules.rounds(g),opener=seatName(g.current),dbl=before.current===g.current
      const sub=dbl?'Đổi người mở vòng (đi 2 lượt liền)':
        r===maxR?'Vòng cuối cùng · Nước rút về đích!':
        r===2?'Mở khóa lượt kỹ năng nhân vật!':'Luân phiên đổi người mở vòng'
      roundNote={head:'Vòng '+r+'/'+maxR+' · '+opener+' mở vòng mới',sub,seat:g.current,dbl,final:r===maxR,start:now,dur:reduced.matches?2200:2900}
    }else if(before.phase==='choose'&&g.phase!=='choose')roundNote=null
    if(before?.phase==='pick'&&g?.phase==='choose'&&!g.hoa){
      receipt=null;cue=null;cutin=null;cutinQueue.length=0
      const targetSeat=room?me:g.current
      if(targetSeat>=0&&!g.out[targetSeat]&&!dealtSeen[targetSeat]){
        dealtSeen[targetSeat]=true
        triggerOpeningDeal(g,targetSeat,now)
      }
      return
    }
    if(!before||!g||before.turn!==g.turn||g.phase==='end'||g.hoa||g.rps){
      receipt=null;cue=null
      // Only discard active cut-ins on reset/rollback/end/Chiếu Hoa/RPS so quick Done never cuts off watchers.
      if(!before||!g||g.turn<before.turn||g.phase==='end'||g.hoa||g.rps){cutin=null;cutinQueue.length=0}
      if(before&&g&&before.turn!==g.turn&&g.phase==='choose'&&!g.hoa&&!g.rps){
        if(!room&&PhoGame.round(g)===1&&!dealtSeen[g.current]&&g.hand[g.current]?.length){
          dealtSeen[g.current]=true
          triggerOpeningDeal(g,g.current,now)
        }else if(g.count===2&&g.hand[g.current].length>before.hand[g.current].length){
          triggerCardDraw(g,g.current,now,'Thưởng vòng '+PhoGame.round(g))
        }
        if(roundNote&&cutin)roundNote.start=now+Math.max(0,cutinRemaining(now)-140)
      }
      return
    }
    if(before.rev===g.rev)return
    const i=g.current
    let kind,tile,victim,from=before.pos[i]
    if(g.phase==='manage'&&before.phase==='manage'){
      tile=g.house.findIndex((built,x)=>Number(built)>Number(before.house[x]))
      kind='build'
      if(tile<0){
        tile=g.owner.findIndex((owner,x)=>owner===i&&before.owner[x]===-1)
        kind='buy'
      }
    }else if(before.phase==='choose'&&g.phase==='choose'&&before.jail?.[i]>0&&!g.jail[i]){
      const n=g.notice||{}
      const sub=n.cost===0?seatName(i)+' trình thẻ ngành, tự mở cổng Hỏa Lò miễn phí!':
        n.cop>=0?seatName(i)+' nộp phạt 2v ra khỏi Hỏa Lò · '+seatName(n.cop)+' hưởng +1v!':
        seatName(i)+' nộp phạt 2v ra khỏi Hỏa Lò và đi tiếp bình thường'
      triggerCutin('bail',n.cost===0?'THẺ NGÀNH! RA MIỄN PHÍ!':'NỘP PHẠT RA TÙ! -2V',sub,i,n.cop>=0?n.cop:-1,now,{state:g,amount:n.cost||0})
      walletDelta(before,g,now)
      return
    }else if(before.phase==='choose'&&g.phase==='choose'&&!before.spent&&g.spent){
      const note=g.notice
      kind=note.kind
      victim=kind==='shield'?note.k:note.target
      tile=kind==='shield'&&note.tile!=null?note.tile:['bomb','banana','deal','feast'].includes(kind)?(victim??from):victim!=null?before.pos[victim]:from
      if(kind==='magnet'){tile=g.pos[victim];from=before.pos[victim]}
      if(['reverse','donate','cap5'].includes(kind)||((kind==='hustle'||kind==='feast')&&victim==null))tile=from
      const gain=g.bank[i]-before.bank[i]
      if(kind==='shield')triggerCutin('shieldBlock','KHIÊN ĐỠ ĐÒN!',seatName(victim)+' bật Khiên chặn đòn của '+seatName(i)+'!',i,victim,now,{state:g})
      else if(kind==='reverse')triggerCutin('reverse','BỐC ĐẦU! +'+gain+'V',seatName(i)+' đi lùi miễn thuê · nhận +'+gain+' vàng',i,-1,now,{state:g,silent:true})
      else if(kind==='donate'){
        const drained=before.bank.findIndex((v,k)=>k!==i&&g.bank[k]<v)
        triggerCutin('donate','XIN DONATE! +'+gain+'V',
          drained>=0?seatName(i)+' nhận +2v · lấy 1v từ '+seatName(drained):seatName(i)+' livestream nhận +2 vàng từ fan!',
          i,drained,now,{state:g,amount:drained>=0?1:2,silent:true})
      }else if(kind==='rob')triggerCutin('rob','CƯỚP NÓNG! +'+gain+'V',seatName(i)+' cướp '+gain+' vàng của '+seatName(victim),i,victim,now,{state:g,amount:gain,silent:true})
      else if(kind==='deal'){
        const lv=Number(g.house[tile])
        triggerCutin('deal',lv?'CHỐT DEAL! NÂNG NHÀ':'CHỐT DEAL! +1 ĐẤT',
          lv?seatName(i)+' nâng miễn phí nhà cấp '+lv+' tại Ô '+(tile+1):seatName(i)+' chốt miễn phí Ô '+(tile+1)+' '+stops[tile].name,i,-1,now,{state:g,silent:true})
      }else if(kind==='scare'){
        triggerCutin('scare','ĐỨNG LẠI! LÙI 3 Ô!',
          seatName(i)+' hù '+seatName(victim)+' giật lùi 3 ô'+(gain>0?' · thu +'+gain+' vàng':''),i,victim,now,{state:g,amount:gain,silent:true})
      }else if(kind==='cap5'){
        triggerCutin('cap5','ĐỊNH MỨC 5 CỦ! +2V',
          seatName(i)+' nhận +2v · lần trả thuê nhà tới khóa trần tối đa 1v',i,-1,now,{state:g,amount:2,silent:true})
      }else if(kind==='hustle'){
        const sub=victim!=null?seatName(i)+' thu 1v từ '+seatName(victim)+' · giảm 2v xây / 1v mua đất':seatName(i)+' giảm 2v xây/nâng nhà hoặc 1v mua đất lượt này'+(gain>0?' · +1v khởi nghiệp':'')
        triggerCutin('hustle','CÓ LÀM MỚI CÓ ĂN!',sub,i,victim??-1,now,{state:g,amount:Math.max(1,gain),silent:true})
      }else if(kind==='feast'){
        const sub=victim!=null?seatName(i)+' bày Mâm Siêu To tại Ô '+(victim+1)+' (+1v) · đi ngang nộp vàng!':seatName(i)+' quay clip siêu to tại nhà · nhận +2 vàng!'
        triggerCutin('feast','MÂM SIÊU TO KHỔNG LỒ!',sub,i,-1,now,{state:g,amount:gain,silent:true})
      }else if(kind==='police'){
        const sub=seatName(i)+' thổi nồng độ tống '+seatName(victim)+' vào Nhà tù Hỏa Lò'+(gain>0?' · phạt nóng +'+gain+'v':'')+'!'
        triggerCutin('police','THỔI NỒNG ĐỘ! VÀO HỎA LÒ!',sub,i,victim,now,{state:g,amount:gain,silent:true})
      }else if(kind==='cuff'){
        triggerCutin('cuff','CÒNG SỐ 8! VÀO HỎA LÒ!',seatName(i)+' áp giải '+seatName(victim)+' thẳng vào Nhà tù Hỏa Lò!',i,victim,now,{state:g})
      }else if(kind==='bomb'){
        const owner=before.owner[tile],left=Number(g.house[tile])
        triggerCutin('bomb',left?'HẠ CẤP NHÀ!':'NỔ TUNG NHÀ!',
          seatName(i)+' đánh bom '+(left?'hạ nhà cấp 2 xuống cấp 1 của ':'sập nhà ')+seatName(owner)+' tại Ô '+(tile+1),i,owner,now,{state:g,silent:true})
      }else if(kind==='chicken')triggerCutin('chicken','DÍNH HÓA GÀ!',seatName(victim)+' bị ép đi 1 viên & khóa chiêu lượt tới',i,victim,now,{state:g})
      else if(kind==='magnet')triggerCutin('magnet','NAM CHÂM KÉO!',seatName(i)+' hút '+seatName(victim)+' về đất mình · thu 1v',i,victim,now,{state:g,amount:1})
      else if(kind==='swap')triggerCutin('swap','ĐỔI CHỖ THẦN TỐC!',seatName(i)+' và '+seatName(victim)+' hoán đổi vị trí!',i,victim,now,{state:g})
    }else if(before.phase==='swap'&&g.phase==='manage'){
      if(g.notice?.kind==='shield'){
        triggerCutin('shieldBlock','KHIÊN ĐỠ ĐÒN!',seatName(g.notice.k)+' bật Khiên trụ vững, khỏi đổi chỗ!',i,g.notice.k,now,{state:g})
      }else{
        victim=before.pos.findIndex((p,k)=>k!==i&&p!==g.pos[k])
        if(victim>=0){
          kind='swap';tile=before.pos[victim]
          triggerCutin('swap','TÀU TỚI! ĐỔI CHỖ GẤP!','Còi tàu hú ở Cà phê đường tàu, '+seatName(i)+' chạy bàn đổi chỗ cùng '+seatName(victim)+'!',i,victim,now,{state:g})
        }
      }
    }else if(before.phase==='fly'&&g.phase==='manage'&&g.pos[i]!==before.pos[i]){
      const dest=g.pos[i],rent=g.last?.rent||0,owner=g.owner[dest]
      const note=rent>0?'Đáp Ô '+(dest+1)+' '+stops[dest].name+' · thuê -'+rent+' đồng':'Đáp thẳng Ô '+(dest+1)+' '+stops[dest].name+'!'
      triggerCutin('fly','CẤT CÁNH NỘI BÀI!',seatName(i)+' chốt vé hạng thương gia · '+note,i,rent>=2?owner:-1,now,{state:g})
    }
    if(tile>=0&&['buy','build','deal'].includes(kind))receipt={tile,kind,until:now+1650}
    if(tile>=0&&['buy','deal'].includes(kind)&&!PhoRules.hasCombo(before,tile)&&PhoRules.hasCombo(g,tile)){
      triggerCutin('combo','ĐỘC QUYỀN '+stops[tile].district.toUpperCase()+'!',
        seatName(i)+' gom đủ 3 ô '+stops[tile].district+' · Tiền thuê toàn khu +1 vàng!',i,-1,now,{state:g,queue:kind==='deal'})
    }
    if(before.phase!=='choose'||g.phase==='choose')walletDelta(before,g,now)
    cue=tile>=0&&!reduced.matches?{kind,tile,victim,from,i,before,start:now}:null
  }
  function land(g,now,done){
    if(!g||!g.last||g.hoa||g.rps)return
    const late=done?.start&&now-(done.start+done.steps*190+(done.paused||0))>700
    if(!late&&done?.before)walletDelta(done.before,g,now)
    const m=g.last,actor=g.current
    if(m.drew&&cardSources[actor]){
      const src='Ô '+(m.end+1)+' '+stops[m.end].name
      if(cardSources[actor].length<g.hand[actor].length)cardSources[actor].push(src)
      else if(cardSources[actor].length)cardSources[actor][cardSources[actor].length-1]=src
    }
    let launchedCutin=false
    if(!late&&!reduced.matches&&(!cutin||now-cutin.start>=cutin.dur)){
      if(m.jailedTurn){
        const copSub=m.cop>=0?' · '+seatName(m.cop)+' nhận +1v công tác phí':''
        launchedCutin=triggerCutin('escapeFail','VƯỢT NGỤC TRƯỢT! (RA '+m.a+')',seatName(actor)+' ở lại Hỏa Lò hết lượt này'+copSub,actor,m.cop>=0?m.cop:-1,now,{state:g})
      }else if(m.escaped){
        launchedCutin=triggerCutin('escapeOk','VƯỢT NGỤC THÀNH CÔNG! (+'+m.steps+' Ô)',seatName(actor)+' tung ra '+m.a+', thoát Hỏa Lò đến Ô '+(m.end+1)+' '+stops[m.end].name+'!',actor,-1,now,{state:g})
      }else if(m.policeDuty){
        launchedCutin=triggerCutin('policeDuty','CSGT TRỰC CHỐT! +2V',seatName(actor)+' người trong ngành ghé Chốt CSGT, lĩnh ngay +2 vàng!',actor,-1,now,{state:g,amount:2})
      }else if(m.jailed){
        launchedCutin=triggerCutin('jail','CHỐT CSGT! VÀO HỎA LÒ!',seatName(actor)+' dừng ngay Chốt CSGT, bị áp giải thẳng vào Nhà tù Hỏa Lò!',actor,-1,now,{state:g})
      }else if(m.stopped){
        launchedCutin=triggerCutin('bananaHit','TRƯỢT VỎ CHUỐI!',seatName(actor)+' dính bẫy, dừng gấp tại Ô '+(m.end+1)+' '+stops[m.end].name,actor,-1,now,{state:g})
      }else if(g.notice?.kind==='shield'){
        const def=g.notice.k
        launchedCutin=triggerCutin('shieldBlock','KHIÊN ĐỠ ĐÒN!',
          def===actor?(m.end===PhoGame.jailTile?seatName(actor)+' bật Khiên né Chốt CSGT!':seatName(actor)+' bật Khiên né gọn bẫy!'):seatName(def)+' bật Khiên chặn pha cướp của '+seatName(actor)+'!',
          actor,def===actor?-1:def,now,{state:g})
      }else if(m.feast){
        launchedCutin=triggerCutin('feast','DÍNH MÂM SIÊU TO! -'+m.feast.paid+'V',
          seatName(actor)+' đi ngang mâm của '+seatName(m.feast.owner)+', nộp '+m.feast.paid+' vàng!',
          m.feast.owner,actor,now,{state:g,amount:m.feast.paid})
      }else if(m.stolen>0&&m.victim>=0&&!done?._robFx){
        launchedCutin=triggerCutin('redSteal',(m.stolen>=2?'TÔNG THẲNG! +':'LƯỚT CƯỚP! +')+m.stolen+'V',
          seatName(actor)+' cướp '+m.stolen+' vàng của '+seatName(m.victim),actor,m.victim,now,{state:g,amount:m.stolen})
      }else if(m.rent>=2){
        const owner=g.owner[m.end]
        launchedCutin=triggerCutin('bigRent','THU TÔ NHÀ! -'+m.rent+'V',
          seatName(actor)+' trả '+m.rent+' vàng cho '+seatName(owner)+' tại Ô '+(m.end+1)+(m.combo?' (Độc quyền +1v)':''),owner,actor,now,{state:g,amount:m.rent})
      }else if(m.end===42){
        launchedCutin=triggerCutin('luck','CỤ RÙA ĐỘ! +3V',seatName(actor)+' ghé Tháp Rùa xin vía, Cụ Rùa ban ngay +3 đồng!',actor,-1,now,{state:g})
      }else if(m.end===30){
        launchedCutin=triggerCutin('loss','ĐỘNG BÀN TƠ! -2V',seatName(actor)+' lạc vào động bàn tơ Trần Duy Hưng, ví bay 2 đồng!',actor,-1,now,{state:g})
      }else if(m.event&&eventLore[m.end]){
        const ev=eventLore[m.end],good=m.event>0
        launchedCutin=triggerCutin(good?'luck':'loss',good?ev.goodTitle:ev.badTitle,
          (good?ev.good:ev.bad)(seatName(actor)),actor,-1,now,{state:g,icon:stops[m.end].icon})
      }else if(m.end===54){
        launchedCutin=triggerCutin('immuneGain','VÙNG BẤT KHẢ XÂM PHẠM!',seatName(actor)+' vào Lăng Bác nghiêm trang chào cờ, miễn bị phá 1 vòng!',actor,-1,now,{state:g})
      }else if(m.lap>0&&!m.drew){
        launchedCutin=triggerCutin('lap','VỀ QUÊ LĨNH LƯƠNG! +'+m.lap+'V',seatName(actor)+' lượn trọn 1 vòng phố Việt, lĩnh ngay +'+m.lap+' đồng!',actor,-1,now,{state:g})
      }
      // Card draw and Ô 8 Shield always trigger (queued behind combat/trap cut-ins so they are never lost).
      if(m.drew){
        const src='Ô '+(m.end+1)+' '+stops[m.end].name+(m.lap>0?' · Lĩnh lương +'+m.lap+'v':'')
        launchedCutin=triggerCardDraw(g,actor,now,src,launchedCutin,m.end)||launchedCutin
      }else if(m.end===7&&!done?.before?.guard?.[actor]&&g.guard[actor]){
        launchedCutin=triggerCutin('shieldGain','BUFF RAU MÁ! +1 KHIÊN',seatName(actor)+' làm ly rau má Thanh Hóa full topping, bật Khiên chống phá!',
          actor,-1,now,{state:g,cardSprites:['cardshield'],cardCount:0,queue:launchedCutin})||launchedCutin
      }
    }
    if(!late){
      const rem=cutinRemaining(now)
      const delay=rem>0?Math.max(0,rem-160):0
      rollNote={...rollSummary(g,m),seat:actor,start:now+delay,dur:reduced.matches?2300:2800}
      dirty=true
    }
    if(reduced.matches)return
    const kind=g.notice?.kind==='shield'?'shield':m.stopped?'bananaHit':null
    if(kind)cue={kind,tile:m.end,from:m.end,i:actor,start:now-325}
  }
  function toastLive(now){
    if(!rollNote)return false
    if(now-rollNote.start>=rollNote.dur){rollNote=null;return false}
    return !reduced.matches
  }
  function live(now){
    if(cue&&(reduced.matches||now-cue.start>950))cue=null
    return !!cue
  }
  function paintRoll(now){
    if(!rollNote||!game||game.current!==rollNote.seat||Book.open||MatchHud.open||Entry.visible||menu||gallery>=0||rolling||travel||game.hoa||game.rps||game.phase==='end'||tileCard||(cutin&&now-cutin.start<cutin.dur))return
    const t=now-rollNote.start
    if(t<0)return
    if(t>=rollNote.dur){rollNote=null;return}
    const s=Math.max(.72,Math.min(1.18,scale))
    const textSize=Math.max(13.5,Math.min(19.5,16.8*s))
    ctx.save()
    ctx.font='bold '+textSize+'px Arial, sans-serif'
    const sw=ctx.measureText(rollNote.sub).width
    const avail=W-safe[1]-safe[3]-20
    const w=Math.min(avail,Math.max(176*s,sw+44*s))
    const h=textSize*2.15+12*s
    const topBound=walletLayout().bottom+h*.6+8
    const botBound=H-safe[2]-128*s-h*.5
    const restY=Math.max(topBound,Math.min(H*.3,botBound>topBound?(topBound+botBound)*.5:topBound))
    let sc=1,dy=0,alpha=1
    if(!reduced.matches){
      if(t<440){
        const u=t/440
        sc=.36+.64*pop(u)
        dy=58*s*(1-ease(u))
        alpha=norm(t/130)
      }else if(t<2250){
        const u=(t-440)/1810
        sc=1+.05*u
        dy=-14*s*u
      }else{
        const u=norm((t-2250)/550)
        sc=1.05+.07*u
        dy=(-14-30*u*u)*s
        alpha=1-u
      }
    }
    const cx=(W+safe[3]-safe[1])/2,cy=restY+dy,r=h/2
    ctx.globalAlpha=alpha
    ctx.translate(cx,cy)
    ctx.scale(sc,sc)
    // Clean Tinted Glass capsule with subtle upper sheen & thin luminous rim
    Book.glass(-w/2,-h/2,w,h,r,{s,shadow:'rgba(8,18,36,.38)',dy:4*s,top:rollNote.theme.top,bot:rollNote.theme.bot,sheen:.28,lw:1.6*s,rim:'rgba(15,28,48,.58)',inRim:'rgba(255,255,255,.62)',inLw:1.2*s,inPad:1.6*s})
    // Clean single-line outcome text (without repeating dice/steps/tile)
    Book.label(rollNote.sub,0,.5,textSize,w-28*s,'white')
    // Subtle arrival sparkles on higher quality
    if(quality&&!reduced.matches&&t<560){
      const sp=pulse(t/560)
      put('spark',-w/2-6*s,-h*.32,24*s*sp,t*.006)
      put('spark',w/2+6*s,-h*.18,20*s*sp,-t*.005)
    }
    ctx.restore()
  }
  function paintCutin(now){
    if(cutinHidden())return
    const t=now-cutin.start
    if(t<0)return
    if(t>=cutin.dur){advanceCutin(now);return}
    regions=[{action:'cutin',x:W/2,y:H/2,w:W,h:H}]
    const {theme,title,sub,actor,victim,actorHero,victimHero,amount,extraIcon,cardSprites,dur}=cutin
    const vs=victim>=0&&victim!==actor&&victimHero>=0
    const hasCard=!vs&&cardSprites.length>0
    const enter=norm(t/240),exit=norm((t-(dur-320))/320)
    const alpha=norm(t/130)*(1-exit)
    const bandY=exit>0?1-.85*exit*exit:pop(enter)
    const shakeAmt=theme.shake&&t<290?(1-t/290):0
    const sx=shakeAmt*sin(t*.11)*7,sy=shakeAmt*cos(t*.14)*5
    // Stepped anime frame beat (~6.5 fps quantized tick for crisp, readable comic motion)
    const beat=Math.floor(t/155),odd=beat%2?1:-1
    const narrow=W<540
    const bh=Math.max(136,Math.min(226,H*(narrow?.31:.35)))
    const cy=H*.49+sy,cx=W/2+sx
    ctx.save()
    // Dim vignette behind the comic cut-in so the board stays faintly framed
    ctx.fillStyle='rgba(12,8,26,'+(.62*alpha).toFixed(3)+')'
    ctx.fillRect(0,0,W,H)
    // Slanted full-width comic banner
    ctx.save()
    ctx.translate(cx,cy)
    ctx.rotate(-.044)
    ctx.scale(1,Math.max(.02,bandY))
    ctx.globalAlpha=alpha
    const rw=W*1.18,halfH=bh/2
    // Hard comic ink drop shadow
    ctx.fillStyle='rgba(20,6,26,.55)'
    ctx.fillRect(-rw/2,-halfH+8,rw,bh)
    // Rich theme gradient fill
    const bg=ctx.createLinearGradient(-rw/2,-halfH,rw/2,halfH)
    bg.addColorStop(0,theme.top);bg.addColorStop(.55,theme.bot);bg.addColorStop(1,theme.top)
    ctx.fillStyle=bg
    ctx.fillRect(-rw/2,-halfH,rw,bh)
    // Clipped interior: rotating sunburst + kinetic anime speed-lines
    ctx.save()
    ctx.beginPath();ctx.rect(-rw/2,-halfH,rw,bh);ctx.clip()
    const rays=12,rot=beat*.12
    ctx.fillStyle='rgba(255,255,255,.11)'
    for(let k=0;k<rays;k++){
      const a0=rot+k*2*pi/rays,a1=a0+pi/rays*.72,rad=Math.max(rw,bh)*.8
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(cos(a0)*rad,sin(a0)*rad);ctx.lineTo(cos(a1)*rad,sin(a1)*rad);ctx.closePath();ctx.fill()
    }
    // Speed-lines rushing horizontally across
    for(let j=0;j<18;j++){
      const ly=((j*37)%100/100-.5)*bh*.92
      const len=70+(j*53)%150,spd=.42+(j%4)*.16
      const lx=((t*spd+j*137)%(rw+len))-rw/2-len
      ctx.fillStyle=j%3===0?theme.acc:'rgba(255,255,255,.32)'
      ctx.globalAlpha=alpha*(j%3===0?.34:.22)
      ctx.fillRect(lx,ly,len,j%3===0?3.2:2)
    }
    ctx.restore()
    ctx.globalAlpha=alpha
    // Thick comic ink & gold top/bottom trim bars
    ctx.fillStyle='#361430'
    ctx.fillRect(-rw/2,-halfH-5,rw,8);ctx.fillRect(-rw/2,halfH-3,rw,8)
    ctx.fillStyle=theme.acc
    ctx.fillRect(-rw/2,-halfH+3,rw,3.5);ctx.fillRect(-rw/2,halfH-6.5,rw,3.5)
    ctx.restore()
    // Content layer (unclipped so 3D Blender heroes burst proudly over the top rim!)
    ctx.globalAlpha=alpha
    const slideIn=ease(t/290),slideOut=exit*exit
    const dual=vs||hasCard
    const heroSz=bh*(narrow?(dual?.84:1.06):(dual?1.16:1.3))
    const textMaxW=dual?Math.min(W*(narrow?.48:.42),430):Math.min(W*(narrow?.64:.54),480)
    const drawCutHero=(heroId,seat,hx,hy,sz,rotAngle,flipX)=>{
      ctx.save()
      ctx.translate(hx,hy)
      // Comic white burst halo behind hero
      ctx.fillStyle='rgba(255,255,255,.2)'
      ctx.beginPath();ctx.arc(0,0,sz*.44,0,pi*2);ctx.fill()
      ctx.save()
      ctx.rotate(rotAngle)
      if(flipX)ctx.scale(-1,1)
      HeroArt.cut(heroId,0,0,sz)
      ctx.restore()
      if(seat>=0)Book.badge(seat,0,sz*.43,Math.max(11.5,bh*.078),Math.max(76,sz*.78),seat===actor)
      ctx.restore()
    }
    if(vs){
      const span=Math.min(W*(narrow?.36:.31),350)
      const lx=cx-span-(1-slideIn)*W*.35-slideOut*W*.32
      const rx=cx+span+(1-slideIn)*W*.35+slideOut*W*.32
      // Attacker lunges forward on stepped comic beat
      drawCutHero(actorHero,actor,lx,cy-bh*.08+odd*3,heroSz,.07+odd*.03,false)
      // Victim jolts/tilts back on hit, or stands tall behind radiant Shield
      const jx=theme.jolt?odd*4.5*(1-norm(t/1500)):0
      const vRot=theme.jolt?.16+odd*.05:-.05+odd*.02
      drawCutHero(victimHero,victim,rx+jx,cy-bh*.06-odd*2.5,heroSz,vRot,true)
      if(theme.jolt){
        put('spark',rx+heroSz*.24,cy-heroSz*.34,bh*.22*(1+.15*odd),beat*.5)
        put('spark',rx-heroSz*.26,cy-heroSz*.22,bh*.16*(1-.15*odd),-beat*.4)
      }
      if(cutin.kind==='shieldBlock'){
        const sp=1+.08*sin(t*.01)
        put('ripple2',rx-heroSz*.12,cy-bh*.04,heroSz*.92*norm((t%720)/720),t*.0015)
        put('propshield',rx-heroSz*.16,cy-bh*.02,bh*.52*sp,-.08+odd*.03)
      }
      if(theme.coins&&t>240&&t<dur-420){
        const k=norm((t-240)/Math.min(1300,dur-760))
        const cnt=Math.max(2,Math.min(5,(amount||1)+1))
        for(let c=0;c<cnt;c++){
          const p=norm((k*1.35-c*.14)/.72)
          if(p<=0||p>=1)continue
          const mx=rx+(lx-rx)*p,my=cy-bh*.12-sin(pi*p)*bh*.38+(c-1)*10
          put('chip',mx,my,bh*.2*(1+.25*sin(pi*p)),p*4)
        }
      }
    }else if(hasCard){
      const two=cardSprites.length>=2
      const cardPop=t<300?.55+.52*pop(t/300):1+.035*odd
      const baseCardW=narrow?Math.min(bh*(two?.41:.48),W*(two?.21:.27)):bh*(two?.68:.82)
      const cardW=baseCardW*cardPop
      const fanGap=two?cardW*.42:0
      const span=Math.min(W*(narrow?.34:.31),345)
      const lx=Math.max(heroSz*.44+6,cx-span)-(1-slideIn)*W*.34-slideOut*W*.3
      const rx=Math.min(W-(cardW*.56+fanGap)-6,cx+span)+(1-slideIn)*W*.34+slideOut*W*.3
      drawCutHero(actorHero,actor,lx,cy-bh*.08+odd*3,heroSz,.05+odd*.03,false)
      // Revealed card(s) burst out on the right side opposite the 3D hero!
      ctx.save()
      ctx.translate(rx,cy-bh*.06-odd*2.5)
      if(cutin.kind==='shieldGain'){
        put('ripple2',0,0,cardW*1.35*norm((t%740)/740),t*.0015)
      }
      ctx.fillStyle='rgba(255,255,255,.22)'
      ctx.beginPath();ctx.arc(0,0,cardW*(two?.76:.58),0,pi*2);ctx.fill()
      cardSprites.forEach((sp,idx)=>{
        const st=Math.max(0,t-idx*90)
        const cPop=st<260?.45+.62*pop(st/260):1
        const dx=two?(idx===0?-fanGap*.72:fanGap*.72):0
        const dy=two?(idx===0?bh*.02:-bh*.02):0
        const ang=two?(idx===0?-.13+odd*.02:.14+odd*.025):.07+odd*.025
        ctx.save()
        ctx.translate(dx,dy)
        ctx.rotate(ang)
        put(sp,0,0,cardW*cPop)
        ctx.restore()
      })
      ctx.restore()
      put('spark',rx-cardW*.46-fanGap*.5,cy-cardW*.48,bh*.2*(1+.16*odd),beat*.4)
      put('spark',rx+cardW*.48+fanGap*.5,cy+cardW*.32,bh*.16*(1-.14*odd),-beat*.5)
      for(let c=0;c<5;c++){
        const f=norm((t-c*110)/Math.max(820,dur-500))
        if(f>0&&f<1)put('paper'+c%4,cx+(c-2)*bh*.42,cy-bh*.45+f*bh*.95,bh*.09,c+f*6)
      }
    }else{
      const offX=narrow?-W*.28:-Math.min(W*.25,245)
      const hx=cx+offX-(1-slideIn)*W*.3-slideOut*W*.28
      const hRot=theme.slip?-.22+odd*.06:.05+odd*.035
      const hY=cy-bh*.1+(theme.slip?odd*5:-odd*3.5)
      drawCutHero(actorHero,actor,hx,hY,heroSz,hRot,false)
      if(theme.slip){
        put('puff',hx+heroSz*.28,cy+bh*.18,bh*.32,beat*.3)
        put('spark',hx-heroSz*.24,cy-heroSz*.32,bh*.2,beat*.5)
      }
      if(theme.fly){
        const fp=ease(t/Math.max(960,dur-360))
        const px=cx-W*.45+fp*W*.92,py=cy+bh*.32-fp*bh*.68
        for(let c=1;c<=3;c++)put('puff',px-c*34,py+c*16,bh*.18*(1-c*.18),c)
        put('plane',px,py,bh*.52,-.28)
      }
      if(theme.hype){
        put('spark',hx-heroSz*.28,cy-heroSz*.3,bh*.24*(1+.16*odd),beat*.4)
        put('spark',hx+heroSz*.32,cy-heroSz*.2,bh*.18*(1-.14*odd),-beat*.5)
        for(let c=0;c<5;c++){
          const f=norm((t-c*110)/Math.max(820,dur-500))
          if(f>0&&f<1)put('paper'+c%4,cx+(c-2)*bh*.42,cy-bh*.45+f*bh*.95,bh*.09,c+f*6)
        }
      }
    }
    // Centerpiece event icon + slanted comic title + high-contrast sub-pill
    const tx=dual?cx:cx+Math.min(W*.11,105)
    const iconPop=t<310?1.45-.45*ease(t/310):1+.05*odd
    if(extraIcon&&!theme.fly){
      put(extraIcon,tx,cy-bh*.27,bh*.38*iconPop,odd*.06)
    }
    // Chunky comic title with thick ink border + solid hard shadow
    const titleSz=Math.max(19,Math.min(39,bh*(narrow?.185:.225)))
    ctx.save()
    ctx.translate(tx,cy+(extraIcon&&!theme.fly?bh*.04:-bh*.08))
    ctx.rotate(-.03)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='900 '+titleSz+'px Arial, sans-serif'
    ctx.lineJoin='round'
    ctx.fillStyle='#361430'
    ctx.fillText(title,3,4,textMaxW)
    ctx.lineWidth=Math.max(5,titleSz*.22);ctx.strokeStyle='#361430'
    ctx.strokeText(title,0,0,textMaxW)
    ctx.fillStyle='#fff49c'
    ctx.fillText(title,0,0,textMaxW)
    ctx.restore()
    // Crisp cream sub-pill with automatic 2-line wrap so landmark stories never squish on mobile
    const subSz=Math.max(11.5,Math.min(15.5,bh*.09))
    ctx.font='bold '+subSz+'px Arial, sans-serif'
    const pillMaxW=Math.min(W-24,Math.max(textMaxW,dual?(narrow?W*.58:420):(narrow?W*.68:500)))
    const lines=wrapLines(sub,pillMaxW-26,2)
    const longest=Math.max(...lines.map(l=>ctx.measureText(l).width))
    const sw=Math.min(pillMaxW,Math.max(162,longest+28))
    const lineH=subSz*1.26,sh=lines.length>1?lineH*2+12:subSz*1.85,sy2=cy+bh*(lines.length>1?.33:.3)
    const rr=Math.min(16,sh/2)
    ctx.fillStyle='#361430'
    ctx.beginPath();ctx.roundRect(tx-sw/2,sy2-sh/2+3,sw,sh,rr);ctx.fill()
    ctx.fillStyle='#fffbe8'
    ctx.beginPath();ctx.roundRect(tx-sw/2,sy2-sh/2,sw,sh,rr);ctx.fill()
    ctx.lineWidth=2.2;ctx.strokeStyle='#361430';ctx.stroke()
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle=theme.jolt||theme.slip?'#9f1239':'#123651'
    lines.forEach((ln,idx)=>{
      const ly=lines.length>1?sy2+(idx-.5)*lineH:sy2+.5
      ctx.fillText(ln,tx,ly,sw-20)
    })
    // Subtle skip hint
    ctx.font='600 11px Arial, sans-serif'
    ctx.fillStyle='rgba(255,248,220,.72)'
    ctx.fillText('Chạm để bỏ qua',cx,Math.max(cy+bh*.6+12,sy2+sh/2+15))
    ctx.restore()
  }
  function spray(x,y,p,s,smoke=false){
    if(p<=0||p>=1)return
    const count=[4,9,15][quality]
    ctx.save()
    ctx.globalAlpha=1-norm((p-.49)*2)
    for(let j=0;j<count;j++){
      const a=j*2.4,r=(32+(j*31)%52)*ease(p)*s
      const cloud=smoke&&j%3===0
      put(cloud?'puff':j%2?'spark':'paper'+j%4,x+r*cos(a),y+.81*r*sin(a)+s*(53*p*p-26*p),s*(cloud?24:j%2?18:9)*(1-.25*p),a+p*5)
    }
    ctx.restore()
  }
  function fly(key,a,b,p,size,arc,spin){
    const k=p*p*(3-2*p)
    put(key,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-arc*pulse(p),size*(1+.33*pulse(p)),spin*p)
  }
  function property(cue,x,y,t){
    const {kind,i}=cue,build=kind==='build'
    const home=base*zoom
    const occupied=game.pos.some((p,k)=>!game.out[k]&&p===cue.tile)
    const [cx,cy,w]=lotMarker(x,y,home,occupied,build)
    // Keep even the roof bounce and construction dust inside the projected tile.
    ctx.save()
    ctx.beginPath()
    ctx.rect(x-home*.65,y-home*.65*slope,home*1.3,home*1.3*slope)
    ctx.clip()
    if(build){
      const wall=ease(t/330)
      ctx.save()
      ctx.translate(cx,cy+w*.43)
      ctx.scale(1,wall)
      put('wall'+i,0,-w*.43,w)
      ctx.restore()
      if(t>145){
        const f=norm((t-145)/300)
        const lift=.20*(1-f*f)+.045*pulse((t-445)/125)
        put('roof'+i,cx,cy-w*lift,w*(.52+.48*f),-.12*(1-f))
        if(Number(game.house[cue.tile])===2&&f>.6)drawLv2Badge(cx,cy-w*lift,w)
      }
      spray(cx,cy,(t-445)/420,w/145,true)
    }else{
      const drop=ease(t/350)
      put('plot'+i,cx,cy-w*(.36*(1-drop)+.06*pulse((t-350)/136)),w*drop,-.26*(1-drop))
      spray(cx,cy,(t-350)/496,w/145)
    }
    ctx.restore()
  }
  function fundPoint(i){
    const r=regions.find(r=>r.action==='inspect'+i)
    return r?[r.x,r.y]:[W/2,40]
  }
  function paint(now){
    if(!cue||!game||menu||gallery>=0||rolling||travel||game.hoa||game.rps)return
    const {kind,tile,from,i,victim,before}=cue
    const s=Math.max(.74,scale),t=Math.max(0,now-cue.start)
    const p=norm(t/361),v=norm((t-361)/563)
    const a=tilePoint(from),b=tilePoint(tile),[x,y]=b
    ctx.save()
    ctx.globalAlpha=1-norm((t-778)/164)
    if(kind==='buy'||kind==='build'||kind==='deal'){
      if(kind==='buy')Show.coinStream(fundPoint(i),b,t,before.bank[i]-game.bank[i],s)
      ctx.globalAlpha=1
      property(cue,x,y,t)
    }else if(kind==='donate'||kind==='rob'||kind==='scare'||kind==='hustle'||kind==='cap5'||kind==='feast'){
      before.bank.forEach((amount,k)=>{
        if(amount>game.bank[k])Show.coinStream(fundPoint(k),fundPoint(i),t,amount-game.bank[k],s)
      })
      put('chip',...b,54*s*pulse(t/805),t*.006)
      spray(x,y,(t-249)/649,s)
    }else if(kind==='swap'||kind==='magnet'){
      const change=norm((t-126)/530)
      const size=36*s*(1-norm((t-613)/264))
      fly('face'+game.hero[victim],kind==='swap'?b:a,kind==='swap'?a:b,change,size,68*s,.38)
      if(kind==='swap')fly('face'+game.hero[i],a,b,change,size,-47*s,-.36)
      const cx=kind==='swap'?(a[0]+x)/2:x
      const cy=kind==='swap'?(a[1]+y)/2:y
      for(let j=0;j<quality+1;j++){
        const k=norm((t-j*103)/450)
        if(k>0&&k<1){
          ctx.save();ctx.globalAlpha*=1-k
          put('ripple'+(j%2?1:2),cx,cy,s*(121-85*k));ctx.restore()
        }
      }
      put('prop'+kind,cx,cy,61*s*pulse(t/760),kind==='swap'?pi*change:.24*sin(t/45))
      spray(x,y,(t-534)/380,s)
    }else if(kind==='reverse'){
      put('propswap',x,y-39*s,s*66*pulse(t/825),pi*ease(t/745))
    }else{
      const shield=kind==='shield',bomb=kind==='bomb'
      const icon='prop'+(kind==='bananaHit'?'banana':kind)
      if(p<1&&kind!=='bananaHit'&&!shield){
        if(bomb)put('house'+before.owner[tile],x,y,33*s)
        fly(icon,a,b,p,40*s,Math.min(H*.17,90*s),kind==='banana'?pi*2:0)
      }else{
        if(shield||kind==='bananaHit'){
          put(icon,x,y-18*s,s*74*ease((t-305)/188),sin(t/42)*.15)
        }else if(bomb){
          put('impact',x,y,s*86*pulse(v*1.54),v)
          for(const direction of [-1,1])put((direction===1?'roof':'wall')+before.owner[tile],
            x+direction*56*v*s,y+s*(-57*pulse(v)+29*v),39*s*(1-v),direction*v*4)
        }else{
          put(icon,x,y-36*s*pulse(v*1.47),s*(39+21*pulse(1.43*v)),.28*sin(v*8))
        }
        put('ripple'+(shield?2:0),x,y,(26+93*v)*s*(v<.95?1:0),v)
        spray(x,y,v,s,bomb||kind==='chicken')
      }
    }
    ctx.restore()
  }
  function paintWorldFx(now){
    if(!quality||reduced.matches||game?.hoa||game?.phase==='end'||gallery>=0)return
    const size=base*zoom
    // 1. Hop dust puffs (Medium+) & crisp expanding landing ring (High)
    for(let idx=dusts.length-1;idx>=0;idx--){
      const d=dusts[idx],u=(now-d.start)/d.dur
      if(u>=1){dusts.splice(idx,1);continue}
      if(u<0)continue
      const [x,y]=tilePoint(d.tile),a=1-u
      ctx.save()
      if(quality>=2){
        const rx=size*(.28+.48*ease(u)),ry=rx*slope
        ctx.strokeStyle='rgba(255,248,210,'+(.68*a).toFixed(3)+')'
        ctx.lineWidth=Math.max(1.4,2.4*a)
        ctx.beginPath();ctx.ellipse(x,y+size*.06,rx,ry,0,0,pi*2);ctx.stroke()
      }
      const cnt=quality>=2?5:3
      ctx.fillStyle='rgba(255,252,240,'+(.55*a).toFixed(3)+')'
      for(let j=0;j<cnt;j++){
        const ang=j*(2*pi/cnt)+.4,rad=size*(.16+.34*ease(u))
        const px=x+cos(ang)*rad,py=y+sin(ang)*rad*slope-u*size*.14
        const pr=Math.max(2,size*(.095-.04*u))
        ctx.beginPath();ctx.arc(px,py,pr,0,pi*2);ctx.fill()
      }
      ctx.restore()
    }
    // 2. High-tier atmospheric warmth: delicate top-left sun glow & drifting blossom/sun motes
    if(quality>=2&&!Entry.visible&&!Book.open){
      ctx.save()
      const sunR=Math.max(W,H)*.52
      const sg=ctx.createRadialGradient(W*.08,H*.04,0,W*.08,H*.04,sunR)
      sg.addColorStop(0,'rgba(255,246,204,.13)')
      sg.addColorStop(.5,'rgba(255,236,184,.04)')
      sg.addColorStop(1,'rgba(255,236,184,0)')
      ctx.fillStyle=sg;ctx.fillRect(0,0,W,H)
      const t=now*.00022
      for(let j=0;j<10;j++){
        const sx=((j*.137+t*(.38+(j%3)*.12))%1.12-.06)*W
        const sy=((j*.193+t*(.18+(j%4)*.07)+.04*sin(t*7+j))%1.12-.06)*H
        const tw=.35+.35*sin(now*.003+j*2.1)
        const r=j%3===0?3.2:2.1
        ctx.save()
        ctx.translate(sx,sy);ctx.rotate(t*8+j)
        ctx.fillStyle=j%3===0?'rgba(255,208,224,'+(tw*.85).toFixed(3)+')':'rgba(255,248,196,'+(tw*.95).toFixed(3)+')'
        ctx.beginPath();ctx.ellipse(0,0,r*1.5,r*.85,0,0,pi*2);ctx.fill()
        ctx.restore()
      }
      ctx.restore()
    }
  }
  function paintCardFx(now){
    if(!cardFlys.length||!game||!quality||reduced.matches||game.hoa||game.rps||game.phase==='end'||gallery>=0||Entry.visible)return
    const s=Math.max(.78,Math.min(1.15,scale))
    const handBtn=regions.find(r=>r.action==='hand')
    for(let idx=cardFlys.length-1;idx>=0;idx--){
      const f=cardFlys[idx],u=(now-f.start)/f.dur
      if(u>=1){cardFlys.splice(idx,1);continue}
      if(u<0)continue
      const dest=f.isMe&&handBtn?[handBtn.x,handBtn.y]:fundPoint(f.seat)
      ctx.save()
      // Phase 1 (0..0.48): Glowing card arcs cleanly from the cut-in straight into the Thẻ pocket or player wallet
      if(u<.50){
        const fu=norm(u/.48),k=ease(fu)
        const x=f.from[0]+(dest[0]-f.from[0])*k
        const y=f.from[1]+(dest[1]-f.from[1])*k-pulse(fu)*Math.min(H*.14,74*s)
        const sz=(68-40*k)*s*(1+.16*pulse(fu))
        ctx.globalAlpha=fu>.84?(1-fu)/.16:1
        put('spark',x-(dest[0]-f.from[0])*.06,y+8*s,24*s*(1-fu*.5),fu*6)
        put(f.sprite,x,y,sz,(1-k)*.32*sin(fu*pi*2))
      }
      // Phase 2 (0.42..1.0): Impact burst + readable "+1 Thẻ" / "+2 Thẻ" / "+1 Khiên" capsule floating at destination
      if(u>.42){
        const pu=norm((u-.42)/.58)
        if(pu<.45)put('spark',dest[0],dest[1],44*s*pulse(pu/.45),pu*6)
        if(f.badge){
          const dy=(dest[1]<H*.35?24:-34)*s+(dest[1]<H*.35?16:-18)*s*ease(pu)
          const sc=pu<.25?.68+.38*pop(pu/.25):1
          ctx.save()
          ctx.globalAlpha=pu<.12?pu/.12:pu>.74?(1-pu)/.26:1
          ctx.translate(dest[0],dest[1]+dy)
          ctx.scale(sc,sc)
          const pw=66*s,ph=23*s
          ctx.fillStyle=f.badgeCol
          ctx.beginPath();ctx.roundRect(-pw/2,-ph/2,pw,ph,ph/2);ctx.fill()
          ctx.lineWidth=1.5;ctx.strokeStyle='rgba(255,255,255,.88)';ctx.stroke()
          Book.label(f.badge,0,.5,12*s,pw-8,'white')
          ctx.restore()
        }
      }
      ctx.restore()
    }
  }
  function paintWalletFx(now){
    if(!walletPops.length||!game||!quality||reduced.matches||game.hoa||game.rps||game.phase==='end'||gallery>=0||Entry.visible)return
    const s=Math.max(.8,Math.min(1.15,scale))
    for(let idx=walletPops.length-1;idx>=0;idx--){
      const p=walletPops[idx],u=(now-p.start)/p.dur
      if(u>=1){walletPops.splice(idx,1);continue}
      if(u<0)continue
      const [fx,fy]=fundPoint(p.seat)
      const alpha=u<.18?u/.18:u>.72?(1-u)/.28:1
      const sc=u<.22?.65+.42*pop(u/.22):1
      const dy=18*s+ease(u)*24*s
      const txt=(p.delta>0?'+':'')+p.delta+'v'
      ctx.save()
      ctx.globalAlpha=alpha
      ctx.translate(fx,fy+dy)
      ctx.scale(sc,sc)
      const pw=46*s,ph=21*s
      ctx.fillStyle=p.delta>0?'rgba(16,158,92,.94)':'rgba(218,42,68,.94)'
      ctx.beginPath();ctx.roundRect(-pw/2,-ph/2,pw,ph,ph/2);ctx.fill()
      ctx.lineWidth=1.3;ctx.strokeStyle='rgba(255,255,255,.78)';ctx.stroke()
      Book.label(txt,0,.5,12.5*s,pw-8,'white')
      ctx.restore()
    }
  }
  function paintRound(now){
    if(!roundNote||!game||Book.open||MatchHud.open||Entry.visible||menu||gallery>=0||rolling||travel||game.hoa||game.rps||game.phase==='end'||(cutin&&now-cutin.start<cutin.dur)||rollNote||tileCard)return
    const t=now-roundNote.start
    if(t<0||t>=roundNote.dur){if(t>=roundNote.dur)roundNote=null;return}
    const s=Math.max(.76,Math.min(1.12,scale))
    const headSz=Math.max(12.5,Math.min(16,14.5*s)),subSz=Math.max(10.5,Math.min(13,11.8*s))
    ctx.save()
    ctx.font='bold '+headSz+'px Arial, sans-serif'
    const hw=ctx.measureText(roundNote.head).width
    ctx.font='600 '+subSz+'px Arial, sans-serif'
    const sw=ctx.measureText(roundNote.sub).width
    const avail=W-safe[1]-safe[3]-20
    const w=Math.min(avail,Math.max(210*s,Math.max(hw+22*s,sw)+34*s))
    const h=(headSz+subSz)*1.42+14*s
    const cx=(W+safe[3]-safe[1])/2
    const restY=walletLayout().bottom+h/2+8
    let alpha=1,dy=0,sc=1
    if(!reduced.matches){
      if(t<240){const u=t/240;alpha=u;dy=-10*s*(1-ease(u));sc=.94+.06*ease(u)}
      else if(t>roundNote.dur-340){const u=norm((t-(roundNote.dur-340))/340);alpha=1-u;dy=-8*s*u}
    }
    const cy=restY+dy,r=Math.min(18*s,h/2)
    ctx.globalAlpha=alpha
    ctx.translate(cx,cy);ctx.scale(sc,sc)
    Book.glass(-w/2,-h/2,w,h,r,{dy:3.5,sheen:.16,lw:1.5,rim:roundNote.dbl||roundNote.final?'rgba(255,223,94,.82)':'rgba(218,244,255,.55)'})
    // Seat color dot beside headline
    const dotR=4.2*s,dotX=-Math.min(hw/2,w/2-20*s)-8*s
    ctx.beginPath();ctx.arc(dotX,-h*.19,dotR,0,pi*2)
    ctx.fillStyle=Book.colors[roundNote.seat]||'#ffdf5e';ctx.fill()
    ctx.lineWidth=1.2;ctx.strokeStyle='#fffbe6';ctx.stroke()
    Book.label(roundNote.head,4*s,-h*.19,headSz,w-32*s,'white')
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='600 '+subSz+'px Arial, sans-serif'
    ctx.fillStyle=roundNote.dbl||roundNote.final?'#ffe885':'#bfe8ff'
    ctx.fillText(roundNote.sub,0,h*.23,w-22*s)
    ctx.restore()
  }
  function paintTileCard(now){
    if(!tileCard||!game||Book.open||MatchHud.open||Entry.visible||menu||gallery>=0||rolling||travel||game.hoa||game.rps||game.phase==='end'||(cutin&&now-cutin.start<cutin.dur))return
    const t=now-tileCard.start
    if(now>=tileCard.until){tileCard=null;return}
    const {tile}=tileCard
    const info=tileInfo(game,tile)
    const s=Math.max(.78,Math.min(1.12,scale))
    const availW=W-safe[1]-safe[3]-18
    const w=Math.min(372*s,availW)
    const pad=10*s,icSz=46*s
    ctx.save()
    ctx.font='600 '+(11.8*s)+'px Arial, sans-serif'
    const ruleLines=wrapLines(info.rule,w-pad*2-6*s,2)
    ctx.restore()
    const hasMeta=info.here.length>0||info.trapped
    const extraLine=ruleLines.length>1?15*s:0
    const h=(hasMeta?104:84)*s+extraLine
    const cx=(W+safe[3]-safe[1])/2
    const topY=walletLayout().bottom+8
    const maxBot=H-safe[2]-(game.phase==='choose'?168:112)*s-h
    const cy=Math.max(topY,Math.min(topY+4,maxBot))+h/2
    const l=cx-w/2,top=cy-h/2,r=18*s
    const k=quality&&!reduced.matches?norm(t/170):1,ez=ease(k)
    const fadeOut=now>tileCard.until-260?norm((tileCard.until-now)/260):1
    ctx.save()
    ctx.globalAlpha=ez*fadeOut
    ctx.translate(cx,cy+(1-ez)*-8*s)
    ctx.scale(.94+.06*ez,.94+.06*ez)
    ctx.translate(-cx,-cy)
    // Clean Glass floating info card
    Book.glass(l,top,w,h,r,{dy:4*s,top:'rgba(16,48,82,.92)',bot:'rgba(9,26,48,.96)',sheen:.15,sheenH:.45,lw:1.5,rim:'rgba(218,244,255,.54)'})

    // Left district-colored icon badge
    const icX=l+pad+icSz/2,icY=top+pad+icSz/2
    ctx.fillStyle='#'+info.stop.color.toString(16).padStart(6,'0')
    ctx.beginPath();ctx.roundRect(l+pad,top+pad,icSz,icSz,12*s);ctx.fill()
    ctx.lineWidth=1.4;ctx.strokeStyle='rgba(255,255,255,.72)';ctx.stroke()
    const iconKey=PhoGame.hoaTiles.includes(tile)?'flower':info.stop.icon
    put(iconKey,icX,icY,icSz*.78)

    // Title + district + status badge
    const tx=l+pad+icSz+10*s,textW=w-pad*2-icSz-34*s
    ctx.textAlign='left';ctx.textBaseline='middle'
    ctx.font='bold '+(14.5*s)+'px Arial, sans-serif'
    ctx.fillStyle='#ffffff'
    ctx.fillText('Ô '+(tile+1)+' · '+info.stop.name,tx,top+pad+11*s,textW)

    // Status pill right under title
    const bFs=10.8*s
    ctx.font='bold '+bFs+'px Arial, sans-serif'
    const bw=Math.min(textW,ctx.measureText(info.badge).width+16*s),bh=19*s,by=top+pad+33*s
    ctx.fillStyle=info.badgeCol
    ctx.beginPath();ctx.roundRect(tx,by-bh/2,bw,bh,bh/2);ctx.fill()
    ctx.lineWidth=1.1;ctx.strokeStyle='rgba(255,255,255,.55)';ctx.stroke()
    ctx.textAlign='center';ctx.fillStyle='#fffbe6'
    ctx.fillText(info.badge,tx+bw/2,by+.5,bw-10*s)
    // Subtle district tag beside status pill if room fits
    const distX=tx+bw+7*s,distW=l+w-pad-26*s-distX
    if(distW>44*s){
      ctx.textAlign='left';ctx.font='600 '+(10.5*s)+'px Arial, sans-serif';ctx.fillStyle='#a8d8f8'
      ctx.fillText(info.stop.district,distX,by+.5,distW)
    }

    // Rule / humorous landmark story wrapped cleanly across 1–2 lines
    ctx.textAlign='left';ctx.font='600 '+(11.8*s)+'px Arial, sans-serif';ctx.fillStyle='#fff4cc'
    ruleLines.forEach((ln,idx)=>{
      ctx.fillText(ln,l+pad+2*s,top+pad+icSz+14*s+idx*15*s,w-pad*2-4*s)
    })

    // Optional live metadata row (players currently on tile / banana trap)
    if(hasMeta){
      const my=top+h-13*s
      const bits=[]
      if(info.trapped)bits.push('🍌 Có bẫy vỏ chuối')
      if(info.here.length)bits.push('Đang đứng: '+info.here.join(', '))
      ctx.font='600 '+(10.8*s)+'px Arial, sans-serif';ctx.fillStyle='#9ee7ff'
      ctx.fillText(bits.join('  ·  '),l+pad+2*s,my,w-pad*2-4*s)
    }

    // Compact close × button top-right
    const xBtn=l+w-18*s,yBtn=top+18*s,xR=11*s
    ctx.beginPath();ctx.arc(xBtn,yBtn,xR,0,pi*2)
    ctx.fillStyle='rgba(218,52,72,.92)';ctx.fill()
    ctx.lineWidth=1.2;ctx.strokeStyle='rgba(255,255,255,.78)';ctx.stroke()
    Book.label('×',xBtn,yBtn-.5,14*s,20*s,'white')
    ctx.restore()

    regions.push({action:'tileCard',x:cx,y:cy,w,h})
    regions.push({action:'tileClose',x:xBtn,y:yBtn,w:Math.max(34,xR*2.8),h:Math.max(34,xR*2.8)})
  }
  return {change,land,passBy,live,toastLive,hudFxLive,cutinLive,skipCutin,triggerCutin,walletDelta,walletScale,stepDust,cardSource,seenHand,hasNewCard,paint,paintWorldFx,paintWalletFx,paintCardFx,paintRoll,paintRound,paintTileCard,paintCutin,rollSummary,caption,inspect,closeTile,inspectedTile,expired,reaction,hides(tile){return cue?.tile===tile&&['deal','build','buy','bomb'].includes(cue.kind)&&!menu&&!travel}}
})()

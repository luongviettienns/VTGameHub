'use strict'
// Pure content & copy layer for TownFx: cut-in themes, card/tile lore, roll summaries, event descriptions.
const TownLore=(()=>{
  const {stops}=PhoViet
  const U=PhoRules.unit,$=PhoRules.money,$s=PhoRules.moneySigned
  const cardShort={shield:'Khiên',bomb:'Bom',chicken:'Hóa gà',banana:'Vỏ chuối',swap:'Đổi chỗ',magnet:'Nam châm',cuff:'Còng Số 8'}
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
    liquidate:{top:'#d97706',bot:'#991b1b',acc:'#fef08a',icon:'chip',shake:true,jolt:false,slip:true,sfx:'slip',dur:2700},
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
    magnet:{kind:'cardDraw',title:'BỐC NAM CHÂM!',sub:'Kéo đối thủ về đất mình gần nhất · thu 1tr',icon:'propmagnet'},
    cuff:{kind:'cardDraw',title:'BỐC CÒNG SỐ 8!',sub:'Áp giải 1 đối thủ vào Nhà tù Hỏa Lò',icon:'propcuff'},
  }
  // Short, punchy Vietnamese meme stories tied to each real landmark event tile.
  const eventLore={
    9:{badge:'Biển Sầm Sơn ±1,5tr',rule:'Ăn hải sản Sầm Sơn: gặp quán quen +1,5tr, quên hỏi giá bị chặt −1,5tr!'},
    16:{badge:'Ga Hà Nội +1tr/−500k',rule:'Chờ tàu ở Ga Hà Nội: gặp đồng hương +1tr, mải chụp ảnh lỡ tàu −500k!'},
    24:{badge:'Trạm xe buýt ±500k',rule:'Đứng trạm giờ tan tầm: bắt xe VIP +500k, tắc đường đặt xe ôm −500k!'},
    36:{badge:'Vé số 0đ–2,5tr',rule:'Cào vé số vỉa hè tự động: 30% trượt · 40% +500k · 20% +1,5tr · 10% +2,5tr'},
    44:{badge:'Bưu điện · Lộc/COD',rule:'50% bưu phẩm +1tr (trích 500k người giàu nhất + 500k; giàu nhất +500k) · 50% COD −500k giảm 1V hồi chiêu'},
    57:{badge:'Hàng Mã · Lộc phố',rule:'50% Lồng đèn +500k & giảm 2tr xây nhà lượt này (chưa có đất xây: +1tr) · 50% Mặt nạ Tễu +500k & −1V hồi chiêu'},
    63:{badge:'Ống heo +500k/+1,5tr',rule:'Đập heo cuối vòng nhận +500k · Ví đang ≤ 4tr được đập thêm +1tr dự phòng (tối đa +1,5tr)'},
  }
  function eventOutcome(m,actor){
    const ev=m.ev,who=seatName(actor)
    if(!ev)return null
    switch(ev.id){
      case 'samsonGood':return {kind:'luck',title:'SẦM SƠN ĐƯỢC MÙA! +1,5TR',sub:who+' tắm biển Sầm Sơn gặp quán quen, ăn ngon lại rủng rỉnh +1,5tr!',toast:'Quán quen Sầm Sơn · +1,5tr'}
      case 'samsonBad':return {kind:'loss',title:'CHẶT CHÉM SẦM SƠN! −1,5TR',sub:who+' ăn hải sản Sầm Sơn quên hỏi giá, bị chặt đẹp mất 1,5tr!',toast:'Hải sản Sầm Sơn quên hỏi giá · −1,5tr'}
      case 'gaGood':return {kind:'luck',title:'VỀ GA GẶP BẠN! +1TR',sub:who+' ghé Ga Hà Nội gặp đồng hương mời trà đá, lì xì luôn +1tr!',toast:'Gặp đồng hương Ga Hà Nội · +1tr'}
      case 'gaBad':return {kind:'loss',title:'TRỄ TÀU GA HÀ NỘI! −500K',sub:who+' mải check-in đường tàu nên lỡ chuyến, bù 500k đổi vé!',toast:'Lỡ tàu Ga Hà Nội · −500k'}
      case 'busGood':return {kind:'luck',title:'XE BUÝT VIP! +500K',sub:who+' bắt trúng chuyến xe buýt máy lạnh có ghế, nhặt lộc +500k!',toast:'Bắt trúng xe buýt VIP · +500k'}
      case 'busBad':return {kind:'loss',title:'TẮC ĐƯỜNG HÀ NỘI! −500K',sub:who+' đợi xe buýt kẹt cứng giờ tan tầm, đặt xe ôm mất 500k!',toast:'Tắc đường gọi xe ôm · −500k'}
      case 'lotto0':return {kind:'loss',title:'VÉ TRƯỢT! CHÚC MAY LẦN SAU',sub:who+' cào nát tờ Vé may mắn mà chỉ thấy chữ "Chúc may mắn lần sau" · 0đ!',toast:'Cào Vé may mắn trượt · 0đ'}
      case 'lotto1':return {kind:'luck',title:'TRÚNG KHUYẾN KHÍCH! +500K',sub:who+' cào Vé may mắn trúng giải Khuyến khích, bỏ túi +500k!',toast:'Vé may mắn · Khuyến khích +500k'}
      case 'lotto2':return {kind:'luck',title:'TRÚNG GIẢI BA! +1,5TR',sub:who+' tay thơm cào Vé may mắn trúng ngay Giải Ba +1,5tr!',toast:'Vé may mắn · Giải Ba +1,5tr'}
      case 'lotto3':return {kind:'luck',title:'GIẢI NHẤT VÉ SỐ! +2,5TR',sub:who+' cào trúng Giải Nhất Vé may mắn, lĩnh liền tay +2,5tr!',toast:'Vé may mắn · Giải Nhất +2,5tr!'}
      case 'postAid':return {kind:'luck',title:'BƯU PHẨM HỖ TRỢ! +1TR',sub:who+' nhận +1tr (500k từ '+seatName(ev.from)+' + 500k bưu điện)!',toast:'Bưu phẩm +1tr (từ '+seatName(ev.from)+' 500k)',victim:ev.from}
      case 'postStamp':return {kind:'luck',title:'TEM QUÝ BỜ HỒ! +500K',sub:who+' đang dẫn đầu tiền mặt, Bưu điện Bờ Hồ tặng tem kỷ niệm +500k!',toast:'Tem quý Bưu điện Bờ Hồ · +500k'}
      case 'postCod':return {kind:'luck',title:'ĐƠN COD TỐC HÀNH! −500K',sub:who+' nhận gói hàng COD −500k, rút ngắn ngay 1 vòng hồi chiêu tướng!',toast:'Đơn COD −500k · Giảm 1V hồi chiêu'}
      case 'postCodFree':return {kind:'luck',title:'HOÀN ĐƠN COD · 0Đ',sub:who+' không cần gấp nên hoàn gói hàng COD miễn phí · 0đ!',toast:'Hoàn đơn COD · 0đ'}
      case 'hmLantern':return {kind:'luck',title:'LỒNG ĐÈN LỘC! +500K',sub:who+' sắm lồng đèn Hàng Mã nhận +500k · Xây/nâng nhà lượt này giảm 2tr!',toast:'Lồng đèn Hàng Mã +500k · Giảm 2tr xây'}
      case 'hmLanternCash':return {kind:'luck',title:'LÌ XÌ ĐÈN LỒNG! +1TR',sub:who+' dạo phố Hàng Mã rực rỡ, nhận ngay lì xì đèn lồng +1tr!',toast:'Lì xì Hàng Mã · +1tr'}
      case 'hmMask':return {kind:'luck',title:'MẶT NẠ TỄU! −1V HỒI CHIÊU',sub:who+' đeo mặt nạ Tễu Hàng Mã nhận +500k · Giảm 1 vòng hồi chiêu tướng!',toast:'Mặt nạ Tễu +500k · Giảm 1V hồi chiêu'}
      case 'hmMaskCash':return {kind:'luck',title:'LỘC PHỐ HÀNG MÃ! +1TR',sub:who+' chiêu tướng đang sẵn sàng, Hàng Mã tặng thẳng +1tr lộc phố cổ!',toast:'Lộc phố Hàng Mã · +1tr'}
      case 'piggy':return {kind:'luck',title:'ĐẬP ỐNG HEO! +500K',sub:who+' đập nhẹ Ống heo cuối vòng, gom thêm +500k tiền lẻ!',toast:'Đập Ống heo cuối vòng · +500k'}
      case 'piggyBoost':return {kind:'luck',title:'HEO DỰ PHÒNG CỨU VÍ! +1,5TR',sub:who+' ví đang mỏng (≤ 4tr), đập Ống heo dự phòng cứu cánh ngay +1,5tr!',toast:'Ống heo cứu ví ≤4tr · +1,5tr'}
      default:return null
    }
  }
  const drawLore={
    6:{story:'Bóc 10 lớp lá nem chua lòi ra',rule:'Bóc 10 lớp lá nem chua rớt ra 1 thẻ bí mật (giữ tối đa 2 thẻ)'},
    15:{story:'Lên tàu Bắc nhặt được túi đồ lạ',rule:'Đi chuyến tàu Bắc nhặt được 1 thẻ bất ngờ bỏ túi (tối đa 2 thẻ)'},
    21:{story:'Khui hộp blindbox Quà bất ngờ',rule:'Xé túi mù Quà bất ngờ nhận ngay 1 thẻ phá đám (tối đa 2 thẻ)'},
    46:{story:'Mở hộp Bánh cốm thấy kẹp sẵn',rule:'Mở hộp bánh cốm Hàng Than thấy kẹp sẵn 1 thẻ (giữ tối đa 2 thẻ)'},
    62:{story:'Cắn ổ Bánh mì phố cổ trúng',rule:'Ăn bánh mì phố cổ trúng phiếu rút ngay 1 thẻ (giữ tối đa 2 thẻ)'},
  }
  const modeTheme={
    R:{tag:'Đỏ',top:'#f45b63',bot:'#ba1c36',rim:'#ffde59'},
    B:{tag:'Xanh',top:'#3aa8f8',bot:'#155ec2',rim:'#fff6d6'},
    Y:{tag:'Vàng',top:'#ffc42e',bot:'#d97706',rim:'#fff6d6'},
    P:{tag:'1 viên',top:'#a75de0',bot:'#672f9c',rim:'#fff6d6'},
    E:{tag:'Vượt ngục',top:'#38bdf8',bot:'#0369a1',rim:'#ffde59'},
  }
  const variantMeta={
    classic:{short:'Chuẩn',desc:'Luật gốc cân bằng · Chiêu mở V2, hồi 6V · Combo +1tr'},
    gold:{short:'Khu Vàng',desc:'Ngẫu nhiên 1 khu phố đắt giá · +1tr thuê (cộng dồn Combo)'},
    fast:{short:'Chiêu Nhanh',desc:'Kỹ năng tướng mở từ Vòng 1 · Hồi mỗi 4 vòng'},
    combo:{short:'Săn Combo',desc:'Đủ 3/5 ô cùng khu cộng +2tr tiền thuê (thay vì +1tr)'},
    random:{short:'Ngẫu nhiên',desc:'Tự quay ngẫu nhiên Khu Vàng, Chiêu Nhanh hoặc Săn Combo'},
  }
  function variantLabel(g){
    const v=PhoRules.variantOf(g),meta=variantMeta[v]||variantMeta.classic
    if(v==='gold'&&g?.hot>=0)return meta.short+' · '+stops[g.hot*8].district
    return meta.short
  }
  const seatName=k=>room?.names?.[k]||'P'+(k+1)
  function liquidationInfo(before,g,seat){
    if(!before||!g||seat<0)return null
    const items=[]
    let steps=0,houses=0,lands=0
    for(let t=0;t<g.owner.length;t++){
      if(before.owner[t]!==seat)continue
      const bH=Number(before.house[t]),aH=Number(g.house[t])
      const dh=Math.max(0,bH-aH),lostLand=g.owner[t]!==seat
      if(!dh&&!lostLand)continue
      steps+=dh+(lostLand?1:0)
      houses+=dh;lands+=lostLand?1:0
      const tag=lostLand?(dh===2?'nhà C2 & đất':dh?'nhà & đất':'đất'):(dh===2?'2 cấp nhà':bH===2?'nhà Ô '+(t+1)+' (C2→C1)':'nhà')
      items.push({tile:t,dh,lostLand,downOnly:!lostLand&&dh===1&&bH===2,label:tag.includes('Ô ')?tag:tag+' Ô '+(t+1)})
    }
    if(!steps)return null
    const raised=steps*2*U,amt=$(raised).toUpperCase()
    const list=items.length<=2?items.map(x=>x.label).join(', '):
      items.slice(0,2).map(x=>x.label).join(', ')+' (+'+(items.length-2)+' ô)'
    const title=houses&&lands?'BÁN NHÀ & ĐẤT! +'+amt:lands?'BÁN ĐẤT TRẢ NỢ! +'+amt:
      items.length===1&&items[0].downOnly?'HẠ NHÀ TRẢ NỢ! +'+amt:'BÁN NHÀ TRẢ NỢ! +'+amt
    return {items,steps,houses,lands,raised,list,title,icon:(houses?'house':'plot')+seat}
  }
  function rollSummary(g,move,sold=null){
    const theme=sold?{top:'#d97706',bot:'#991b1b',rim:'#fef08a'}:(modeTheme[move.mode]||modeTheme.Y)
    const parts=[]
    if(move.stopped)parts.push('Dính vỏ chuối')
    if(move.jailedTurn)parts.push('Vượt ngục trượt (ra '+move.a+') · Ở lại Hỏa Lò')
    if(move.escaped)parts.push('Vượt ngục thành công (+'+move.steps+' ô)')
    if(move.policeDuty)parts.push('CSGT trực chốt · +'+$(move.policeDuty))
    if(move.jailed)parts.push('Dính Chốt CSGT · Vào Hỏa Lò!')
    if(move.stolen>0)parts.push('Cướp +'+$(move.stolen)+(move.victim>=0?' '+seatName(move.victim):''))
    if(move.bonus>0)parts.push('Thưởng +'+$(move.bonus))
    if(move.lap>0)parts.push('Lĩnh lương qua Xuất phát +'+$(move.lap))
    if(move.end===42)parts.push('Cụ Rùa ban lộc Tháp Rùa +3tr')
    if(move.end===30)parts.push('Lạc động bàn tơ Trần Duy Hưng −2tr')
    if(move.ev||move.event){
      const out=eventOutcome(move,g.current)
      parts.push(out?out.toast:'Sự kiện '+$s(move.event))
    }
    if(move.feast)parts.push('Mâm Siêu To −'+$(move.feast.paid)+(move.feast.owner>=0?' ('+seatName(move.feast.owner)+')':''))
    if(move.rent!==undefined){
      const o=g.owner[move.end]
      const extra=(move.gold?' · Khu Vàng +1tr':'')+(move.combo?' · Độc quyền +'+(PhoRules.variantOf(g)==='combo'?'2tr':'1tr'):'')
      parts.push(move.rent>0?'Thuê −'+$(move.rent)+(o>=0?' ('+seatName(o)+')':'')+extra:'Miễn thuê')
    }
    if(sold)parts.push('Tự bán '+sold.list+' (+'+$(sold.raised)+')')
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
      if(PhoRules.canBuy(g))parts.push('Đất trống · Mua '+$(bp))
      else if(g.owner[move.end]===g.current)parts.push(g.current===me?'Đất của bạn':'Đất của '+seatName(g.current))
      else if(PhoRules.plots[move.end]&&g.owner[move.end]===-1)parts.push('Đất trống (cần '+$(bp)+')')
      else parts.push('An toàn · Còn '+$(g.bank[g.current]))
    }
    const lastLog=g.history?.at(-1)
    const net=lastLog?.kind==='roll'&&lastLog.turn===g.turn?lastLog.delta[g.current]:
      (move.stolen||0)+(move.bonus||0)+(move.lap||0)+(move.end===42?3*U:0)+(move.event||0)-(move.end===30?2*U:0)-(move.rent||0)-(move.feast?.paid||0)
    const tone=sold||move.stopped||move.jailed||move.jailedTurn||move.feast?.paid>0||(net<0&&!move.ev?.cd)?'bad':net>0||move.drew||move.policeDuty||move.escaped||move.ev?.cd||move.ev?.id==='hmLantern'||move.end===7||move.end===54||g.phase==='swap'||g.phase==='fly'?'good':'neutral'
    const text=parts.join(' · ')
    return {mode:move.mode,theme,sub:g.current===me?text:seatName(g.current)+': '+text,tone}
  }
  function tileInfo(g,tile){
    const stop=stops[tile]
    const duel=g.count===2
    let badge='Ô phố',badgeCol='#1b6b94',rule=stop.caption
    const comboAdd=PhoRules.variantOf(g)==='combo'?'2tr':'1tr'
    const isGold=PhoRules.variantOf(g)==='gold'&&PhoRules.districtOf(tile)===g.hot
    if(PhoRules.plots[tile]){
      const o=g.owner[tile]
      if(o>=0){
        const built=Number(g.house[tile])
        const cnt=PhoRules.districtCount(g,o,tile),combo=cnt>=3
        badge=(combo||isGold?'★ ':'')+(built===2?'Nhà cấp 2 · ':built?'Nhà của ':'Đất của ')+seatName(o)
        badgeCol=Book.colors[o]||'#1b6b94'
        const baseRule=built===2?'Thuê 5tr (tung Xanh còn '+(duel?'4tr':'3tr')+') · Tài sản +6tr':
          built?'Thuê 3tr (tung Xanh còn '+(duel?'2tr':'1tr')+') · Nâng cấp 2 tốn 3tr · +4tr':
          'Thuê 1tr (tung Xanh miễn thuê) · Xây nhà 2tr · +2tr'
        rule=baseRule+(isGold?' · Khu Vàng +1tr thuê':'')+' · Khu '+stop.district+' ('+cnt+'/5'+(combo?' · Độc quyền +'+comboAdd+' thuê!':', đủ 3 ô +'+comboAdd+' thuê')+')'
      }else{
        badge=isGold?'★ Khu Vàng · Đất trống':'Đất trống'
        badgeCol=isGold?'#d97706':'#15803d'
        rule='Mua 2tr (tung Xanh chỉ 1tr) · Xây 2tr / Cấp 2: 3tr'+(isGold?' · Khu Vàng +1tr thuê':'')+' · Đủ 3 ô khu '+stop.district+' +'+comboAdd+' thuê'
      }
    }else if(PhoGame.hoaTiles.includes(tile)){
      const ready=PhoGame.round(g)>g.lastHoa+1
      badge=ready?'Chiếu Hoa · Đang mở':'Chiếu Hoa · Đang nghỉ'
      badgeCol=ready?'#cf1e44':'#5b6f87'
      rule='Trải chiếu hoa hô cả bàn lắc bát Tài/Xỉu · 4 bước · Nghỉ 1 vòng giữa 2 sới'
    }else if(tile===0){
      const lap=$(g.count===4?2*U:3*U)
      badge='Lĩnh lương +'+lap;badgeCol='#d97706'
      rule='Đi trọn 1 vòng phố Việt (qua Ô 33 Sân bay) về tới đây lĩnh ngay +'+lap
    }else if(tile===7){
      badge='Buff Khiên 36';badgeCol='#0284c7'
      rule='Uống ly rau má giải nhiệt, nhận ngay 1 Khiên tự đỡ đòn phá đám & vỏ chuối'
    }else if(tile===19){
      badge='Chạy tàu đổi chỗ';badgeCol='#1d4ed8'
      rule='Còi tàu hú tới nơi! Nhanh chân đổi vị trí với 1 đối thủ bất kỳ (Khiên đỡ được)'
    }else if(tile===30){
      badge='Động bàn tơ −2tr';badgeCol='#be123c'
      rule='Lạc vào phố đèn hồng Trần Duy Hưng, rút ví bay 2tr (không phải bán nhà)'
    }else if(tile===32){
      badge='Bay thương gia';badgeCol='#0369a1'
      rule='Ra Nội Bài bay thẳng tới ô bất kỳ · Mở khóa thưởng lĩnh lương qua Xuất phát'
    }else if(tile===42){
      badge='Cụ Rùa độ +3tr';badgeCol='#ca8a04'
      rule='Ghé Tháp Rùa xin vía, Cụ Rùa ban ngay +3tr lộc trời cho từ ngân hàng'
    }else if(tile===54){
      badge='Vùng an toàn';badgeCol='#b45309'
      rule='Vào Lăng Bác nghiêm trang, đố ai dám cướp hay quăng thẻ phá tới lượt sau'
    }else if(tile===62||PhoGame.draws.includes(tile)){
      badge='Bốc thẻ';badgeCol='#7e22ce'
      rule=drawLore[tile]?.rule||'Rút ngẫu nhiên 1 thẻ phá đám (giữ tối đa 2 thẻ trên tay)'
    }else if(tile===PhoGame.jailTile){
      badge='Chốt CSGT · Hỏa Lò';badgeCol='#b91c1c'
      rule='Dừng đây bị áp giải vào Hỏa Lò (Khiên đỡ được) · Ra tù: nộp 2tr hoặc tung 5–6 · CSGT trực chốt nhận +2tr!'
    }else if(PhoGame.events.includes(tile)){
      badge=eventLore[tile]?.badge||'Sự kiện phố';badgeCol='#d97706'
      rule=eventLore[tile]?.rule||'Kích hoạt sự kiện phố Việt khi dừng chân'
    }
    const here=[]
    for(let k=0;k<g.count;k++)if(!g.out[k]&&g.pos[k]===tile)here.push(seatName(k))
    const trapped=g.trap.includes(tile)
    return {stop,badge,badgeCol,rule,here,trapped}
  }
  function skillCutin(kind,g,before,i,victim,tile,gain){
    if(kind==='shield')return ['shieldBlock','KHIÊN ĐỠ ĐÒN!',seatName(victim)+' bật Khiên chặn đòn của '+seatName(i)+'!',i,victim,{state:g}]
    if(kind==='reverse')return ['reverse','BỐC ĐẦU! +'+$(gain).toUpperCase(),seatName(i)+' đi lùi miễn thuê · nhận +'+$(gain),i,-1,{state:g,silent:true}]
    if(kind==='donate'){
      const drained=before.bank.findIndex((v,k)=>k!==i&&g.bank[k]<v)
      return ['donate','XIN DONATE! +'+$(gain).toUpperCase(),
        drained>=0?seatName(i)+' nhận +2tr · lấy 1tr từ '+seatName(drained):seatName(i)+' livestream nhận +2tr từ fan!',
        i,drained,{state:g,amount:drained>=0?U:2*U,silent:true}]
    }
    if(kind==='rob')return ['rob','CƯỚP NÓNG! +'+$(gain).toUpperCase(),seatName(i)+' cướp '+$(gain)+' của '+seatName(victim),i,victim,{state:g,amount:gain,silent:true}]
    if(kind==='deal'){
      const lv=Number(g.house[tile])
      return ['deal',lv?'CHỐT DEAL! NÂNG NHÀ':'CHỐT DEAL! +1 ĐẤT',
        lv?seatName(i)+' nâng miễn phí nhà cấp '+lv+' tại Ô '+(tile+1):seatName(i)+' chốt miễn phí Ô '+(tile+1)+' '+stops[tile].name,i,-1,{state:g,silent:true}]
    }
    if(kind==='scare')return ['scare','ĐỨNG LẠI! LÙI 3 Ô!',seatName(i)+' hù '+seatName(victim)+' giật lùi 3 ô'+(gain>0?' · thu +'+$(gain):''),i,victim,{state:g,amount:gain,silent:true}]
    if(kind==='cap5')return ['cap5','ĐỊNH MỨC 5 CỦ! +2TR',seatName(i)+' nhận +2tr · lần trả thuê nhà tới khóa trần tối đa 1tr',i,-1,{state:g,amount:2*U,silent:true}]
    if(kind==='hustle'){
      const sub=victim!=null?seatName(i)+' nhận +1tr, thu 1tr từ '+seatName(victim)+' · giảm 2tr xây / 1tr mua đất':seatName(i)+' nhận +1tr · giảm 2tr xây/nâng nhà hoặc 1tr mua đất lượt này'
      return ['hustle','CÓ LÀM MỚI CÓ ĂN!',sub,i,victim??-1,{state:g,amount:Math.max(U,gain),silent:true}]
    }
    if(kind==='feast'){
      const sub=victim!=null?seatName(i)+' bày Mâm Siêu To tại Ô '+(victim+1)+' (+1tr) · đi ngang nộp tiền!':seatName(i)+' quay clip siêu to tại nhà · nhận +2tr!'
      return ['feast','MÂM SIÊU TO KHỔNG LỒ!',sub,i,-1,{state:g,amount:gain,silent:true}]
    }
    if(kind==='police'){
      const sub=seatName(i)+' thổi nồng độ tống '+seatName(victim)+' vào Nhà tù Hỏa Lò'+(gain>0?' · phạt nóng +'+$(gain):'')+'!'
      return ['police','THỔI NỒNG ĐỘ! VÀO HỎA LÒ!',sub,i,victim,{state:g,amount:gain,silent:true}]
    }
    if(kind==='cuff')return ['cuff','CÒNG SỐ 8! VÀO HỎA LÒ!',seatName(i)+' áp giải '+seatName(victim)+' thẳng vào Nhà tù Hỏa Lò!',i,victim,{state:g}]
    if(kind==='bomb'){
      const owner=before.owner[tile],left=Number(g.house[tile])
      return ['bomb',left?'HẠ CẤP NHÀ!':'NỔ TUNG NHÀ!',
        seatName(i)+' đánh bom '+(left?'hạ nhà cấp 2 xuống cấp 1 của ':'sập nhà ')+seatName(owner)+' tại Ô '+(tile+1),i,owner,{state:g,silent:true}]
    }
    if(kind==='chicken')return ['chicken','DÍNH HÓA GÀ!',seatName(victim)+' bị ép đi 1 viên & khóa chiêu lượt tới',i,victim,{state:g}]
    if(kind==='magnet')return ['magnet','NAM CHÂM KÉO!',seatName(i)+' hút '+seatName(victim)+' về đất mình · thu 1tr',i,victim,{state:g,amount:U}]
    if(kind==='swap')return ['swap','ĐỔI CHỖ THẦN TỐC!',seatName(i)+' và '+seatName(victim)+' hoán đổi vị trí!',i,victim,{state:g}]
    return null
  }
  function landCutin(g,m,actor,done){
    if(m.jailedTurn){
      const copSub=m.cop>=0?' · '+seatName(m.cop)+' nhận +1tr công tác phí':''
      return ['escapeFail','VƯỢT NGỤC TRƯỢT! (RA '+m.a+')',seatName(actor)+' ở lại Hỏa Lò hết lượt này'+copSub,actor,m.cop>=0?m.cop:-1,{state:g}]
    }
    if(m.escaped)return ['escapeOk','VƯỢT NGỤC THÀNH CÔNG! (+'+m.steps+' Ô)',seatName(actor)+' tung ra '+m.a+', thoát Hỏa Lò đến Ô '+(m.end+1)+' '+stops[m.end].name+'!',actor,-1,{state:g}]
    if(m.policeDuty)return ['policeDuty','CSGT TRỰC CHỐT! +2TR',seatName(actor)+' người trong ngành ghé Chốt CSGT, lĩnh ngay +2tr!',actor,-1,{state:g,amount:2*U}]
    if(m.jailed)return ['jail','CHỐT CSGT! VÀO HỎA LÒ!',seatName(actor)+' dừng ngay Chốt CSGT, bị áp giải thẳng vào Nhà tù Hỏa Lò!',actor,-1,{state:g}]
    if(m.stopped)return ['bananaHit','TRƯỢT VỎ CHUỐI!',seatName(actor)+' dính bẫy, dừng gấp tại Ô '+(m.end+1)+' '+stops[m.end].name,actor,-1,{state:g}]
    if(g.notice?.kind==='shield'){
      const def=g.notice.k
      return ['shieldBlock','KHIÊN ĐỠ ĐÒN!',
        def===actor?(m.end===PhoGame.jailTile?seatName(actor)+' bật Khiên né Chốt CSGT!':seatName(actor)+' bật Khiên né gọn bẫy!'):seatName(def)+' bật Khiên chặn pha cướp của '+seatName(actor)+'!',
        actor,def===actor?-1:def,{state:g}]
    }
    if(m.feast)return ['feast','DÍNH MÂM SIÊU TO! -'+$(m.feast.paid).toUpperCase(),seatName(actor)+' đi ngang mâm của '+seatName(m.feast.owner)+', nộp '+$(m.feast.paid)+'!',m.feast.owner,actor,{state:g,amount:m.feast.paid}]
    if(m.stolen>0&&m.victim>=0&&!done?._robFx)return ['redSteal',(m.stolen>=2*U?'TÔNG THẲNG! +':'LƯỚT CƯỚP! +')+$(m.stolen).toUpperCase(),seatName(actor)+' cướp '+$(m.stolen)+' của '+seatName(m.victim),actor,m.victim,{state:g,amount:m.stolen}]
    if(m.rent>=2*U){
      const owner=g.owner[m.end]
      const extra=(m.gold?' · Khu Vàng +1tr':'')+(m.combo?' · Độc quyền +'+(PhoRules.variantOf(g)==='combo'?'2tr':'1tr'):'')
      return ['bigRent','THU TÔ NHÀ! -'+$(m.rent).toUpperCase(),seatName(actor)+' trả '+$(m.rent)+' cho '+seatName(owner)+' tại Ô '+(m.end+1)+extra,owner,actor,{state:g,amount:m.rent}]
    }
    if(m.end===42)return ['luck','CỤ RÙA ĐỘ! +3TR',seatName(actor)+' ghé Tháp Rùa xin vía, Cụ Rùa ban ngay +3tr!',actor,-1,{state:g}]
    if(m.end===30)return ['loss','ĐỘNG BÀN TƠ! -2TR',seatName(actor)+' lạc vào động bàn tơ Trần Duy Hưng, ví bay 2tr!',actor,-1,{state:g}]
    if(m.ev){
      const out=eventOutcome(m,actor)
      if(out)return [out.kind,out.title,out.sub,actor,out.victim??-1,{state:g,icon:stops[m.end].icon,amount:Math.max(0,m.event||0)}]
    }
    if(m.end===54)return ['immuneGain','VÙNG BẤT KHẢ XÂM PHẠM!',seatName(actor)+' vào Lăng Bác nghiêm trang chào cờ, miễn bị phá 1 vòng!',actor,-1,{state:g}]
    if(m.lap>0&&!m.drew)return ['lap','VỀ QUÊ LĨNH LƯƠNG! +'+$(m.lap).toUpperCase(),seatName(actor)+' lượn trọn 1 vòng phố Việt, lĩnh ngay +'+$(m.lap)+'!',actor,-1,{state:g}]
    return null
  }
  return {cardShort,cutTheme,cardMeta,eventLore,drawLore,modeTheme,variantMeta,variantLabel,seatName,liquidationInfo,rollSummary,tileInfo,skillCutin,landCutin}
})()

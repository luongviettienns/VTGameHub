// Shared dice and property game. Positions are zero based, printed square numbers start at 1.
const PhoRules = (() => {
  const {stops}=typeof module==='undefined' ? PhoViet : require('./board.js')
  const special=new Set([1,7,8,10,14,16,17,20,22,25,27,31,33,37,40,43,45,47,49,54,55,58,63,64])
  const plots=stops.map((_,i)=>!special.has(i+1))
  const modes=['R','B','Y']
  const unit=1000,step=500
  function money(n){
    const neg=n<0,a=Math.abs(Math.round(n||0))
    if(!a)return '0đ'
    const txt=a>=unit?String(+(a/unit).toFixed(2)).replace('.',',')+'tr':a+'k'
    return neg?'−'+txt:txt
  }
  const moneySigned=n=>n>0?'+'+money(n):money(n)
  const roundRange=[12,60],roundPresets=[20,36,48,56],defaultRounds=36
  const validRounds=n=>Number.isInteger(n)&&n>=roundRange[0]&&n<=roundRange[1]
  const rounds=g=>typeof g==='object'&&g&&validRounds(g.rounds)?g.rounds:defaultRounds
  const variants=['classic','gold','fast','combo'],variantPresets=[...variants,'random'],defaultVariant='classic'
  const validVariant=(v,allowRandom=false)=>(allowRandom?variantPresets:variants).includes(v)
  const variantOf=g=>typeof g==='object'&&g&&validVariant(g.variant)?g.variant:defaultVariant
  function create(count,first=0,totalRounds=defaultRounds,variant=defaultVariant,hotDistrict=-1){
    if(![2,3,4].includes(count)||!Number.isInteger(first)||first<0||first>=count)throw Error('Invalid seats')
    if(!validRounds(totalRounds))throw Error('Invalid rounds')
    const v=validVariant(variant)?variant:defaultVariant
    const hot=v==='gold'&&Number.isInteger(hotDistrict)&&hotDistrict>=0&&hotDistrict<8?hotDistrict:-1
    return {count,first,rounds:totalRounds,variant:v,hot,turn:0,current:first,phase:'choose',last:null,built:false,
      pos:Array(count).fill(0),bank:Array(count).fill(10*unit),
      owner:Array(stops.length).fill(-1),house:Array(stops.length).fill(0)}
  }

  // Find the first eligible target ahead and the shortest distance in either direction.
  function around(pos,bank,i){
    let victim=-1,nearest=10,distance=stops.length
    for(let k=0;k<pos.length;k++)if(k!==i){
      const gap=(pos[k]-pos[i]+stops.length)%stops.length
      distance=Math.min(distance,gap,stops.length-gap)
      if(bank[k]>0&&gap>0&&gap<nearest){nearest=gap;victim=k}
    }
    return {victim,nearest,distance}
  }

  function resolve(count,mode,a,b,start,near,bank){
    const duel=count===2
    const steps=mode==='R'?a+3:mode==='B'?b+3:a+b+4
    const end=(start+steps)%stops.length
    const victim=mode==='R' && near.nearest<=steps ? near.victim : -1
    const stolen=victim<0?0:Math.min(bank[victim],(!duel&&near.nearest===steps?2:1)*unit)
    let bonus=0
    if(mode==='R' && victim<0 && (duel?near.distance>=10&&a>=4:a>=4))bonus=unit
    if(mode==='Y' && (a===b||steps>=15))bonus=5*step
    const lap=end<start?(count===4?2:3)*unit:0
    const price=(mode==='B'?1:2)*unit
    const landRent=(mode==='B'?0:1)*unit
    const houseRent=(mode==='B'?(duel?2:1):3)*unit
    const villaRent=(mode==='B'?(duel?4:3):5)*unit
    return {mode,a,b,steps,end,victim,stolen,bonus,lap,price,landRent,houseRent,villaRent}
  }

  function preview(start,mode,random=Math.random){
    const a=1+Math.floor(random()*6),b=1+Math.floor(random()*6)
    const steps=mode==='R'?a+3:mode==='B'?b+3:a+b+4
    return {mode,a,b,steps,end:(start+steps)%stops.length}
  }
  function roll(g,mode,random=Math.random){
    if(g.phase!=='choose'||!modes.includes(mode))return null
    g.phase='moving'
    const i=g.current
    const a=1+Math.floor(random()*6),b=1+Math.floor(random()*6)
    g.last=resolve(g.count,mode,a,b,g.pos[i],around(g.pos,g.bank,i),g.bank)
    return g.last
  }
  function pay(g,i,fee){
    // Sell buildings (tier 2 -> tier 1) before lots, in board order. No debt or negative balances.
    for(const tier of [2,1,0]){
      for(let k=0;k<stops.length&&g.bank[i]<fee;k++){
        if(g.owner[k]!==i || (tier&&Number(g.house[k])!==tier))continue
        if(tier)g.house[k]=tier-1
        else g.owner[k]=-1
        g.bank[i]+=2*unit
      }
    }
    const paid=Math.min(g.bank[i],fee)
    g.bank[i]-=paid
    return paid
  }
  const districtOf=x=>Math.floor(x/8)
  function districtCount(g,owner,tile){
    if(owner<0)return 0
    const start=districtOf(tile)*8
    let n=0
    for(let k=start;k<start+8;k++)if(g.owner[k]===owner)n++
    return n
  }
  const hasCombo=(g,tile)=>g.owner[tile]>=0&&districtCount(g,g.owner[tile],tile)>=3
  function chargeRent(g,i,tile,move){
    const other=g.owner[tile]
    if(other<0||other===i)return 0
    const level=Number(g.house[tile]),v=variantOf(g)
    let fee=level===2?move.villaRent:level?move.houseRent:move.landRent
    if(fee>0&&v==='gold'&&districtOf(tile)===g.hot){fee+=unit;move.gold=true}
    if(fee>0&&hasCombo(g,tile)){fee+=(v==='combo'?2:1)*unit;move.combo=true}
    if(g.cap?.[i]&&fee>unit){g.cap[i]=false;fee=unit;move.capped=true}
    move.rent=pay(g,i,fee)
    g.bank[other]+=move.rent
    return move.rent
  }
  function arrive(g){
    if(g.phase!=='moving')return false
    const i=g.current,move=g.last,x=move.end
    g.pos[i]=x
    if(move.stolen)g.bank[move.victim]-=move.stolen
    g.bank[i]+=move.stolen+move.bonus+move.lap
    if(x===30)g.bank[i]=Math.max(0,g.bank[i]-2*unit)
    if(x===42)g.bank[i]+=3*unit
    chargeRent(g,i,x,move)
    g.phase='manage'
    return true
  }
  const buyPrice=g=>Math.max(0,(g.last?.price??2*unit)-(g.discount?.[g.current]?unit:0))
  const buildCost=(g,x)=>Math.max(0,(Number(g.house[x])?3:2)*unit-(g.discount?.[g.current]?2*unit:0))
  function canBuy(g){
    const i=g.current,x=g.pos[i]
    return g.phase==='manage'&&plots[x]&&g.owner[x]===-1&&g.bank[i]>=buyPrice(g)
  }
  function buy(g){
    if(!canBuy(g))return false
    const i=g.current,cost=buyPrice(g)
    g.owner[g.pos[i]]=i
    g.bank[i]-=cost
    if(g.discount?.[i])g.discount[i]=false
    return true
  }
  function canBuild(g,x){
    const level=Number(g.house[x])
    return Number.isInteger(x)&&x!==g.deal&&g.phase==='manage'&&!g.built&&!g.jail?.[g.current]&&!g.last?.jailedTurn&&g.owner[x]===g.current&&level<2&&g.bank[g.current]>=buildCost(g,x)
  }
  function build(g,x){
    if(!canBuild(g,x))return false
    const i=g.current,level=Number(g.house[x]),cost=buildCost(g,x)
    g.house[x]=level+1;g.built=true
    g.bank[i]-=cost
    if(g.discount?.[i])g.discount[i]=false
    return true
  }
  function finish(g){
    if(g.phase!=='manage')return false
    g.turn++
    if(g.turn===rounds(g)*g.count)g.phase='over'
    else {
      g.current=(g.first+Math.floor(g.turn/g.count)+g.turn%g.count)%g.count
      g.phase='choose'
      g.last=null
      g.built=false
    }
    return true
  }
  function ranking(g){
    const list=g.bank.map((cash,i)=>({i,cash,land:0,houses:0,total:cash}))
    g.owner.forEach((i,t)=>{
      if(i<0)return
      const level=Number(g.house[t])
      list[i].land++
      list[i].houses+=level
      list[i].total+=(2+2*level)*unit
    })
    const compare=(a,b)=>b.total-a.total||b.land-a.land||b.houses-a.houses
    list.sort((a,b)=>Number(!!g.out?.[a.i])-Number(!!g.out?.[b.i])||compare(a,b))
    for(const row of list)row.winner=!g.out?.[row.i]&&compare(row,list[0])===0
    return list
  }
  return {plots,modes,unit,step,money,moneySigned,rounds,roundPresets,roundRange,defaultRounds,validRounds,variants,variantPresets,defaultVariant,validVariant,variantOf,districtOf,districtCount,hasCombo,chargeRent,buyPrice,buildCost,create,preview,around,resolve,roll,pay,arrive,canBuy,buy,canBuild,build,finish,ranking}
})()
if(typeof module!=='undefined')module.exports=PhoRules

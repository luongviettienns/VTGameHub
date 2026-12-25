// Authoritative game. All positions are zero-based. Clients submit intentions only.
const PhoGame=(()=>{
  const R=typeof module==='undefined'?PhoRules:require('./rules.js')
  const H=typeof module==='undefined'?PhoHoa:require('./hoa.js')
  const U=R.unit,S=R.step
  const cards=['bomb','chicken','banana','swap','magnet','cuff','shield']
  const draws=[6,15,21,46],events=[9,16,24,36,44,57,63],hoaTiles=[13,26,39,53],jailTile=48
  const isPolice=(g,i)=>g.hero[i]===8
  const policeOf=(g,skip)=>seats(g).find(k=>k!==skip&&isPolice(g,k))??-1
  const bailCost=(g,i)=>isPolice(g,i)?0:2*U
  const round=g=>1+Math.floor(g.turn/g.count)
  const distance=(x,y)=>Math.min((x-y+64)%64,(y-x+64)%64)
  const seats=g=>g.bank.map((_,i)=>i).filter(i=>!g.out[i])
  const shield=(g,i)=>g.guard[i]||g.hand[i].includes('shield')
  const immune=(g,i)=>g.safe[i]||g.hits[i]>=2
  function draw(g,i,rng){
    if(g.hand[i].length>=2)return false
    const pool=shield(g,i)?cards.slice(0,-1):cards
    g.hand[i].push(pool[Math.floor(rng()*pool.length)])
    return true
  }
  function start(n,now=Date.now(),first=Math.floor(Math.random()*n),rng=Math.random,totalRounds=R.defaultRounds){
    const arr=v=>Array(n).fill(v)
    const g={...R.create(n,first,totalRounds),phase:'pick',rev:0,until:now+25000,
      hero:arr(-1),out:arr(false),hand:Array.from({length:n},()=>[]),guard:arr(false),
      uses:arr(0),usedAt:arr(-1),robbed:arr(-1),trap:arr(-1),feast:arr(-1),hits:arr(0),jail:arr(0),
      safe:arr(false),plain:arr(false),cap:arr(false),discount:arr(false),lapReady:arr(false),spent:false,reverse:false,deal:-1,
      history:[],stats:arr(0).map(()=>({steps:0,fees:0,cards:0,profit:0})),
      took:-1,notice:null,hoa:null,rps:null,lastHoa:-2}
    for(let i=0;i<n;i++){
      draw(g,i,rng)
      if(n===2)draw(g,i,rng)
    }
    return g
  }
  const assetsOf=(g,k)=>{
    let total=0
    for(let t=0;t<g.owner.length;t++)if(g.owner[t]===k)total+=1+Number(g.house[t])
    return total
  }
  function targets(g,kind){
    const i=g.current,x=g.pos[i]
    const rivals=seats(g).filter(k=>k!==i&&!immune(g,k))
    const freeRivals=rivals.filter(k=>!g.jail[k])
    const tiles=g.owner.map((_,t)=>t)
    switch(kind){
      case 'deal':{
        const free=tiles.filter(t=>R.plots[t]&&g.owner[t]===-1&&(t-x+64)%64>=1&&(t-x+64)%64<=9)
        return free.length?free:tiles.filter(t=>g.owner[t]===i&&Number(g.house[t])<2)
      }
      case 'rob':return freeRivals.filter(k=>g.bank[k]>0&&distance(x,g.pos[k])<=12&&(g.count===2||g.robbed[i]!==k))
      case 'scare':return freeRivals.filter(k=>distance(x,g.pos[k])<=12&&(g.count===2||g.robbed[i]!==k))
      case 'police':return freeRivals.filter(k=>distance(x,g.pos[k])<=12&&(g.count===2||g.robbed[i]!==k))
      case 'hustle':{
        const collect=g.count>2?g.uses[i]%2===0:g.uses[i]===0
        if(!collect)return []
        const mine=assetsOf(g,i)
        return rivals.filter(k=>g.bank[k]>0&&assetsOf(g,k)<mine)
      }
      case 'feast':return tiles.filter(t=>g.owner[t]===i)
      case 'bomb':return tiles.filter(t=>g.house[t]&&rivals.includes(g.owner[t]))
      case 'banana':return g.trap[i]>=0?[]:tiles.filter(t=>!g.trap.includes(t)&&seats(g).every(k=>g.jail[k]>0||distance(t,g.pos[k])>=2))
      case 'chicken':return freeRivals.filter(k=>!g.plain[k])
      case 'magnet':return freeRivals.filter(k=>nearestLot(g,k)!==-1)
      case 'swap':return freeRivals.filter(k=>g.pos[k]!==x)
      case 'cuff':return freeRivals
      case 'fly':return tiles.filter(t=>t!==x)
      default:return []
    }
  }
  function nearestLot(g,k){
    let best=-1,d=7
    g.owner.forEach((o,t)=>{
      const dist=distance(t,g.pos[k])
      if(o===g.current&&dist>0&&dist<d){best=t;d=dist}
    })
    return best
  }
  function hit(g,k){
    if(immune(g,k))return false
    if(g.guard[k])g.guard[k]=false
    else if(shield(g,k))g.hand[k].splice(g.hand[k].indexOf('shield'),1)
    else {g.hits[k]++;return true}
    const notice={kind:'shield',k}
    if(g.notice?.kind==='bomb')notice.tile=g.notice.target
    g.notice=notice
    return false
  }
  const powers=['reverse','donate','rob','deal','scare','cap5','hustle','feast','police']
  function unlocked(g,i){
    return round(g)>=2&&(g.usedAt[i]<0||round(g)-g.usedAt[i]>=6)
  }
  function use(g,a){
    const i=g.current,t=a.target,skill=a.op==='skill'
    const kind=skill?powers[g.hero[i]]:a.card
    if(g.spent||g.plain[i]||g.jail[i]>0||(skill?!unlocked(g,i):!g.hand[i].includes(kind)||kind==='shield'))return false
    const list=targets(g,kind)
    const selfOk=['reverse','donate','cap5'].includes(kind)||((kind==='hustle'||kind==='feast')&&!list.length)
    if(!selfOk&&!list.includes(t))return false
    if(skill){g.uses[i]++;g.usedAt[i]=round(g)}
    else g.hand[i].splice(g.hand[i].indexOf(kind),1)
    g.spent=true
    g.notice={kind,k:i}
    if(!selfOk)g.notice.target=t
    if(kind==='reverse'){g.reverse=true;g.bank[i]+=(g.uses[i]%2?3:2)*U}
    if(kind==='deal'){
      if(g.owner[t]===-1)g.owner[g.deal=t]=i
      else g.house[g.deal=t]=Number(g.house[t])+1
    }
    if(kind==='donate'){
      const rich=seats(g).filter(k=>k!==i&&g.bank[k]>0).sort((a,b)=>g.bank[b]-g.bank[a])
      if(rich.length&&(g.count>2?g.uses[i]%2===1:g.uses[i]===1)&&hit(g,rich[0]))g.bank[rich[0]]-=Math.min(U,g.bank[rich[0]])
      g.bank[i]+=2*U
    }
    if(kind==='rob'){
      if(hit(g,t)){
        g.robbed[i]=t
        const amount=Math.min((g.count===2?2:3)*U,g.bank[t])
        g.bank[t]-=amount;g.bank[i]+=amount;g.took=t
      }
    }
    if(kind==='scare'){
      if(g.count===2)g.bank[i]+=U
      if(hit(g,t)){
        g.robbed[i]=t
        g.pos[t]=(g.pos[t]-3+64)%64
        const amount=Math.min((g.count===2?1:2)*U,g.bank[t])
        g.bank[t]-=amount;g.bank[i]+=amount+(g.count>2?U:0);g.took=t
      }
    }
    if(kind==='cap5'){g.bank[i]+=2*U;g.cap[i]=true}
    if(kind==='hustle'){
      g.discount[i]=true
      if(!selfOk){
        if(hit(g,t)){const amount=Math.min(U,g.bank[t]);g.bank[t]-=amount;g.bank[i]+=amount}
      }else if(!g.owner.some((o,x)=>o===i&&Number(g.house[x])<2)){
        g.bank[i]+=U
      }
    }
    if(kind==='feast'){
      if(!selfOk){g.feast[i]=t;g.bank[i]+=U}
      else g.bank[i]+=2*U
    }
    if(kind==='police'&&hit(g,t)){
      g.robbed[i]=t
      g.pos[t]=jailTile;g.jail[t]=1
      const fine=(g.count>2?g.uses[i]%2===1:g.uses[i]===1)?Math.min(U,g.bank[t]):0
      g.bank[t]-=fine;g.bank[i]+=fine;g.took=t
    }
    if(kind==='bomb'&&hit(g,g.owner[t]))g.house[t]=Math.max(0,Number(g.house[t])-1)
    if(kind==='banana')g.trap[i]=t
    if(kind==='chicken'&&hit(g,t))g.plain[t]=true
    if(kind==='swap'&&hit(g,t))[g.pos[i],g.pos[t]]=[g.pos[t],g.pos[i]]
    if(kind==='cuff'&&hit(g,t)){g.pos[t]=jailTile;g.jail[t]=1}
    if(kind==='magnet'&&hit(g,t)){
      g.pos[t]=nearestLot(g,t)
      g.bank[i]+=R.pay(g,t,U)
    }
    return true
  }

  function resolveEvent(g,m,i,rng){
    const end=m.end,onCd=g.usedAt[i]>=0&&g.usedAt[i]+5>round(g)
    if(end===9){
      const good=rng()>=.5
      m.event=good?3*S:-3*S;m.ev={id:good?'samsonGood':'samsonBad'}
    }else if(end===16){
      const good=rng()>=.5
      m.event=good?U:-S;m.ev={id:good?'gaGood':'gaBad'}
    }else if(end===24){
      const good=rng()>=.5
      m.event=good?S:-S;m.ev={id:good?'busGood':'busBad'}
    }else if(end===36){
      const r=rng()
      if(r<.30){m.event=0;m.ev={id:'lotto0'}}
      else if(r<.70){m.event=S;m.ev={id:'lotto1'}}
      else if(r<.90){m.event=3*S;m.ev={id:'lotto2'}}
      else {m.event=5*S;m.ev={id:'lotto3'}}
    }else if(end===44){
      if(rng()<.5){
        const rich=seats(g).filter(k=>k!==i&&!g.safe[k]&&g.bank[k]>=S&&g.bank[k]>g.bank[i]).sort((a,b)=>g.bank[b]-g.bank[a]||a-b)[0]
        if(rich!==undefined){
          g.bank[rich]-=S
          m.event=U;m.ev={id:'postAid',from:rich,take:S}
        }else{
          m.event=S;m.ev={id:'postStamp'}
        }
      }else if(onCd&&g.bank[i]>=S){
        g.usedAt[i]--
        m.event=-S;m.ev={id:'postCod',cd:1}
      }else{
        m.event=0;m.ev={id:'postCodFree'}
      }
    }else if(end===57){
      if(rng()<.5){
        const canDiscount=!g.discount[i]&&g.owner.some((o,x)=>o===i&&x!==g.deal&&Number(g.house[x])<2)
        if(canDiscount){g.discount[i]=true;m.event=S;m.ev={id:'hmLantern'}}
        else {m.event=U;m.ev={id:'hmLanternCash'}}
      }else if(onCd){
        g.usedAt[i]--
        m.event=S;m.ev={id:'hmMask',cd:1}
      }else{
        m.event=U;m.ev={id:'hmMaskCash'}
      }
    }else if(end===63){
      const boost=g.bank[i]<=4*U
      m.event=boost?3*S:S;m.ev={id:boost?'piggyBoost':'piggy'}
    }
    if(m.event)g.bank[i]=Math.max(0,g.bank[i]+m.event)
  }

  function stepWalk(g,m,i,x,dir,now,rng,near=null,cash=null){
    g.notice=null
    for(let j=1;j<=m.steps;j++){
      m.end=(64+x+dir*j)%64
      for(let o=0;o<g.count;o++){
        if(o!==i&&g.feast[o]===m.end){
          g.feast[o]=-1
          if(hit(g,i)){
            const landingHouse=j===m.steps&&g.owner[m.end]===o&&Number(g.house[m.end])>0
            const fee=(landingHouse?1:g.count===2?1:2)*U
            const paid=R.pay(g,i,fee)
            g.bank[o]+=paid+(g.count===2?U:0)
            m.feast={owner:o,tile:m.end,paid}
          }
        }
      }
      const owner=g.trap.indexOf(m.end)
      if(owner!==-1&&owner!==i){
        g.trap[owner]=-1
        if(hit(g,i)){m.steps=j;m.stopped=true;m.bonus=0}
      }
      if(dir===1&&m.end===32)g.lapReady[i]=true
      if(dir===1&&m.end===0&&g.lapReady[i]){
        m.lap=(g.count===4?2:3)*U;g.lapReady[i]=false
      }
    }
    if(m.victim!==-1&&near&&cash){
      if(near.nearest>m.steps||!hit(g,m.victim)){m.victim=-1;m.stolen=0}
      else if(g.count>2&&near.nearest===m.steps)m.stolen=Math.min(2*U,cash[m.victim])
    }
    if(g.reverse)m.landRent=m.houseRent=m.villaRent=0
    g.phase='moving'
    R.arrive(g)
    const end=m.end
    if(end===62||draws.includes(end))m.drew=draw(g,i,rng)
    if(events.includes(end))resolveEvent(g,m,i,rng)
    if(end===jailTile){
      if(isPolice(g,i)){g.bank[i]+=2*U;m.policeDuty=2*U}
      else if(hit(g,i)){g.jail[i]=1;m.jailed=true}
    }
    if(end===7&&!shield(g,i))g.guard[i]=true
    if(end===54)g.safe[i]=true
    if(end===19&&targets(g,'swap').length)g.phase='swap'
    if(end===32)g.phase='fly'
    g.until=now+12000
    if(hoaTiles.includes(end)&&round(g)>g.lastHoa+1){
      g.lastHoa=round(g);H.open(g,now,rng)
    }else if(g.phase==='manage'&&!g.jail[i]&&(end!==0||g.turn>=g.count)){
      const foes=seats(g).filter(k=>k!==i&&!g.jail[k]&&g.pos[k]===end)
      if(foes.length){
        foes.sort((a,b)=>g.bank[b]-g.bank[a]||a-b)
        Rps.open(g,i,foes[0],end,now)
      }
    }
  }
  function move(g,mode,now,rng){
    const i=g.current,x=g.pos[i],dir=g.reverse?-1:1
    if(g.jail[i]>0)return false
    if(g.plain[i]?mode!=='P':!R.modes.includes(mode))return false
    const {a,b}=R.preview(x,mode,rng)
    const pos=g.pos.map(p=>dir===1?p:(64-p)%64)
    const cash=g.bank.map((v,k)=>g.out[k]||immune(g,k)||g.jail[k]>0||k===g.took?0:v)
    const near=R.around(pos,cash,i)
    const m=g.last=R.resolve(g.count,mode,a,b,x,near,cash)
    if(mode==='P')m.steps=a
    Object.assign(m,{at:now,dir,start:x,seq:g.turn,lap:0,stopped:false})
    stepWalk(g,m,i,x,dir,now,rng,near,cash)
    return true
  }
  function bail(g,now){
    const i=g.current
    if(g.jail[i]<=0)return false
    const cost=bailCost(g,i)
    if(g.bank[i]<cost)return false
    g.bank[i]-=cost
    const cop=cost>0?policeOf(g,i):-1
    const copGain=cop>=0?U:0
    if(cop>=0)g.bank[cop]+=copGain
    g.jail[i]=0
    g.notice={kind:'bail',k:i,cost,cop,copGain}
    g.until=now+16000
    return true
  }
  function escape(g,now,rng){
    const i=g.current
    if(g.jail[i]<=0)return false
    const a=1+Math.floor(rng()*6),x=g.pos[i]
    if(a>=5){
      g.jail[i]=0
      const m=g.last={mode:'E',a,b:0,steps:a,end:(x+a)%64,victim:-1,stolen:0,bonus:0,lap:0,
        price:2*U,landRent:U,houseRent:3*U,villaRent:5*U,at:now,dir:1,start:x,seq:g.turn,stopped:false,escaped:true}
      stepWalk(g,m,i,x,1,now,rng)
      return true
    }
    const cop=policeOf(g,i)
    if(cop>=0)g.bank[cop]+=U
    g.last={mode:'E',a,b:0,steps:0,start:x,end:x,dir:1,at:now,seq:g.turn,lap:0,stopped:false,escaped:false,jailedTurn:true,cop}
    g.notice=null;g.phase='manage';g.until=now+10000
    return true
  }
  function next(g,now,rng){
    g.discount[g.current]=false
    do {
      g.phase='manage';R.finish(g)
      if(g.phase==='over'){g.phase='end';g.until=0;return}
    }while(g.out[g.current])
    const i=g.current
    g.safe[i]=false;g.hits[i]=0;g.trap[i]=-1;g.feast[i]=-1;g.cap[i]=false;g.discount[i]=false
    g.took=g.deal=-1;g.spent=g.reverse=false;g.notice=null
    if(g.count===2&&round(g)>1&&round(g)%6===0)draw(g,i,rng)
    g.until=now+16000
  }
  function choose(g,id,now){
    if(!Number.isInteger(id)||id<0||id>=powers.length||g.hero.includes(id))return false
    if(!g.out[g.current])g.hero[g.current]=id
    g.current=(g.current+1)%g.count
    if(g.current===g.first)g.phase='choose'
    g.until=now+25000
    return true
  }
  const Rps=(()=>{
    function open(g,a,b,tile,now){
      g.phase='rps'
      g.rps={stage:g.online?'wait':'pick',a,b,tile,picks:[null,null],extra:[0,0],
        matched:0,winner:-1,delta:g.bank.map(()=>0)}
      g.until=g.online?now+1800+190*(g.last?.steps||0):now+10000
    }
    function resume(g,now){
      g.rps=null
      g.phase=seats(g).length>1?'manage':'end'
      g.until=g.phase==='end'?0:now+12000
    }
    function settle(g,now,rng){
      const r=g.rps
      for(let s=0;s<2;s++)if(r.picks[s]===null){r.picks[s]=Math.floor(rng()*3);r.extra[s]=0}
      const [m0,m1]=r.picks
      r.matched=Math.min(r.extra[0],r.extra[1])
      const diff=(m0-m1+3)%3
      if(diff===0){
        r.winner=-1
        g.bank[r.a]+=U;g.bank[r.b]+=U
        r.delta[r.a]=U;r.delta[r.b]=U
      }else{
        const win=diff===1?r.a:r.b,lose=diff===1?r.b:r.a
        r.winner=win
        const stake=U+r.matched
        const paid=Math.min(g.bank[lose],stake)
        const reward=Math.max(U,paid)
        g.bank[lose]-=paid;g.bank[win]+=reward
        r.delta[lose]=paid?-paid:0;r.delta[win]=reward
      }
      r.stage='result';g.until=now+5500
    }
    function act(g,i,a,now,rng){
      const r=g.rps
      if(r.stage==='wait')return false
      if(r.stage==='pick'){
        if(a.op!=='rps'||(i!==r.a&&i!==r.b))return false
        const s=i===r.a?0:1
        if(r.picks[s]!==null||![0,1,2].includes(a.move))return false
        const extra=a.extra??0,maxExtra=Math.min(2*U,Math.max(0,g.bank[i]-U))
        if(!Number.isInteger(extra)||extra<0||extra%U!==0||extra>maxExtra)return false
        r.picks[s]=a.move;r.extra[s]=extra
        if(r.picks.includes(null))return true // keep rev stable for concurrent sealed picks
        settle(g,now,rng)
      }else{
        if(i!==g.current||a.op!=='resume')return false
        resume(g,now)
      }
      g.rev++
      return true
    }
    function tick(g,now,rng){
      const r=g.rps
      if(now<g.until)return
      if(r.stage==='wait'){r.stage='pick';g.until=now+10000}
      else if(r.stage==='pick')settle(g,now,rng)
      else resume(g,now)
      g.rev++
    }
    function view(g,i){
      const r=g.rps
      if(r.stage==='wait')return {stage:'wait',a:r.a,b:r.b,tile:r.tile}
      if(r.stage==='pick'){
        const s=i===r.a?0:i===r.b?1:-1
        return {stage:'pick',a:r.a,b:r.b,tile:r.tile,submitted:s>=0?r.picks[s]!==null:false}
      }
      return {stage:'result',a:r.a,b:r.b,tile:r.tile,picks:r.picks.slice(),
        extra:r.extra.slice(),matched:r.matched,winner:r.winner,delta:r.delta.slice()}
    }
    return {open,resume,act,tick,view}
  })()
  // Whitelist public fields only. Neither sealed offers nor private folds enter this log.
  function record(g,i,kind,before,tile=null,assets=[],card=null){
    g.history??=[]
    g.stats??=g.bank.map(()=>({steps:0,fees:0,cards:0,profit:0}))
    const delta=kind==='hoa'?g.hoa.delta.slice():kind==='rps'?g.rps.delta.slice():g.bank.map((v,k)=>v-before[k])
    if(kind==='hoa')delta.forEach((v,k)=>g.stats[k].profit+=v)
    if(kind==='roll'||kind==='escape')g.stats[i].steps+=g.last.steps
    if(['roll','fly','escape'].includes(kind)&&g.last.rent)g.stats[g.owner[tile]].fees+=g.last.rent
    if(kind==='card')g.stats[i].cards++
    const detail=kind==='roll'?g.last.mode:kind==='escape'?'E':kind==='bail'?'bail':kind==='card'?card:kind==='skill'?powers[g.hero[i]]:null
    const entry={turn:g.turn,i,kind,detail,tile,delta,assets}
    if(['skill','card','roll','swap','escape'].includes(kind)&&g.notice?.kind==='shield')entry.blockedBy=g.notice.k
    g.history.push(entry)
    if(g.history.length>32)g.history.shift()
  }
  function act(g,i,a,now=Date.now(),rng=Math.random){
    const stage=g.hoa?.stage,rpsStage=g.rps?.stage,before=g.bank.slice()
    const lots=!stage&&!rpsStage&&['roll','fly','card','skill','buy','build','escape'].includes(a?.op)?{owner:g.owner.slice(),house:g.house.slice()}:null
    if(!apply(g,i,a,now,rng))return false
    if(stage){
      if(stage!=='result'&&g.hoa?.stage==='result')record(g,g.current,'hoa',before)
    }else if(rpsStage){
      if(rpsStage!=='result'&&g.rps?.stage==='result')record(g,g.current,'rps',before,g.rps.tile)
    }else if(!['skip','done','pick'].includes(a.op)){
      const tile=a.op==='build'?a.target:['roll','fly','buy','escape'].includes(a.op)?g.pos[i]:a.op==='bail'?jailTile:null
      const assets=[]
      if(lots)for(let t=0;t<g.owner.length;t++){
        if(lots.house[t]!==g.house[t])assets.push({tile:t,type:'house',added:g.house[t]>lots.house[t]})
        if(lots.owner[t]!==g.owner[t])assets.push({tile:t,type:'land',added:g.owner[t]!==-1})
      }
      record(g,i,a.op,before,tile,assets,a.card)
      if(a.op==='card'&&g.notice?.kind==='magnet'&&g.bank[i]>before[i])g.stats[i].fees+=g.bank[i]-before[i]
    }
    return true
  }
  function apply(g,i,a,now,rng){
    if(!a||!seats(g).includes(i)||g.phase==='end')return false
    if(g.phase==='hoa')return H.act(g,i,a,now,rng)
    if(g.phase==='rps')return Rps.act(g,i,a,now,rng)
    if(i!==g.current)return false
    const t=a.target
    switch(g.phase){
      case 'pick':if(a.op!=='pick'||!choose(g,t,now))return false
        break
      case 'choose':
        if(g.jail[i]>0){
          if(a.op==='bail'){if(!bail(g,now))return false}
          else if(a.op==='escape'){if(!escape(g,now,rng))return false}
          else return false
        }else{
          if(a.op==='roll'){if(!move(g,a.mode,now,rng))return false}
          else if(!['card','skill'].includes(a.op)||!use(g,a))return false
        }
        break
      case 'swap':case 'fly':
        if(a.op!=='skip'){
          if(a.op!==g.phase||!targets(g,g.phase).includes(t))return false
          if(g.phase==='swap'){
            g.notice=null
            if(hit(g,t))[g.pos[i],g.pos[t]]=[g.pos[t],g.pos[i]]
          }else{
            g.pos[i]=t
            const other=g.owner[t]
            if(other>=0&&other!==i){
              const lv=Number(g.house[t])
              let fee=lv===2?g.last.villaRent:lv?g.last.houseRent:g.last.landRent
              if(fee>0&&R.hasCombo(g,t)){fee+=U;g.last.combo=true}
              if(g.cap[i]&&fee>U){g.cap[i]=false;fee=U;g.last.capped=true}
              g.last.rent=R.pay(g,i,fee)
              g.bank[other]+=g.last.rent
            }
          }
        }
        g.phase='manage';g.until=now+12000
        break
      case 'manage':
        if(a.op==='done'){if(g.last?.jailedTurn)g.jail[i]=0;g.plain[i]=false;next(g,now,rng)}
        else if(!(a.op==='buy'?R.buy(g):a.op==='build'&&R.build(g,t)))return false
        break
      default:return false
    }
    g.rev++
    return true
  }
  function tick(g,now=Date.now(),rng=Math.random){
    if(g.phase==='end')return
    if(g.phase==='hoa'){
      const old=g.hoa.stage
      H.tick(g,now,rng)
      if(old!=='result'&&g.hoa?.stage==='result')record(g,g.current,'hoa')
      return
    }
    if(g.phase==='rps'){
      const old=g.rps.stage
      Rps.tick(g,now,rng)
      if(old!=='result'&&g.rps?.stage==='result')record(g,g.current,'rps',null,g.rps.tile)
      return
    }
    if(now<g.until&&!g.out[g.current])return
    if(g.phase==='pick')choose(g,powers.findIndex((_,v)=>!g.hero.includes(v)),now)
    else if(g.phase==='choose'&&!g.out[g.current])return act(g,g.current,g.jail[g.current]>0?{op:'escape'}:{op:'roll',mode:g.plain[g.current]?'P':'Y'},now,rng)
    else if(['swap','fly'].includes(g.phase)&&!g.out[g.current]){g.phase='manage';g.until=now+12000}
    else {if(g.last?.jailedTurn)g.jail[g.current]=0;g.plain[g.current]=false;next(g,now,rng)}
    g.rev++
  }
  function forfeit(g,i,now){
    if(g.phase==='end')return
    g.out[i]=true;g.trap[i]=-1;g.feast[i]=-1;g.cap[i]=false;g.discount[i]=false;g.jail[i]=0
    if(g.phase==='pick')g.hero[i]=-1
    const assets=[]
    g.owner.forEach((owner,tile)=>{
      if(owner!==i)return
      if(g.house[tile])assets.push({tile,type:'house',added:false})
      assets.push({tile,type:'land',added:false})
      g.owner[tile]=-1;g.house[tile]=0
    })
    record(g,i,'leave',g.bank,null,assets)
    if(g.phase==='rps'&&(i===g.rps.a||i===g.rps.b))Rps.resume(g,now)
    if(seats(g).length<2&&g.phase!=='hoa'){g.phase='end';g.until=0}
    else tick(g,now)
    g.rev++
  }
  function view(g,i,now=Date.now()){
    return {...g,elapsed:g.online&&g.last?.at?Math.max(0,now-g.last.at):0,hand:g.hand.map((a,k)=>i===k?a.slice():Array(a.length).fill(null)),
      hoa:g.hoa?H.view(g,i):null,rps:g.rps?Rps.view(g,i):null,ms:Math.max(0,g.until-now)}
  }
  return {start,act,view,tick,forfeit,round,powers,targets,unlocked,immune,draws,events,hoaTiles,jailTile,bailCost}
})()
if(typeof module!=='undefined')module.exports=PhoGame

// Authoritative game. All positions are zero-based. Clients submit intentions only.
const PhoGame=(()=>{
  const R=typeof module==='undefined'?PhoRules:require('./rules.js')
  const H=typeof module==='undefined'?PhoHoa:require('./hoa.js')
  const cards=['bomb','chicken','banana','swap','magnet','shield']
  const draws=[6,15,21,36,44,46,57,63],events=[9,16,24,48],hoaTiles=[13,26,39,53]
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
      uses:arr(0),usedAt:arr(-1),robbed:arr(-1),trap:arr(-1),hits:arr(0),
      safe:arr(false),plain:arr(false),lapReady:arr(false),spent:false,reverse:false,deal:-1,
      history:[],stats:arr(0).map(()=>({steps:0,fees:0,cards:0,profit:0})),
      took:-1,notice:null,hoa:null,lastHoa:-2}
    for(let i=0;i<n;i++){
      draw(g,i,rng)
      if(n===2)draw(g,i,rng)
    }
    return g
  }
  function targets(g,kind){
    const i=g.current,x=g.pos[i]
    const rivals=seats(g).filter(k=>k!==i&&!immune(g,k))
    const tiles=g.owner.map((_,t)=>t)
    switch(kind){
      case 'deal':return tiles.filter(t=>R.plots[t]&&g.owner[t]===-1&&(t-x+64)%64>=1&&(t-x+64)%64<=6)
      case 'rob':return rivals.filter(k=>g.bank[k]>0&&distance(x,g.pos[k])<=10&&(g.count===2||g.robbed[i]!==k))
      case 'bomb':return tiles.filter(t=>g.house[t]&&rivals.includes(g.owner[t]))
      case 'banana':return g.trap[i]>=0?[]:tiles.filter(t=>!g.trap.includes(t)&&seats(g).every(k=>distance(t,g.pos[k])>=2))
      case 'chicken':return rivals.filter(k=>!g.plain[k])
      case 'magnet':return rivals.filter(k=>nearestLot(g,k)!==-1)
      case 'swap':return rivals.filter(k=>g.pos[k]!==x)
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
  const powers=['reverse','donate','rob','deal']
  function unlocked(g,i){
    return g.uses[i]<(round(g)>=7?2:round(g)>=2?1:0)&&round(g)-g.usedAt[i]>1
  }
  function use(g,a){
    const i=g.current,t=a.target,skill=a.op==='skill'
    const kind=skill?powers[g.hero[i]]:a.card
    if(g.spent||g.plain[i]||(skill?!unlocked(g,i):!g.hand[i].includes(kind)||kind==='shield'))return false
    if(!['reverse','donate'].includes(kind)&&!targets(g,kind).includes(t))return false
    if(skill){g.uses[i]++;g.usedAt[i]=round(g)}
    else g.hand[i].splice(g.hand[i].indexOf(kind),1)
    g.spent=true
    g.notice={kind,k:i}
    if(!['reverse','donate'].includes(kind))g.notice.target=t
    if(kind==='reverse'){g.reverse=true;g.bank[i]+=g.count===2||(g.count===3&&g.uses[i]===1)?3:4}
    if(kind==='deal')g.owner[g.deal=t]=i
    if(kind==='donate'){
      const rich=seats(g).filter(k=>k!==i&&g.bank[k]>0).sort((a,b)=>g.bank[b]-g.bank[a])
      if(rich.length&&g.uses[i]===1&&hit(g,rich[0]))g.bank[rich[0]]--
      g.bank[i]+=2
    }
    if(kind==='rob'){
      if(hit(g,t)){
        g.robbed[i]=t
        const amount=Math.min(2,g.bank[t])
        g.bank[t]-=amount;g.bank[i]+=amount;g.took=t
      }
    }
    if(kind==='bomb'&&hit(g,g.owner[t]))g.house[t]=false
    if(kind==='banana')g.trap[i]=t
    if(kind==='chicken'&&hit(g,t))g.plain[t]=true
    if(kind==='swap'&&hit(g,t))[g.pos[i],g.pos[t]]=[g.pos[t],g.pos[i]]
    if(kind==='magnet'&&hit(g,t)){
      g.pos[t]=nearestLot(g,t)
      g.bank[i]+=R.pay(g,t,1)
    }
    return true
  }

  function move(g,mode,now,rng){
    const i=g.current,x=g.pos[i],dir=g.reverse?-1:1
    if(g.plain[i]?mode!=='P':!R.modes.includes(mode))return false
    const {a,b}=R.preview(x,mode,rng)
    const pos=g.pos.map(p=>dir===1?p:(64-p)%64)
    const cash=g.bank.map((v,k)=>g.out[k]||immune(g,k)||k===g.took?0:v)
    const near=R.around(pos,cash,i)
    const m=g.last=R.resolve(g.count,mode,a,b,x,near,cash)
    if(mode==='P')m.steps=a
    Object.assign(m,{at:now,dir,start:x,seq:g.turn,lap:0,stopped:false})
    g.notice=null
    for(let j=1;j<=m.steps;j++){
      m.end=(64+x+dir*j)%64
      const owner=g.trap.indexOf(m.end)
      if(owner!==-1&&owner!==i){
        g.trap[owner]=-1
        if(hit(g,i)){m.steps=j;m.stopped=true;m.bonus=0}
      }
      if(dir===1&&m.end===32)g.lapReady[i]=true
      if(dir===1&&m.end===0&&g.lapReady[i]){
        m.lap=g.count===4?2:3;g.lapReady[i]=false
      }
    }
    if(m.victim!==-1){
      if(near.nearest>m.steps||!hit(g,m.victim)){m.victim=-1;m.stolen=0}
      else if(g.count>2&&near.nearest===m.steps)m.stolen=Math.min(2,cash[m.victim])
    }
    if(g.reverse)m.landRent=m.houseRent=0
    g.phase='moving'
    R.arrive(g)
    const end=m.end
    if(end===62||draws.includes(end))m.drew=draw(g,i,rng)
    if(events.includes(end)){
      m.event=rng()<.5?-1:1
      g.bank[i]=Math.max(0,g.bank[i]+m.event)
    }
    if(end===7&&!shield(g,i))g.guard[i]=true
    if(end===54)g.safe[i]=true
    if(end===19&&targets(g,'swap').length)g.phase='swap'
    if(end===32)g.phase='fly'
    g.until=now+18000
    if(hoaTiles.includes(end)&&round(g)>g.lastHoa+1){
      g.lastHoa=round(g);H.open(g,now,rng)
    }
    return true
  }
  function next(g,now,rng){
    do {
      g.phase='manage';R.finish(g)
      if(g.phase==='over'){g.phase='end';g.until=0;return}
    }while(g.out[g.current])
    const i=g.current
    g.safe[i]=false;g.hits[i]=0;g.trap[i]=-1
    g.took=g.deal=-1;g.spent=g.reverse=false;g.notice=null
    if(g.count===2&&[5,10].includes(round(g)))draw(g,i,rng)
    g.until=now+22000
  }
  function choose(g,id,now){
    if(![0,1,2,3].includes(id)||g.hero.includes(id))return false
    if(!g.out[g.current])g.hero[g.current]=id
    g.current=(g.current+1)%g.count
    if(g.current===g.first)g.phase='choose'
    g.until=now+25000
    return true
  }
  // Whitelist public fields only. Neither sealed offers nor private folds enter this log.
  function record(g,i,kind,before,tile=null,assets=[],card=null){
    g.history??=[]
    g.stats??=g.bank.map(()=>({steps:0,fees:0,cards:0,profit:0}))
    const delta=kind==='hoa'?g.hoa.delta.slice():g.bank.map((v,k)=>v-before[k])
    if(kind==='hoa')delta.forEach((v,k)=>g.stats[k].profit+=v)
    if(kind==='roll')g.stats[i].steps+=g.last.steps
    if(['roll','fly'].includes(kind)&&g.last.rent)g.stats[g.owner[tile]].fees+=g.last.rent
    if(kind==='card')g.stats[i].cards++
    const detail=kind==='roll'?g.last.mode:kind==='card'?card:kind==='skill'?powers[g.hero[i]]:null
    const entry={turn:g.turn,i,kind,detail,tile,delta,assets}
    if(['skill','card','roll','swap'].includes(kind)&&g.notice?.kind==='shield')entry.blockedBy=g.notice.k
    g.history.push(entry)
    if(g.history.length>32)g.history.shift()
  }
  function act(g,i,a,now=Date.now(),rng=Math.random){
    const stage=g.hoa?.stage,before=g.bank.slice()
    const lots=!stage&&['roll','fly','card','skill','buy','build'].includes(a?.op)?{owner:g.owner.slice(),house:g.house.slice()}:null
    if(!apply(g,i,a,now,rng))return false
    if(stage){
      if(stage!=='result'&&g.hoa?.stage==='result')record(g,g.current,'hoa',before)
    }else if(!['skip','done','pick'].includes(a.op)){
      const tile=a.op==='build'?a.target:['roll','fly','buy'].includes(a.op)?g.pos[i]:null
      const assets=[]
      if(lots)for(let t=0;t<g.owner.length;t++){
        if(lots.house[t]!==g.house[t])assets.push({tile:t,type:'house',added:g.house[t]})
        if(lots.owner[t]!==g.owner[t])assets.push({tile:t,type:'land',added:g.owner[t]!==-1})
      }
      record(g,i,a.op,before,tile,assets,a.card)
      if(a.op==='card'&&g.notice?.kind==='magnet'&&g.bank[i]>before[i])g.stats[i].fees++
    }
    return true
  }
  function apply(g,i,a,now,rng){
    if(!a||!seats(g).includes(i)||g.phase==='end')return false
    if(g.phase==='hoa')return H.act(g,i,a,now,rng)
    if(i!==g.current)return false
    const t=a.target
    switch(g.phase){
      case 'pick':if(a.op!=='pick'||!choose(g,t,now))return false
        break
      case 'choose':
        if(a.op==='roll'){if(!move(g,a.mode,now,rng))return false}
        else if(!['card','skill'].includes(a.op)||!use(g,a))return false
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
              g.last.rent=R.pay(g,i,g.house[t]?g.last.houseRent:g.last.landRent)
              g.bank[other]+=g.last.rent
            }
          }
        }
        g.phase='manage';g.until=now+15000
        break
      case 'manage':
        if(a.op==='done'){g.plain[i]=false;next(g,now,rng)}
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
    if(now<g.until&&!g.out[g.current])return
    if(g.phase==='pick')choose(g,[0,1,2,3].find(v=>!g.hero.includes(v)),now)
    else if(g.phase==='choose'&&!g.out[g.current])return act(g,g.current,{op:'roll',mode:g.plain[g.current]?'P':'Y'},now,rng)
    else if(['swap','fly'].includes(g.phase)&&!g.out[g.current]){g.phase='manage';g.until=now+15000}
    else {g.plain[g.current]=false;next(g,now,rng)}
    g.rev++
  }
  function forfeit(g,i,now){
    if(g.phase==='end')return
    g.out[i]=true;g.trap[i]=-1
    if(g.phase==='pick')g.hero[i]=-1
    const assets=[]
    g.owner.forEach((owner,tile)=>{
      if(owner!==i)return
      if(g.house[tile])assets.push({tile,type:'house',added:false})
      assets.push({tile,type:'land',added:false})
      g.owner[tile]=-1;g.house[tile]=false
    })
    record(g,i,'leave',g.bank,null,assets)
    if(seats(g).length<2&&g.phase!=='hoa'){g.phase='end';g.until=0}
    else tick(g,now)
    g.rev++
  }
  function view(g,i,now=Date.now()){
    return {...g,elapsed:g.online&&g.last?.at?Math.max(0,now-g.last.at):0,hand:g.hand.map((a,k)=>i===k?a.slice():Array(a.length).fill(null)),
      hoa:g.hoa?H.view(g,i):null,ms:Math.max(0,g.until-now)}
  }
  return {start,act,view,tick,forfeit,round,powers,targets,unlocked,immune,draws,events,hoaTiles}
})()
if(typeof module!=='undefined')module.exports=PhoGame

// Only the server (or the local hot-seat controller) owns the complete bowl.
const PhoHoa=(()=>{
  const U=1000,S=500
  const sum=a=>a.reduce((x,y)=>x+y,0)
  function split(offers,money){
    const n=offers.length
    if(!n)return []
    const room=sum(offers)-n*U
    if(room<=0 || money<=n*U)return offers.map(()=>U)
    if(money>=sum(offers))return offers.slice()
    const extraQ=Math.floor((money-n*U)/S)
    const products=offers.map(x=>(x-U)*extraQ)
    const q=products.map(x=>Math.floor(x/room))
    const order=products.map((v,i)=>[i,v%room]).sort((a,b)=>b[1]-a[1])
    const left=extraQ-sum(q)
    for(let i=0;i<left;i++)q[order[i][0]]++
    return q.map(v=>U+v*S)
  }
  function open(g,now,rng){
    const order=g.bank.map((_,i)=>i)
    for(let j=order.length-1;j>0;j--){
      const k=Math.floor(rng()*(j+1))
      ;[order[j],order[k]]=[order[k],order[j]]
    }
    g.phase='hoa'
    g.hoa={stage:'bet',order,bets:g.bank.map((v,i)=>g.out[i]||v<U?{side:-1,n:0}:null),
      paid:g.bank.map(()=>0),pending:-1,actor:-1,dice:[],fold:[],delta:[]}
    g.until=now+15000
    if(g.online){
      // Everyone gets fifteen full seconds, including clients watching the longest move.
      g.hoa.stage='shake'
      g.until=now+2200+190*g.last.steps
    }
    if(g.hoa.bets.every(Boolean))resume(g,now)
  }
  function resume(g,now){
    g.hoa=null
    g.phase=g.out.filter(v=>!v).length>1?'manage':'end'
    g.until=g.phase==='end'?0:now+12000
  }
  function match(g,now,rng){
    const h=g.hoa
    h.bets=h.bets.map(b=>b||{side:-1,n:0})
    const group=[0,1].map(d=>h.order.filter(i=>h.bets[i].side===d))
    const totals=group.map(a=>sum(a.map(i=>h.bets[i].n)))
    if(!sum(totals))return resume(g,now)
    group.forEach((players,d)=>{
      const costs=split(players.map(i=>h.bets[i].n),totals[1-d])
      players.forEach((i,j)=>{h.paid[i]=costs[j];g.bank[i]-=costs[j]})
    })
    h.queue=[0,1].map(d=>g.bank.map((_,i)=>i).filter(i=>h.bets[i].side===d&&g.bank[i]>=3*U&&!g.out[i]))
    h.side=totals[0]===totals[1]?Math.floor(rng()*2):Number(totals[1]<totals[0])
    h.stage='raise';g.until=now+20000
    advance(g,now,rng)
  }
  function advance(g,now,rng){
    const h=g.hoa
    h.queue=h.queue.map(q=>q.filter(i=>!g.out[i]))
    if(h.queue[h.side].length&&(h.pending>=0||h.queue[1-h.side].length)){
      h.actor=h.queue[h.side][0]
    }else peek(g,now,rng)
  }
  function peek(g,now,rng){
    const h=g.hoa
    if(h.pending>=0)g.bank[h.pending]+=3*U
    h.pending=h.actor=-1
    h.dice=Array.from({length:3},()=>1+Math.floor(rng()*6))
    h.fold=h.paid.map((n,i)=>n<=U||g.out[i]?false:null)
    h.stage='peek';g.until=now+12000
    if(!h.fold.includes(null))settle(g,now)
  }
  function settle(g,now){
    const h=g.hoa
    h.stage='result';g.until=now+8000
    h.win=Number(sum(h.dice)>10)
    h.fold=h.fold.map(Boolean)
    const winners=h.order.filter(i=>!h.fold[i]&&h.bets[i].side===h.win)
    h.delta=h.paid.map((n,i)=>h.fold[i]?-Math.floor(n/2/S)*S:winners.includes(i)?0:-n)
    const profits=split(winners.map(i=>h.paid[i]),-sum(h.delta))
    winners.forEach((i,j)=>h.delta[i]=profits[j])
    h.delta.forEach((d,i)=>g.bank[i]+=h.paid[i]+d)
  }
  function act(g,i,a,now,rng){
    const h=g.hoa
    if(h.stage==='shake')return false
    if(h.stage==='bet'){
      if(a.op!=='bet'||h.bets[i]||![-1,0,1].includes(a.side)||!Number.isInteger(a.n)||
        (a.side<0?a.n!==0:a.n<U||a.n>3*U||a.n%U!==0||a.n>g.bank[i]))return false
      h.bets[i]={side:a.side,n:a.n}
      if(h.bets.includes(null))return true // keep rev stable for concurrent sealed submissions
      match(g,now,rng)
    }else if(h.stage==='raise'){
      if(i!==h.actor||!['add','stop'].includes(a.op))return false
      const q=h.queue[h.side]
      q.shift()
      if(a.op==='add'){
        g.bank[i]-=3*U
        if(g.bank[i]>=3*U)q.push(i)
        if(h.pending<0)h.pending=i
        else {h.paid[h.pending]+=3*U;h.paid[i]+=3*U;h.pending=-1}
        h.side=1-h.side
      }
      advance(g,now,rng)
    }else if(h.stage==='peek'){
      if(!['fold','keep'].includes(a.op)||h.fold[i]!==null)return false
      h.fold[i]=a.op==='fold'
      if(h.fold.includes(null))return true
      settle(g,now)
    }else{
      if(i!==g.current||a.op!=='resume')return false
      resume(g,now)
    }
    g.rev++
    return true
  }
  function tick(g,now,rng){
    const h=g.hoa
    if(now<g.until){
      if(h.stage==='raise'&&g.out[h.actor]){advance(g,now,rng);g.rev++}
      return
    }
    if(h.stage==='shake'){h.stage='bet';g.until=now+15000}
    else if(h.stage==='bet')match(g,now,rng)
    else if(h.stage==='raise')peek(g,now,rng)
    else if(h.stage==='peek')settle(g,now)
    else resume(g,now)
    g.rev++
  }
  function view(g,i){
    const h=g.hoa
    // Do not send raw wagers, the queue, the tie-break order or unrevealed dice.
    if(h.stage==='shake')return {stage:h.stage}
    if(h.stage==='bet')return {stage:h.stage,submitted:!!h.bets[i]}
    const pub={stage:h.stage,sides:h.bets.map(b=>b.side),paid:h.paid,actor:h.actor,pending:h.pending}
    if(h.stage==='peek')return {...pub,dice:[h.dice[0]],submitted:h.fold[i]!==null}
    if(h.stage==='result')return {...pub,dice:h.dice,win:h.win,delta:h.delta,fold:h.fold}
    return pub
  }
  return {open,act,tick,view,split}
})()
if(typeof module!=='undefined')module.exports=PhoHoa

// Deterministic simulation of the production rules. Not imported by either client or server.
const G=require('../../games/typhu/game.js'),R=require('../../games/typhu/rules.js'),U=R.unit
const runs=Number(process.argv[2]||5000)
let seed=Number(process.argv[3]||5738921)
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(rand()*a.length)]
function shuffle(a){
  for(let k=a.length-1;k>0;k--){
    const j=Math.floor(rand()*(k+1))
    ;[a[k],a[j]]=[a[j],a[k]]
  }
  return a
}
for(const line of ['FF','FFF','FFFF','RBYF']){
 const n=line.length,plays={},wins={},counts={cards:0,bowls:0,skills:0,steps:0}
 for(let m=0;m<runs;m++){
  const g=G.start(n,0,Math.floor(rand()*n),rand),dice=shuffle([...line]),heroes=shuffle(G.powers.map((_,i)=>i)).slice(0,n)
  function act(op,fields={},i=g.current){
    if(!G.act(g,i,{op,...fields},0,rand))throw Error(op)
  }
  while(g.phase==='pick')act('pick',{target:heroes[g.current]})
  while(g.phase!=='end'){
    const i=g.current
    if(g.jail[i]>0){
      const cost=G.bailCost(g,i)
      if(cost===0||g.bank[i]>=4*U)act('bail')
      else{
        act('escape')
        if(g.phase==='hoa')counts.bowls++
        while(g.phase==='hoa'){
          const h=g.hoa
          if(h.stage==='bet'){
            const k=h.bets.indexOf(null)
            const cap=Math.min(3,Math.floor(g.bank[k]/U))*U
            act('bet',{n:cap,side:cap?pick([0,1]):-1},k)
          }else if(h.stage==='raise')act(rand()<.45?'add':'stop',{},h.actor)
          else if(h.stage==='peek'){
            const k=h.fold.indexOf(null)
            act((h.dice[0]===1&&h.bets[k].side===1||h.dice[0]===6&&h.bets[k].side===0)?'fold':'keep',{},k)
          }else act('resume')
        }
        while(g.phase==='rps'){
          const r=g.rps
          if(r.stage==='pick'){
            const k=r.picks[0]===null?r.a:r.b
            const maxEx=Math.min(2,Math.max(0,Math.floor((g.bank[k]-U)/U)))*U
            act('rps',{move:Math.floor(rand()*3),extra:Math.min(maxEx,rand()<.4?U:0)},k)
          }else act('resume')
        }
        if(g.phase==='fly')act('fly',{target:Math.max(0,g.owner.findIndex((o,t)=>o<0&&R.plots[t]))})
        if(g.phase==='swap')act('skip')
        if(!g.last?.jailedTurn){
          const hasBuild=g.owner.some((_,x)=>R.canBuild(g,x))
          if(R.canBuy(g)&&(!g.discount[i]||!hasBuild))act('buy')
          let t=g.owner.findIndex((_,x)=>!g.house[x]&&R.canBuild(g,x))
          if(t<0&&g.bank[i]>=(g.discount[i]?3:5)*U)t=g.owner.findIndex((_,x)=>g.house[x]===1&&R.canBuild(g,x))
          if(t>=0&&(g.discount[i]||g.bank[i]>=(g.house[t]?5:4)*U))act('build',{target:t})
        }
        act('done')
        continue
      }
    }
    if(!g.plain[i]){
      const power=G.powers[g.hero[i]]
      if(G.unlocked(g,i)){
        const ts=G.targets(g,power)
        let target=pick(ts)
        if(power==='feast'&&ts.length){
          const hot=ts.filter(t=>g.pos.some((p,k)=>k!==i&&(t-p+64)%64>=1&&(t-p+64)%64<=10))
          target=hot.length?pick(hot):target
        }else if((power==='scare'||power==='police')&&ts.length){
          const rich=ts.filter(k=>g.bank[k]>0)
          target=rich.length?pick(rich):target
        }
        const reverse=g.pos.some((x,j)=>j!==i&&[1,2,3].includes((g.pos[i]-x+64)%64))
        if(['donate','cap5','hustle','feast'].includes(power)||target!==undefined||power==='reverse'&&(reverse||G.round(g)>=4)){
          act('skill',{target});counts.skills++
        }
      }
      if(!g.spent)for(const card of g.hand[i]){
        const ts=G.targets(g,card)
        const target=card==='cuff'&&ts.length?ts.slice().sort((a,b)=>g.bank[b]-g.bank[a])[0]:pick(ts)
        if(target!==undefined){act('card',{card,target});counts.cards++;break}
      }
    }
    const ahead=x=>((x-g.pos[i])*(g.reverse?-1:1)+64)%64
    const red=g.pos.some((x,j)=>j!==i&&g.bank[j]&&ahead(x)>=4&&ahead(x)<=6)
    const blue=g.owner.filter((o,t)=>R.plots[t]&&o!==i&&ahead(t)>=4&&ahead(t)<=9).length>=4
    act('roll',{mode:g.plain[i]?'P':dice[i]==='F'?(red?'R':blue?'B':'Y'):dice[i]})
    if(g.phase==='hoa')counts.bowls++
    while(g.phase==='hoa'){
      const h=g.hoa
      if(h.stage==='bet'){
        const k=h.bets.indexOf(null)
        const cap=Math.min(3,Math.floor(g.bank[k]/U))*U
        act('bet',{n:cap,side:cap?pick([0,1]):-1},k)
      }else if(h.stage==='raise')act(rand()<.45?'add':'stop',{},h.actor)
      else if(h.stage==='peek'){
        const k=h.fold.indexOf(null)
        act((h.dice[0]===1&&h.bets[k].side===1||h.dice[0]===6&&h.bets[k].side===0)?'fold':'keep',{},k)
      }else act('resume')
    }
    while(g.phase==='rps'){
      const r=g.rps
      if(r.stage==='pick'){
        const k=r.picks[0]===null?r.a:r.b
        const maxEx=Math.min(2,Math.max(0,Math.floor((g.bank[k]-U)/U)))*U
        act('rps',{move:Math.floor(rand()*3),extra:Math.min(maxEx,rand()<.4?U:0)},k)
      }else act('resume')
    }
    if(g.phase==='fly')act('fly',{target:Math.max(0,g.owner.findIndex((o,t)=>o<0&&R.plots[t]))})
    if(g.phase==='swap')act('skip')
    const hasBuild=g.owner.some((_,x)=>R.canBuild(g,x))
    if(R.canBuy(g)&&(!g.discount[i]||!hasBuild))act('buy')
    let t=g.owner.findIndex((_,x)=>!g.house[x]&&R.canBuild(g,x))
    if(t<0&&g.bank[i]>=(g.discount[i]?3:5)*U)t=g.owner.findIndex((_,x)=>g.house[x]===1&&R.canBuild(g,x))
    if(t>=0&&(g.discount[i]||g.bank[i]>=(g.house[t]?5:4)*U))act('build',{target:t})
    act('done')
  }
  for(let i=0;i<n;i++)counts.steps+=g.stats[i].steps
  const rows=R.ranking(g),num=rows.filter(r=>r.winner).length
  for(const r of rows)for(const key of ['hero'+heroes[r.i],dice[r.i]]){
    plays[key]=(plays[key]||0)+1
    wins[key]=(wins[key]||0)+Number(r.winner)/num
  }
 }
 counts.avgSteps=+(counts.steps/(runs*n)).toFixed(1)
 counts.avgLaps=+(counts.avgSteps/64).toFixed(2)
 delete counts.steps
 console.log(line,runs,JSON.stringify(Object.fromEntries(Object.keys(plays).sort().map(k=>[k,+(100*wins[k]/plays[k]).toFixed(2)]))),counts)
}

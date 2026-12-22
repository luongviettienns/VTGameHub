// Deterministic simulation of the production rules. Not imported by either client or server.
const G=require('../../games/typhu/game.js'),R=require('../../games/typhu/rules.js')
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
 const n=line.length,plays={},wins={},counts={cards:0,bowls:0,skills:0}
 for(let m=0;m<runs;m++){
  const g=G.start(n,0,Math.floor(rand()*n),rand),dice=shuffle([...line]),heroes=shuffle([0,1,2,3])
  function act(op,fields={},i=g.current){
    if(!G.act(g,i,{op,...fields},0,rand))throw Error(op)
  }
  while(g.phase==='pick')act('pick',{target:heroes[g.current]})
  while(g.phase!=='end'){
    const i=g.current
    if(!g.plain[i]){
      const power=G.powers[g.hero[i]]
      if(G.unlocked(g,i)){
        const target=pick(G.targets(g,power))
        const reverse=g.pos.some((x,j)=>j!==i&&[1,2,3].includes((g.pos[i]-x+64)%64))
        if(power==='donate'||target!==undefined||power==='reverse'&&(reverse||G.round(g)>=4)){
          act('skill',{target});counts.skills++
        }
      }
      if(!g.spent)for(const card of g.hand[i]){
        const target=pick(G.targets(g,card))
        if(target!==undefined){act('card',{card,target});counts.cards++;break}
      }
    }
    const ahead=x=>((x-g.pos[i])*(g.reverse?-1:1)+64)%64
    const red=g.pos.some((x,j)=>j!==i&&g.bank[j]&&[1,2].includes(ahead(x)))
    const blue=g.owner.filter((o,t)=>R.plots[t]&&o!==i&&ahead(t)>0&&ahead(t)<=6).length>=4
    act('roll',{mode:g.plain[i]?'P':dice[i]==='F'?(red?'R':blue?'B':'Y'):dice[i]})
    if(g.phase==='hoa')counts.bowls++
    while(g.phase==='hoa'){
      const h=g.hoa
      if(h.stage==='bet'){
        const k=h.bets.indexOf(null)
        act('bet',{n:Math.min(3,g.bank[k]),side:pick([0,1])},k)
      }else if(h.stage==='raise')act(rand()<.45?'add':'stop',{},h.actor)
      else if(h.stage==='peek'){
        const k=h.fold.indexOf(null)
        act((h.dice[0]===1&&h.bets[k].side===1||h.dice[0]===6&&h.bets[k].side===0)?'fold':'keep',{},k)
      }else act('resume')
    }
    if(g.phase==='fly')act('fly',{target:Math.max(0,g.owner.findIndex((o,t)=>o<0&&R.plots[t]))})
    if(g.phase==='swap')act('skip')
    if(R.canBuy(g))act('buy')
    const t=g.owner.findIndex((_,t)=>R.canBuild(g,t))
    if(t>=0&&g.bank[i]>=4)act('build',{target:t})
    act('done')
  }
  const rows=R.ranking(g),num=rows.filter(r=>r.winner).length
  for(const r of rows)for(const key of ['hero'+heroes[r.i],dice[r.i]]){
    plays[key]=(plays[key]||0)+1
    wins[key]=(wins[key]||0)+Number(r.winner)/num
  }
 }
 console.log(line,runs,JSON.stringify(Object.fromEntries(Object.keys(plays).sort().map(k=>[k,+(100*wins[k]/plays[k]).toFixed(2)]))),counts)
}

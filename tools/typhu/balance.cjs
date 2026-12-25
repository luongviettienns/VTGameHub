// Offline test of dice balance, no changes to the running game.
// From the project root: node tools/typhu/balance.cjs [gamesPerLineup] [seed]
// R=red, B=blue, Y=yellow, F=flexible. Values are win % per player, sharing tied wins.
// Cards, Chiếu Hoa, forced movement, character powers and shields are outside this test.
const {plots,unit:U,rounds:roundCount,around,resolve}=require('../../games/typhu/rules.js')
if(plots.length!==64||plots.filter(Boolean).length!==40) throw Error('Unexpected layout')
const N=Number(process.argv[2]||100000), seed=Number(process.argv[3]||5738921)
function simulate(line,original=false,buildAt=4*U) {
  const P=line.length, rounds=roundCount(P)
  let s=seed
  function rng(){s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
  const owner=new Int8Array(64), house=new Uint8Array(64)
  const bank=new Int32Array(P),pos=new Uint8Array(P),lots=new Uint8Array(P),homes=new Uint8Array(P)
  const policy=[...line],scores=new Int32Array(P)
  const wins={R:0,B:0,Y:0,F:0}
  function pay(i,amount){
    for(let k=0;k<64&&bank[i]<amount&&homes[i];k++)if(owner[k]===i&&house[k]){
      house[k]=0;homes[i]--;bank[i]+=2*U
    }
    for(let k=0;k<64&&bank[i]<amount&&lots[i];k++)if(owner[k]===i){
      owner[k]=-1;lots[i]--;bank[i]+=2*U
    }
    const paid=Math.min(bank[i],amount)
    bank[i]-=paid
    return paid
  }
  for(let trial=0;trial<N;trial++){
    bank.fill(10*U);pos.fill(0);lots.fill(0);homes.fill(0);owner.fill(-1);house.fill(0)
    for(let j=P-1;j>0;j--){
      const k=Math.floor(rng()*(j+1))
      ;[policy[k],policy[j]]=[policy[j],policy[k]]
    }
    for(let r=0;r<rounds;r++)for(let j=0;j<P;j++){
      const i=(trial+r+j)%P,start=pos[i]
      const near=around(pos,bank,i)
      let mode=policy[i]
      if(mode==='F'){
        let useful=0
        for(let d=1;d<=6;d++){
          const tile=(start+d)%64
          if(plots[tile]&&owner[tile]!==i)useful++
        }
        mode=near.nearest<=2?'R':useful>=4?'B':'Y'
      }
      // Choice is final before consuming either die.
      const a=1+Math.floor(rng()*6), b=1+Math.floor(rng()*6)
      const move=resolve(P,mode,a,b,start,near,bank)
      const {end,victim,price}=move
      pos[i]=end
      if(victim>=0){
        const hit=original?U:move.stolen
        bank[victim]-=hit;bank[i]+=hit
      }
      bank[i]+=original?Number(mode==='Y'&&a===b)*U:move.bonus
      bank[i]+=original&&end<start?3*U:move.lap
      if(end===30)bank[i]=Math.max(0,bank[i]-2*U)
      if(end===42)bank[i]+=3*U
      if(plots[end]){
        if(owner[end]===-1){
          if(bank[i]>=price){owner[end]=i;lots[i]++;bank[i]-=price}
        }else if(owner[end]!==i){
          const fee=house[end]?(original&&mode==='B'?2*U:move.houseRent):move.landRent
          bank[owner[end]]+=pay(i,fee)
        }
      }
      if(bank[i]>=buildAt&&homes[i]<lots[i]){
        for(let t=0;t<64;t++)if(owner[t]===i&&!house[t]){
          house[t]=1;homes[i]++;bank[i]-=2*U;break
        }
      }
    }
    let best=0,count=0
    for(let i=0;i<P;i++){
      scores[i]=((bank[i]+2*U*(lots[i]+homes[i]))*65+lots[i])*65+homes[i]
      best=Math.max(best,scores[i])
    }
    for(let i=0;i<P;i++)if(scores[i]===best)count++
    for(let i=0;i<P;i++)if(scores[i]===best)wins[policy[i]]+=1/count
  }
  console.log(line,original?'before':'after','buildAt='+buildAt,[...new Set(line)].map(k=>k+'='+ (100*wins[k]/(N*policy.filter(x=>x===k).length)).toFixed(2)).join(' '))
}
simulate('RBYF',true)
simulate('RBY',true)
for(const line of ['RBYF','RBY','RBF','RYF','BYF','RB','RY','BY','RF','BF','YF','RRBY','RBBY','RBYY','RRRF','BBBF','YYYF','RRBF','RRYF','RBBF','BBYF','RYYF','BYYF']) simulate(line)
for(const k of [2*U,6*U])simulate('RBYF',false,k)

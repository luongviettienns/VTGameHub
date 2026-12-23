const test=require('node:test'),assert=require('node:assert/strict')
const G=require('./game.js')
function table(n=4){
  const g=G.start(n,0,0,()=>0)
  for(let i=0;i<n;i++)assert.ok(G.act(g,i,{op:'pick',target:i},0))
  g.turn=n;g.pos=[0,2,5,21].slice(0,n)
  return g
}
const play=(g,op,target,card,mode='Y',rng=()=>0)=>G.act(g,g.current,{op,target,card,mode},100,rng)
test('unique draft, private hands, locked powers, no consecutive skill',()=>{
  const g=G.start(2,0,0,()=>0)
  assert.ok(play(g,'pick',2));assert.ok(!play(g,'pick',2));assert.ok(play(g,'pick',1))
  assert.ok(!play(g,'skill',1));assert.deepEqual(G.view(g,1).hand[0],[null,null])
  g.turn=10;assert.ok(play(g,'skill',1));assert.equal(g.bank[0],12)
  g.turn=12;assert.ok(!G.unlocked(g,0));g.turn=14;assert.ok(G.unlocked(g,0))
})
test('reverse red hits behind, ignores rent and start',()=>{
  const g=table();g.pos[0]=2;g.pos[1]=1;g.owner[1]=1;g.house[1]=true
  assert.ok(play(g,'skill'));assert.ok(!play(g,'skill'));play(g,'roll',null,null,'R')
  assert.equal(g.pos[0],1);assert.deepEqual(g.bank,[16,8,10,10]);assert.equal(g.last.lap,0)
})
test('donation respects shield and drains only on first use; robbery skips lock when blocked',()=>{
  const g=table();g.current=1;g.bank=[0,1,10,0];g.guard[2]=true
  play(g,'skill');assert.deepEqual(g.bank,[0,3,10,0]);assert.ok(!g.guard[2])
  g.turn=28;g.spent=false
  play(g,'skill');assert.deepEqual(g.bank,[0,5,10,0]) // second use never drains rival
  const d=table();d.current=1;d.bank=[0,1,10,0]
  play(d,'skill');assert.deepEqual(d.bank,[0,3,9,0]) // unshielded first use drains 1v
  const r=table();r.current=2;r.bank=[0,3,10,0]
  assert.ok(!play(r,'skill',3));assert.equal(r.uses[2],0)
  r.guard[1]=true;assert.ok(play(r,'skill',1));assert.ok(!r.guard[1]);assert.equal(r.bank[1],3);assert.equal(r.robbed[2],-1)
  r.turn=28;r.spent=false;assert.ok(play(r,'skill',1));assert.equal(r.bank[1],1);assert.equal(r.robbed[2],1)
  r.uses[2]=1;r.usedAt[2]=1;r.spent=false;assert.ok(!play(r,'skill',1)) // repeat lock still holds after successful rob
})
test('no double robbery, free acquisition cannot build immediately',()=>{
  const g=table();g.current=2;g.pos[1]=6;play(g,'skill',1);play(g,'roll',0,0,'R')
  assert.equal(g.bank[1],8)
  const h=table();h.current=3;assert.ok(!play(h,'skill',28));assert.ok(play(h,'skill',22))
  play(h,'roll');assert.equal(h.owner[22],3);assert.ok(!play(h,'build',22))
})
test('trap shortens red travel and expires, passive shield, two-hit limit',()=>{
  const g=table();g.pos[1]=4;g.trap[2]=2
  play(g,'roll',0,0,'R',()=>.99);assert.equal(g.pos[0],2);assert.equal(g.bank[1],10);assert.equal(g.trap[2],-1)
  for(const kind of ['swap','bomb','magnet','chicken']){
    const h=table();h.owner[1]=0;h.house[4]=true;h.owner[4]=1;h.hand[0]=[kind];h.hand[1]=['shield']
    const target=kind==='bomb'?4:1
    assert.ok(play(h,'card',target,kind));assert.equal(h.hits[1],0);assert.equal(h.hand[1].length,0)
    assert.equal(h.history.at(-1).detail,kind)
    assert.equal(h.history.at(-1).blockedBy,1)
    h.spent=false;h.hand[0]=[kind];h.hits[1]=1
    assert.ok(play(h,'card',target,kind));assert.ok(G.immune(h,1))
    assert.ok(!G.targets(h,'swap').includes(1))
    if(kind==='bomb')assert.ok(!h.house[4]&&h.owner[4]===1)
    if(kind==='magnet')assert.ok(h.pos[1]===1&&h.bank[1]===9)
    if(kind==='swap')assert.deepEqual(h.pos.slice(0,2),[2,0])
    if(kind==='chicken')assert.ok(h.plain[1])
  }
})
test('banana requires clearance, chicken locks die, no airport chain',()=>{
  const g=table();g.hand[0]=['banana']
  assert.ok(!play(g,'card',1,'banana'));assert.ok(play(g,'card',10,'banana'))
  g.plain[0]=true;g.pos[0]=31
  assert.ok(!play(g,'roll'));assert.ok(play(g,'roll',0,0,'P'))
  assert.equal(g.phase,'fly');assert.ok(play(g,'fly',13));assert.equal(g.phase,'manage')
})


function hoa(n=4){
  const g=table(n);g.pos[0]=11;play(g,'roll')
  assert.equal(g.phase,'hoa');return g
}
const bet=(g,i,side,n=3)=>G.act(g,i,{op:'bet',side,n},200,()=>0)
test('secret bets, stable revision, alternating raises, refund and fold',()=>{
  const g=hoa(),rev=g.rev
  assert.ok(!bet(g,0,1,4));assert.ok(bet(g,0,1));assert.ok(!bet(g,0,0));assert.equal(g.rev,rev)
  assert.deepEqual(G.view(g,1).hoa,{stage:'bet',submitted:false})
  bet(g,1,0);bet(g,2,1);bet(g,3,0)
  const h=g.hoa,add=i=>G.act(g,i,{op:'add'},300)
  assert.equal(h.stage,'raise');assert.ok(!add(0));assert.ok(add(1));assert.ok(!add(1))
  assert.ok(add(0));assert.ok(add(3));assert.equal(h.pending,3)
  G.tick(g,g.until,()=>0)
  assert.deepEqual(g.bank,[5,4,7,7]);assert.deepEqual(G.view(g,2).hoa.dice,[1])
  assert.ok(G.act(g,0,{op:'fold'},13000));assert.ok(!G.act(g,0,{op:'keep'},13000))
  assert.equal(G.view(g,2).hoa.fold,undefined)
  G.tick(g,g.until);assert.equal(h.stage,'result');assert.equal(h.delta[0],-3)
  assert.deepEqual(h.delta,[-3,4,-3,2]);const before=g.bank.slice()
  G.tick(g,g.until);assert.equal(g.phase,'manage');assert.deepEqual(g.bank,before)
})
test('all 4 Chiếu Hoa tiles trigger from round 1 with 1-round cooldown',()=>{
  for(const tile of G.hoaTiles){
    const g=G.start(4,0,0,()=>0)
    for(let i=0;i<4;i++)assert.ok(G.act(g,i,{op:'pick',target:i},0))
    assert.equal(G.round(g),1)
    g.pos[0]=(tile-2+64)%64
    assert.ok(play(g,'roll'))
    assert.equal(g.phase,'hoa')
    G.tick(g,g.until) // all skip -> back to manage
    assert.equal(g.phase,'manage')
    // Round 2 cooldown blocks reopening
    g.phase='choose';g.turn=4;g.current=0;g.pos[0]=(tile-2+64)%64
    assert.ok(play(g,'roll'))
    assert.equal(g.phase,'manage')
    // Round 3 allows reopening again
    g.phase='choose';g.turn=8;g.current=0;g.pos[0]=(tile-2+64)%64
    assert.ok(play(g,'roll'))
    assert.equal(g.phase,'hoa')
  }
})
test('all skip, one side, cooldown, last matched +3, cap at wallet',()=>{
  const g=hoa(2);G.tick(g,g.until);assert.equal(g.phase,'manage')
  g.phase='choose';g.turn+=2;g.pos[0]=11;play(g,'roll');assert.equal(g.phase,'manage')
  const h=hoa(2);bet(h,0,0);bet(h,1,0);assert.deepEqual(h.bank,[12,11])
  const j=hoa(2);j.bank=[6,6];bet(j,0,0);bet(j,1,1)
  for(let i=0;i<2;i++)assert.ok(G.act(j,i,{op:'add'},400,()=>0))
  assert.deepEqual(j.hoa.paid,[6,6]);assert.deepEqual(j.bank,[0,0])
  G.tick(j,j.until);assert.deepEqual(j.bank,[12,0])
})
test('server timer alone finishes 2–4 seat matches after JSON restore',()=>{
  for(const n of [2,3,4]){
    let g=G.start(n)
    for(let i=0;i<400&&g.phase!=='end';i++){
      g=JSON.parse(JSON.stringify(g));G.tick(g,g.until)
      assert.ok(g.bank.every(v=>v>=0&&Number.isInteger(v)))
    }
    assert.equal(g.phase,'end')
  }
})


test('online bowl waits for travel before opening a full eight-second vote',()=>{
  const g=table();g.online=true;g.pos[0]=1
  play(g,'roll',0,0,'Y',()=>.99)
  assert.deepEqual(G.view(g,1).hoa,{stage:'shake'})
  assert.ok(!bet(g,1,1))
  const now=g.until
  G.tick(g,now)
  assert.equal(g.until,now+8000)
  assert.ok(G.act(g,2,{op:'bet',side:0,n:2},now+7900))
  G.tick(g,g.until,()=>.99)
  assert.equal(g.hoa.stage,'result')
  assert.equal(g.hoa.delta[2],-1)
})

test('lap bonus requires passing tile 33 forward and fly records rent',()=>{
  const R=require('./rules.js')
  const g=table(4)
  g.pos[0]=2
  assert.ok(play(g,'skill')) // Boy Phố reverse
  assert.ok(play(g,'roll',0,0,'R',()=>.55)) // 4 steps back across 0 -> 62
  assert.equal(g.pos[0],62);assert.equal(g.last.lap,0);assert.equal(g.lapReady[0],false)
  g.phase='choose';g.reverse=false;g.spent=false
  assert.ok(play(g,'roll',0,0,'R',()=>.55)) // 4 steps forward across 0 -> 2 without tile 33
  assert.equal(g.pos[0],2);assert.equal(g.last.lap,0)
  g.phase='choose';g.pos[0]=31
  assert.ok(play(g,'roll',0,0,'R',()=>.2)) // 2 steps -> 33, passes index 32
  assert.equal(g.lapReady[0],true)
  g.phase='choose';g.pos[0]=63
  assert.ok(play(g,'roll',0,0,'R',()=>.2)) // 2 steps -> 1, earns 4p lap (+2)
  assert.equal(g.last.lap,2)
  g.phase='choose';g.pos[0]=31;g.owner[5]=1;g.house[5]=true
  assert.ok(play(g,'roll',0,0,'R',()=>0)) // 1 step -> airport 32
  assert.equal(g.phase,'fly')
  const before=g.bank[1]
  assert.ok(play(g,'fly',5))
  assert.equal(g.last.rent,3)
  assert.equal(g.bank[1],before+3)
})

test('forfeit skips seat in pick and ends 2-player match after Chiếu Hoa',()=>{
  const R=require('./rules.js')
  const g=G.start(3,0,0,()=>0)
  assert.ok(G.act(g,0,{op:'pick',target:0},10))
  G.forfeit(g,1,20)
  assert.equal(g.hero[1],-1);assert.equal(g.current,2)
  assert.ok(G.act(g,2,{op:'pick',target:2},30))
  assert.equal(g.phase,'choose')
  const h=hoa(2)
  G.forfeit(h,0,250)
  assert.equal(h.phase,'hoa')
  G.tick(h,h.until,()=>0)
  assert.equal(h.phase,'end')
  assert.deepEqual(R.ranking(h).filter(r=>r.winner).map(r=>r.i),[1])
})


test('log keeps 32 public actions, including both assets sold to pay rent',()=>{
  const g=table()
  g.owner[2]=1;g.house[2]=true;g.bank[0]=0;g.pos[1]=20
  g.owner[1]=0;g.house[1]=true
  assert.ok(play(g,'roll',null,null,'R',()=>.25))
  assert.deepEqual(g.history.at(-1).assets,[
    {tile:1,type:'house',added:false},{tile:1,type:'land',added:false}
  ])
  assert.equal(g.stats[1].fees,3)
  assert.equal(g.stats[0].steps,2)
  assert.deepEqual(g.history.at(-1).delta,[1,3,0,0])
  for(let i=0;i<35;i++){
    g.phase='choose';g.pos[g.current]=0;g.turn++
    assert.ok(play(g,'roll'))
  }
  assert.equal(g.history.length,32)
  assert.equal(g.history[0].turn,g.turn-31)
})


test('blocked skill keeps the attacker and the defending seat in the same log entry',()=>{
  const g=table()
  g.current=2;g.guard[0]=true
  assert.ok(play(g,'skill',0))
  const e=g.history.at(-1)
  assert.equal(e.i,2)
  assert.equal(e.detail,'rob')
  assert.equal(e.blockedBy,0)
  assert.deepEqual(e.delta,[0,0,0,0])
})
test('leave records exactly the buildings and lots returned to the board',()=>{
  const g=table()
  g.owner[1]=g.owner[2]=1;g.house[1]=true;g.owner[3]=2
  G.forfeit(g,1,0)
  const e=g.history.at(-1)
  assert.equal(e.kind,'leave')
  assert.equal(e.i,1)
  assert.deepEqual(e.assets,[{tile:1,type:'house',added:false},{tile:1,type:'land',added:false},{tile:2,type:'land',added:false}])
  assert.deepEqual(g.owner.slice(1,4),[-1,-1,2])
  assert.equal(g.house[1],false)
})

test('blocked bomb records target tile on shield notice for ripple placement',()=>{
  const g=table()
  g.owner[2]=1;g.house[2]=true;g.guard[1]=true
  g.hand[0]=['bomb']
  assert.ok(play(g,'card',2,'bomb'))
  assert.equal(g.house[2],true)
  assert.equal(g.guard[1],false)
  assert.deepEqual(g.notice,{kind:'shield',k:1,tile:2})
})

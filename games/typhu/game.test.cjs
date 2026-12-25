const test=require('node:test'),assert=require('node:assert/strict')
const G=require('./game.js'),U=require('./rules.js').unit
function table(n=4){
  const g=G.start(n,0,0,()=>0)
  for(let i=0;i<n;i++)assert.ok(G.act(g,i,{op:'pick',target:i},0))
  g.turn=n;g.pos=[0,2,5,21].slice(0,n)
  return g
}
const play=(g,op,target,card,mode='Y',rng=()=>0)=>G.act(g,g.current,{op,target,card,mode},100,rng)
test('unique draft, private hands, 6-round cooldown, periodic 2p cards',()=>{
  const g=G.start(2,0,0,()=>0)
  assert.ok(play(g,'pick',2));assert.ok(!play(g,'pick',2));assert.ok(play(g,'pick',1))
  assert.ok(!play(g,'skill',1));assert.deepEqual(G.view(g,1).hand[0],[null,null])
  g.turn=2;assert.ok(G.unlocked(g,0));assert.ok(play(g,'skill',1));assert.equal(g.bank[0],12*U)
  g.turn=12;assert.ok(!G.unlocked(g,0)) // round 7 (usedAt 2, diff 5 < 6)
  g.turn=14;assert.ok(G.unlocked(g,0))  // round 8 (diff 6 >= 6)
  g.spent=false;assert.ok(play(g,'skill',1))
  g.turn=26;assert.ok(G.unlocked(g,0))  // round 14 (3rd use allowed in 36-round match)
  // 2-player periodic card bonus on round 6 (and turn clock = 16000)
  const d=G.start(2,0,0,()=>0)
  assert.ok(G.act(d,0,{op:'pick',target:0},0));assert.ok(G.act(d,1,{op:'pick',target:1},0))
  d.hand=[['bomb'],[]];d.turn=9;d.current=1;d.phase='manage'
  assert.ok(G.act(d,1,{op:'done'},1000,()=>0)) // advances to turn 10 -> round 6, current = 1
  assert.equal(G.round(d),6)
  assert.equal(d.hand[d.current].length,1)
  assert.equal(d.until,17000)
})
test('reverse red hits behind, ignores Lv2 rent and start',()=>{
  const g=table();g.pos[0]=5;g.pos[1]=1;g.owner[1]=1;g.house[1]=2
  assert.ok(play(g,'skill'));assert.ok(!play(g,'skill'));play(g,'roll',null,null,'R',()=>.55)
  assert.equal(g.pos[0],1);assert.deepEqual(g.bank,[15*U,8*U,10*U,10*U]);assert.equal(g.last.lap,0)
})
test('donation respects shield and drains on odd uses (3-4p); robbery takes 3tr (3-4p) and skips lock when blocked',()=>{
  const g=table();g.current=1;g.bank=[0,U,10*U,0];g.guard[2]=true
  play(g,'skill');assert.deepEqual(g.bank,[0,3*U,10*U,0]);assert.ok(!g.guard[2])
  g.turn=28;g.spent=false
  play(g,'skill');assert.deepEqual(g.bank,[0,5*U,10*U,0]) // even use does not drain
  g.turn=52;g.spent=false
  play(g,'skill');assert.deepEqual(g.bank,[0,7*U,9*U,0]) // 3rd (odd) use drains richest rival again
  const d=table();d.current=1;d.bank=[0,U,10*U,0]
  play(d,'skill');assert.deepEqual(d.bank,[0,3*U,9*U,0]) // unshielded first use drains 1tr
  const r=table();r.current=2;r.bank=[0,4*U,10*U,0]
  assert.ok(!play(r,'skill',3));assert.equal(r.uses[2],0)
  r.guard[1]=true;assert.ok(play(r,'skill',1));assert.ok(!r.guard[1]);assert.equal(r.bank[1],4*U);assert.equal(r.robbed[2],-1)
  r.turn=28;r.spent=false;assert.ok(play(r,'skill',1));assert.equal(r.bank[1],U);assert.equal(r.robbed[2],1)
  r.turn=52;r.spent=false;assert.ok(!play(r,'skill',1)) // repeat lock still holds after successful rob
})
test('no double robbery, free acquisition upgrades own lot when ahead is full and cannot build immediately',()=>{
  const g=table();g.current=2;g.pos[1]=6;play(g,'skill',1);play(g,'roll',0,0,'R')
  assert.equal(g.bank[1],7*U)
  const h=table();h.current=3;assert.ok(!play(h,'skill',32));assert.ok(play(h,'skill',22))
  play(h,'roll');assert.equal(h.owner[22],3);assert.ok(!play(h,'build',22))
  // When all plots 1..9 ahead are owned, Shark can upgrade own plot for free
  const u=table();u.current=3;u.pos[3]=0
  for(let t=1;t<=9;t++)u.owner[t]=1
  u.owner[2]=3;u.house[2]=1
  assert.deepEqual(G.targets(u,'deal'),[2])
  assert.ok(play(u,'skill',2));assert.equal(u.house[2],2)
})
test('trap shortens red travel and expires, passive shield, bomb steps down Lv2, two-hit limit',()=>{
  const g=table();g.pos[1]=4;g.trap[2]=2
  play(g,'roll',0,0,'R',()=>.99);assert.equal(g.pos[0],2);assert.equal(g.bank[1],10*U);assert.equal(g.trap[2],-1)
  for(const kind of ['swap','bomb','magnet','chicken']){
    const h=table();h.owner[1]=0;h.house[4]=2;h.owner[4]=1;h.hand[0]=[kind];h.hand[1]=['shield']
    const target=kind==='bomb'?4:1
    assert.ok(play(h,'card',target,kind));assert.equal(h.hits[1],0);assert.equal(h.hand[1].length,0)
    assert.equal(h.history.at(-1).detail,kind)
    assert.equal(h.history.at(-1).blockedBy,1)
    h.spent=false;h.hand[0]=[kind];h.hits[1]=1
    assert.ok(play(h,'card',target,kind));assert.ok(G.immune(h,1))
    assert.ok(!G.targets(h,'swap').includes(1))
    if(kind==='bomb'){
      assert.ok(h.house[4]===1&&h.owner[4]===1) // Lv2 -> Lv1
      h.hits[1]=0;h.spent=false;h.hand[0]=['bomb']
      assert.ok(play(h,'card',4,'bomb'));assert.ok(h.house[4]===0&&h.owner[4]===1) // Lv1 -> Lv0
    }
    if(kind==='magnet')assert.ok(h.pos[1]===1&&h.bank[1]===9*U)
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
const bet=(g,i,side,n=3*U)=>G.act(g,i,{op:'bet',side,n},200,()=>0)
test('secret bets, stable revision, alternating raises, refund and fold',()=>{
  const g=hoa(),rev=g.rev
  assert.ok(!bet(g,0,1,4*U));assert.ok(bet(g,0,1));assert.ok(!bet(g,0,0));assert.equal(g.rev,rev)
  assert.deepEqual(G.view(g,1).hoa,{stage:'bet',submitted:false})
  bet(g,1,0);bet(g,2,1);bet(g,3,0)
  const h=g.hoa,add=i=>G.act(g,i,{op:'add'},300)
  assert.equal(h.stage,'raise');assert.ok(!add(0));assert.ok(add(1));assert.ok(!add(1))
  assert.ok(add(0));assert.ok(add(3));assert.equal(h.pending,3)
  G.tick(g,g.until,()=>0)
  assert.deepEqual(g.bank,[6500,4*U,7*U,7*U]);assert.deepEqual(G.view(g,2).hoa.dice,[1])
  assert.ok(G.act(g,0,{op:'fold'},25000));assert.ok(!G.act(g,0,{op:'keep'},25000))
  assert.equal(G.view(g,2).hoa.fold,undefined)
  G.tick(g,g.until);assert.equal(h.stage,'result');assert.equal(h.delta[0],-3*U)
  assert.deepEqual(h.delta,[-3*U,4*U,-3*U,2*U]);const before=g.bank.slice()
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
  const h=hoa(2);bet(h,0,0);bet(h,1,0);assert.deepEqual(h.bank,[13500,11*U])
  const j=hoa(2);j.bank=[6*U,6*U];bet(j,0,0);bet(j,1,1)
  for(let i=0;i<2;i++)assert.ok(G.act(j,i,{op:'add'},400,()=>0))
  assert.deepEqual(j.hoa.paid,[6*U,6*U]);assert.deepEqual(j.bank,[0,0])
  G.tick(j,j.until);assert.deepEqual(j.bank,[12*U,0])
})
test('server timer alone finishes 2–4 seat matches after JSON restore',()=>{
  for(const n of [2,3,4]){
    let g=G.start(n)
    for(let i=0;i<800&&g.phase!=='end';i++){
      g=JSON.parse(JSON.stringify(g));G.tick(g,g.until)
      assert.ok(g.bank.every(v=>v>=0&&Number.isInteger(v)))
    }
    assert.equal(g.phase,'end')
  }
})


test('online bowl waits for travel before opening a full fifteen-second vote',()=>{
  const g=table();g.online=true;g.pos[0]=1
  play(g,'roll',0,0,'Y',()=>.99) // 1 + 12 = 13 (Chiếu Hoa)
  assert.deepEqual(G.view(g,1).hoa,{stage:'shake'})
  assert.equal(g.until,100+2200+190*12)
  assert.ok(!bet(g,1,1))
  const now=g.until
  G.tick(g,now)
  assert.equal(g.until,now+15000)
  assert.ok(G.act(g,2,{op:'bet',side:0,n:2*U},now+14900))
  G.tick(g,g.until,()=>.99)
  assert.equal(g.hoa.stage,'result')
  assert.equal(g.hoa.delta[2],-U)
})

test('lap bonus requires passing tile 33 forward and fly records Lv2 rent',()=>{
  const g=table(4)
  g.pos[0]=2
  assert.ok(play(g,'skill')) // Boy Phố reverse
  assert.ok(play(g,'roll',0,0,'R',()=>.99)) // 6 steps back across 0 -> 60
  assert.equal(g.pos[0],60);assert.equal(g.last.lap,0);assert.equal(g.lapReady[0],false)
  g.phase='choose';g.reverse=false;g.spent=false
  assert.ok(play(g,'roll',0,0,'R',()=>.99)) // 6 steps forward across 0 -> 2 without tile 33
  assert.equal(g.pos[0],2);assert.equal(g.last.lap,0)
  g.phase='choose';g.pos[0]=29
  assert.ok(play(g,'roll',0,0,'R',()=>.7)) // 5 steps -> 34, passes index 32
  assert.equal(g.lapReady[0],true)
  g.phase='choose';g.pos[0]=61
  assert.ok(play(g,'roll',0,0,'R',()=>.7)) // 5 steps -> 2, earns 4p lap (+2)
  assert.equal(g.last.lap,2*U)
  g.phase='choose';g.pos[0]=28;g.owner[5]=1;g.house[5]=2
  assert.ok(play(g,'roll',0,0,'R',()=>.55)) // 4 steps -> airport 32
  assert.equal(g.phase,'fly')
  assert.equal(g.until,100+12000)
  const before=g.bank[1]
  assert.ok(play(g,'fly',5))
  assert.equal(g.last.rent,5*U)
  assert.equal(g.bank[1],before+5*U)
  assert.equal(g.until,100+12000)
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
  g.owner[5]=1;g.house[5]=1;g.bank[0]=0;g.pos=[0,20,20,21]
  g.owner[1]=0;g.house[1]=1
  let k=0
  assert.ok(play(g,'roll',null,null,'Y',()=>[.25,.4][k++]??0)) // 2+3 = 5 steps -> tile 5 (Lv1 rent 3)
  assert.deepEqual(g.history.at(-1).assets,[
    {tile:1,type:'house',added:false},{tile:1,type:'land',added:false}
  ])
  assert.equal(g.stats[1].fees,3*U)
  assert.equal(g.stats[0].steps,5)
  assert.deepEqual(g.history.at(-1).delta,[U,3*U,0,0])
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
  g.owner[1]=g.owner[2]=1;g.house[1]=1;g.owner[3]=2
  G.forfeit(g,1,0)
  const e=g.history.at(-1)
  assert.equal(e.kind,'leave')
  assert.equal(e.i,1)
  assert.deepEqual(e.assets,[{tile:1,type:'house',added:false},{tile:1,type:'land',added:false},{tile:2,type:'land',added:false}])
  assert.deepEqual(g.owner.slice(1,4),[-1,-1,2])
  assert.equal(g.house[1],0)
})

test('blocked bomb records target tile on shield notice for ripple placement',()=>{
  const g=table()
  g.owner[2]=1;g.house[2]=2;g.guard[1]=true
  g.hand[0]=['bomb']
  assert.ok(play(g,'card',2,'bomb'))
  assert.equal(g.house[2],2)
  assert.equal(g.guard[1],false)
  assert.deepEqual(g.notice,{kind:'shield',k:1,tile:2})
})

test('new 4 heroes (scare, cap5, hustle, feast) draft and resolve cleanly',()=>{
  // Draft heroes 4..7
  const g=G.start(4,0,0,()=>0)
  for(let i=0;i<4;i++)assert.ok(G.act(g,i,{op:'pick',target:4+i},0))
  assert.deepEqual(g.hero,[4,5,6,7])
  g.turn=4;g.pos=[5,8,12,20]

  // hero4 Trần Tiger (scare): pushes rival back 3 tiles + drops 2tr + 1tr prophecy (3-4p), respects shield & repeat lock
  g.guard[1]=true
  assert.ok(play(g,'skill',1))
  assert.equal(g.pos[1],8);assert.equal(g.bank[0],10*U);assert.equal(g.guard[1],false)
  g.turn=28;g.spent=false
  assert.ok(play(g,'skill',1))
  assert.equal(g.pos[1],5);assert.equal(g.bank[1],8*U);assert.equal(g.bank[0],13*U);assert.equal(g.robbed[0],1)
  g.turn=52;g.spent=false
  assert.ok(!play(g,'skill',1)) // repeat lock in 3-4p

  // hero5 Jack J97 (cap5): +2tr and caps next rent >1tr to 1tr once
  const j=G.start(4,0,0,()=>0)
  for(let i=0;i<4;i++)G.act(j,i,{op:'pick',target:4+i},0)
  j.turn=4;j.current=1;j.pos[1]=0;j.owner[6]=0;j.house[6]=2
  assert.ok(play(j,'skill'))
  assert.equal(j.bank[1],12*U);assert.equal(j.cap[1],true)
  assert.ok(play(j,'roll',null,null,'Y',()=>.4)) // 3+3=6 -> lands on Lv2 villa (rent 5tr -> capped to 1tr)
  assert.equal(j.last.rent,U);assert.equal(j.last.capped,true);assert.equal(j.cap[1],false)
  assert.equal(j.bank[1],13500) // 12tr + 2,5tr(double bonus) - 1tr(capped rent)

  // hero6 Huấn Hoa Hồng (hustle): always +1tr + -2tr build discount + collects 1tr from lazy rival on odd uses
  const h=G.start(4,0,0,()=>0)
  for(let i=0;i<4;i++)G.act(h,i,{op:'pick',target:4+i},0)
  h.turn=4;h.current=2;h.owner[1]=2;h.owner[2]=2 // seat 2 has 2 lots, others have 0
  assert.ok(G.targets(h,'hustle').includes(0))
  assert.ok(play(h,'skill',0))
  assert.equal(h.bank[2],12*U);assert.equal(h.bank[0],9*U);assert.equal(h.discount[2],true)
  assert.ok(play(h,'roll',null,null,'Y',()=>0))
  const beforeBuild=h.bank[2]
  assert.ok(play(h,'build',1)) // Lv1 build costs 2tr - 2tr = 0đ!
  assert.equal(h.house[1],1);assert.equal(h.bank[2],beforeBuild);assert.equal(h.discount[2],false)
  // Even use with lots & no weaker rival still awards +1tr cash + discount
  h.turn=28;h.current=2;h.phase='choose';h.spent=false
  assert.ok(play(h,'skill'))
  assert.equal(h.bank[2],beforeBuild+U);assert.equal(h.discount[2],true)

  // hero7 Bà Tân Vlog (feast): places feast on own lot (+1tr) and collects 2tr when rival passes (1 round)
  const b=G.start(4,0,0,()=>0)
  for(let i=0;i<4;i++)G.act(b,i,{op:'pick',target:4+i},0)
  b.turn=4;b.current=3;b.owner[3]=3;b.pos[0]=0
  assert.ok(play(b,'skill',3))
  assert.equal(b.feast[3],3);assert.equal(b.bank[3],11*U)
  b.current=0;b.phase='choose';b.spent=false
  assert.ok(play(b,'roll',null,null,'Y',()=>.2)) // seat 0 passes tile 3 -> pays 2tr to seat 3
  assert.equal(b.feast[3],-1);assert.equal(b.bank[3],13*U);assert.equal(b.last.feast.paid,2*U)
})

test('Chốt CSGT (tile 48), Còng Số 8 card, Hỏa Lò bail/escape, and CSGT hero8 interactions',()=>{
  const R=require('./rules.js')
  // 1. Tile 48 jails non-police (blocked by Shield or safe), blocks build; CSGT gets +2v duty bonus instead
  const g=G.start(4,0,0,()=>0)
  G.act(g,0,{op:'pick',target:8},0) // seat 0 = CSGT
  G.act(g,1,{op:'pick',target:0},0)
  G.act(g,2,{op:'pick',target:1},0)
  G.act(g,3,{op:'pick',target:2},0)
  g.turn=4;g.current=1;g.pos[1]=47;g.owner[1]=1 // non-police lands on 48 via B (1)
  assert.ok(play(g,'roll',null,null,'B',()=>0))
  assert.equal(g.pos[1],48);assert.equal(g.jail[1],1);assert.equal(g.last.jailed,true)
  assert.ok(!R.canBuild(g,1)) // cannot build while sitting in jail
  // Shield blocks tile 48 jail
  g.current=2;g.phase='choose';g.pos[2]=47;g.guard[2]=true
  assert.ok(play(g,'roll',null,null,'B',()=>0))
  assert.equal(g.pos[2],48);assert.equal(g.jail[2],0);assert.equal(g.guard[2],false)
  assert.equal(g.notice.kind,'shield')
  // safe blocks tile 48 jail
  g.current=3;g.phase='choose';g.pos[3]=47;g.safe[3]=true
  assert.ok(play(g,'roll',null,null,'B',()=>0))
  assert.equal(g.pos[3],48);assert.equal(g.jail[3],0)
  // CSGT landing on tile 48 stays free and gains +2tr duty bonus
  g.current=0;g.phase='choose';g.pos[0]=47;const copBefore=g.bank[0]
  assert.ok(play(g,'roll',null,null,'B',()=>0))
  assert.equal(g.pos[0],48);assert.equal(g.jail[0],0);assert.equal(g.last.policeDuty,2*U)
  assert.equal(g.bank[0],copBefore+2*U)

  // 2. Cuff card jails any free rival including CSGT, sets pos=48 without lapReady, Shield blocks, ignores already-jailed
  const c=G.start(3,0,0,()=>0)
  G.act(c,0,{op:'pick',target:8},0);G.act(c,1,{op:'pick',target:0},0);G.act(c,2,{op:'pick',target:1},0)
  c.turn=3;c.current=1;c.pos=[10,15,20];c.lapReady=[false,false,false]
  c.hand[1]=['cuff'];c.jail[2]=1
  assert.deepEqual(G.targets(c,'cuff'),[0]) // seat 2 already jailed, only CSGT (seat 0) eligible
  assert.ok(play(c,'card',0,'cuff'))
  assert.equal(c.pos[0],48);assert.equal(c.jail[0],1);assert.equal(c.lapReady[0],false)
  // Shield blocks cuff
  c.spent=false;c.hand[1]=['cuff'];c.jail[2]=0;c.guard[2]=true
  assert.ok(play(c,'card',2,'cuff'))
  assert.equal(c.jail[2],0);assert.equal(c.guard[2],false);assert.equal(c.notice.kind,'shield')

  // 3. CSGT free bail (0v) stays in choose; non-police bail (2v) flows to CSGT; rejected if bank < 2
  c.current=0;c.phase='choose';c.spent=false
  assert.ok(!play(c,'roll',null,null,'Y')) // cannot roll while jailed
  assert.ok(!play(c,'skill',1)) // cannot use skill while jailed
  const copCash=c.bank[0]
  assert.ok(play(c,'bail'))
  assert.equal(c.jail[0],0);assert.equal(c.phase,'choose');assert.equal(c.bank[0],copCash)
  // Non-police bail pays 2tr and awards +1tr commission to CSGT
  c.current=1;c.jail[1]=1;c.pos[1]=48;c.bank[1]=U
  assert.ok(!play(c,'bail')) // insufficient cash (<2tr)
  c.bank[1]=5*U
  assert.ok(play(c,'bail'))
  assert.equal(c.jail[1],0);assert.equal(c.phase,'choose');assert.equal(c.bank[1],3*U);assert.equal(c.bank[0],copCash+U)

  // 4. CSGT police skill: jails rival within 12 tiles (+1tr fine on odd uses), respects Shield & 3-4p repeat lock
  const p=G.start(4,0,0,()=>0)
  G.act(p,0,{op:'pick',target:8},0);G.act(p,1,{op:'pick',target:0},0);G.act(p,2,{op:'pick',target:1},0);G.act(p,3,{op:'pick',target:2},0)
  p.turn=4;p.pos=[10,16,30,12]
  assert.deepEqual(G.targets(p,'police'),[1,3]) // seat 2 is 20 tiles away
  p.guard[1]=true
  assert.ok(play(p,'skill',1)) // uses[0]=1 (blocked by shield)
  assert.equal(p.jail[1],0);assert.equal(p.guard[1],false);assert.equal(p.robbed[0],-1)
  p.turn=28;p.spent=false
  assert.ok(play(p,'skill',1)) // uses[0]=2 (even use -> jails without extra fine)
  assert.equal(p.jail[1],1);assert.equal(p.pos[1],48);assert.equal(p.bank[1],10*U);assert.equal(p.bank[0],10*U);assert.equal(p.robbed[0],1)
  // Jailed rival excluded from targeting & Red dice steal
  p.current=2;p.phase='choose';p.spent=false;p.pos[2]=46;p.hand[2]=['swap','chicken']
  assert.ok(!G.targets(p,'swap').includes(1))
  assert.ok(!G.targets(p,'chicken').includes(1))
  assert.ok(play(p,'roll',null,null,'R',()=>.55)) // passes tile 48 where jailed seat 1 has pos=48, must NOT steal
  assert.equal(p.last.victim,-1);assert.equal(p.last.stolen,0)
  // Repeat lock in 3-4p once seat 1 is free again, then odd use (uses[0]=3) fines 1tr on seat 3
  p.current=0;p.phase='choose';p.turn=52;p.spent=false;p.jail[1]=0;p.pos[0]=46;p.pos[1]=48
  assert.ok(!G.targets(p,'police').includes(1))
  p.pos[0]=10;p.pos[3]=12
  assert.ok(play(p,'skill',3))
  assert.equal(p.jail[3],1);assert.equal(p.pos[3],48);assert.equal(p.bank[3],9*U);assert.equal(p.bank[0],11*U)

  // 5. Escape roll: 5-6 frees & moves; 1-4 sets jailedTurn, pays +1tr to CSGT, blocks build, clears jail on done
  const e=G.start(3,0,0,()=>0)
  G.act(e,0,{op:'pick',target:8},0);G.act(e,1,{op:'pick',target:0},0);G.act(e,2,{op:'pick',target:1},0)
  e.turn=3;e.current=1;e.pos[1]=48;e.jail[1]=1;e.owner[1]=1
  const copBeforeEsc=e.bank[0]
  assert.ok(play(e,'escape',null,null,null,()=>0.5)) // roll 4 -> fail
  assert.equal(e.last.mode,'E');assert.equal(e.last.a,4);assert.equal(e.last.steps,0)
  assert.equal(e.last.escaped,false);assert.equal(e.last.jailedTurn,true)
  assert.equal(e.jail[1],1);assert.equal(e.bank[0],copBeforeEsc+U);assert.ok(!R.canBuild(e,1))
  assert.ok(play(e,'done'))
  assert.equal(e.jail[1],0) // cleared on done -> free next turn!
  // Escape roll 6 -> succeeds and walks 6 steps (48 -> 54 Lăng Bác!)
  e.current=2;e.phase='choose';e.pos[2]=48;e.jail[2]=1
  assert.ok(play(e,'escape',null,null,null,()=>0.95)) // roll 6 -> succeed
  assert.equal(e.jail[2],0);assert.equal(e.last.escaped,true);assert.equal(e.last.steps,6)
  assert.equal(e.pos[2],54);assert.equal(e.safe[2],true)

  // 6. AFK tick runs escape (does not spend bail money), manage timeout clears jail, forfeit clears jail
  const t=G.start(3,0,0,()=>0)
  G.act(t,0,{op:'pick',target:8},0);G.act(t,1,{op:'pick',target:0},0);G.act(t,2,{op:'pick',target:1},0)
  t.turn=3;t.current=1;t.pos[1]=48;t.jail[1]=1;t.bank[1]=10*U;t.until=100
  G.tick(t,200,()=>0.1) // roll 1 -> failed escape, bank stays 10tr
  assert.equal(t.bank[1],10*U);assert.equal(t.phase,'manage');assert.equal(t.last.jailedTurn,true)
  t.until=300
  G.tick(t,400,()=>0) // manage timeout clears jail[1]
  assert.equal(t.jail[1],0)
  t.jail[2]=1;G.forfeit(t,2,500)
  assert.equal(t.jail[2],0)
})

test('same-tile collision triggers sealed Kéo Búa Bao duel with matched extra bet, tie +1tr, bank cheer, timeout & forfeit',()=>{
  // 1. Trigger picks richest free rival on tile; ignores jailed rival; sealed view hides picks until both submit
  const g=table(4)
  g.pos=[4,5,5,5];g.bank=[10*U,6*U,14*U,12*U];g.jail=[0,0,1,0] // seat 2 is richest but jailed -> must duel seat 3!
  assert.ok(play(g,'roll',null,null,'B',()=>0)) // seat 0 moves 1 -> lands on tile 5
  assert.equal(g.phase,'rps')
  assert.equal(g.rps.a,0);assert.equal(g.rps.b,3);assert.equal(g.rps.tile,5);assert.equal(g.rps.stage,'pick')
  // Sealed privacy & stable rev on first pick
  const rev0=g.rev
  assert.ok(!G.act(g,1,{op:'rps',move:0,extra:0},200)) // spectator rejected
  assert.ok(!G.act(g,0,{op:'rps',move:1,extra:3*U},200)) // extra > 2tr rejected
  assert.ok(G.act(g,0,{op:'rps',move:1,extra:2*U},200)) // seat 0 picks Búa +2tr
  assert.equal(g.rev,rev0) // rev stays stable for concurrent sealed picks
  const v3=G.view(g,3),v0=G.view(g,0)
  assert.equal(v3.rps.submitted,false);assert.equal(v3.rps.picks,undefined);assert.equal(v3.rps.extra,undefined)
  assert.equal(v0.rps.submitted,true)
  // Seat 3 picks Kéo +1tr -> Búa beats Kéo, matched extra = min(2tr, 1tr) = 1tr -> stake = 1tr + 1tr = 2tr!
  assert.ok(G.act(g,3,{op:'rps',move:0,extra:U},250))
  assert.equal(g.rps.stage,'result');assert.equal(g.rps.winner,0);assert.equal(g.rps.matched,U)
  assert.deepEqual(g.rps.delta,[2*U,0,0,-2*U])
  assert.equal(g.bank[0],12*U);assert.equal(g.bank[3],10*U)
  assert.equal(g.history.at(-1).kind,'rps')
  assert.ok(!G.act(g,3,{op:'resume'},300)) // only current turn player can resume
  assert.ok(G.act(g,0,{op:'resume'},300))
  assert.equal(g.phase,'manage');assert.equal(g.rps,null)

  // 2. Tie awards +1tr to both duelists; Bao beats Búa, Kéo beats Bao; 0-cash loser still gives winner +1tr cheer from bank
  const d=table(2)
  d.pos=[4,5];d.bank=[5*U,5*U]
  assert.ok(play(d,'roll',null,null,'B',()=>0)) // lands on 5 -> duel 0 vs 1
  assert.ok(G.act(d,0,{op:'rps',move:2,extra:2*U},200))
  assert.ok(G.act(d,1,{op:'rps',move:2,extra:2*U},210))
  assert.equal(d.rps.winner,-1);assert.deepEqual(d.rps.delta,[U,U]);assert.deepEqual(d.bank,[6*U,6*U])
  // 0-cash loser bank cheer (+1tr to winner) + Kéo(0) beats Bao(2)
  const z=table(2)
  z.pos=[4,5];z.bank=[4*U,0]
  assert.ok(play(z,'roll',null,null,'B',()=>0))
  assert.ok(!G.act(z,1,{op:'rps',move:2,extra:U},200)) // bank=0 -> extra must be 0
  assert.ok(G.act(z,0,{op:'rps',move:0,extra:2*U},200)) // Kéo
  assert.ok(G.act(z,1,{op:'rps',move:2,extra:0},210)) // Bao
  assert.equal(z.rps.winner,0);assert.deepEqual(z.rps.delta,[U,0]);assert.deepEqual(z.bank,[5*U,0])

  // 3. Online wait -> pick -> timeout settle -> resume via tick(), and forfeit cancels cleanly
  const o=table(3)
  o.online=true;o.pos=[4,5,20]
  assert.ok(play(o,'roll',null,null,'B',()=>0))
  assert.equal(o.phase,'rps');assert.equal(o.rps.stage,'wait')
  assert.ok(!G.act(o,0,{op:'rps',move:0,extra:0},100)) // cannot pick during wait
  G.tick(o,o.until+1,()=>0)
  assert.equal(o.rps.stage,'pick')
  G.tick(o,o.until+1,()=>0) // both auto-pick 0 -> tie (+1tr each)
  assert.equal(o.rps.stage,'result');assert.equal(o.rps.winner,-1);assert.deepEqual(o.rps.delta,[U,U,0])
  G.tick(o,o.until+1,()=>0)
  assert.equal(o.phase,'manage');assert.equal(o.rps,null)
  // Forfeit during RPS safely resumes to manage (or end in 2p)
  const f=table(3);f.pos=[4,5,20]
  assert.ok(play(f,'roll',null,null,'B',()=>0))
  assert.equal(f.phase,'rps')
  G.forfeit(f,1,500)
  assert.equal(f.phase,'manage');assert.equal(f.rps,null)
})

test('district combo applies on fly, respects Boy Phố reverse free rent and Jack J97 cap5',()=>{
  // 1. Fly landing on combo plot adds +1tr rent
  const g=table(3)
  g.owner[1]=1;g.owner[2]=1;g.owner[3]=1;g.house[3]=1 // seat 1 has 3 plots in district 0
  g.pos[0]=31
  assert.ok(play(g,'roll',null,null,'B',()=>0)) // lands on 32 (Nội Bài -> fly)
  assert.equal(g.phase,'fly')
  assert.ok(play(g,'fly',3)) // Blue houseRent (3p) = 1tr + 1tr combo = 2tr
  assert.equal(g.last.combo,true);assert.equal(g.last.rent,2*U);assert.equal(g.bank[1],12*U)

  // 2. Boy Phố reverse stays rent-free even on Lv2 combo plot
  const r=table(3)
  r.owner[1]=1;r.owner[2]=1;r.owner[3]=1;r.house[1]=2
  r.pos[0]=5;r.pos[1]=20 // avoid RPS collision
  assert.ok(play(r,'skill')) // Boy Phố Bốc đầu (reverse)
  assert.ok(play(r,'roll',null,null,'R',()=>.55)) // moves back 4 -> tile 1
  assert.equal(r.last.rent,0);assert.equal(r.last.combo,undefined)

  // 3. Jack J97 cap5 still caps combo Lv2 rent (6tr -> 1tr)
  const j=G.start(3,0,0,()=>0)
  G.act(j,0,{op:'pick',target:5},0);G.act(j,1,{op:'pick',target:0},0);G.act(j,2,{op:'pick',target:1},0)
  j.turn=3;j.pos=[62,20,30];j.owner[1]=1;j.owner[2]=1;j.owner[4]=1;j.house[4]=2
  assert.ok(play(j,'skill')) // cap5
  assert.ok(play(j,'roll',null,null,'Y',()=>.4)) // 62+6 -> tile 4 (5tr+1tr=6tr -> capped to 1tr)
  assert.equal(j.last.combo,true);assert.equal(j.last.capped,true);assert.equal(j.last.rent,U)
})

test('7 VND event tiles and 5 evenly-spaced draw tiles resolve accurately across all branches',()=>{
  const R=require('./rules.js'),S=R.step
  const seq=(...vals)=>{let k=0;return ()=>vals[Math.min(k++,vals.length-1)]}
  // Board layout integrity: 40 buyable plots, 5 draw tiles (4 in draws + tile 62), 7 event tiles, zero overlap
  assert.equal(R.plots.filter(Boolean).length,40)
  assert.deepEqual(G.draws,[6,15,21,46])
  assert.deepEqual(G.events,[9,16,24,36,44,57,63])
  for(const t of G.events){assert.ok(!R.plots[t]);assert.ok(!G.draws.includes(t))}

  function landOn(tile,evRoll,setup){
    const g=table(4)
    g.pos=[(tile-1+64)%64,20,20,20] // avoid RPS collisions
    if(setup)setup(g)
    assert.ok(play(g,'roll',null,null,'B',seq(0,0,evRoll)))
    assert.equal(g.pos[0],tile)
    return g
  }

  // Ô 10 Sầm Sơn (±1,5tr, clamped at 0)
  let g=landOn(9,.8)
  assert.equal(g.last.event,3*S);assert.equal(g.last.ev.id,'samsonGood');assert.equal(g.bank[0],11500)
  g=landOn(9,.1,s=>{s.bank[0]=U})
  assert.equal(g.last.event,-3*S);assert.equal(g.last.ev.id,'samsonBad');assert.equal(g.bank[0],0)

  // Ô 17 Ga Hà Nội (+1tr / −500k)
  g=landOn(16,.8)
  assert.equal(g.last.event,U);assert.equal(g.last.ev.id,'gaGood');assert.equal(g.bank[0],11*U)
  g=landOn(16,.2)
  assert.equal(g.last.event,-S);assert.equal(g.last.ev.id,'gaBad');assert.equal(g.bank[0],9500)

  // Ô 25 Điểm đón xe (±500k)
  g=landOn(24,.8)
  assert.equal(g.last.event,S);assert.equal(g.last.ev.id,'busGood');assert.equal(g.bank[0],10500)
  g=landOn(24,.2)
  assert.equal(g.last.event,-S);assert.equal(g.last.ev.id,'busBad');assert.equal(g.bank[0],9500)

  // Ô 37 Vé may mắn (30% 0đ · 40% +500k · 20% +1,5tr · 10% +2,5tr; no card draw)
  for(const [r,id,amt] of [[.1,'lotto0',0],[.5,'lotto1',S],[.8,'lotto2',3*S],[.95,'lotto3',5*S]]){
    g=landOn(36,r,s=>{s.hand[0]=[]})
    assert.equal(g.last.ev.id,id);assert.equal(g.last.event,amt)
    assert.equal(g.bank[0],10*U+amt);assert.equal(g.hand[0].length,0)
  }

  // Ô 45 Bưu điện Bờ Hồ: aid skips safe rival, extracts 500k from richest eligible rival + 500k bank
  g=landOn(44,.2,s=>{s.bank=[8*U,15*U,12*U,9*U];s.safe[1]=true})
  assert.equal(g.last.ev.id,'postAid');assert.equal(g.last.ev.from,2);assert.equal(g.last.event,U)
  assert.deepEqual(g.bank,[9*U,15*U,11500,9*U])
  // Richest player gets stamp +500k instead
  g=landOn(44,.2,s=>{s.bank=[14*U,10*U,10*U,10*U]})
  assert.equal(g.last.ev.id,'postStamp');assert.equal(g.last.event,S);assert.equal(g.bank[0],14500)
  // COD −500k reduces skill cooldown by 1 round (usedAt 2 -> 1, unlocking at round 7 instead of 8)
  g=landOn(44,.8,s=>{s.turn=8;s.usedAt[0]=2}) // round 3, unlocks round 8 -> reduces to round 7
  assert.equal(g.last.ev.id,'postCod');assert.equal(g.last.ev.cd,1);assert.equal(g.last.event,-S)
  assert.equal(g.usedAt[0],1);assert.equal(g.bank[0],9500)
  // COD refunds 0đ when skill is already ready next round (or bank < 500k)
  g=landOn(44,.8,s=>{s.turn=24;s.usedAt[0]=2}) // round 7 -> next round 8 already unlocks!
  assert.equal(g.last.ev.id,'postCodFree');assert.equal(g.last.event,0);assert.equal(g.usedAt[0],2);assert.equal(g.bank[0],10*U)
  g=landOn(44,.8,s=>{s.turn=8;s.usedAt[0]=2;s.bank[0]=0}) // 0đ cannot pay COD
  assert.equal(g.last.ev.id,'postCodFree');assert.equal(g.usedAt[0],2);assert.equal(g.bank[0],0)

  // Ô 58 Hàng Mã: Lantern gives +500k + build discount when own buildable lot exists; else +1tr
  g=landOn(57,.2,s=>{s.owner[1]=0})
  assert.equal(g.last.ev.id,'hmLantern');assert.equal(g.last.event,S);assert.equal(g.discount[0],true);assert.equal(g.bank[0],10500)
  assert.ok(play(g,'build',1)) // Lv1 build 2tr - 2tr = 0đ!
  assert.equal(g.house[1],1);assert.equal(g.bank[0],10500);assert.equal(g.discount[0],false)
  g=landOn(57,.2) // no owned lot -> +1tr cash instead
  assert.equal(g.last.ev.id,'hmLanternCash');assert.equal(g.last.event,U);assert.equal(g.discount[0],false);assert.equal(g.bank[0],11*U)
  // Mask gives +500k & −1 round cooldown when on cooldown; else +1tr
  g=landOn(57,.8,s=>{s.turn=8;s.usedAt[0]=2})
  assert.equal(g.last.ev.id,'hmMask');assert.equal(g.last.ev.cd,1);assert.equal(g.usedAt[0],1);assert.equal(g.bank[0],10500)
  g=landOn(57,.8,s=>{s.turn=8;s.usedAt[0]=-1})
  assert.equal(g.last.ev.id,'hmMaskCash');assert.equal(g.last.event,U);assert.equal(g.bank[0],11*U)

  // Ô 64 Ống heo (bounded hard cap, no jackpot: +500k normal, +1,5tr when wallet ≤ 4tr)
  g=landOn(63,.5,s=>{s.bank[0]=5*U})
  assert.equal(g.last.ev.id,'piggy');assert.equal(g.last.event,S);assert.equal(g.bank[0],5500)
  g=landOn(63,.5,s=>{s.bank[0]=4*U})
  assert.equal(g.last.ev.id,'piggyBoost');assert.equal(g.last.event,3*S);assert.equal(g.bank[0],5500)
})

test('match variants: random resolution, gold district fly rent, and fast 4-round cooldown incl. COD/Mask',()=>{
  const S=require('./rules.js').step
  const seq=(...vals)=>{let k=0;return ()=>vals[Math.min(k++,vals.length-1)]}
  // Random resolves to gold (rng=0.1 -> index 0) and rolls hot=3 (0.4*8=3)
  const rg=G.start(4,0,0,seq(0.1,0.4,0),36,'random')
  assert.equal(rg.variant,'gold');assert.equal(rg.hot,3)
  for(let i=0;i<4;i++)assert.ok(G.act(rg,i,{op:'pick',target:i},0))
  // Fly landing onto gold district tile (tile 25 in district 3) charges +1tr gold rent
  rg.turn=4;rg.pos=[31,0,0,0];rg.owner[25]=1;rg.house[25]=1
  assert.ok(play(rg,'roll',null,null,'B',()=>0)) // steps=1 -> tile 32 (Nội Bài)
  assert.equal(rg.phase,'fly')
  assert.ok(play(rg,'fly',25))
  assert.equal(rg.last.gold,true);assert.equal(rg.last.rent,2*U) // Blue Lv1 (1tr) + gold (1tr)

  // Fast variant: unlocks at round 1, cooldown 4 rounds, and COD (Ô 45) checks 4-round CD window
  const fg=G.start(4,0,0,()=>0,36,'fast')
  assert.deepEqual(G.cooldown(fg),{start:1,rounds:4})
  for(let i=0;i<4;i++)assert.ok(G.act(fg,i,{op:'pick',target:i},0))
  assert.equal(G.round(fg),1)
  assert.ok(G.unlocked(fg,0))
  assert.ok(play(fg,'skill')) // usedAt[0] = 1 -> next unlock round 5
  assert.ok(!G.unlocked(fg,0))
  fg.turn=12;assert.equal(G.round(fg),4);assert.ok(!G.unlocked(fg,0))
  fg.turn=16;assert.equal(G.round(fg),5);assert.ok(G.unlocked(fg,0))
  // COD at round 3 when usedAt=1 (unlocks round 5 -> usedAt+4-1=4 > 3 -> pays -500k and drops usedAt to 0)
  fg.turn=8;fg.current=0;fg.phase='choose';fg.reverse=false;fg.spent=false;fg.usedAt[0]=1;fg.pos[0]=43;fg.bank[0]=10*U
  assert.ok(play(fg,'roll',null,null,'B',seq(0,0,0.8))) // lands on 44 (COD)
  assert.equal(fg.last.ev.id,'postCod');assert.equal(fg.usedAt[0],0);assert.equal(fg.bank[0],9500)
  // At round 4 with usedAt=1 (unlocks next round 5 anyway), COD refunds 0đ
  fg.turn=12;fg.current=0;fg.phase='choose';fg.spent=false;fg.usedAt[0]=1;fg.pos[0]=43;fg.bank[0]=10*U
  assert.ok(play(fg,'roll',null,null,'B',seq(0,0,0.8)))
  assert.equal(fg.last.ev.id,'postCodFree');assert.equal(fg.usedAt[0],1);assert.equal(fg.bank[0],10*U)
})

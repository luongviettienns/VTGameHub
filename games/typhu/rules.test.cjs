const assert=require('node:assert/strict')
const test=require('node:test')
const rules=require('./rules.js')
const U=rules.unit

function play(g,mode,a,b){
  let calls=0
  const m=rules.roll(g,mode,()=>{
    assert.equal(g.phase,'moving')
    return ((calls++===0?a:b)-.5)/6
  })
  assert.equal(calls,2)
  assert.equal(rules.roll(g,'Y'),null)
  assert.ok(rules.arrive(g))
  assert.equal(rules.arrive(g),false)
  return m
}

test('all faces, selection before RNG, yellow bonus, and lap values',()=>{
  for(const count of [2,3,4])for(const mode of rules.modes)
    for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
      const g=rules.create(count)
      g.pos[0]=63
      const m=play(g,mode,a,b)
      assert.equal(m.steps,mode==='R'?a:mode==='B'?b:a+b)
      assert.equal(g.pos[0],m.steps-1)
      assert.equal(m.lap,(count===4?2:3)*U)
      if(mode==='Y')assert.equal(m.bonus,(a===b||a+b>=11?5:0)*rules.step)
    }
})
test('VND money formatter formats k, tr, half-million steps and signs cleanly',()=>{
  assert.equal(rules.money(0),'0đ')
  assert.equal(rules.money(500),'500k')
  assert.equal(rules.money(1000),'1tr')
  assert.equal(rules.money(1500),'1,5tr')
  assert.equal(rules.money(10000),'10tr')
  assert.equal(rules.money(-2500),'−2,5tr')
  assert.equal(rules.moneySigned(500),'+500k')
  assert.equal(rules.moneySigned(-1000),'−1tr')
  assert.equal(rules.moneySigned(0),'0đ')
})
test('first eligible red target up to 6 tiles ahead, exact hit, cap and fallback',()=>{
  const g=rules.create(4)
  g.pos=[0,1,5,8];g.bank[1]=0
  play(g,'R',5,2) // R steps = 5 -> exact hit on seat 2 at tile 5
  assert.deepEqual(g.bank,[12*U,0,8*U,10*U])
  const h=rules.create(3)
  h.pos=[63,0,2]
  play(h,'R',6,1) // R steps = 6 -> passes seat 1 (+1tr) and passes start (+3tr)
  assert.deepEqual(h.bank,[14*U,9*U,10*U])
  const k=rules.create(4)
  k.pos[1]=6;k.bank[1]=U
  assert.equal(play(k,'R',6,2).bonus,0) // R steps = 6 -> reaches rival 6 tiles ahead
  assert.equal(k.bank[0],11*U)
  assert.equal(play(rules.create(3),'R',6,2).bonus,U)
})
test('duel red uses shortest distance before movement',()=>{
  for(const d of [1,9,10,54,55,63])for(const a of [3,4]){
    const g=rules.create(2)
    g.pos[1]=d
    assert.equal(play(g,'R',a,1).bonus,Number(a===4&&[10,54].includes(d))*U)
  }
  const g=rules.create(2)
  g.pos[1]=4
  assert.equal(play(g,'R',4,1).stolen,U) // R steps = 4 -> steals from rival at 4
})
test('blue prices and rent depend on the number of players and house level',()=>{
  for(const n of [2,3,4]){
    const g=rules.create(n)
    play(g,'B',6,4) // B steps = 4 -> tile 4 (plot)
    assert.ok(rules.buy(g));assert.equal(g.bank[0],9*U)
    assert.ok(!rules.buy(g))
    assert.ok(rules.build(g,4));assert.equal(g.house[4],1);assert.equal(g.bank[0],7*U)
    assert.ok(!rules.build(g,4)) // 1 build per turn
    rules.finish(g)
    const m=play(g,'B',1,4) // seat 1 B steps = 4 -> tile 4 (Lv1 house)
    assert.equal(m.rent,(n===2?2:1)*U)
    rules.finish(g)
    // Upgrade tile 4 from Lv1 -> Lv2 (costs 3tr)
    g.current=0;g.phase='manage';g.built=false;g.last={price:2*U,landRent:U,houseRent:3*U,villaRent:5*U}
    assert.ok(rules.canBuild(g,4))
    assert.ok(rules.build(g,4));assert.equal(g.house[4],2);assert.equal(g.bank[0],((n===2?9:8)-3)*U)
    assert.ok(!rules.canBuild(g,4))
    // Blue rent on Lv2: 4tr in 2p, 3tr in 3-4p; Red/Yellow rent on Lv2: 5tr
    const b2=rules.create(n);b2.owner[4]=1;b2.house[4]=2
    assert.equal(play(b2,'B',1,4).rent,(n===2?4:3)*U)
    const r2=rules.create(n);r2.owner[4]=1;r2.house[4]=2
    assert.equal(play(r2,'R',4,1).rent,5*U)
    const h=rules.create(n)
    h.owner[4]=1
    assert.equal(play(h,'B',1,4).rent,0)
  }
})
test('liquidate level 2 before level 1 before land and pay no more than available',()=>{
  const g=rules.create(3)
  g.bank[0]=0
  g.owner[4]=0;g.owner[5]=0;g.house[5]=2
  g.owner[8]=1;g.house[8]=2 // rent 5tr on R
  g.pos[0]=5
  play(g,'R',3,5) // R steps = 3 -> tile 8 (Lv2, rent 5tr, no a>=4 bonus)
  // Sells Lv2->Lv1 (+2tr), Lv1->0 (+2tr), then land tile 4 (+2tr) = 6tr -> pays 5tr, keeps 1tr
  assert.equal(g.house[5],0)
  assert.equal(g.owner[4],-1)
  assert.equal(g.owner[5],0)
  assert.deepEqual(g.bank,[U,15*U,10*U])
  const k=rules.create(2)
  k.bank[0]=U;k.owner[4]=1;k.house[4]=1
  assert.equal(play(k,'R',4,1).rent,U)
  assert.deepEqual(k.bank,[0,11*U])
})
test('round rotation, terminal state, Lv2 ranking and ties',()=>{
  for(const count of [2,3,4]){
    const g=rules.create(count,1)
    assert.equal(rules.rounds(g),rules.defaultRounds)
    assert.equal(rules.defaultRounds,36)
    assert.deepEqual(rules.roundRange,[12,60])
    assert.deepEqual(rules.roundPresets,[20,36,48,56])
    for(let i=0;i<count*rules.rounds(g);i++){
      assert.equal(g.current,(1+Math.floor(i/count)+i%count)%count)
      assert.equal(rules.finish(g),false)
      play(g,'B',1,1)
      assert.ok(rules.finish(g))
    }
    assert.equal(g.phase,'over')
    assert.equal(rules.roll(g,'Y'),null)
    assert.ok(rules.ranking(g).every(p=>p.winner))
    g.owner[1]=0;g.house[1]=2;g.bank[0]-=6*U // land(+2tr) + 2*house(+4tr) = +6tr net 0, wins tiebreak on land/houses
    const ranked=rules.ranking(g)
    assert.equal(ranked[0].i,0)
    assert.equal(ranked[0].houses,2)
    assert.deepEqual(ranked.filter(p=>p.winner).map(p=>p.i),[0])
  }
})
test('custom round counts and validation bounds',()=>{
  for(const [count,total] of [[2,12],[3,36],[4,60]]){
    const g=rules.create(count,0,total)
    assert.equal(rules.rounds(g),total)
    for(let i=0;i<count*total;i++){
      play(g,'B',1,1)
      assert.ok(rules.finish(g))
    }
    assert.equal(g.phase,'over')
  }
  for(const bad of [0,11,61,12.5,NaN,'36']){
    assert.throws(()=>rules.create(2,0,bad))
  }
})
test('district combo (>=3 plots in same district) adds +1tr rent while keeping Blue free land & drops on liquidation',()=>{
  const g=rules.create(3)
  // District 0 plots: 1,2,3,4,5. Two plots -> no combo
  g.owner[1]=1;g.owner[2]=1
  assert.equal(rules.districtCount(g,1,1),2)
  assert.equal(rules.hasCombo(g,1),false)
  g.pos[0]=0;g.owner[4]=1;g.house[4]=0 // now 3 plots in district 0 (1,2,4) -> combo active!
  assert.equal(rules.districtCount(g,1,4),3)
  assert.equal(rules.hasCombo(g,4),true)
  // Red dice on unbuilt combo plot: landRent 1tr + 1tr combo = 2tr
  let m=play(g,'R',4,1) // steps=4 -> tile 4
  assert.equal(m.combo,true);assert.equal(m.rent,2*U)
  // Blue dice on unbuilt combo plot stays 0đ ("Miễn thuê đất")
  g.phase='choose';g.pos[0]=0
  m=play(g,'B',1,4) // steps=4 -> tile 4
  assert.equal(m.combo,undefined);assert.equal(m.rent,0)
  // Blue dice on Lv1 house in combo district: houseRent 1tr (3p) + 1tr combo = 2tr
  g.phase='choose';g.pos[0]=0;g.house[4]=1
  m=play(g,'B',1,4)
  assert.equal(m.combo,true);assert.equal(m.rent,2*U)
  // Yellow dice on Lv2 villa in combo district: villaRent 5tr + 1tr combo = 6tr
  g.phase='choose';g.pos[0]=62;g.house[4]=2
  m=play(g,'Y',3,3) // steps=6 -> (62+6)%64 = 4
  assert.equal(m.combo,true);assert.equal(m.rent,6*U)
  // Liquidating one plot in district 0 drops combo immediately
  g.bank[1]=0;g.house[4]=0
  rules.pay(g,1,2*U) // sells tile 1 (first plot in board order) -> seat 1 now owns only 2 plots in district 0
  assert.equal(rules.districtCount(g,1,4),2)
  assert.equal(rules.hasCombo(g,4),false)
})

test('match variants (classic/gold/fast/combo/random) validate, boost gold & combo rents, and preserve Blue & cap rules',()=>{
  assert.deepEqual(rules.variants,['classic','gold','fast','combo'])
  assert.deepEqual(rules.variantPresets,['classic','gold','fast','combo','random'])
  assert.equal(rules.defaultVariant,'classic')
  assert.ok(rules.validVariant('gold')&&!rules.validVariant('random')&&rules.validVariant('random',true)&&!rules.validVariant('bad',true))

  // Gold district (hot=1 -> tiles 8..15): +1tr rent, stacks with combo (+1tr), respects Blue free land & Jack cap
  const g=rules.create(3,0,36,'gold',1)
  assert.equal(g.variant,'gold');assert.equal(g.hot,1)
  assert.equal(rules.create(3,0,36,'classic',1).hot,-1)
  g.owner[9]=1 // tile 9 is event (non-plot), tile 10,11,12 are plots in district 1
  g.owner[10]=1;g.house[10]=0;g.pos[0]=6
  let m=play(g,'R',4,1) // steps=4 -> tile 10 (landRent 1tr + gold 1tr = 2tr)
  assert.equal(m.gold,true);assert.equal(m.rent,2*U)
  // Blue unbuilt in gold district stays 0đ
  g.phase='choose';g.pos[0]=6
  m=play(g,'B',1,4)
  assert.equal(m.gold,undefined);assert.equal(m.rent,0)
  // Stack gold (+1tr) + combo (+1tr) on Lv1 house (houseRent 3tr -> 5tr)
  g.phase='choose';g.pos[0]=6;g.owner[11]=1;g.owner[12]=1;g.house[10]=1
  m=play(g,'R',4,1)
  assert.equal(m.gold,true);assert.equal(m.combo,true);assert.equal(m.rent,5*U)
  // Jack cap5 caps stacked gold+combo Lv2 rent (7tr -> 1tr)
  g.phase='choose';g.pos[0]=6;g.house[10]=2;g.cap=[true,false,false]
  m=play(g,'R',4,1)
  assert.equal(m.gold,true);assert.equal(m.combo,true);assert.equal(m.capped,true);assert.equal(m.rent,U)

  // Săn Combo variant adds +2tr instead of +1tr on combo tiles (and drops on liquidation)
  const c=rules.create(3,0,36,'combo')
  c.owner[1]=1;c.owner[2]=1;c.owner[4]=1;c.house[4]=1;c.pos[0]=0
  m=play(c,'R',4,1) // 3tr houseRent + 2tr combo = 5tr
  assert.equal(m.combo,true);assert.equal(m.rent,5*U)
})

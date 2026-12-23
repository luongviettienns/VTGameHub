const assert=require('node:assert/strict')
const test=require('node:test')
const rules=require('./rules.js')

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
      assert.equal(m.lap,count===4?2:3)
      if(mode==='Y')assert.equal(m.bonus,Number(a===b||a+b>=11))
    }
})
test('first eligible red target, exact hit, cap and fallback',()=>{
  const g=rules.create(4)
  g.pos=[0,1,2,5];g.bank[1]=0
  play(g,'R',2,5)
  assert.deepEqual(g.bank,[12,0,8,10])
  const h=rules.create(3)
  h.pos=[63,0,2]
  play(h,'R',3,1)
  assert.deepEqual(h.bank,[14,9,10]) // +1 from the first target and +3 for passing start
  const k=rules.create(4)
  k.pos[1]=6;k.bank[1]=1
  assert.equal(play(k,'R',6,2).bonus,0)
  assert.equal(k.bank[0],11)
  assert.equal(play(rules.create(3),'R',6,2).bonus,1)
})
test('duel red uses shortest distance before movement',()=>{
  for(const d of [1,7,8,56,57,63])for(const a of [3,4]){
    const g=rules.create(2)
    g.pos[1]=d
    assert.equal(play(g,'R',a,1).bonus,Number(a===4&&[8,56].includes(d)))
  }
  const g=rules.create(2)
  g.pos[1]=4
  assert.equal(play(g,'R',4,1).stolen,1)
})
test('blue prices and rent depend on the number of players',()=>{
  for(const n of [2,3,4]){
    const g=rules.create(n)
    play(g,'B',6,1)
    assert.ok(rules.buy(g));assert.equal(g.bank[0],9)
    assert.ok(!rules.buy(g))
    assert.ok(rules.build(g,1));assert.equal(g.bank[0],7)
    assert.ok(!rules.build(g,1))
    rules.finish(g)
    const m=play(g,'B',4,1)
    assert.equal(m.rent,n===2?2:1)
    const h=rules.create(n)
    h.owner[1]=1
    assert.equal(play(h,'B',1,1).rent,0)
  }
})
test('liquidate houses before land and pay no more than available',()=>{
  const g=rules.create(3)
  g.bank[0]=0
  g.owner[4]=0;g.owner[5]=0;g.house[5]=true
  g.owner[1]=1;g.house[1]=true
  play(g,'R',1,5)
  assert.equal(g.house[5],false)
  assert.equal(g.owner[4],-1)
  assert.equal(g.owner[5],0)
  assert.deepEqual(g.bank,[1,13,10])
  const k=rules.create(2)
  k.bank[0]=1;k.owner[1]=1;k.house[1]=true
  assert.equal(play(k,'R',1,1).rent,1)
  assert.deepEqual(k.bank,[0,11])
})
test('round rotation, terminal state and ties',()=>{
  for(const count of [2,3,4]){
    const g=rules.create(count,1)
    assert.equal(rules.rounds(g),rules.defaultRounds)
    for(let i=0;i<count*rules.rounds(g);i++){
      assert.equal(g.current,(1+Math.floor(i/count)+i%count)%count)
      assert.equal(rules.finish(g),false)
      play(g,'B',1,1)
      assert.ok(rules.finish(g))
    }
    assert.equal(g.phase,'over')
    assert.equal(rules.roll(g,'Y'),null)
    assert.ok(rules.ranking(g).every(p=>p.winner))
    g.owner[1]=0;g.bank[0]-=2
    assert.deepEqual(rules.ranking(g).filter(p=>p.winner).map(p=>p.i),[0])
  }
})
test('custom round counts and validation bounds',()=>{
  for(const [count,total] of [[2,12],[3,25],[4,16]]){
    const g=rules.create(count,0,total)
    assert.equal(rules.rounds(g),total)
    for(let i=0;i<count*total;i++){
      play(g,'B',1,1)
      assert.ok(rules.finish(g))
    }
    assert.equal(g.phase,'over')
  }
  for(const bad of [0,5,51,12.5,NaN,'20']){
    assert.throws(()=>rules.create(2,0,bad))
  }
})

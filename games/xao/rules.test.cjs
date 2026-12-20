const test = require('node:test')
const assert = require('node:assert/strict')
const X = require('./rules')
const start = (n) => X.start(n, 0, () => 0)
function go(g, type, i = g.turn, card = g.hands[i][0], claim = X.rank(card)) {
  assert.equal(
    X.act(g, i, { type, card, claim }, g.unlock, () => 0),
    true,
  )
}
function final(n, lie = true) {
  const g = start(n)
  g.pile.push(...g.hands[0].splice(1))
  go(g, 'play', 0, g.hands[0][0], (X.rank(g.hands[0][0]) + Number(lie)) % 13)
  return g
}
test('both challenge outcomes share one lock across seats, including a mid-shot reconnect', () => {
  for (const lie of [true, false]) for (const lives of [2, 1]) {
    const g = start(4)
    const card = g.hands[0][0]
    go(g, 'play', 0, card, (X.rank(card) + Number(lie)) % 13)
    const caller = g.turn
    const loser = lie ? 0 : caller
    g.life[loser] = lives
    const at = g.unlock
    go(g, 'call', caller)
    const ms = lives === 2 ? 4300 : 5800
    assert.equal(g.unlock, at + ms)
    for (let i = 0; i < 4; i++) {
      const v = X.view(g, i, at + 3000)
      assert.equal(v.event.loser, loser)
      assert.equal(v.event.lifeBefore, lives)
      assert.equal(v.lock, ms - 3000)
      assert.equal(v.life[loser], lives - 1)
      assert.equal(X.view(g, i, g.unlock).event, null)
    }
    assert.equal(X.act(g, g.turn, {type:'play',card:g.hands[g.turn][0],claim:0}, g.unlock - 1), false)
    const seen = Array(4).fill(at + 3300)
    seen[g.turn] = at - 300
    X.tick(g, at + 3300, seen)
    assert.equal(X.view(g, loser, at + 4400).lock, ms - 3300)
    X.tick(g, at + 4400, seen.fill(at + 4400))
    X.tick(g, at + 7400, seen.fill(at + 7400))
    assert.equal(X.view(g, loser, at + 7400).lock, ms - 3300)
    assert.equal(X.view(g, loser, g.unlock).remaining, 15000)
  }
})
test('final bluff with no stock preserves the previous bruise for the cinematic', () => {
  for (const life of [1, 2]) {
    const g = final(4)
    g.life[0] = life
    go(g, 'call', 1)
    const v = X.view(g, 1, g.unlock - 1)
    assert.equal(v.event.empty, true)
    assert.equal(v.event.lifeBefore, life)
    assert.equal(v.life[0], 0)
  }
})
test('private deal, no hidden value or discarded hand in projection', () => {
  const g = start(4)
  assert.deepEqual(
    g.hands.map((h) => h.length),
    [13, 13, 13, 13],
  )
  const card = g.hands[0][0]
  go(g, 'play')
  const a = X.view(g, 1, g.unlock - 1)
  assert.deepEqual(a.event, { type: 'play', i: 0, ms: 520 })
  g.pile[0] = g.hands[0][0]
  assert.deepEqual(X.view(g, 1, g.unlock - 1), a)
  g.pile[0] = card
  X.forfeit(g, 1, g.unlock)
  assert.deepEqual(X.view(g, 1, g.unlock).hand, [])
  assert.equal(X.act(g, 1, { type: 'call' }, g.unlock), false)
})
test('recycle requires two, next opener follows original seat even if caller wins', () => {
  const g = start(4)
  go(g, 'play')
  assert.equal(X.act(g, 3, { type: 'pass' }, g.unlock), false)
  go(g, 'play')
  go(g, 'pass')
  assert.equal(g.stock.length, 1)
  assert.equal(g.opener, 3)
  go(g, 'play')
  go(g, 'call')
  assert.equal(g.opener, 2)
  assert.equal(g.life[2], 1)
  assert.equal(X.view(g, 0, g.unlock).event, null)
})
test('duel uses up all 26 draws, then never recycles', () => {
  const g = start(2)
  for (let j = 0; j < 26; j++) {
    go(g, 'play')
    go(g, 'pass')
  }
  go(g, 'play')
  assert.equal(g.stock.length, 0)
  assert.equal(X.act(g, 1, { type: 'pass' }, g.unlock), false)
})
test('first eligible caller wins race, final lie replacement only from stock', () => {
  const g = final(3)
  assert.equal(X.act(g, 0, { type: 'call' }, g.unlock), false)
  const t = g.unlock
  go(g, 'call', 1)
  assert.equal(X.act(g, 2, { type: 'call' }, t), false)
  assert.equal(g.life[0], 1)
  assert.equal(g.hands[0].length, 1)
  const h = final(4)
  go(h, 'call', 2)
  assert.equal(h.life[0], 0)
  assert.equal(h.stock.length, 0)
  assert.equal(h.pile.length, 13)
  const k = final(3, false)
  go(k, 'call', 2)
  assert.equal(k.winner, 0)
  assert.equal(k.life[2], 1)
  const l = final(2)
  X.tick(l, l.deadline)
  assert.equal(l.winner, 0)
})
test('pause freezes final clock, resume retains budget and forfeit ends duel', () => {
  const g = final(2),
    t = g.unlock
  X.tick(g, t, [t, t - 3600])
  assert.ok(g.paused)
  X.tick(g, t + 5000, [t + 5000, t + 5000])
  X.tick(g, t + 8000, [t + 8000, t + 8000])
  assert.equal(g.deadline, t + 13000)
  assert.equal(g.grace[1], 24900)
  X.tick(g, t + 38000, [t + 38000, t + 8000])
  assert.equal(g.winner, 0)
})
test('AFK opener and responder take legal actions, spectator cannot call', () => {
  const g = start(3)
  X.tick(g, g.deadline)
  assert.equal(g.phase, 'play')
  X.tick(g, g.deadline)
  assert.equal(g.phase, 'open')
  assert.equal(g.stock.length, 12)
  const h = final(3)
  X.forfeit(h, 2, h.unlock)
  assert.equal(X.act(h, 2, { type: 'call' }, h.unlock), false)
})
test('duel after elimination keeps dead hand locked, no recycle, no spectator moves', () => {
  const g = start(3),
    locked = g.hands[2].slice()
  X.forfeit(g, 2, g.unlock)
  g.pile.push(...g.stock.splice(0))
  go(g, 'play')
  assert.equal(X.act(g, g.turn, { type: 'pass' }, g.unlock), false)
  assert.equal(X.act(g, 2, { type: 'call' }, g.unlock), false)
  assert.deepEqual(g.hands[2], locked)
  assert.equal(g.turn, 1)
})
test('a last lie on one life eliminates without consuming stock', () => {
  const g = final(2)
  g.life[0] = 1
  go(g, 'call', 1)
  assert.equal(g.winner, 1)
  assert.equal(g.stock.length, 26)
})
test('two timeouts per seat allow manual takeover after a bot move', () => {
  const g = start(2)
  g.idle[0] = 1
  X.tick(g, g.deadline)
  assert.equal(g.auto[0], true)
  go(g, 'pass')
  go(g, 'play')
  X.tick(g, g.unlock + 1300, null, () => 0)
  assert.equal(g.event.i, 0)
  go(g, 'manual', 0)
  assert.equal(g.auto[0], false)
})
test('losing an opener skips the seat and expired action is rejected', () => {
  const g = start(4)
  X.forfeit(g, 0, 0)
  assert.equal(g.opener, 3)
  assert.equal(X.act(g, 3, { type: 'play', card: g.hands[3][0], claim: 0 }, g.deadline), false)
})

test('simultaneous expiry never awards the last seat a win', () => {
  for (const n of [2,3,4]) {
    const g = start(n)
    const seen = Array(n).fill(0)
    X.tick(g,3600,seen)
    X.tick(g,33500,seen)
    assert.equal(g.phase,'end')
    assert.equal(g.winner,null)
    assert.equal(g.life.some(Boolean),false)
  }
})

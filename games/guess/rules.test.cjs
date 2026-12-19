const test = require('node:test')
const assert = require('node:assert/strict')
const R = require('./rules.js')
const decks = ['night', 'trail', 'studio'].map((id) =>
  require('../../shared/decks/' + id + '.json'),
)
const d = decks[0]
test('Bot recovers after one mistaken answer without repeating failed guesses', () => {
  const g = R.start(['Player', 'Bot'], [0, 1], d)
  g.turn = g.first = 1
  g.seats[0].secret = 0
  const guesses = new Set()
  let replies = 0
  for (let step = 0; step < 150 && !g.seats[1].done; step++) {
    const i = R.actor(g)
    let a
    if (i === 1) {
      a = R.bot(g, d)
      if (a.kind === 'guess') {
        assert.ok(!guesses.has(a.value))
        guesses.add(a.value)
      }
    } else if (g.phase === 'answer') {
      const correct = R.reply(g, d)
      a = { kind: 'reply', value: replies++ === 1 ? !correct : correct }
    } else if (g.phase === 'turn') a = { kind: 'ask', value: 0 }
    else a = { kind: 'fold', value: [] }
    assert.ok(R.act(g, i, a, d))
  }
  assert.ok(g.seats[1].miss > 0)
  assert.ok(g.seats[1].done)
  assert.ok(!('wrong' in R.status(g, 0).seats[1]))
})
test('Only the host can switch, old actions cannot affect the new game', () => {
  const api = require('../../shared/rooms.cjs')
  const { code, key } = api({ op: 'create', name: 'A' }, 'ember')
  const b = api({ op: 'join', code, name: 'B' }, 'guess')
  assert.equal(b.mode, 'ember')
  const change = { op: 'switch', code, key, target: 'guess', match: 0 }
  assert.throws(() => api({ ...change, key: b.key }, 'ember'))
  const ready = (page, match) => {
    for (const k of [key,b.key]) api({op:'sync',code,key:k,ready:true,match},page)
  }
  assert.throws(() => api({ op: 'start', code, key, match: 0 }, 'ember'))
  ready('ember', 0)
  api({ op: 'start', code, key, match: 0 }, 'ember')
  assert.throws(() => api(change, 'ember'))
  change.match = 1
  assert.throws(() => api(change, 'ember'))
  api({ ...change, confirmEnd: true }, 'ember')
  assert.equal(api({ op: 'sync', code, key: b.key }, 'ember').mode, 'guess')
  ready('guess', 2)
  const next = api({ op: 'start', code, key, match: 2 }, 'guess')
  assert.equal(next.state.phase, 'turn')
  assert.throws(() => api({ op: 'act', code, key, action: 'draw', match: 1, rev: 0 }, 'ember'))
})
test('Browser catalog matches the three server decks', () => {
  const fs = require('node:fs')
  const vm = require('node:vm')
  const file = require.resolve('../../shared/decks/catalog.js')
  const catalog = vm.runInNewContext(fs.readFileSync(file, 'utf8') + '\nDECKS')
  assert.deepEqual(structuredClone(catalog), decks)
})
test('Lobby seats expire before kickoff, without disturbing a running match', (t) => {
  const rooms = (body) => require('../../shared/rooms.cjs')(body, 'guess')
  let now = 1000
  t.mock.method(Date, 'now', () => now)
  const { code, key } = rooms({ op: 'create', deck: 'night', name: 'A' })
  const join = (name) => rooms({ op: 'join', code, name })
  const host = (op) => rooms({ op, code, key, match: 0, ready:true })
  const b = join('B')
  now += 4000
  assert.throws(() => host('start'))
  assert.equal(host('sync').names.length, 2)
  now += 56000
  assert.throws(() => host('start'))
  assert.deepEqual(host('sync').names, ['A'])
  assert.throws(() => rooms({ op: 'sync', code, key: b.key }))
  const c = join('C')
  const next = join('D')
  rooms({ op: 'leave', match: 0, code, key: c.key })
  assert.equal(rooms({ op: 'sync', code, key: next.key, match:0,ready:true }).i, 1)
  assert.deepEqual(host('start').names, ['A', 'D'])
  assert.throws(() => host('lobby'))
  now += 61000
  assert.equal(host('sync').state.seats.length, 2)
})
test('A reply must arrive before the deadline even without a timer tick', () => {
  for (const elapsed of [44999, 45000, 45100]) {
    const g = setup(2)
    R.act(g, 0, { kind: 'ask', value: 0 }, d, 100)
    const accepted = R.act(g, 1, { kind: 'reply', value: true }, d, 100 + elapsed)
    assert.equal(accepted, elapsed < 45000)
    assert.equal(g.phase, 'edit')
    assert.equal(g.answer, accepted ? true : null)
    assert.equal(g.rev, 2)
  }
})
function setup(n = 4) {
  const g = R.start(['A', 'B', 'C', 'D'].slice(0, n), [1, 2, 3, 4], d)
  g.first = g.turn = 0
  return g
}
test('Private boards stay private after folding and when seats share a secret', () => {
  const g = setup()
  g.seats[1].secret = g.seats[0].secret
  assert.ok(R.act(g, 0, { kind: 'ask', value: 1 }, d))
  assert.ok(!R.act(g, 2, { kind: 'reply', value: true }, d))
  assert.ok(R.act(g, 1, { kind: 'reply', value: true }, d))
  assert.ok(!R.act(g, 1, { kind: 'fold', value: [1] }, d))
  assert.ok(R.act(g, 0, { kind: 'fold', value: [2, 5] }, d))
  const v = R.status(g, 1)
  assert.deepEqual(R.status(g, 0).seats[0].folded, [2, 5])
  assert.ok(!('secret' in v.seats[0]) && !('folded' in v.seats[0]))
  assert.equal(v.turn, 1)
})
test('Finish the full round, ties stay possible, wrong guess forces a question', () => {
  const g = setup(2)
  const guess = (i, j, miss) =>
    R.act(g, i, { kind: 'guess', value: (g.seats[j].secret + miss) % 24 }, d)
  assert.ok(guess(0, 1, 1))
  assert.ok(guess(1, 0, 1))
  assert.ok(!guess(0, 1, 0))
  for (const i of [0, 1]) {
    R.act(g, i, { kind: 'ask', value: 1 }, d)
    R.act(g, 1 - i, { kind: 'reply', value: true }, d)
    R.act(g, i, { kind: 'fold', value: [] }, d)
  }
  assert.ok(guess(0, 1, 0))
  assert.equal(g.phase, 'turn')
  assert.ok(guess(1, 0, 0))
  assert.equal(g.phase, 'end')
  assert.deepEqual(
    g.seats.map((p) => p.done),
    [3, 3],
  )
})
test('An absent respondent pauses the clock, then the remaining time expires with no answer', () => {
  const g = setup()
  R.act(g, 0, { kind: 'ask', value: 0 }, d, 100)
  R.tick(g, d, [5100, 100, 5100, 5100], 5100)
  assert.equal(R.status(g, 0, 15200).remaining, 40000)
  R.tick(g, d, [15200, 15200, 15200, 15200], 15200)
  R.tick(g, d, null, 55199)
  assert.equal(g.phase, 'answer')
  R.tick(g, d, null, 55200)
  assert.equal(g.phase, 'edit')
  assert.equal(g.answer, null)
})
test('Bots complete all 3 original decks for two, three and four seats', () => {
  for (const deck of decks)
    for (let n = 2; n <= 4; n++)
      for (let game = 0; game < 20; game++) {
        const g = setup(n)
        g.deck = deck.id
        for (let j = 0; g.phase !== 'end' && j < 600; j++)
          assert.ok(R.act(g, R.actor(g), R.bot(g, deck), deck))
        assert.equal(g.phase, 'end')
      }
})

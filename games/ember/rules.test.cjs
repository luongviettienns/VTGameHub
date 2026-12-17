const { test } = require('node:test')
const assert = require('node:assert/strict')
const E = require('./rules')
function setup() {
  const g = E.start(['A', 'B', 'C'])
  g.turn = 0
  return g
}
test('Private peek, forced ice use and secret reinsertion', () => {
  const g = setup()
  g.players[0].hand = ['ice', 'look']
  g.deck = ['coal', 'wind', 'coal']
  assert.equal(E.act(g, 0, 'look'), true)
  assert.deepEqual(E.view(g, 0).peek, g.deck)
  assert.deepEqual(E.view(g, 1).peek, [])
  assert.equal(E.act(g, 1, 'ok'), false)
  assert.equal(E.act(g, 0, 'ok'), true)
  E.act(g, 0, 'draw')
  assert.equal(g.phase, 'hide')
  assert.equal(E.act(g, 0, 'at:3'), false)
  const copy = structuredClone(g)
  E.act(g, 0, 'at:0')
  E.act(copy, 0, 'at:2')
  assert.deepEqual(E.view(g, 1), E.view(copy, 1))
  assert.notDeepEqual(g.deck, copy.deck)
})
test('Debt stacks, skip pays one, hook allows only target to block', () => {
  const g = setup()
  g.players[0].hand = ['push', 'wall']
  g.players[1].hand = ['push']
  g.players[2].hand = ['skip', 'hook']
  E.act(g, 0, 'push')
  E.act(g, 1, 'push')
  E.act(g, 2, 'skip')
  assert.equal(g.due, 2)
  E.act(g, 2, 'hook:0')
  assert.equal(E.act(g, 2, 'draw'), false)
  assert.equal(E.act(g, 1, 'allow'), false)
  assert.equal(E.act(g, 0, 'block'), true)
  assert.equal(E.actor(g), 2)
  assert.equal(g.players[2].hand.length, 0)
})
test('Heat at four invokes all 16 events individually', () => {
  for (const k of Object.keys(E.events)) {
    const g = setup()
    g.heat = 3
    g.events = [k]
    g.deck.unshift('wind')
    E.act(g, 0, 'draw')
    assert.equal(g.event, k)
    assert.equal(g.heat, k === 'echo' ? 2 : 0)
    assert.equal(g.due, k === 'rush' ? 2 : 1)
    assert.equal(g.turn, k === 'reverse' ? 2 : 1)
  }
})
test('Public bomb ratio and private reordering with a short pile', () => {
  const g = setup()
  for (const d of [['coal'], ['wind', 'coal'], ['wind', 'skip', 'coal']]) {
    g.deck = [...d]
    g.players[0].hand = ['sort']
    assert.equal(E.view(g, 0).bombs, 1)
    E.act(g, 0, 'sort')
    assert.deepEqual(E.view(g, 0).peek, d)
    assert.deepEqual(E.view(g, 1).peek, [])
    assert.equal(E.act(g, 0, 'order:00'), false)
    assert.ok(E.act(g, 0, E.view(g, 0).actions.at(-1)))
    assert.deepEqual(g.deck, [...d].reverse())
  }
})
test('Aim transfers debt, clear skips all, swap preserves middle cards', () => {
  const g = setup()
  g.players[0].hand = ['swap', 'aim']
  g.players[2].hand = ['clear']
  g.deck = ['coal', 'wind', 'deep']
  g.due = 3
  E.act(g, 0, 'swap')
  assert.deepEqual(g.deck, ['deep', 'wind', 'coal'])
  assert.equal(E.act(g, 0, 'aim:0'), false)
  E.act(g, 0, 'aim:2')
  assert.equal(g.turn, 2)
  assert.equal(g.due, 4)
  E.act(g, 2, 'clear')
  assert.equal(g.turn, 0)
  assert.equal(g.due, 1)
  assert.equal(g.deck.length, 3)
})
test('1500 simulated games conserve hot coals and end with one survivor', () => {
  for (let n = 2; n <= 4; n++)
    for (let t = 0; t < 500; t++) {
      const g = E.start(Array(n).fill('Guest'))
      while (g.phase !== 'end') {
        assert.ok(g.rev < 1000)
        assert.equal(
          g.deck.filter((k) => k === 'coal').length +
            Number(g.phase === 'hide'),
          g.players.filter((p) => p.alive).length - 1,
        )
        assert.equal(E.act(g, E.actor(g), E.bot(g)), true)
      }
      assert.equal(g.players.filter((p) => p.alive).length, 1)
    }
})

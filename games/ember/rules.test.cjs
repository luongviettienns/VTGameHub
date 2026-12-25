const { test } = require('node:test')
const assert = require('node:assert/strict')
const E = require('./rules')
function setup() {
  const g = E.start(['A', 'B', 'C'])
  g.turn = 0
  return g
}
test('Private peek, manual ice use and secret reinsertion', () => {
  const g = setup()
  g.players[0].hand = ['ice', 'look']
  g.deck = ['coal', 'wind', 'coal']
  assert.equal(E.act(g, 0, 'look'), true)
  assert.deepEqual(E.view(g, 0).peek, g.deck)
  assert.deepEqual(E.view(g, 1).peek, [])
  assert.equal(E.act(g, 1, 'ok'), false)
  assert.equal(E.act(g, 0, 'ok'), true)
  E.act(g, 0, 'draw')
  assert.equal(g.phase, 'defuse')
  assert.ok(E.act(g, 0, 'ice'))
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
    assert.equal(E.view(g, 0).bombs, Math.min(3, d.length))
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
test('1500 simulated games conserve bombs and end with one survivor', () => {
  for (let n = 2; n <= 4; n++)
    for (let t = 0; t < 500; t++) {
      const g = E.start(Array(n).fill('Guest'))
      let extras = 0,
        eliminated = 0
      while (g.phase !== 'end') {
        assert.ok(g.rev < 1000)
        assert.equal(
          g.deck.filter((k) => k === 'coal').length +
            Number(['hide', 'defuse'].includes(g.phase)) +
            g.players.flatMap(p => p.hand).filter(k => k === 'coal').length +
            (g.contributions || []).filter(k => k === 'coal').length,
          n - eliminated + extras,
        )
        const action = E.bot(g)
        if (action.startsWith('place:')) extras += 3
        assert.ok(extras <= 3)
        assert.equal(E.act(g, E.actor(g), action), true)
        if (g.move.out != null) eliminated += g.move.outs ? g.move.outs.length : 1
        const held = g.players.filter((p) => p.hand.includes('coal'))
        assert.ok(held.every(p => p.hand.filter(k => k === 'coal').length === 1))
        if (held.length) assert.ok(g.deck.includes('coal'))
        assert.ok(g.phase === 'end' || E.view(g, E.actor(g)).actions.length)
      }
      assert.equal(g.players.filter((p) => p.alive).length, 1)
    }
})

test('Simultaneous double elimination via blocked trade conserves bombs and records both seats in move.outs', () => {
  const g = E.start(['A', 'B', 'C'])
  g.turn = 0
  g.phase = 'play'
  g.players[0].hand = ['coal', 'trade']
  g.players[1].hand = ['wall', 'coal']
  g.players[2].hand = ['look', 'skip']
  const startCoals = g.deck.filter((k) => k === 'coal').length + 2
  assert.equal(E.act(g, 0, 'trade:1'), true)
  assert.equal(g.phase, 'block')
  assert.equal(E.act(g, 1, 'block'), true)
  assert.deepEqual(g.players.map((p) => p.alive), [false, false, true])
  assert.deepEqual(g.move.outs, [0, 1])
  assert.equal(g.move.out, 1)
  assert.equal(g.phase, 'end')
  assert.equal(g.deck.filter((k) => k === 'coal').length, startCoals - 2)
})

test('Every playable face has a two-line caption, including the bomb', () => {
  assert.deepEqual(Object.keys(E.cues).sort(), Object.keys(E.cards).sort())
  for (const lines of Object.values(E.cues)) {
    assert.equal(lines.length, 2)
    assert.ok(lines.every((line) => line.length > 0 && line.length <= 21))
  }
})
test('Public motions distinguish repeated draws without identifying private cards', () => {
  const g = setup()
  g.due = 3
  g.deck = ['look', 'skip', 'coal', 'coal']
  const copy = structuredClone(g)
  copy.deck = ['push', 'aim', 'coal', 'coal']
  for (let j = 0; j < 2; j++) {
    for (const state of [g, copy]) assert.ok(E.act(state, 0, 'draw'))
    assert.deepEqual(E.view(g, 1).move, { actor: 0, kind: 'draw' })
    assert.deepEqual(E.view(g, 1), E.view(copy, 1))
    assert.equal(E.view(g, 1).rev, j + 1)
  }
})
test('Sort motion hides the selected permutation', () => {
  const g = setup()
  g.players[0].hand = ['sort']
  g.deck = ['wind', 'skip', 'coal', 'coal']
  E.act(g, 0, 'sort')
  const copy = structuredClone(g)
  E.act(g, 0, 'order:012')
  E.act(copy, 0, 'order:210')
  assert.deepEqual(E.view(g, 2), E.view(copy, 2))
  assert.deepEqual(E.view(g, 2).move, { actor: 0, kind: 'order' })
})

test('Risk needle is monotone and crosses red only above 35 percent', () => {
  let last = -1
  for (let bombs = 0; bombs <= 100; bombs++) {
    const { level, percent, position } = E.danger({ bombs, left: 100 })
    assert.equal(percent, bombs)
    assert.equal(
      level,
      bombs <= 10
        ? 0
        : bombs <= 20
          ? 1
          : bombs <= 35
            ? 2
            : bombs <= 50
              ? 3
              : bombs < 100
                ? 4
                : 5,
    )
    assert.ok(position > last && position <= 100)
    assert.equal(position > 60, percent > 35)
    last = position
  }
  for (const phase of ['end', 'hide'])
    assert.equal(E.danger({ bombs: 1, left: 4, phase }), null)
  assert.equal(E.danger({ bombs: 0, left: 0 }), null)
})
test('Only observers keep exact risk until the observed pile changes', () => {
  const g = setup()
  g.players[0].hand = ['look']
  g.players[1].hand = ['sort', 'wind']
  g.deck = ['aim', 'coal', 'wind', 'coal', 'skip']
  const risk = (i) => E.danger(E.view(g, i))
  E.act(g, 0, 'look')
  E.act(g, 0, 'ok')
  assert.equal(risk(0).percent, 0)
  assert.equal(risk(1).percent, 60)
  E.act(g, 0, 'draw')
  assert.equal(E.view(g, 0).drawn, 'aim')
  assert.equal(E.view(g, 1).drawn, null)
  assert.equal(risk(0).percent, 100)
  assert.equal(risk(1).percent, 75)
  E.act(g, 1, 'sort')
  E.act(g, 1, 'order:102')
  assert.equal(risk(0).exact, false)
  assert.equal(risk(1).percent, 0)
  E.act(g, 1, 'wind')
  assert.equal(risk(1).exact, false)
})
test('The room and clients share reading intervals without exposing a private face', () => {
  const g = setup()
  g.heat = 3
  g.events = ['carousel']
  g.deck = ['look', 'coal', 'coal']
  g.players[0].hand = ['deep', 'ice']
  E.act(g, 0, 'draw')
  assert.equal(E.readMs, 2500)
  assert.equal(E.lockMs(g), 3800 + 5100)
  assert.deepEqual(
    E.timeline(g).map((x) => x.key),
    [null, 'carousel'],
  )
  assert.equal(E.view(g, 0).drawn, 'look')
  for (let i = 0; i < 3; i++)
    assert.deepEqual(E.timeline(E.view(g, i)), E.timeline(g))
  const h = setup()
  h.deck = ['wind', 'coal', 'coal']
  h.players[0].hand = ['deep', 'ice']
  E.act(h, 0, 'deep')
  assert.deepEqual(
    E.timeline(h).map((x) => x.key),
    ['deep', 'coal'],
  )
  assert.equal(E.lockMs(h), 4800 + 3800)
  assert.ok(E.act(h, 0, 'ice'))
  assert.equal(E.lockMs(h), 4800)
  E.act(h, 0, 'at:1')
  assert.equal(E.lockMs(h), 400)
  assert.equal(E.view(h, 1).knownTop, null)
})

test('Every seat gets protection, information, escape and one utility, rare cards stay in the pile', () => {
  for (const n of [2, 3, 4]) {
    const g = E.start(Array(n).fill('P'))
    for (const { hand } of g.players) {
      assert.deepEqual(hand.slice(0, 3), ['ice', 'look', 'skip'])
      assert.ok(['back', 'deep', 'wind'].includes(hand[3]))
      assert.equal(hand.length, 4)
    }
    assert.equal(g.deck.length, [29, 40, 51][n - 2])
    assert.equal(g.deck.filter(k => k === 'ice').length, n === 4 ? 2 : 1)
    assert.equal(g.deck.filter((k) => k === 'coal').length, n)
    assert.equal(g.deck.filter(k => k === 'trade').length, n - 1)
    assert.equal(g.deck.filter(k => k === 'hold').length, Math.ceil(n / 2))
    for (const k of ['cluster', 'shuffle', 'aim', 'clear', 'sort', 'swap'])
      assert.equal(g.deck.filter((c) => c === k).length, 1)
    assert.equal(
      g.deck.filter((k) => k === 'wall').length,
      g.deck.filter((k) => k === 'hook').length,
    )
  }
})
test('A cluster can start at every gap, is contiguous, private and never pays debt', () => {
  const g = setup()
  g.due = 3
  g.deck = ['skip', 'look', 'aim', 'coal', 'coal']
  g.players[0].hand = ['cluster', 'shuffle']
  g.players[1].known = [false, true]
  assert.ok(E.act(g, 0, 'cluster'))
  assert.deepEqual(E.view(g, 1).actions, [])
  assert.equal(E.act(g, 0, 'draw'), false)
  assert.equal(E.act(g, 1, 'place:0'), false)
  for (const action of ['place:-1', 'place:6', 'place:1.5', 'place:0:1'])
    assert.equal(E.act(g, 0, action), false)
  let publicView
  for (let i = 0; i <= g.deck.length; i++) {
    const state = structuredClone(g)
    assert.ok(E.act(state, 0, 'place:' + i))
    assert.deepEqual(state.deck, [
      ...g.deck.slice(0, i),
      'coal',
      'coal',
      'coal',
      ...g.deck.slice(i),
    ])
    assert.equal(state.due, 3)
    assert.equal(state.turn, 0)
    assert.equal(state.phase, 'play')
    assert.equal(E.view(state, 1).bombs, 6)
    assert.equal(E.view(state, 1).knownTop, null)
    publicView ??= E.view(state, 1)
    assert.deepEqual(E.view(state, 1), publicView)
    assert.equal(E.act(state, 0, 'place:0'), false)
  }
})
test('Only the planter can anticipate the cluster. Clean shuffle keeps alarm, debt and cards', () => {
  const g = setup()
  g.deck = ['look', 'coal', 'coal']
  g.due = 3
  g.players[0].hand = ['cluster', 'shuffle']
  for (const action of ['cluster', 'place:1', 'draw'])
    assert.ok(E.act(g, 0, action))
  assert.equal(E.drawsDue(E.view(g, 0)), 2)
  assert.equal(E.drawsDue(E.view(g, 1)), 0)
  assert.equal(E.view(g, 0).knownTop, true)
  assert.equal(E.view(g, 1).knownTop, null)
  g.heat = 3
  const deck = [...g.deck].sort()
  assert.ok(E.act(g, 0, 'shuffle'))
  assert.deepEqual([...g.deck].sort(), deck)
  assert.equal(g.heat, 3)
  assert.equal(g.due, 2)
  assert.equal(E.view(g, 0).knownTop, null)
})
test('A saved bomb counts as a draw even before reinsertion and elimination ends debt', () => {
  const g = setup()
  g.deck = ['coal', 'coal']
  g.players[0].hand = ['ice']
  g.due = 2
  E.act(g, 0, 'draw')
  assert.equal(E.drawsDue(E.view(g, 0)), 1)
  E.act(g, 0, 'ice')
  E.act(g, 0, 'at:0')
  assert.equal(E.drawsDue(E.view(g, 0)), 1)
  E.act(g, 0, 'draw')
  assert.equal(E.drawsDue(E.view(g, 0)), 0)
  assert.equal(g.players[0].alive, false)
  assert.equal(E.drawsDue(E.view(g, 1)), 1)
})

test('Elimination reserves the shot after the last read, including seat zero', () => {
  for (const [kind, ms] of [
    ['draw', 6000],
    ['deep', 10800],
    ['explode', 2700],
    ['pick', 2700],
  ]) {
    const v = { move: { kind, out: 0, bomb: true } }
    assert.equal(E.lockMs(v), ms)
  }
})
test('Turn budget survives card play, interruptions and unlimited debt', () => {
  assert.equal(E.phaseMs('play'), 30000)
  for (const phase of ['peek', 'block']) assert.equal(E.phaseMs(phase), 10000)
  for (const phase of ['plant', 'hide', 'sort'])
    assert.equal(E.phaseMs(phase), 15000)
  const g = setup()
  g.players[0].hand = ['hook']
  assert.ok(E.act(g, 0, 'hook:1'))
  const left = E.nextBudget(g, 'play', 17300)
  assert.ok(E.act(g, 1, 'allow'))
  assert.equal(E.nextBudget(g, 'block', 0, left), 17300)
  assert.ok(E.act(g, 0, 'pick:0'))
  g.deck.unshift('look')
  g.due = 2
  assert.ok(E.act(g, 0, 'draw'))
  assert.equal(E.nextBudget(g, 'play', 0), 30000)
  g.players[0].hand = ['push']
  g.due = 6
  E.act(g, 0, 'push')
  assert.equal(g.due, 7)
})
test('Voluntary release keeps time, paying a draw or changing turn restores it', () => {
  const g = setup()
  g.players[0].hand = ['coal', 'ice', 'ice', 'skip']
  g.due = 2
  assert.ok(E.act(g, 0, 'release'))
  const saved = E.nextBudget(g, 'play', 2000)
  assert.ok(E.act(g, 0, 'at:0'))
  assert.equal(E.nextBudget(g, 'hide', 12000, saved), 2000)
  assert.ok(E.act(g, 0, 'draw'))
  assert.ok(E.act(g, 0, 'ice'))
  assert.ok(E.act(g, 0, 'at:0'))
  assert.equal(E.nextBudget(g, 'hide', 12000, saved), E.playMs)
  g.players[0].hand = ['coal', 'spark']
  g.players[1].hand = []
  g.events = ['fair']
  assert.ok(E.act(g, 0, 'spark'))
  assert.equal(g.turn, 1)
  assert.equal(E.nextBudget(g, 'play', 500), E.playMs)
})
test('Blind play follows the direction past ineligible seats and can release a bomb', () => {
  const g = E.start(['A', 'B', 'C', 'D'])
  g.turn = 0
  g.dir = -1
  g.players[0].blind = true
  g.players[0].hand = ['hook', 'ice']
  g.players[3].hand = []
  assert.ok(E.act(g, 0, 'try:0'))
  assert.equal(g.target, 2)
  assert.ok(E.act(g, 2, 'allow'))
  assert.ok(E.act(g, 0, 'pick:0'))
  g.players[0].hand.push('coal')
  assert.ok(E.act(g, 0, 'try:0'))
  assert.equal(g.phase, 'hide')
  assert.equal(g.players[0].hand.includes('coal'), false)
  assert.equal(g.move.kind, 'release')
})
test('Timeout defaults are legal and no move history is exposed', () => {
  const g = setup()
  g.players[0].hand = ['ice', 'sort', 'cluster', 'look', 'hook']
  g.deck = ['coal', 'skip', 'coal']
  for (const [cmd, expect] of [
    ['look', 'ok'],
    ['sort', 'order:012'],
    ['hook:1', 'allow'],
    ['cluster', 'place:'],
  ]) {
    const t = structuredClone(g)
    E.act(t, 0, cmd)
    const action = E.timeoutAction(t)
    assert.ok(action.startsWith(expect))
    assert.ok(E.act(t, E.actor(t), action))
    assert.ok(!('log' in E.view(t, 1)))
  }
  assert.equal(E.timeoutAction(g), 'draw')
  E.act(g, 0, 'draw')
  assert.equal(E.timeoutAction(g), 'explode')
  E.act(g, 0, 'ice')
  assert.ok(E.timeoutAction(g).startsWith('at:'))
})
test('A stolen shield stays private and a public reveal only lasts one move', () => {
  const g = setup()
  g.players[0].hand = ['hook', 'spark']
  g.players[1].hand = ['ice']
  E.act(g, 0, 'hook:1')
  const copy = structuredClone(g)
  copy.players[1].hand = ['look']
  for (const state of [g, copy]) {
    E.act(state, 1, 'allow')
    E.act(state, 0, 'pick:0')
  }
  assert.deepEqual(E.view(g, 2), E.view(copy, 2))
  assert.equal(E.view(g, 0).hand.at(-1), 'ice')
  g.events = ['scout']
  E.act(g, 0, 'spark')
  assert.ok(E.view(g, 2).reveal)
  E.act(g, 0, 'draw')
  assert.equal(E.view(g, 2).reveal, null)
})

test('Held bombs are private and the oldest is recalled before resolving the last draw', () => {
  const g = setup()
  g.deck = ['coal', 'coal', 'coal', 'skip']
  for (const i of [0, 1]) {
    g.players[i].hand = ['hold', 'wind']
    assert.ok(E.act(g, i, 'draw'))
    assert.equal(E.view(g, 2).move.bomb, undefined)
    assert.equal(E.view(g, 2).phase, 'play')
    assert.ok(E.act(g, i, 'hold'))
    assert.deepEqual(E.view(g, i).hand, ['wind', 'coal'])
    assert.ok(!JSON.stringify(E.view(g, 2)).includes('hold'))
    assert.ok(!('held' in E.view(g, 2).players[i]))
  }
  E.act(g, 2, 'draw')
  assert.deepEqual(g.players[0].hand, ['wind'])
  assert.ok(g.players[1].hand.includes('coal'))
  assert.ok(g.deck.includes('coal'))
  assert.equal(g.move.returned, undefined)
  const h = setup()
  h.deck = ['coal', 'skip']
  h.players[0].hand = ['ice', 'hold']
  E.act(h, 0, 'draw')
  assert.equal(E.act(h, 0, 'hold'), false)
})
test('Stealing the last ordinary card detonates the held bomb. No index in move.', () => {
  const g = setup()
  g.players[1].hand = ['ice', 'coal']
  g.players[0].hand = ['hook']
  E.act(g, 0, 'hook:1')
  E.act(g, 1, 'allow')
  assert.equal(g.phase, 'pick')
  assert.equal(E.act(g, 0, 'pick:2'), false)
  assert.ok(E.act(g, 0, 'pick:0'))
  assert.equal(g.players[1].alive, false)
  assert.equal(g.players[0].hand[0], 'ice')
  assert.deepEqual(E.view(g, 2).move, {
    actor: 0,
    kind: 'pick',
    target: 1,
    out: 1,
  })
})
test('Blind turn masks faces and commands and grants a single indexed rescue attempt', () => {
  const g = setup()
  g.deck = ['coal', 'coal', 'look']
  g.players[0].hand = ['blind', 'skip']
  g.players[1].hand = ['plus', 'ice', 'hold']
  E.act(g, 0, 'blind:1')
  E.act(g, 0, 'skip')
  assert.deepEqual(E.view(g, 1).hand, ['fog', 'fog', 'fog'])
  assert.deepEqual(E.view(g, 1).actions, ['draw', 'try:0', 'try:1', 'try:2'])
  E.act(g, 1, 'draw')
  assert.equal(E.act(g, 1, 'ice'), false)
  const h = structuredClone(g)
  assert.ok(E.act(g, 1, 'save:0'))
  assert.equal(g.players[1].alive, false)
  assert.equal(g.due, 1)
  assert.equal(E.act(g, 1, 'save:1'), false)
  assert.ok(E.act(h, 1, 'save:1'))
  assert.equal(h.phase, 'hide')
  E.act(h, 1, 'at:1')
  assert.equal(h.players[1].blind, false)
})
test('+2 chains, and contributions are shuffled only when all eligible seats commit', () => {
  const g = setup()
  for (const p of g.players) p.hand = ['plus', 'skip', 'look']
  for (let i = 0; i < 3; i++) {
    E.act(g, i, 'plus')
    assert.equal(g.due, 2 * (i + 1))
  }
  g.players[0].hand.push('pool')
  g.players[1].hand = []
  const count = g.deck.length
  E.act(g, 0, 'pool')
  assert.ok(E.act(g, 0, 'give:0'))
  assert.equal(E.actor(g), 2)
  assert.equal(g.deck.length, count)
  assert.ok(E.act(g, 2, 'give:1'))
  assert.equal(g.deck.length, count + 2)
  assert.equal(g.due, 6)
  assert.equal(g.phase, 'play')
  assert.equal(g.move.mixed, true)
})

test('A held bomb explodes before a final card can replace itself. Voluntary release costs no draw.', () => {
  const g = setup()
  g.players[0].hand = ['coal', 'chill']
  const copy = structuredClone(g)
  E.act(g, 0, 'chill')
  assert.equal(g.players[0].alive, false)
  assert.equal(g.move.kind, 'explode')
  copy.players[0].hand = ['ice', 'coal']
  assert.ok(E.act(copy, 0, 'release'))
  assert.ok(E.act(copy, 0, 'at:0'))
  assert.equal(copy.players[0].hand.includes('coal'), false)
  assert.equal(copy.turn, 0)
  assert.equal(copy.due, 1)
})

test('Host pace changes each read consistently without speeding up a physical motion', () => {
  const g = setup()
  g.move = { kind: 'deep', actor: 0 }
  for (const [pace, ms] of Object.entries({
    fast: 1200,
    normal: 2500,
    relaxed: 4000,
  })) {
    g.pace = pace
    assert.equal(E.readTime(g), ms)
    assert.equal(E.lockMs(g), 3600 + 2 * ms)
    for (const i of [0, 1, 2]) assert.equal(E.lockMs(E.view(g, i)), E.lockMs(g))
  }
  g.pace = 'unknown'
  assert.equal(E.readTime(g), 2500)
  g.move = { kind: 'explode', out: 1 }
  assert.equal(E.lockMs(g), 2700)
})
test('recap updates during a turn and persists through private draws', () => {
  const g = setup()
  g.players[0].hand = ['look','skip']
  g.deck = ['wind','ice','plus','coal']
  for (const a of ['look','ok']) {
    assert.ok(E.act(g,0,a))
    assert.deepEqual(E.view(g,2).previousCard,{actor:0,face:'look'})
  }
  assert.ok(E.act(g,0,'skip'))
  assert.deepEqual(E.view(g,2).previousCard,{actor:0,face:'skip'})
  assert.ok(E.act(g,1,'draw'))
  assert.deepEqual(E.view(g,2).previousCard,{actor:0,face:'skip'})
  g.players[2].hand = ['hold','look']
  g.deck = ['coal','wind','coal']
  assert.ok(E.act(g,2,'draw'))
  assert.ok(E.act(g,2,'hold'))
  assert.deepEqual(E.view(g,0).previousCard,{actor:0,face:'skip'})
})

test('Trade is simultaneous, immutable and private in either submission order', () => {
  for (const first of [0, 1]) {
    const g = setup()
    g.players[0].hand = ['trade', 'coal']
    g.players[1].hand = ['ice', 'skip']
    assert.ok(E.act(g, 0, 'trade:1'))
    assert.ok(E.act(g, 1, 'allow'))
    const watcher = E.view(g, 2)
    const other = E.view(g, 1 - first)
    assert.ok(E.act(g, first, 'offer:0'))
    assert.ok(!E.act(g, first, 'offer:0'))
    assert.deepEqual(E.view(g, 2), watcher)
    assert.deepEqual(E.view(g, 1 - first), other)
    assert.ok(E.act(g, 1 - first, 'offer:0'))
    assert.deepEqual(g.players[0].hand, ['ice'])
    assert.deepEqual(g.players[1].hand, ['skip', 'coal'])
    assert.equal(E.view(g, 0).received, 'ice')
    assert.equal(E.view(g, 1).received, 'coal')
    assert.equal(E.view(g, 2).received, null)
    assert.deepEqual(E.view(g, 2).move, { kind:'exchange', actor:0, target:1 })
    assert.equal(g.phase, 'play')
  }
})
test('Wall cancels trade and a trade needs a remaining card', () => {
  const g = setup()
  g.players[0].hand = ['trade']
  g.players[1].hand = ['wall']
  assert.ok(!E.act(g, 0, 'trade:1'))
  g.players[0].hand.push('skip')
  for (const [i,a] of [[0,'trade:1'],[1,'block']]) assert.ok(E.act(g,i,a))
  assert.deepEqual(g.players[0].hand, ['skip'])
  assert.deepEqual(g.players[1].hand, [])
  assert.equal(g.phase,'play')
})
test('A second stolen bomb consumes an ice or eliminates and returns the spare', () => {
  for (const ice of [false, true]) {
    const g = setup()
    g.players[0].hand = ['hook','coal','skip', ...(ice ? ['ice'] : [])]
    g.players[1].hand = ['coal','wind']
    const before = g.deck.length
    for (const [i,a] of [[0,'hook:1'],[1,'allow'],[0,'pick:0']]) assert.ok(E.act(g,i,a))
    assert.equal(g.players[0].alive, ice)
    assert.deepEqual(g.players[0].hand, ice ? ['coal','skip'] : [])
    assert.equal(g.deck.length, before + 1)
    assert.equal(E.view(g, 0).autoSaved, ice)
    assert.equal(E.view(g, 1).autoSaved, false)
  }
})

test('Transfers move the fuse, tax protects it and bounty can shuffle it back', t => {
  t.mock.method(Math, 'random', () => 0)
  for (const name of ['fair', 'carousel', 'pass', 'tax', 'bounty']) {
    const g = setup()
    g.events = [name]
    g.players[0].hand = ['spark', 'coal', 'skip', 'look']
    g.players[0].fuse = 42
    g.players[1].hand = ['wind', 'skip']
    g.players[2].hand = ['ice', 'skip']
    const size = g.deck.length
    assert.ok(E.act(g, 0, 'spark'))
    if (name === 'bounty') {
      assert.equal(g.players[0].hand.includes('coal'), false)
      assert.equal(g.deck.length, size + 2)
    } else {
      const i = name === 'tax' ? 0 : 1
      assert.ok(g.players[i].hand.includes('coal'))
      assert.equal(g.players[i].fuse, 42)
    }
    assert.equal(E.view(g, 2).received, null)
  }
})
test('A contributed bomb stays private until the whole queue is mixed', () => {
  const g = setup()
  g.players[0].hand = ['pool', 'coal']
  const before = g.deck.length
  assert.ok(E.act(g, 0, 'pool'))
  assert.ok(E.act(g, 0, 'give:0'))
  assert.equal(g.deck.length, before)
  assert.equal(E.view(g, 1).contributed, 1)
  assert.deepEqual(E.view(g, 1).move, {actor:0, kind:'give'})
  for (const i of [1,2]) assert.ok(E.act(g, i, 'give:0'))
  assert.equal(g.deck.length, before + 3)
  assert.equal(g.deck.filter(k => k === 'coal').length, 4)
  assert.ok(g.players[0].alive)
})
test('Blind selection can ignite a held bomb without paying a draw', () => {
  const g = setup()
  g.players[0].hand = ['coal', 'ice', 'look']
  g.players[0].blind = true
  assert.ok(E.act(g, 0, 'try:0'))
  assert.equal(g.phase, 'defuse')
  assert.equal(E.view(g, 1).move, null)
  assert.ok(E.act(g, 0, 'save:0'))
  assert.equal(E.view(g, 1).move, null)
  assert.equal(E.view(g, 1).phase, 'play')
  assert.ok(E.act(g, 0, 'at:0'))
  assert.equal(E.view(g, 1).move, null)
  assert.equal(g.turn, 0)
  assert.equal(g.due, 1)
  assert.deepEqual(g.players[0].hand, ['look'])
})
test('An explicit departure returns the bomb and clears private knowledge', () => {
  const g = setup()
  g.players[1].hand = ['coal','skip']
  g.players[0].known = [true]
  const before = g.deck.length
  E.leave(g, 1)
  assert.equal(g.deck.length, before + 1)
  assert.equal(E.view(g, 0).knownTop, null)
  assert.equal(E.view(g, 0).move, null)
  assert.deepEqual(g.players[1].hand, ['skip'])
})

// Run in a separate Node process. Seeded, symmetric bot-vs-bot comparison.
const E = require('./rules')
let seed = 0xabc123
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const runs = Number(process.argv[2] || 20000)
for (const n of [2, 3, 4]) {
  const seats = Array(n).fill(0),
    order = Array(n).fill(0)
  const tools = { back: [0, 0], deep: [0, 0], wind: [0, 0] }
  let moves = 0,
    lockedMs = 0,
    clusters = 0
  for (let t = 0; t < runs; t++) {
    const g = E.start(Array(n).fill('P')),
      first = g.turn
    const open = g.players.map((p) => p.hand[3])
    while (g.phase !== 'end') {
      const a = E.bot(g)
      if (a === 'cluster') clusters++
      if (!E.act(g, E.actor(g), a) || g.rev > 1000)
        throw Error('Invalid simulation')
      if (g.phase !== 'end') lockedMs += E.lockMs(g)
    }
    seats[g.turn]++
    order[(g.turn - first + n) % n]++
    open.forEach((k, i) => {
      tools[k][1]++
      if (i === g.turn) tools[k][0]++
    })
    moves += g.rev
  }
  const pct = (k, total = runs) => ((100 * k) / total).toFixed(2) + '%'
  console.log(n, {
    runs,
    seat: seats.map((k) => pct(k)),
    turnOrder: order.map((k) => pct(k)),
    open: Object.fromEntries(
      Object.entries(tools).map(([k, v]) => [k, pct(...v)]),
    ),
    cluster: pct(clusters),
    moves: moves / runs,
    meanLockedSeconds: +(lockedMs / runs / 1000).toFixed(1),
  })
}

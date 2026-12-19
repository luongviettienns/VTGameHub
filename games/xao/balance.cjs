// Deterministic headless smoke simulation. A cap reports loops, never changes the rules.
const X = require('./rules')
let seed = 731
const pick = (n) => (((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) * n) / 4294967296) | 0
for (const n of [2, 3, 4]) {
  const count = Number(process.argv[2] || 500)
  const stats = { n, count, actions: 0, first: 0, empty: 0, capped: 0 }
  for (let j = 0; j < count; j++) {
    const g = X.start(n, 0, pick),
      first = g.opener
    while (g.phase !== 'end' && g.rev < 500) {
      const i = g.turn ?? (g.last + 1) % n
      let played = false
      for (let k = 0; k < n; k++) {
        const seat = (i + k) % n
        const a = X.bot(X.view(g, seat, g.unlock), pick)
        if (!a) continue
        if (!X.act(g, seat, a, g.unlock, pick)) throw Error('invalid bot move')
        played = true
        break
      }
      if (!played) X.tick(g, g.deadline, null, pick)
      const all = g.stock.concat(g.pile, ...g.hands)
      if (all.length !== 52 || new Set(all).size !== 52) throw Error('inventory')
      stats.actions++
    }
    if (g.phase !== 'end') stats.capped++
    else {
      stats.first += Number(g.winner === first)
      stats.empty += Number(!g.hands[g.winner].length)
    }
  }
  console.log(stats)
  if (stats.capped) process.exitCode = 1
}

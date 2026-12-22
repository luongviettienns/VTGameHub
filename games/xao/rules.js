// Shared by the offline table and the authoritative room server. Cards are rank * 4 + suit.
const Xao = (() => {
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
  // One timeline for the server lock, cameras, HUD and Web Audio.
  const duel = {
    first: { hit: 2750, hold: 70, povEnd: 3220, wide: 3860, duration: 4300 },
    out: { hit: 2800, hold: 100, povEnd: 4900, wide: 5480, duration: 5800, land: 4650 },
  }
  const rank = (c) => Math.floor(c / 4)
  const label = (c) => ranks[rank(c)] + '♠♥♦♣'[c % 4]
  function random(n) {
    const a = new Uint32Array(1)
    do crypto.getRandomValues(a)
    while (a[0] >= 4294967296 - (4294967296 % n))
    return a[0] % n
  }
  function shuffle(cards, pick) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = pick(i + 1)
      ;[cards[i], cards[j]] = [cards[j], cards[i]]
    }
    return cards
  }
  const alive = (g) => g.life.filter(Boolean).length
  function seatAt(order, i, delta, n) {
    const k = ((order ? order.indexOf(i) : i) + delta + 13*n) % n
    return order ? order[k] : k
  }
  function distance(v, from, to, dir=1) {
    const pos = i => v.order ? v.order.indexOf(i) : i
    return ((pos(to)-pos(from))*dir+v.life.length)%v.life.length
  }
  function next(g, i) {
    for (let k = 1; k <= g.life.length; k++) {
      const j = seatAt(g.order,i,k*g.dir,g.life.length)
      if (g.life[j]) return j
    }
    return -1
  }
  function schedule(g, now, event, ms) {
    g.rev++
    g.event = { ...event, ms }
    g.unlock = now + ms
    g.deadline = g.unlock + { open: 15000, play: 12000, last: 5000, end: 0 }[g.phase]
  }
  function start(n, now = Date.now(), pick = random, order = null) {
    if (![2, 3, 4].includes(n)) throw Error('Cần 2–4 người')
    const seats = (value) => Array(n).fill(value)
    const stock = shuffle(
      Array.from({ length: 52 }, (_, i) => i),
      pick,
    )
    const hands = seats(null).map(() => [])
    const opener = pick(n),
      dir = pick(2) ? 1 : -1
    for (let j = 0; j < n * 13; j++) hands[seatAt(order,opener,dir*j,n)].push(stock.pop())
    const g = {
      order,
      hands,
      stock,
      pile: [],
      life: seats(2),
      dir,
      opener,
      turn: opener,
      phase: 'open',
      claim: null,
      last: null,
      round: 1,
      rev: 0,
      winner: null,
      grace: seats(30000),
      away: seats(null),
      paused: null,
      resume: 0,
      idle: seats(0),
      auto: seats(false),
    }
    schedule(g, now, { type: 'deal' }, 1200 + (13 * n - 1) * 65 + 420 + 550)
    return g
  }
  function finish(g, i) {
    g.phase = 'end'
    g.winner = i
    g.turn = null
    g.paused = null
    g.resume = 0
  }
  function advance(g) {
    if (alive(g) <= 1) return finish(g, g.life.findIndex(Boolean))
    g.turn = g.opener = next(g, g.opener)
    g.round++
    g.phase = 'open'
    g.claim = g.last = null
  }
  function passable(g) {
    return g.phase === 'play' && (g.stock.length > 0 || (alive(g) > 2 && g.pile.length >= 2))
  }
  function act(g, i, a, now = Date.now(), pick = random, automatic = false) {
    if (
      !Number.isInteger(i) ||
      !g.life[i] ||
      !a ||
      g.phase === 'end' ||
      g.paused !== null ||
      now < g.unlock ||
      (!automatic && now >= g.deadline)
    )
      return false
    if (a.type === 'manual' && g.auto[i]) {
      g.auto[i] = false
      g.idle[i] = 0
      g.rev++
      return true
    }
    if (g.phase === 'last' ? i === g.last : i !== g.turn) return false
    const hand = g.hands[i]
    if (a.type === 'play' && g.phase !== 'last') {
      const pos = hand.indexOf(a.card)
      if (pos < 0) return false
      if (g.phase === 'open') {
        if (!Number.isInteger(a.claim) || !ranks[a.claim]) return false
        g.claim = a.claim
      }
      g.pile.push(hand.splice(pos, 1)[0])
      g.last = i
      g.phase = hand.length ? 'play' : 'last'
      g.turn = hand.length ? next(g, i) : null
      schedule(g, now, { type: 'play', i }, 520)
    } else if (a.type === 'pass' && passable(g)) {
      const recycle = !g.stock.length
      if (recycle) g.stock = shuffle(g.pile.splice(0), pick)
      hand.push(g.stock.pop())
      advance(g)
      schedule(g, now, { type: 'pass', i, recycle }, recycle ? 2200 : 600)
    } else if (a.type === 'call' && g.phase !== 'open') {
      const card = g.pile.at(-1),
        last = g.last,
        claim = g.claim
      const lie = rank(card) !== claim
      const loser = lie ? last : i
      const lifeBefore = g.life[loser]
      g.life[loser]--
      const final = g.phase === 'last'
      const empty = final && lie && !g.stock.length
      if (empty) g.life[last] = 0
      const draw = final && lie && !!g.life[last]
      if (draw) g.hands[last].push(g.stock.pop())
      if (final && !lie) finish(g, last)
      else advance(g)
      schedule(
        g,
        now,
        { type: 'call', i, card, claim, last, loser, lifeBefore, lie, empty, draw },
        (g.life[loser] ? duel.first : duel.out).duration,
      )
    } else return false
    if (!automatic) g.idle[i] = 0
    return true
  }
  function forfeit(g, i, now) {
    if (!g.life[i] || g.phase === 'end') return
    g.life[i] = 0
    g.away[i] = null
    if (alive(g) === 1 || g.last === i || (g.phase === 'open' && g.turn === i)) advance(g)
    else if (g.turn === i) g.turn = next(g, i)
    else {
      g.rev++
      return
    }
    schedule(g, g.paused ?? now, { type: 'leave', i }, 0)
  }
  function view(g, i, now = Date.now()) {
    const at = g.paused ?? now
    const { phase, claim, round, turn, opener, dir, last, winner, rev } = g
    return {
      phase,
      claim,
      round,
      turn,
      opener,
      dir,
      last,
      winner,
      rev,
      i,
      next: next(g, opener),
      life: g.life.slice(),
      order: g.order,
      counts: g.hands.map((h) => h.length),
      hand: g.life[i] ? g.hands[i].slice() : [],
      stock: g.stock.length,
      pile: g.pile.length,
      pass: turn === i && passable(g),
      auto: g.auto[i],
      event: at < g.unlock ? { ...g.event } : null,
      lock: Math.max(0, g.unlock - at),
      remaining: Math.max(0, g.deadline - Math.max(at, g.unlock)),
      paused: g.paused !== null,
      resume: Math.max(0, g.resume - now),
      wait: g.away.map((t, j) => (t === null ? 0 : Math.max(0, g.grace[j] - (now - t)))),
    }
  }
  // This function accepts only a single player's public projection.
  function bot(v, pick = random) {
    const { hand, phase, claim, i } = v
    if (!hand.length || phase === 'end') return null
    const card = hand[pick(hand.length)]
    if (phase === 'last') return i !== v.last && pick(100) < 60 ? { type: 'call' } : null
    if (v.turn !== i) return null
    if (phase === 'open')
      return { type: 'play', card, claim: hand.length > 1 && pick(6) === 0 ? pick(13) : rank(card) }
    const same = hand.filter((c) => rank(c) === claim)
    // A self-picked opening is usually true. Later plays and three known copies warrant suspicion.
    const opening = v.last === v.opener
    const risk = (opening ? 4 : 12) + [0, 1, 6, 32, 100][same.length]
    if (pick(100) < risk) return { type: 'call' }
    if (!same.length && v.pass && pick(7) === 0) return { type: 'pass' }
    return { type: 'play', card: same.length && pick(6) !== 0 ? same[0] : card }
  }
  function tick(g, now, seen, pick = random) {
    if (g.phase === 'end') return
    if (seen) {
      if (g.life.every((life, i) => !life ||
          now - (g.away[i] ?? (seen[i] + 3500)) >= g.grace[i])) {
        g.life.fill(0)
        g.away.fill(null)
        finish(g, null)
        schedule(g, now, { type: 'draw' }, 0)
        return
      }
      // Account for simultaneous disconnects independently while the game clock is frozen.
      for (let i = 0; i < seen.length; i++) {
        if (!g.life[i]) continue
        const lost = now - seen[i] > 3500
        if (lost && g.away[i] === null) {
          g.away[i] = seen[i] + 3500
          g.rev++
        }
        if (g.away[i] === null) continue
        const used = now - g.away[i]
        if (used >= g.grace[i]) {
          forfeit(g, i, now)
          if (g.phase === 'end') return
        } else if (!lost) {
          g.grace[i] -= used
          g.away[i] = null
          g.rev++
        }
      }
      if (g.away.some((t) => t !== null)) {
        g.paused ??= now
        g.resume = 0
        return
      }
      if (g.paused !== null) {
        if (!g.resume) {
          g.resume = now + 3000
          g.rev++
        }
        if (now < g.resume) return
        const gap = g.resume - g.paused
        g.unlock += gap
        g.deadline += gap
        g.paused = null
        g.resume = 0
        g.rev++
      }
    }
    if (now < g.unlock) return
    if (now >= g.deadline) {
      if (g.phase === 'last') {
        finish(g, g.last)
        schedule(g, now, { type: 'win' }, 0)
        return
      }
      const i = g.turn,
        hand = g.hands[i],
        card = hand[pick(hand.length)]
      act(
        g,
        i,
        passable(g) ? { type: 'pass' } : { type: 'play', card, claim: rank(card) },
        now,
        pick,
        true,
      )
      if (++g.idle[i] >= 2) g.auto[i] = true
    } else if (now >= g.unlock + 1250) {
      for (let i = 0; i < g.auto.length; i++)
        if (g.auto[i] && g.life[i]) {
          if (g.phase === 'last' && g.decided === g.rev) break
          const a = bot(view(g, i, now), pick)
          if (a && act(g, i, a, now, pick, true)) return
        }
      if (g.phase === 'last') g.decided = g.rev
    }
  }
  return { duel, seatAt, distance, start, view, act, bot, tick, forfeit, rank, ranks, label, random }
})()
if (typeof module !== 'undefined') module.exports = Xao

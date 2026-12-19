// Vòng chân dung. Every seat investigates its next neighbour, independently.
const PortraitRace = (() => {
  const test = (c, q) => q.values.includes(c.art[q.key])
  const target = (g) => (g.turn + 1) % g.seats.length
  const actor = (g) => (g.phase === 'answer' ? target(g) : g.turn)
  function start(names, cast, deck) {
    const turn = Math.floor(Math.random() * names.length)
    return {
      turn,
      first: turn,
      round: 1,
      rev: 0,
      phase: 'turn',
      deck: deck.id,
      seats: names.map((name, i) => ({
        name,
        cast: cast[i],
        secret: Math.floor(Math.random() * deck.cards.length),
        folded: [],
        miss: 0,
        done: 0,
        mustAsk: false,
        away: false,
      })),
    }
  }
  function next(g) {
    g.phase = 'turn'
    delete g.q
    delete g.end
    delete g.answer
    delete g.system
    for (let j = 0; j < g.seats.length; j++) {
      g.turn = target(g)
      if (g.turn === g.first) {
        if (g.seats.filter((p) => !p.done && !p.away).length <= 1) {
          g.phase = 'end'
          return
        }
        g.round++
      }
      if (!g.seats[g.turn].done && !g.seats[g.turn].away) return
    }
    g.phase = 'end'
  }
  function act(g, i, a, deck, now = Date.now()) {
    if (!a || actor(g) !== i || g.paused || g.phase === 'end') return false
    if (expireAnswer(g, now)) return false
    const p = g.seats[i],
      v = a.value
    const index = (k, array) =>
      Number.isInteger(k) && k >= 0 && k < array.length
    if (g.phase === 'turn' && a.kind === 'ask' && index(v, deck.questions)) {
      g.q = v
      g.phase = 'answer'
      g.end = now + 45000
      p.mustAsk = false
    } else if (
      g.phase === 'answer' &&
      a.kind === 'reply' &&
      typeof v === 'boolean'
    ) {
      g.phase = 'edit'
      g.answer = v
      delete g.end
    } else if (
      g.phase === 'edit' &&
      a.kind === 'fold' &&
      Array.isArray(v) &&
      v.length <= deck.cards.length &&
      v.every((k) => index(k, deck.cards))
    ) {
      p.folded = [...new Set(v)]
      next(g)
    } else if (
      g.phase === 'turn' &&
      a.kind === 'guess' &&
      !p.mustAsk &&
      index(v, deck.cards)
    ) {
      const correct = g.seats[target(g)].secret === v
      if (correct) p.done = g.round
      else {
        p.miss++
        p.wrong ??= []
        if (!p.wrong.includes(v)) p.wrong.push(v)
        p.mustAsk = true
      }
      g.result = { i, correct, rev: g.rev + 1 }
      next(g)
    } else return false
    g.rev++
    return true
  }
  function status(g, i, now = Date.now()) {
    const { turn, round, rev, phase, deck, seats, q, answer, system } = g
    const end = phase === 'end'
    return {
      turn,
      round,
      rev,
      phase,
      deck,
      me: i,
      q,
      answer,
      system,
      actor: actor(g),
      target: target(g),
      paused: g.paused,
      remaining: g.end ? Math.max(0, g.end - (g.paused || now)) : 0,
      result: g.result?.rev === rev ? g.result : null,
      seats: seats.map(
        ({ name, cast, miss, done, away, mustAsk, secret, folded }, j) => ({
          name,
          cast,
          miss,
          done,
          away,
          mustAsk,
          ...(j === i || end ? { secret } : {}),
          ...(j === i ? { folded } : {}),
        }),
      ),
    }
  }
  function reply(g, d) {
    return test(d.cards[g.seats[target(g)].secret], d.questions[g.q])
  }
  function bot(g, d) {
    const p = g.seats[actor(g)]
    if (g.phase === 'answer') return { kind: 'reply', value: reply(g, d) }
    // A failed guess is definitive. Player answers can contradict earlier clues.
    const candidates = d.cards.map((_, i) => i).filter((i) => !p.wrong?.includes(i))
    let live = candidates.filter((i) => !p.folded.includes(i))
    if (!live.length) live = candidates
    if (g.phase === 'edit') {
      if (g.answer != null) {
        const matches = (i) => test(d.cards[i], d.questions[g.q]) === g.answer
        const narrowed = live.filter(matches)
        live = narrowed.length ? narrowed : candidates.filter(matches)
        if (!live.length) live = candidates
      }
      return { kind: 'fold', value: d.cards.flatMap((_, i) => live.includes(i) ? [] : [i]) }
    }
    let best = -1,
      score = 0
    d.questions.forEach((q, k) => {
      const n = live.filter((i) => test(d.cards[i], q)).length
      if (n * (live.length - n) > score) {
        best = k
        score = n * (live.length - n)
      }
    })
    if (best >= 0 || p.mustAsk) return { kind: 'ask', value: Math.max(0, best) }
    return {
      kind: 'guess',
      value: live[Math.floor(Math.random() * live.length)],
    }
  }
  function expireAnswer(g, now) {
    if (g.phase !== 'answer' || now < g.end) return false
    g.phase = 'edit'
    g.answer = null
    delete g.end
    g.rev++
    return true
  }
  function tick(g, d, seen, now = Date.now()) {
    if (g.phase === 'end') return
    if (seen) {
      g.seats.forEach((p, i) => {
        if (!p.away && now - seen[i] >= 60000) {
          p.away = true
          g.rev++
        }
      })
      if (g.seats.filter((p) => !p.away).length < 2) {
        g.phase = 'end'
        g.rev++
        return
      }
      const missing = [g.turn, actor(g)].some(
        (i) => !g.seats[i].away && now - seen[i] > 3500,
      )
      if (missing) {
        if (!g.paused) {
          g.paused = now
          g.rev++
        }
        return
      }
      if (g.paused) {
        if (g.end) g.end += now - g.paused
        delete g.paused
        g.rev++
      }
      if (g.seats[g.turn].away) {
        next(g)
        g.rev++
        return
      }
      if (g.phase === 'answer' && g.seats[target(g)].away) {
        g.system = true
        act(g, target(g), { kind: 'reply', value: reply(g, d) }, d, now)
      }
    }
    expireAnswer(g, now)
  }
  return { start, actor, act, status, reply, bot, tick }
})()
if (typeof module !== 'undefined') module.exports = PortraitRace

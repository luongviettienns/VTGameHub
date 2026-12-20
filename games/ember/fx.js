const EmberFX = (() => {
  const KEY = 'ember_gfx'
  const palette = {
    fire: ['#ff6b3d', '#ffb44c', '#ffe69a'],
    bolt: ['#ff8a3d', '#ffd45c', '#fff4ba'],
    snow: ['#6be6ff', '#bceeff', '#ffffff'],
    wind: ['#48acc5', '#8ce8ff', '#d8fbff'],
    eye: ['#55ae8b', '#98f5c7', '#fff2b2'],
    spade: ['#42a885', '#f3b760', '#fff0cf'],
    moon: ['#9f79c1', '#d6b4ff', '#ffe6b8'],
    turn: ['#a87be0', '#ffd18a', '#ffffff'],
    shield: ['#9bb2c9', '#d7e8ff', '#fff0c7'],
    hook: ['#e29545', '#ffd778', '#fff3cf'],
  }

  let manual = false
  let mode = (() => {
    try {
      const saved = localStorage.getItem(KEY)
      if (saved === 'high' || saved === 'low') { manual = true; return saved }
    } catch {}
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'low'
      : 'high'
  })()

  let canvas,
    ctx,
    layer,
    currentSeats = 4,
    dpr = 1,
    raf = 0,
    lastTs = 0,
    heatLevel = 0
  const particles = []
  const shapes = []
  const ambients = []
  let pillTimer = 0
  let shakeTimer = 0

  function syncUI() {
    document.body.dataset.gfx = mode
    const btn = document.getElementById('gfx')
    if (btn) {
      btn.textContent = mode === 'high' ? 'Đồ họa: Cao' : 'Đồ họa: Tối thiểu'
      btn.setAttribute('aria-pressed', mode === 'high' ? 'true' : 'false')
    }
    if (typeof Stage3D !== 'undefined') Stage3D.setQuality(mode)
  }

  function ensureNodes() {
    if (!canvas) canvas = document.getElementById('fx')
    if (!layer) layer = document.getElementById('fx-layer')
    if (canvas && !ctx) ctx = canvas.getContext('2d')
    if (
      canvas &&
      (!canvas.width || canvas.clientWidth !== Math.round(canvas.width / dpr))
    ) {
      resize()
    }
  }

  function setSeats(n) {
    currentSeats = n === 2 || n === 3 ? n : 4
    if (typeof Stage3D !== 'undefined') Stage3D.setSeats(currentSeats)
  }

  function resize() {
    if (!canvas) return
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr))
    canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr))
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function seedAmbients() {
    ambients.length = 0
    for (let i = 0; i < 14; i++) {
      ambients.push({
        x: Math.random() * window.innerWidth * 0.45,
        y: window.innerHeight * (0.45 + Math.random() * 0.55),
        vx: 8 + Math.random() * 14,
        vy: -(14 + Math.random() * 26),
        r: 1.2 + Math.random() * 2.2,
        a: 0.18 + Math.random() * 0.42,
        hue: Math.random() < 0.65 ? '#ff9d47' : '#ffd889',
      })
    }
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    particles.length = 0
    shapes.length = 0
    if (ctx && canvas)
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    if (layer) layer.innerHTML = ''
  }

  function startLoop() {
    if (mode !== 'high' || document.hidden) return
    ensureNodes()
    if (!ctx) return
    if (!ambients.length) seedAmbients()
    if (!raf) {
      lastTs = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }

  function init() {
    syncUI()
    ensureNodes()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf)
        raf = 0
      } else if (mode === 'high') {
        startLoop()
      }
    })
    if (typeof Stage3D !== 'undefined') Stage3D.init()
    if (mode === 'high') startLoop()
    if (location.protocol.startsWith('http')) requestAnimationFrame(adapt)
  }

  // Sample only sustained, visible gameplay. Never override a manual choice.
  let frames = 0, since = 0
  function adapt(now) {
    if (manual || mode === 'low') return
    if (document.hidden || !Stage3D.ready() || !document.body.classList.contains('playing')) {
      frames = since = 0
    } else {
      if (!since) since = now
      frames++
      if (now - since >= 6000) {
        if (frames * 1000 / (now - since) < 24) {
          mode = 'low'
          syncUI()
          stopLoop()
          alertText('Đã giảm đồ họa để chơi mượt hơn. Có thể đổi lại trong menu.')
          return
        }
        frames = since = 0
      }
    }
    requestAnimationFrame(adapt)
  }
  function toggle() {
    manual = true
    mode = mode === 'high' ? 'low' : 'high'
    try {
      localStorage.setItem(KEY, mode)
    } catch {}
    syncUI()
    if (mode === 'low') stopLoop()
    else startLoop()
  }

  function centerOf(el, fallbackX, fallbackY) {
    if (!el) return { x: fallbackX, y: fallbackY }
    const r = el.getBoundingClientRect()
    if (!r.width && !r.height) return { x: fallbackX, y: fallbackY }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }

  function seatPos(idx) {
    const w = window.innerWidth,
      h = window.innerHeight
    const el = document.querySelector(`.seat[data-seat="${idx}"]`)
    return centerOf(el, w * 0.5, h * 0.25)
  }

  function deckPos() {
    return centerOf(
      document.querySelector('.deck-window, .stack'),
      window.innerWidth * 0.5,
      window.innerHeight * 0.52,
    )
  }

  function heatPos() {
    return centerOf(
      document.querySelector('.heat'),
      window.innerWidth * 0.25,
      window.innerHeight * 0.55,
    )
  }

  function burst(x, y, colors, count, opts = {}) {
    const minSpd = opts.minSpd ?? 65
    const maxSpd = opts.maxSpd ?? 250
    const life = opts.life ?? 0.72
    const grav = opts.grav ?? 140
    const shape = opts.shape ?? 'dot'
    const size = opts.size ?? 4.5
    for (let i = 0; i < count; i++) {
      const ang =
        opts.angle != null
          ? opts.angle + (Math.random() - 0.5) * (opts.spread ?? 0.8)
          : Math.random() * Math.PI * 2
      const spd = minSpd + Math.random() * (maxSpd - minSpd)
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        grav,
        life,
        max: life,
        size: size * (0.65 + Math.random() * 0.75),
        color: colors[i % colors.length],
        shape,
        spin: Math.random() * Math.PI * 2,
        vspin: (Math.random() - 0.5) * 9,
      })
    }
  }

  function addShape(s) {
    shapes.push({ age: 0, life: 0.75, ...s })
  }

  function spawnFlyingCard(k, from, to) {
    if (!layer || !Ember.cards[k]) return
    const [title, , mark] = Ember.cards[k]
    const el = document.createElement('div')
    el.className = `fx-fly card ${mark}`
    el.innerHTML = `<strong>${title}</strong>${illustration(k)}`
    const dx = to.x - from.x
    const dy = to.y - from.y
    el.style.left = from.x + 'px'
    el.style.top = from.y + 'px'
    el.style.setProperty('--dx', dx + 'px')
    el.style.setProperty('--dy', dy + 'px')
    layer.appendChild(el)
    setTimeout(() => el.remove(), 820)
  }

  function showLowPill(text, seatIdx) {
    if (!layer) return
    const pill = document.createElement('div')
    pill.className = 'fx-pill'
    pill.textContent = text
    layer.replaceChildren(pill)
    clearTimeout(pillTimer)
    pillTimer = setTimeout(() => {
      if (layer) layer.innerHTML = ''
    }, 950)
    const seatEl = document.querySelector(`.seat[data-seat="${seatIdx}"]`)
    if (seatEl) {
      seatEl.classList.add('fx-ping')
      setTimeout(() => seatEl.classList.remove('fx-ping'), 320)
    }
  }

  function shakeBoard() {
    const main = document.querySelector('main')
    if (!main) return
    main.classList.remove('fx-shake')
    void main.offsetWidth
    main.classList.add('fx-shake')
    clearTimeout(shakeTimer)
    shakeTimer = setTimeout(() => main.classList.remove('fx-shake'), 260)
  }

  function playCardVFX(k, actorIdx, targetIdx) {
    const mark = Ember.cards[k]?.[2] || 'fire'
    const cols = palette[mark] || palette.fire
    const from = ['ice', 'coal'].includes(k)
      ? { x: window.innerWidth * 0.5, y: window.innerHeight * 0.43 }
      : seatPos(actorIdx)
    const deck = deckPos()
    const target = targetIdx != null ? seatPos(targetIdx) : deck
    const heat = heatPos()

    if (
      k !== 'coal' &&
      k !== 'at' &&
      !(typeof Stage3D !== 'undefined' && Stage3D.ready())
    ) {
      spawnFlyingCard(k, from, ['aim', 'hook'].includes(k) ? target : deck)
    }

    switch (k) {
      case 'coal':
        burst(from.x, from.y, ['#b6a397', '#423b42', '#786961'], 25, {
          minSpd: 35,
          maxSpd: 114,
          life: 0.7,
          grav: -58,
          size: 17,
          shape: 'smoke',
        })
        burst(
          from.x,
          from.y,
          ['#ff4726', '#ff9b37', '#fff0b3', '#382a2e'],
          48,
          {
            minSpd: 90,
            maxSpd: 360,
            life: 0.9,
            grav: 180,
            size: 6,
          },
        )
        addShape({
          type: 'ring',
          x: from.x,
          y: from.y,
          r1: 12,
          r2: 145,
          color: '#ff6e3a',
          life: 0.6,
        })
        addShape({
          type: 'ring',
          x: from.x,
          y: from.y,
          r1: 8,
          r2: 95,
          color: '#ffe594',
          life: 0.45,
        })
        shakeBoard()
        break
      case 'ice':
        burst(from.x, from.y, palette.snow, 34, {
          minSpd: 70,
          maxSpd: 240,
          life: 0.8,
          grav: -20,
          shape: 'shard',
          size: 6,
        })
        addShape({
          type: 'hex',
          x: from.x,
          y: from.y,
          r1: 18,
          r2: 86,
          color: '#8ff0ff',
          life: 0.72,
        })
        break
      case 'look':
        burst(deck.x, deck.y, palette.eye, 24, {
          minSpd: 45,
          maxSpd: 160,
          life: 0.7,
          grav: -15,
        })
        addShape({
          type: 'ring',
          x: deck.x,
          y: deck.y,
          r1: 18,
          r2: 112,
          color: '#6ee2b0',
          life: 0.65,
        })
        addShape({
          type: 'cards',
          x: deck.x,
          y: deck.y,
          count: 3,
          color: '#8ef5c8',
          spin: 0.4,
          life: 0.75,
        })
        break
      case 'sort':
        burst(deck.x, deck.y, palette.eye, 28, {
          minSpd: 50,
          maxSpd: 180,
          life: 0.75,
          grav: 0,
          shape: 'card',
        })
        addShape({
          type: 'cards',
          x: deck.x,
          y: deck.y,
          count: 3,
          color: '#ffd985',
          spin: 2.8,
          life: 0.85,
        })
        break
      case 'push':
        addShape({
          type: 'bolt',
          x1: from.x,
          y1: from.y,
          x2: target.x,
          y2: target.y,
          color: '#ffb94d',
          life: 0.55,
        })
        addShape({
          type: 'ring',
          x: target.x,
          y: target.y,
          r1: 10,
          r2: 78,
          color: '#ff8a3d',
          life: 0.5,
        })
        burst(target.x, target.y, palette.bolt, 24, {
          minSpd: 75,
          maxSpd: 220,
          life: 0.6,
        })
        break
      case 'aim':
        addShape({
          type: 'beam',
          x1: from.x,
          y1: from.y,
          x2: target.x,
          y2: target.y,
          color: '#ff5d47',
          life: 0.55,
        })
        addShape({
          type: 'reticle',
          x: target.x,
          y: target.y,
          r1: 68,
          r2: 24,
          color: '#ff7052',
          life: 0.68,
        })
        burst(target.x, target.y, palette.fire, 26, {
          minSpd: 60,
          maxSpd: 210,
          life: 0.62,
        })
        break
      case 'hook':
        addShape({
          type: 'chain',
          x1: from.x,
          y1: from.y,
          x2: target.x,
          y2: target.y,
          color: '#f3bd63',
          life: 0.65,
        })
        burst(target.x, target.y, palette.hook, 22, {
          minSpd: 65,
          maxSpd: 190,
          life: 0.58,
        })
        break
      case 'wall':
        addShape({
          type: 'hex',
          x: from.x,
          y: from.y,
          r1: 24,
          r2: 78,
          color: '#c4dcff',
          life: 0.65,
        })
        burst(from.x, from.y, palette.shield, 26, {
          minSpd: 80,
          maxSpd: 220,
          life: 0.55,
          shape: 'shard',
        })
        break
      case 'skip':
      case 'clear':
        burst(from.x, from.y, palette.moon, k === 'clear' ? 36 : 22, {
          minSpd: 55,
          maxSpd: k === 'clear' ? 250 : 170,
          life: 0.72,
          grav: -40,
        })
        addShape({
          type: 'ring',
          x: from.x,
          y: from.y,
          r1: 14,
          r2: k === 'clear' ? 128 : 74,
          color: '#c9a6ff',
          life: 0.65,
        })
        break
      case 'shuffle':
      case 'wind':
        addShape({
          type: 'vortex',
          x: deck.x,
          y: deck.y,
          r1: 95,
          r2: 18,
          color: '#6ad9ec',
          life: 0.85,
        })
        burst(deck.x, deck.y, palette.wind, 32, {
          minSpd: 60,
          maxSpd: 230,
          life: 0.75,
          grav: 0,
          shape: 'card',
        })
        break
      case 'back':
        addShape({
          type: 'vortex',
          x: deck.x,
          y: deck.y,
          r1: 40,
          r2: 130,
          color: '#c699ff',
          life: 0.75,
        })
        burst(deck.x, deck.y, palette.turn, 24, {
          minSpd: 65,
          maxSpd: 190,
          life: 0.65,
          grav: 0,
        })
        break
      case 'swap':
        addShape({
          type: 'ring',
          x: deck.x,
          y: deck.y - 32,
          r1: 8,
          r2: 55,
          color: '#ff8a5c',
          life: 0.6,
        })
        addShape({
          type: 'ring',
          x: deck.x,
          y: deck.y + 32,
          r1: 8,
          r2: 55,
          color: '#64e3b8',
          life: 0.6,
        })
        burst(deck.x, deck.y, palette.turn, 26, {
          minSpd: 50,
          maxSpd: 185,
          life: 0.65,
          grav: 0,
        })
        break
      case 'deep':
        burst(deck.x, deck.y + 40, palette.spade, 28, {
          angle: -Math.PI / 2,
          spread: 1.1,
          minSpd: 90,
          maxSpd: 260,
          life: 0.7,
          grav: 180,
          shape: 'shard',
        })
        break
      case 'spark':
        addShape({
          type: 'beam',
          x1: from.x,
          y1: from.y,
          x2: heat.x,
          y2: heat.y,
          color: '#ff8038',
          life: 0.5,
        })
        burst(heat.x, heat.y, palette.fire, 34, {
          minSpd: 75,
          maxSpd: 250,
          life: 0.75,
        })
        break
      case 'chill':
        addShape({
          type: 'beam',
          x1: from.x,
          y1: from.y,
          x2: heat.x,
          y2: heat.y,
          color: '#7ee6ff',
          life: 0.55,
        })
        burst(heat.x, heat.y, palette.snow, 32, {
          minSpd: 55,
          maxSpd: 200,
          life: 0.8,
          grav: -30,
          shape: 'shard',
        })
        break
      case 'at':
        addShape({
          type: 'ring',
          x: deck.x,
          y: deck.y,
          r1: 72,
          r2: 12,
          color: '#ff5232',
          life: 0.6,
        })
        burst(deck.x, deck.y, palette.fire, 20, {
          minSpd: 35,
          maxSpd: 120,
          life: 0.6,
        })
        break
      default:
        burst(deck.x, deck.y, cols, 16, { minSpd: 45, maxSpd: 140, life: 0.5 })
    }
  }

  function playEventVFX(evKey) {
    const heat = heatPos()
    const deck = deckPos()
    addShape({
      type: 'beam',
      x1: heat.x,
      y1: heat.y,
      x2: deck.x,
      y2: deck.y,
      color: '#d8a6ff',
      life: 0.7,
    })
    addShape({
      type: 'ring',
      x: deck.x,
      y: deck.y,
      r1: 16,
      r2: 170,
      color: '#ffd18a',
      life: 0.8,
    })
    burst(deck.x, deck.y, ['#d09eff', '#ffd18a', '#ff8c52'], 38, {
      minSpd: 80,
      maxSpd: 280,
      life: 0.85,
      grav: 40,
      shape: 'shard',
    })
    if (evKey === 'echo' || evKey === 'bottom') shakeBoard()
  }

  window.EmberTrail = (x, y, key) => {
    const colors = palette[Ember.cards[key]?.[2]] || ['#ffe1a5']
    burst(x, y, colors, 2, {
      minSpd: 6,
      maxSpd: 26,
      life: 0.18,
      grav: 10,
      size: 2.8,
    })
  }
  function onUpdate(prev, next, slotFn, origin, arrival, presentation) {
    heatLevel = next.heat || 0
    Stage3D.syncState(next, slotFn)
    if (!prev || next.rev !== prev.rev + 1) return
    if (next.move?.out != null) return
    const kind = next.move?.kind
    const i = next.move?.actor ?? prev.actor
    const slot = (id) => slotFn(id, next.me, next.players.length)
    const actorSlot = slot(i)
    const event = next.eventRev === next.rev ? next.event : null
    const target = ['hook', 'blind'].includes(kind)
      ? next.move.target
      : ['aim', 'push', 'plus'].includes(kind)
        ? next.turn
        : null
    const animate = (type, props = {}) =>
      Stage3D.onAction({ type, actorSlot, shown: presentation?.rect, ...props })
    const play = kind === 'block' ? 'wall' : kind === 'release' ? 'ice' : kind
    const fx = (key, delay = 0) => {
      if (Stage3D.ready() && (key === 'shuffle' || key === 'wind')) return
      if (mode === 'low') {
        if (Ember.cards[key])
          showLowPill(next.players[i].name + ' · ' + Ember.cards[key][0], i)
        return
      }
      const table = document.querySelector('.table')
      const run = () => {
        if (!table?.isConnected) return
        playCardVFX(key, i, target)
        startLoop()
      }
      if (delay) setTimeout(run, delay)
      else run()
    }
    if (
      Ember.cards[play] &&
      (!presentation || presentation.step.type === 'play')
    ) {
      animate('play', {
        cardKey: play,
        targetSlot: target === null ? null : slot(target),
        source: origin(play),
      })
      fx(play)
    }
    if (
      (kind === 'draw' || kind === 'deep') &&
      presentation?.step.type !== 'event'
    ) {
      const isDeep = kind === 'deep',
        delay = 0
      if (next.phase === 'defuse') return
      if (!next.players[i].alive) {
        const key = next.phase === 'hide' ? 'ice' : 'coal'
        animate('hazard', {
          isDeep,
          delay,
          cardKey: key,
          source: origin('ice'),
        })
        fx(
          key,
          presentation ? 200 : delay * 1000 + (key === 'ice' ? 600 : 1070),
        )
      } else {
        // Simultaneous redistribution can remove the draw before this client sees it.
        // Only animate a known face if it is still in our own final hand.
        const index = prev.hand.length - (isDeep ? 1 : 0)
        const retained =
          i === next.me &&
          index < next.hand.length &&
          !['fair', 'carousel', 'pass', 'tax', 'bounty'].includes(event)
        animate('draw', {
          delay,
          isDeep,
          cardKey: retained && !next.blind ? next.hand[index] : null,
          recipient: retained ? arrival(index) : null,
        })
      }
    } else if (kind === 'explode') {
      fx('coal')
      window.cardSound?.('boom', 0)
    } else if (kind === 'give') {
      animate('contribute', { mixed: next.move.mixed })
    } else if (kind === 'pick') {
      const thief = next.turn
      animate('steal', {
        actorSlot: slot(thief),
        targetSlot: slot(next.move.target),
        cardKey: thief === next.me && !next.blind ? next.hand.at(-1) : null,
        recipient: thief === next.me ? arrival(next.hand.length - 1) : null,
        source:
          thief === next.me
            ? origin('pick')
            : next.move.target === next.me
              ? origin(prev.hand.find((k, j) => next.hand[j] !== k))
              : null,
      })
    } else if (kind === 'place') {
      animate('place')
      fx('at', 630)
    } else if (kind === 'at') {
      animate('hide_done')
      fx('at')
    } else if (kind === 'chill') {
      animate('bonus', {
        delay: 0.32,
        cardKey: i === next.me && !next.blind ? 'look' : null,
        recipient: i === next.me ? arrival(next.hand.length - 1) : null,
      })
    }
    if (event) {
      const pairs = []
      if (['fair', 'pass', 'carousel'].includes(event)) {
        const live = prev.players
          .map((p, j) => j)
          .filter((j) => prev.players[j].alive)
        const neighbor = (j) =>
          live[(live.indexOf(j) + next.dir + live.length) % live.length]
        const from = event === 'fair' ? [i, neighbor(i)] : live
        for (const j of from) {
          const dest =
            event === 'fair' ? (j === i ? neighbor(i) : i) : neighbor(j)
          const count =
            prev.players[j].count +
            (j === i ? (kind === 'draw' ? 1 : kind === 'deep' ? 0 : -1) : 0)
          if (count > 0)
            pairs.push([slot(j), slot(dest), event === 'pass' ? 1 : count])
          if (dest === next.me && count > 0) {
            const start = event === 'pass' ? next.hand.length - 1 : 0
            for (let n = start; n < next.hand.length; n++) arrival(n)
          }
        }
      }
      if (['safe', 'gift'].includes(event)) {
        const expected =
          prev.hand.length +
          (i === next.me ? (kind === 'draw' ? 1 : kind === 'deep' ? 0 : -1) : 0)
        if (next.hand.length > expected)
          animate('bonus', {
            actorSlot: 'self',
            delay: 0.68,
            cardKey: next.blind ? null : next.hand.at(-1),
            recipient: arrival(next.hand.length - 1),
          })
      }
      animate('event', { cardKey: event, swapPairs: pairs })
      if (mode === 'high') playEventVFX(event)
    }
    if (mode === 'high') startLoop()
  }
  function tick(ts) {
    if (mode !== 'high' || document.hidden || !ctx) {
      raf = 0
      return
    }
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000))
    lastTs = ts
    const w = window.innerWidth,
      h = window.innerHeight
    ctx.clearRect(0, 0, w, h)

    // Subtle ambient hearth embers
    for (const a of ambients) {
      a.x += a.vx * dt
      a.y += a.vy * dt * (heatLevel >= 3 ? 1.45 : 1)
      if (a.y < h * 0.28 || a.x > w * 0.55) {
        a.x = Math.random() * w * 0.38
        a.y = h * (0.85 + Math.random() * 0.18)
      }
      ctx.globalAlpha = a.a * (heatLevel >= 3 ? 1.25 : 0.75)
      ctx.fillStyle = a.hue
      ctx.beginPath()
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2)
      ctx.fill()
    }

    // Active card VFX shapes
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i]
      s.age += dt
      const t = s.age / s.life
      if (t >= 1) {
        shapes.splice(i, 1)
        continue
      }
      const ease = 1 - Math.pow(1 - t, 3)
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - t)
      ctx.strokeStyle = s.color
      ctx.fillStyle = s.color
      if (s.type === 'ring') {
        const r = s.r1 + (s.r2 - s.r1) * ease
        ctx.lineWidth = 4 * (1 - t) + 1
        ctx.beginPath()
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2)
        ctx.stroke()
      } else if (s.type === 'hex') {
        const r = s.r1 + (s.r2 - s.r1) * ease
        ctx.lineWidth = 3
        ctx.beginPath()
        for (let j = 0; j < 6; j++) {
          const ang = (j * Math.PI) / 3 + t * 0.5
          const px = s.x + Math.cos(ang) * r
          const py = s.y + Math.sin(ang) * r
          if (j === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.stroke()
      } else if (s.type === 'beam' || s.type === 'chain') {
        const prog = Math.min(1, t * 2.2)
        const ex = s.x1 + (s.x2 - s.x1) * prog
        const ey = s.y1 + (s.y2 - s.y1) * prog
        ctx.lineWidth = s.type === 'chain' ? 4 : 5
        if (s.type === 'chain') ctx.setLineDash([10, 7])
        ctx.beginPath()
        ctx.moveTo(s.x1, s.y1)
        ctx.lineTo(ex, ey)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(ex, ey, 6, 0, Math.PI * 2)
        ctx.fill()
      } else if (s.type === 'bolt') {
        ctx.lineWidth = 3.5
        ctx.beginPath()
        ctx.moveTo(s.x1, s.y1)
        for (let step = 1; step <= 5; step++) {
          const f = step / 6
          const jx = (Math.random() - 0.5) * 26
          const jy = (Math.random() - 0.5) * 26
          ctx.lineTo(
            s.x1 + (s.x2 - s.x1) * f + jx,
            s.y1 + (s.y2 - s.y1) * f + jy,
          )
        }
        ctx.lineTo(s.x2, s.y2)
        ctx.stroke()
      } else if (s.type === 'reticle') {
        const r = s.r1 + (s.r2 - s.r1) * ease
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2)
        ctx.moveTo(s.x - r - 12, s.y)
        ctx.lineTo(s.x + r + 12, s.y)
        ctx.moveTo(s.x, s.y - r - 12)
        ctx.lineTo(s.x, s.y + r + 12)
        ctx.stroke()
      } else if (s.type === 'vortex') {
        const r = s.r1 + (s.r2 - s.r1) * ease
        ctx.lineWidth = 3
        for (let arm = 0; arm < 3; arm++) {
          const base = arm * ((Math.PI * 2) / 3) + t * 8
          ctx.beginPath()
          ctx.arc(s.x, s.y, Math.max(8, r), base, base + 1.5)
          ctx.stroke()
        }
      } else if (s.type === 'cards') {
        for (let c = 0; c < s.count; c++) {
          const ang = (c - 1) * 0.45 + t * s.spin
          const ox = s.x + Math.sin(ang) * 44
          const oy = s.y - 26 + Math.cos(ang) * 14
          ctx.save()
          ctx.translate(ox, oy)
          ctx.rotate(ang * 0.3)
          ctx.lineWidth = 2.2
          ctx.strokeRect(-14, -20, 28, 40)
          ctx.restore()
        }
      }
      ctx.restore()
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      p.vy += p.grav * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.spin += p.vspin * dt
      ctx.save()
      ctx.globalAlpha = Math.max(0, p.life / p.max)
      ctx.fillStyle = p.color
      ctx.translate(p.x, p.y)
      if (p.shape === 'smoke') {
        ctx.globalAlpha *= 0.22
        ctx.beginPath()
        ctx.arc(0, 0, p.size * (2 - p.life / p.max), 0, Math.PI * 2)
        ctx.fill()
      } else if (p.shape === 'shard') {
        ctx.rotate(p.spin)
        ctx.beginPath()
        ctx.moveTo(0, -p.size)
        ctx.lineTo(p.size * 0.7, 0)
        ctx.lineTo(0, p.size)
        ctx.lineTo(-p.size * 0.7, 0)
        ctx.closePath()
        ctx.fill()
      } else if (p.shape === 'card') {
        ctx.rotate(p.spin)
        ctx.fillRect(-p.size, -p.size * 1.35, p.size * 2, p.size * 2.7)
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    ctx.globalAlpha = 1
    raf = requestAnimationFrame(tick)
  }

  return { init, toggle, setSeats, onUpdate, mode: () => mode }
})()

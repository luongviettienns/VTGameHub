// A transparent game layer. Native controls underneath supply hit testing,
// scrolling, keyboard focus and spoken labels. Repaint only when a sprite changes.
const XaoHUD = (() => {
  const layer = document.createElement('canvas')
  layer.setAttribute('aria-hidden', 'true')
  const ctx = layer.getContext('2d')
  document.querySelector('#table').prepend(layer)
  const q = (s) => document.querySelector(s)
  const hand = q('#hand'),
    controls = q('#actions'),
    notice = q('#notice'),
    qualityEl = q('#quality'),
    resultEl = q('#result'),
    againBtn = q('#again'),
    playBtn = q('#play'),
    passBtn = q('#pass'),
    timeEl = q('time'),
    turnEl = q('#turn'),
    promptEl = q('#prompt'),
    panelEl = q('#panel')
  const cache = new Map()
  const gold = '#efc673',
    paper = '#fff3d6',
    ink = '#102527'
  const EMOTE_UI = {
    taunt: { text: 'Lêu lêu!', fill: '#1e3b37f0', border: '#efc673', color: '#fff3d6', serif: false },
    scared: { text: 'Sợ quá sợ quá!', fill: '#122b32f0', border: '#8fdbe8', color: '#e9fbff', serif: false },
    hehe: { text: 'Hehe...', fill: '#14081df2', border: '#c94b5b', accent: '#efc673', color: '#ffd98e', serif: true },
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  function rounded(c, x, y, w, h, r, fill, border) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    if (border) {
      c.strokeStyle = border
      c.lineWidth = 1
      c.stroke()
    }
  }
  function gradient(c, h, top, bottom) {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, top)
    g.addColorStop(1, bottom)
    return g
  }
  function type(c, text, x, y, size, color, max, serif = false) {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px ' + (serif ? '"Times New Roman"' : '"Segoe UI",sans-serif')
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y, max)
  }
  function sprite(key, w, h, draw) {
    if (!cache.has(key)) {
      const image = document.createElement('canvas')
      image.width = w * 2
      image.height = h * 2
      const c = image.getContext('2d')
      c.scale(2, 2)
      draw(c, w, h)
      if (cache.size >= 150) cache.delete(cache.keys().next().value)
      cache.set(key, image)
    }
    return cache.get(key)
  }
  function card(id) {
    return sprite('face' + id, 108, 152, (c, w, h) => {
      const rank = Xao.ranks[Xao.rank(id)],
        suit = Xao.label(id).slice(-1)
      const color = [1, 2].includes(id % 4) ? '#af2232' : '#162438'
      rounded(c, 1, 1, w - 2, h - 2, 10, gradient(c, h, '#fffdf0', '#ecd6a9'), '#a5814d')
      rounded(c, 5, 5, w - 10, h - 10, 7, 'transparent', '#c7a874')
      for (let side = 0; side < 2; side++) {
        type(c, rank, 21, 25, 30, color, 32, true)
        type(c, suit, 21, 54, 30, color, 32, true)
        c.translate(w, h)
        c.rotate(Math.PI)
      }
      type(c, suit, 54, 78, 58, color, 58, true)
    })
  }
  function plaque(x, y, w, h, accent = 'dark', glow = false) {
    const img = sprite([accent, w, h].join('/'), w, h, (c, w, h) => {
      const fill = {
        dark: ['#203f3b', '#0a171b'],
        red: ['#c63938', '#721027'],
        gold: ['#ffe49b', '#dd8a31'],
        off: ['#503c33', '#231b19'],
      }[accent]
      rounded(c, 1, 1, w - 2, h - 2, Math.min(13, h / 2), gradient(c, h, '#ffde8e', '#875224'))
      rounded(c, 3, 3, w - 6, h - 6, 10, gradient(c, h, ...fill), '#361818')
      for (const a of [9, w - 9]) {
        c.fillStyle = accent === 'gold' ? '#944b16' : gold
        c.beginPath()
        c.arc(a, h / 2, 1.6, 0, 7)
        c.fill()
      }
    })
    const lowGfx = qualityEl.value === 'low'
    ctx.save()
    if (!lowGfx) {
      ctx.shadowColor = glow ? '#ffd063' : '#060404bb'
      ctx.shadowBlur = glow ? 14 : 5
      ctx.shadowOffsetY = glow ? 0 : 3
    }
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h)
    ctx.restore()
  }
  function lives(n, x, y, size) {
    for (let j = 0; j < 2; j++)
      type(ctx, '♥', x + (j - 0.5) * size, y, size + 1, j < n ? '#ff7465' : '#96709b', size, true)
  }
  function seats(v, names, e, t, w, h) {
    const compact = h <= 520 || w < 660
    const size = compact ? 12 : 14
    const online = !!q('#room-tools')
    const top = w < 480 && online ? 52 : 23
    const step = Math.min(w * 0.331, h * 0.377)
    const available = Math.min(148, step - 9)
    const label = v.next < 0 ? '—' : v.next === v.i ? 'bạn' : names[v.next]
    const line =
      'Vòng ' +
      v.round +
      (v.dir === 1 ? ' ↻' : ' ↺') +
      '   Bốc ' +
      v.stock +
      '   Kế ' +
      (label.length > 9 ? label.slice(0, 8) + '…' : label)
    ctx.save()
    ctx.font = 'bold ' + size + 'px "Segoe UI",sans-serif'
    const space = w / 2 - (names.length / 2 - 1) * step - available / 2 - 18
    const singleRow = h <= 520 && space >= (online ? 202 : 166)
    const bar = Math.min(
      w - (online && w >= 480 ? 249 : 122),
      ctx.measureText(line).width + 52,
      compact ? 232 : 288,
      singleRow ? space : Infinity,
    )
    const cx = bar / 2 + 9
    const height = compact ? 21 : 24
    function strip(x, y, width, active = false) {
      ctx.shadowBlur = 0
      rounded(
        ctx,
        x - width / 2,
        y - height / 2,
        width,
        height,
        7,
        active ? '#43230ecc' : '#07131082',
        active ? '#fdd480' : null,
      )
      if (qualityEl.value !== 'low') {
        ctx.shadowColor = '#05060b'
        ctx.shadowBlur = 3
        ctx.shadowOffsetY = 1
      }
    }
    strip(cx, top, bar)
    type(ctx, line, cx - 14, top, size, paper, bar - 48)
    lives(v.life[v.i], cx + bar / 2 - 17, top, 12)
    for (let j = 1; j < names.length; j++) {
      const i = Xao.seatAt(v.order,v.i,j,names.length),
        side = j - names.length / 2
      const x = w / 2 + side * step
      const y = singleRow
        ? top
        : w / h < 0.92
          ? Math.max(top + 32, h * 0.245)
          : h <= 520
            ? Math.max(top + 24, h * 0.118)
            : h * (0.467 + Math.abs(side) * 0.071)
      const draw = e?.type === 'pass' && t >= e.ms - 600 && e.i === i
      const active = v.turn === i && !e
      ctx.font = 'bold ' + size + 'px "Segoe UI",sans-serif'
      const width = Math.min(available, Math.ceil(ctx.measureText(names[i]).width) + 72)
      strip(x, y, width, active)
      const col = active ? gold : paper
      if (!v.life[i]) {
        type(ctx, names[i] + ' · Gục', x, y, size, '#efcddd', width - 10)
        continue
      }
      const right = x + width / 2
      type(ctx, names[i], x - 26, y, size, col, width - 62)
      const count =
        e?.type === 'deal'
          ? Math.min(
              13,
              Math.max(
                0,
                1 +
                  Math.floor(
                    (t - 1620 - Xao.distance(v,v.opener,i,v.dir) * 65) /
                      (65 * names.length),
                  ),
              ),
            )
          : v.counts[i]
      rounded(ctx, right - 50, y - 4.5, 6, 9, 1, '#912135', '#ffdfad')
      type(ctx, draw ? '+1' : String(count), right - 35, y, size - 1, draw ? gold : col, 16)
      lives(v.life[i], right - 15, y, 11)
    }
    ctx.restore()
  }
  // Dialogs live in the browser's top layer. Give their artwork its own
  // backing canvas so native focus and Escape still work.
  const picker = q('#picker')
  const board = document.createElement('canvas')
  board.setAttribute('aria-hidden', 'true')
  picker.prepend(board)
  function paintPicker() {
    if (!picker.open) return
    const w = picker.clientWidth,
      h = picker.scrollHeight
    const c = board.getContext('2d')
    board.width = w * 2
    board.height = h * 2
    c.scale(2, 2)
    rounded(c, 1, 1, w - 2, h - 2, 18, gradient(c, h, '#125346', '#091718'), gold)
    rounded(c, 6, 6, w - 12, h - 12, 14, 'transparent', '#a98042')
    const top = picker.querySelector('h2')
    type(c, top.textContent, w / 2, top.offsetTop + top.offsetHeight / 2, 21, paper, w - 38)
    for (const [j, b] of [...picker.querySelectorAll('button')].entries()) {
      const x = b.offsetLeft,
        y = b.offsetTop,
        bw = b.offsetWidth,
        bh = b.offsetHeight
      const focus = b.matches(':focus-visible,:hover')
      const cancel = j === 13
      rounded(
        c,
        x,
        y,
        bw,
        bh,
        7,
        cancel ? '#122a2a' : gradient(c, bh + y, paper, focus ? '#ffbd53' : '#edd6a8'),
        focus ? paper : gold,
      )
      type(
        c,
        b.textContent,
        x + bw / 2,
        y + bh / 2,
        cancel ? 16 : 24,
        cancel ? paper : ink,
        bw - 8,
        true,
      )
    }
  }
  let lastKey = '',
    until = 0
  const dirty = (ev) => {
    if (!ev || ev.type === 'resize' || ev.type === 'scroll' || ev.target?.closest?.('button'))
      until = performance.now() + 250
  }
  for (const type of ['focusin', 'pointerover', 'pointerout']) picker.addEventListener(type, paintPicker)
  new ResizeObserver(paintPicker).observe(picker)
  for (const name of [
    'pointerover',
    'pointerdown',
    'pointerout',
    'focusin',
    'focusout',
    'scroll',
    'resize',
  ])
    window.addEventListener(name, dirty, { capture: true, passive: true })
  function draw(v, names, e, t, selected, emotes = null, at = performance.now()) {
    const w = innerWidth,
      h = innerHeight
    const duel = e?.type === 'call'
    const qval = qualityEl.value
    const dpr = Math.min(devicePixelRatio || 1, qval === 'low' ? 1 : qval === 'medium' ? 1.25 : 2)
    const hasEmote = !!emotes?.some((em) => em && at >= em.start && at < em.start + em.dur)
    const key = [
      w,
      h,
      dpr,
      qval,
      resultEl.hidden,
      againBtn.textContent,
      v.rev,
      v.phase,
      v.paused,
      v.resume,
      !!e,
      hasEmote,
      selected,
      timeEl.textContent,
      turnEl.textContent,
      notice.textContent,
      playBtn.disabled,
      hand.scrollLeft,
      names.join('/'),
    ].join('|')
    // During the opening riffle only the 3D cards move.
    if (lastKey === key && !hasEmote && (!e || (e.type === 'deal' && t < 1200)) && performance.now() > until) return
    lastKey = key
    if (layer.width !== Math.round(w * dpr) || layer.height !== Math.round(h * dpr)) {
      layer.width = Math.round(w * dpr)
      layer.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    ctx.clearRect(0, 0, w, h)
    if (!duel) seats(v, names, e, t, w, h)
    if (hasEmote && resultEl.hidden) {
      const lowGfx = qval === 'low'
      const sm = (x) => {
        const u = Math.max(0, Math.min(1, x))
        return u * u * u * (u * (u * 6 - 15) + 10)
      }
      for (let i = 0; i < names.length; i++) {
        const em = emotes[i]
        if (!em) continue
        const te = at - em.start
        if (te < 0 || te >= em.dur) continue
        if (duel && t >= 1800 && (i === e.loser || i === (e.lie ? e.i : e.last))) continue
        const spec = EMOTE_UI[em.kind]
        if (!spec) continue
        const enter = sm(te / 190)
        const exit = sm((te - (em.dur - 260)) / 260)
        const alpha = enter * (1 - exit)
        if (alpha <= 0.01) continue
        const sc = reducedMotion.matches ? 1 : 0.78 + 0.22 * enter + 0.04 * Math.sin(Math.PI * Math.min(1, te / 260))
        const fs = w < 520 ? 13 : 15
        ctx.save()
        ctx.font = 'bold ' + fs + 'px ' + (spec.serif ? '"Times New Roman"' : '"Segoe UI",sans-serif')
        const bw = Math.max(76, Math.min(w - 20, Math.ceil(ctx.measureText(spec.text).width) + 28))
        const bh = fs + 16
        let bx = w / 2,
          by = Math.max(58, promptEl.getBoundingClientRect().top - 26),
          tail = false,
          tx = bx
        if (i !== v.i) {
          if (!XaoStage.headVisible?.[i]) {
            ctx.restore()
            continue
          }
          const [hx, hy] = XaoStage.heads[i]
          tx = hx
          bx = Math.max(bw / 2 + 8, Math.min(w - bw / 2 - 8, hx))
          by = Math.max(46, Math.min(h * 0.54, hy - 22))
          tail = true
        }
        const bob = reducedMotion.matches ? 0 : (1 - enter) * 8 - exit * 6
        ctx.globalAlpha = alpha
        ctx.translate(bx, by + bob)
        ctx.scale(sc, sc)
        if (!lowGfx) {
          ctx.shadowColor = '#040208b8'
          ctx.shadowBlur = 10
          ctx.shadowOffsetY = 3
        }
        rounded(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, spec.fill, spec.border)
        if (spec.accent) rounded(ctx, -bw / 2 + 2.5, -bh / 2 + 2.5, bw - 5, bh - 5, bh / 2 - 2.5, 'transparent', spec.accent)
        if (tail) {
          const ox = Math.max(-bw / 2 + 16, Math.min(bw / 2 - 16, tx - bx))
          ctx.shadowBlur = 0
          ctx.beginPath()
          ctx.moveTo(ox - 6, bh / 2 - 1)
          ctx.lineTo(ox + 6, bh / 2 - 1)
          ctx.lineTo(ox, bh / 2 + 6)
          ctx.closePath()
          ctx.fillStyle = spec.fill
          ctx.fill()
          ctx.strokeStyle = spec.border
          ctx.lineWidth = 1
          ctx.stroke()
        }
        ctx.shadowBlur = 0
        type(ctx, spec.text, 0, 0.5, fs, spec.color, bw - 18, spec.serif)
        ctx.restore()
      }
    }
    if (!resultEl.hidden) {
      const result = resultEl,
        again = againBtn
      const r = result.getBoundingClientRect(),
        x = w / 2,
        y = r.y + r.height / 2
      plaque(x, y, Math.round(r.width), Math.round(r.height), 'dark', true)
      type(ctx, '✦   HẾT VÁN   ✦', x, r.top + 30, 14, gold, r.width - 24)
      type(ctx, result.querySelector('h2').textContent, x, r.top + 71, 26, paper, r.width - 34)
      if (!again.hidden) {
        const b = again.getBoundingClientRect()
        plaque(
          x,
          b.y + b.height / 2,
          b.width + 24,
          b.height,
          'gold',
          again.matches(':focus-visible,:hover'),
        )
        type(ctx, again.textContent, x, b.y + b.height / 2, 16, ink, b.width)
      }
      return
    }
    if (duel && t >= 1800 && t < 3970 && notice.querySelector('strong')) {
      const left = w > 490
      const x = left ? 91 : w / 2
      const y = left ? 26 : 79
      rounded(ctx, x - 82, y - 14, 164, 28, 10, '#081413df')
      ctx.drawImage(card(e.card), x - 77, y - 17, 24, 34)
      type(ctx, notice.lastChild.textContent, x + 13, y, 13, paper, 125)
    } else if (notice.textContent && (!duel || t < 1800)) {
      const r = notice.getBoundingClientRect(),
        width = Math.round(Math.min(w - 8, Math.max(200, r.width + 12)))
      const y = r.top + r.height / 2
      plaque(w / 2, y, width, 40, duel && t < 1450 ? 'red' : 'dark')
      if (duel && t >= 1450) {
        ctx.drawImage(card(e.card), w / 2 - width / 2 + 14, y - 23, 33, 46)
        type(ctx, notice.lastChild.textContent, w / 2 + 17, y, 16, paper, width - 74)
      } else type(ctx, notice.textContent, w / 2, y, w < 600 ? 15 : 19, paper, width - 30)
    }
    const r = promptEl.getBoundingClientRect(),
      time = timeEl.textContent
    const inline = panelEl.classList.contains('opening') && r.bottom > hand.getBoundingClientRect().bottom
    const aside = !inline && !duel && h <= 380 && w >= 600
    const width = inline ? Math.min(260, r.width) : Math.round(Math.min(aside ? w*.34 : w - 12, Math.max(170, r.width + 32)))
    const lowPrompt = duel ? t >= 1800 && !(e.draw && t >= e.ms - 420) : !v.life[v.i]
    const y = lowPrompt ? h - (h < 520 ? 24 : !duel && w < 490 ? 102 : 42) : r.top + r.height / 2
    const center = inline ? r.left + r.width / 2 : aside ? 8 + width / 2 : w / 2
    const compactTurn = w <= 480 && !e && !passBtn.hidden
    if (inline || compactTurn) rounded(ctx, center - width / 2, y - 15, width, 30, 8, '#071310b8')
    else if (aside) rounded(ctx,8,y-11,width,22,6,'#071310a8')
    else plaque(center, y, width, h < 520 ? 26 : 32)
    type(
      ctx,
      inline ? 'Chọn lá mở vòng'
        : compactTurn ? 'Đánh ' + Xao.ranks[v.claim] + (v.pass ? ' · Lượt bạn' : ' · Không thể bỏ')
        : turnEl.textContent,
      center - (time ? 16 : 0),
      y,
      inline ? 13 : h < 520 ? 12 : 15,
      paper,
      width - (time ? 66 : 30),
    )
    if (time) type(ctx, time, center + width / 2 - 30, y, 14, parseInt(time) <= 3 ? '#ff8068' : gold, 33)
    if (!duel || document.body.classList.contains('receiving')) {
      const items = [...hand.children].sort(
        (a, b) => Number(+a.dataset.card === selected) - Number(+b.dataset.card === selected),
      )
      for (const b of items) {
        if (b.classList.contains('incoming')) continue
        const r = b.getBoundingClientRect(),
          id = Number(b.dataset.card)
        if (r.right <= 0 || r.left >= w) continue
        ctx.save()
        const isSel = id === selected || b.matches(':focus-visible')
        if (qval !== 'low') {
          ctx.shadowColor = isSel ? gold : '#0e0806a8'
          ctx.shadowBlur = isSel ? 12 : 6
          ctx.shadowOffsetY = isSel ? 0 : 3
        }
        if (isSel) {
          rounded(ctx, r.x - 2, r.y - 2, r.width + 4, r.height + 4, 7, gold)
        }
        ctx.drawImage(card(id), r.x, r.y, r.width, r.height)
        ctx.restore()
      }
      if (hand.scrollWidth > hand.clientWidth + 2) {
        const bar = hand.getBoundingClientRect()
        const length = Math.min(w * .32, 142)
        const left = (w - length) / 2
        const ratio = length / hand.scrollWidth
        rounded(ctx, left, bar.bottom - 3, length, 2, 1, '#100d0baf')
        rounded(ctx, left + ratio * hand.scrollLeft, bar.bottom - 3,
          hand.clientWidth * ratio, 2, 1, gold)
      }
    }
    for (const b of controls.children) {
      if (b.hidden) continue
      const r = b.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      const mode = b.disabled ? 'off' : b.id === 'play' ? 'gold' : b.id === 'call' ? 'red' : 'dark'
      plaque(
        x,
        y,
        Math.round(r.width),
        Math.round(r.height),
        mode,
        !b.disabled && b.matches(':hover,:focus-visible'),
      )
      type(
        ctx,
        b.textContent,
        x,
        y,
        16,
        mode === 'gold' ? ink : b.disabled ? '#c2afa0' : paper,
        r.width - 28,
      )
    }
  }
  // Prime the canvas text, gradients and shadow pipeline on the hidden menu
  // canvas. The first real frame resizes/clears it before showing any hand.
  plaque(110, 40, 170, 32)
  lives(2, 110, 40, 12)
  ctx.drawImage(card(0), 40, 10, 32, 45)
  return { draw, paintPicker }
})()

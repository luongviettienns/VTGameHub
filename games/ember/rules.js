const Ember = (() => {
  const cards = {
    coal: ['Lá Bom Nổ', 'Rút trúng lá này mà không có lá Gỡ Bom? BÙM! Bạn bị loại.', 'fire'],
    ice: [
      'Gỡ Bom',
      'Khi bạn rút trúng Lá Bom Nổ, lá này tự động cứu bạn một lần. Hãy bí mật đặt bom trở lại chồng bài.',
      'snow',
    ],
    look: ['Mắt cú', 'Lén xem tối đa 3 lá trên cùng. Chỉ bạn biết lá nào sẽ được rút trước.', 'eye'],
    wind: ['Gây nhiễu', 'Xáo lại chồng bài. Mức báo động tăng 1 vạch.', 'wind'],
    skip: ['Lối thoát', 'Bỏ qua 1 lần rút. Mức báo động giảm 1 vạch.', 'moon'],
    push: [
      'Chuyển lượt',
      'Người kế tiếp rút thay bạn số lá còn phải rút, cộng thêm 1 lá.',
      'bolt',
    ],
    hook: [
      'Móc đồng',
      'Chọn một đối thủ để lấy ngẫu nhiên 1 lá trên tay họ. Coi chừng Cửa sắt!',
      'hook',
    ],
    wall: [
      'Cửa sắt',
      'Đóng sập cửa để chặn Móc đồng. Bạn giữ lại lá bài mà đối thủ định lấy.',
      'shield',
    ],
    back: ['Quay gót', 'Đảo chiều chơi và đưa lá trên cùng xuống đáy.', 'turn'],
    deep: ['Đào sâu', 'Rút ngay lá dưới đáy thay cho lá trên cùng.', 'spade'],
    spark: [
      'Kích hoạt',
      'Mở ngay 1 thẻ sự kiện. Bạn vẫn phải rút bài.',
      'fire',
    ],
    sort: [
      'Xếp bẫy',
      'Lén xem tối đa 3 lá trên cùng rồi xếp lại theo ý bạn. Lá bên trái sẽ được rút trước.',
      'eye',
    ],
    aim: [
      'Chỉ định',
      'Chọn bất kỳ đối thủ nào đi tiếp. Họ phải rút thay bạn số lá còn nợ, cộng thêm 1 lá.',
      'bolt',
    ],
    clear: [
      'Thoát hiểm',
      'Kết thúc lượt ngay, dù bạn còn phải rút bao nhiêu lá.',
      'moon',
    ],
    swap: [
      'Tráo đầu đuôi',
      'Đổi chỗ lá trên cùng và lá dưới đáy, không nhìn bài.',
      'turn',
    ],
    chill: ['Báo yên', 'Đưa mức báo động về 0 và nhận 1 lá Mắt cú.', 'snow'],
  }
  const events = {
    reverse: ['Đổi hướng', 'Đảo chiều ngay lập tức.'],
    rush: ['Rút thêm', 'Người kế tiếp phải rút thêm 1 lần.'],
    gift: ['Trinh sát', 'Mỗi người còn chơi nhận 1 lá Mắt cú.'],
    pass: [
      'Chuyền tay',
      'Tất cả cùng chuyển 1 lá ngẫu nhiên cho người kế tiếp.',
    ],
    storm: ['Nhiễu sóng', 'Xáo lại chồng rút.'],
    echo: ['Dư chấn', 'Mức báo động trở về 2 vạch thay vì 0.'],
    bottom: ['Địa chấn', 'Lật ngược thứ tự cả chồng rút.'],
    safe: ['Tiếp tế', 'Ai ít bài nhất nhận một Cửa sắt, kể cả đồng hạng.'],
    tax: [
      'Tịch thu',
      'Ai có nhiều bài nhất mất ngẫu nhiên 1 lá. Lá Gỡ Bom được giữ lại.',
    ],
    thief: ['Lộ bài', 'Đưa lá đầu xuống đáy, công bố lá đầu mới.'],
    fair: ['Đổi bài', 'Người vừa kích hoạt đổi toàn bộ bài với người kế tiếp.'],
    carousel: [
      'Chuyền cả tay',
      'Mọi người chuyển toàn bộ bài trên tay một ghế theo chiều đang chơi.',
    ],
    swap: ['Đảo đầu đuôi', 'Đổi chỗ lá đầu và lá đáy. Các lá ở giữa giữ nguyên.'],
    bounty: [
      'Thu hồi',
      'Ai có ít nhất 2 lá khác ngoài lá Gỡ Bom sẽ trả ngẫu nhiên 1 trong số đó vào chồng bài. Sau đó xáo lại.',
    ],
    scout: ['Soi đáy', 'Công bố lá dưới đáy cho mọi người.'],
    truce: [
      'Đình chiến',
      'Hủy số lần rút thêm của người kế tiếp. Người đang chơi chỉ còn phải rút tối đa 1 lá.',
    ],
  }
  function mix(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  const random = (a) => a[Math.floor(Math.random() * a.length)]
  function start(names) {
    const n = names.length
    if (n < 2 || n > 4) throw Error('Cần 2–4 ghế')
    const deck = mix(
      Array.from({ length: n }, () => [
        'look',
        'skip',
        'push',
        'wind',
        'back',
        'deep',
        'spark',
        'chill',
        'wall',
        'hook',
      ]).flat(),
    )
    deck.push('aim', 'sort', 'clear', 'swap')
    mix(deck)
    const players = names.map((name) => ({
      name,
      hand: ['ice', ...deck.splice(0, 3)],
      alive: true,
    }))
    const turn = Math.floor(Math.random() * n)
    return {
      players,
      deck: mix(deck.concat(Array(n - 1).fill('coal'))),
      events: mix(Object.keys(events)),
      turn,
      dir: 1,
      due: 1,
      bonus: 0,
      heat: 0,
      phase: 'play',
      rev: 0,
      log: ['Mỗi người có 1 lá Gỡ Bom. Đừng để phải dùng quá sớm!'],
    }
  }
  const live = (g) => g.players.filter((p) => p.alive)
  function next(g, i = g.turn) {
    do i = (i + g.dir + g.players.length) % g.players.length
    while (!g.players[i].alive)
    return i
  }
  const actor = (g) => (g.phase === 'block' ? g.target : g.turn)
  function note(g, s) {
    g.log.unshift(s)
    g.log.length = Math.min(g.log.length, 30)
  }
  function event(g) {
    g.heat = 0
    if (!g.events.length) g.events = mix(Object.keys(events))
    g.event = g.events.pop()
    g.eventRev = g.rev + 1
    const all = live(g),
      p = g.players[g.turn],
      q = g.players[next(g)]
    const sizes = all.map((x) => x.hand.length)
    switch (g.event) {
      case 'reverse':
        g.dir *= -1
        break
      case 'rush':
        g.bonus++
        break
      case 'gift':
        all.forEach((x) => x.hand.push('look'))
        break
      case 'pass': {
        const sent = g.players.map((x) =>
          x.alive
            ? x.hand.splice(Math.floor(Math.random() * x.hand.length), 1)
            : [],
        )
        sent.forEach((a, i) => {
          if (a.length) g.players[next(g, i)].hand.push(...a)
        })
        break
      }
      case 'storm':
        mix(g.deck)
        break
      case 'echo':
        g.heat = 2
        break
      case 'bottom':
        g.deck.reverse()
        break
      case 'safe':
        all
          .filter((x) => x.hand.length === Math.min(...sizes))
          .forEach((x) => x.hand.push('wall'))
        break
      case 'tax':
        all
          .filter((x) => x.hand.length === Math.max(...sizes))
          .forEach((x) => {
            const c = random(x.hand.filter((k) => k !== 'ice'))
            if (c) x.hand.splice(x.hand.indexOf(c), 1)
          })
        break
      case 'thief':
        g.deck.push(g.deck.shift())
        note(g, 'Lá đầu mới · ' + cards[g.deck[0]][0])
        break
      case 'fair':
        ;[p.hand, q.hand] = [q.hand, p.hand]
        break
      case 'carousel': {
        const hands = g.players.map((x) => x.hand)
        g.players.forEach((x, i) => {
          if (x.alive) g.players[next(g, i)].hand = hands[i]
        })
        break
      }
      case 'swap':
        swapEnds(g)
        break
      case 'scout':
        note(g, 'Lá đáy · ' + cards[g.deck.at(-1)][0])
        break
      case 'bounty':
        for (const x of all) {
          const eligible = x.hand.filter((k) => k !== 'ice')
          if (eligible.length >= 2)
            g.deck.push(...x.hand.splice(x.hand.indexOf(random(eligible)), 1))
        }
        mix(g.deck)
        break
      case 'truce':
        g.bonus = 0
        g.due = Math.min(1, g.due)
        break
    }
    note(g, '✦ ' + events[g.event].join(' · '))
  }
  function swapEnds(g) {
    const d = g.deck
    ;[d[0], d[d.length - 1]] = [d.at(-1), d[0]]
  }
  function heat(g) {
    if (++g.heat >= 4) event(g)
  }
  function advance(g, debt = 1) {
    g.turn = next(g)
    g.due = debt + g.bonus
    g.bonus = 0
    g.phase = 'play'
  }
  function paid(g) {
    if (--g.due === 0) advance(g)
    else g.phase = 'play'
  }
  function draw(g, deep) {
    const p = g.players[g.turn],
      c = deep ? g.deck.pop() : g.deck.shift()
    if (c !== 'coal') {
      p.hand.push(c)
      note(g, p.name + ' vừa rút bài an toàn.')
      heat(g)
      paid(g)
      return
    }
    if (p.hand.includes('ice')) {
      p.hand.splice(p.hand.indexOf('ice'), 1)
      g.phase = 'hide'
      note(g, p.name + ' vừa dùng lá Gỡ Bom và thoát nạn!')
      return
    }
    p.alive = false
    p.hand = []
    note(g, p.name + ' rút trúng Lá Bom Nổ và bị loại!')
    if (live(g).length === 1) {
      g.turn = next(g)
      g.phase = 'end'
      note(g, live(g)[0].name + ' thắng!')
    } else advance(g)
  }
  function actions(g, i) {
    if (i !== actor(g) || g.phase === 'end') return []
    const h = g.players[i].hand
    switch (g.phase) {
      case 'hide':
        return Array.from({ length: g.deck.length + 1 }, (_, j) => 'at:' + j)
      case 'peek':
        return ['ok']
      case 'sort':
        return g.deck.length > 2
          ? [
              'order:012',
              'order:021',
              'order:102',
              'order:120',
              'order:201',
              'order:210',
            ]
          : g.deck.length === 2
            ? ['order:01', 'order:10']
            : ['order:0']
      case 'block':
        return h.includes('wall') ? ['block', 'allow'] : ['allow']
    }
    const out = ['draw']
    for (const k of new Set(h)) {
      if (k === 'aim')
        g.players.forEach((x, j) => {
          if (i !== j && x.alive) out.push('aim:' + j)
        })
      else if (k === 'hook')
        g.players.forEach((x, j) => {
          if (i !== j && x.alive && x.hand.length) out.push('hook:' + j)
        })
      else if (!['ice', 'wall'].includes(k)) out.push(k)
    }
    return out
  }
  function steal(g) {
    const v = g.players[g.target]
    g.players[g.turn].hand.push(
      ...v.hand.splice(Math.floor(Math.random() * v.hand.length), 1),
    )
    note(g, v.name + ' mất một lá.')
    g.phase = 'play'
  }
  function act(g, i, a) {
    if (!actions(g, i).includes(a)) return false
    const [k, num] = a.split(':'),
      p = g.players[i]
    if (Object.hasOwn(cards, k)) {
      p.hand.splice(p.hand.indexOf(k), 1)
      note(g, p.name + ' đánh ' + cards[k][0] + '.')
    }
    switch (k) {
      case 'draw':
      case 'deep':
        draw(g, k === 'deep')
        break
      case 'at':
        g.deck.splice(+num, 0, 'coal')
        note(g, 'Lá Bom Nổ đã trở lại chồng bài. Ai sẽ rút trúng đây?')
        paid(g)
        break
      case 'ok':
        g.phase = 'play'
        break
      case 'look':
        g.phase = 'peek'
        break
      case 'sort':
        g.phase = 'sort'
        break
      case 'order': {
        const top = g.deck.splice(0, num.length)
        g.deck.unshift(...[...num].map((j) => top[Number(j)]))
        g.phase = 'play'
        note(g, 'Đã xếp lại bài.')
        break
      }
      case 'aim':
        g.turn = +num
        g.due += 1 + g.bonus
        g.bonus = 0
        break
      case 'swap':
        swapEnds(g)
        break
      case 'clear':
        advance(g)
        break
      case 'skip':
        g.heat = Math.max(0, g.heat - 1)
        paid(g)
        break
      case 'wind':
        mix(g.deck)
        heat(g)
        break
      case 'push':
        advance(g, g.due + 1)
        break
      case 'hook':
        g.target = +num
        note(g, 'Mục tiêu · ' + g.players[g.target].name)
        g.phase = 'block'
        break
      case 'block':
        p.hand.splice(p.hand.indexOf('wall'), 1)
        note(g, p.name + ' đóng Cửa sắt.')
        g.phase = 'play'
        break
      case 'allow':
        steal(g)
        break
      case 'back':
        g.dir *= -1
        g.deck.push(g.deck.shift())
        break
      case 'spark':
        event(g)
        break
      case 'chill':
        g.heat = 0
        p.hand.push('look')
        break
    }
    g.rev++
    return true
  }
  function view(g, i) {
    const { turn, dir, due, bonus, heat, phase, rev, log, event, eventRev } = g
    return {
      turn,
      dir,
      due,
      bonus,
      heat,
      phase,
      rev,
      log: [...log],
      event,
      eventRev,
      me: i,
      actor: actor(g),
      left: g.deck.length,
      bombs: g.deck.filter((k) => k === 'coal').length,
      hand: [...g.players[i].hand],
      actions: actions(g, i),
      peek:
        ['peek', 'sort'].includes(phase) && turn === i
          ? g.deck.slice(0, 3)
          : [],
      players: g.players.map(({ name, alive, hand }) => ({
        name,
        alive,
        count: hand.length,
      })),
    }
  }
  function bot(g) {
    const i = actor(g),
      opts = actions(g, i)
    if (g.phase === 'block') return opts[0]
    if (g.phase !== 'play') return random(opts)
    const choices = opts.filter(
      (a) => a !== 'draw' && a !== 'look' && a !== 'sort',
    )
    return choices.length && Math.random() < 0.55 ? random(choices) : 'draw'
  }
  return { start, act, actor, view, bot, cards, events }
})()
if (typeof module !== 'undefined') module.exports = Ember

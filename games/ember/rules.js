const Ember = (() => {
  const cards = {
    plus: [
      'Rút +2',
      'Chuyển lượt và buộc người kế rút 2 lá. Đánh nối để cộng thêm 2 vào số lá còn nợ.',
      'bolt',
    ],
    hold: [
      'Giữ Bom',
      'Đổi lá này lấy bom vừa rút nếu chồng còn bom. Có thể chuyển bom úp. Chỉ còn bom trên tay thì nổ.',
      'fire',
    ],
    pool: [
      'Góp bài',
      'Mỗi người còn bài chọn 1 lá úp xuống. Trộn tất cả vào chồng rút.',
      'turn',
    ],
    blind: [
      'Mù',
      'Chọn đối thủ. Trong lượt tới, họ chỉ thấy lưng bài và phải tự tìm đúng Gỡ Bom nếu gặp bom.',
      'moon',
    ],
    cluster: [
      'Bom chùm',
      'Chọn vị trí bắt đầu để chèn 3 Lá Bom Nổ liền nhau. Bạn vẫn phải rút bài.',
      'fire',
    ],
    shuffle: [
      'Xáo bài',
      'Xáo toàn bộ chồng rút mà không tăng báo động. Bạn vẫn phải rút bài.',
      'wind',
    ],
    coal: [
      'Lá Bom Nổ',
      'Có thể gỡ, góp hoặc trao đổi úp. Nhận bom thứ hai phải gỡ ngay. Chỉ còn bom thì nổ.',
      'fire',
    ],
    ice: [
      'Gỡ Bom',
      'Đánh lá này khi gặp bom, rồi bí mật đặt bom lại. Khi bị Mù, chỉ được chọn một lần.',
      'snow',
    ],
    look: [
      'Mắt cú',
      'Lén xem tối đa 3 lá trên cùng. Chỉ bạn biết lá nào sẽ được rút trước.',
      'eye',
    ],
    wind: ['Gây nhiễu', 'Xáo lại chồng bài. Mức báo động tăng 1 vạch.', 'wind'],
    skip: ['Lối thoát', 'Bỏ qua 1 lần rút. Mức báo động giảm 1 vạch.', 'moon'],
    push: [
      'Chuyển lượt',
      'Người kế tiếp rút thay bạn số lá còn phải rút, cộng thêm 1 lá.',
      'bolt',
    ],
    hook: [
      'Cướp bài',
      'Chọn một đối thủ để chọn 1 lá úp trên tay họ. Coi chừng Cửa sắt!',
      'hook',
    ],
    wall: [
      'Cửa sắt',
      'Chặn Cướp bài hoặc Giao Dịch Ngầm trước khi chọn lá.',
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
    trade: [
      'Giao Dịch Ngầm',
      'Chọn một đối thủ. Mỗi bên có 10 giây tự chọn 1 lá úp để đổi cùng lúc, kể cả bom. Hết giờ sẽ chọn ngẫu nhiên.',
      'turn',
    ],
    chill: ['Báo yên', 'Đưa mức báo động về 0 và nhận 1 lá Mắt cú.', 'snow'],
  }
  // Two compact lines shared by the hand, gallery and physical cards.
  const cues = {
    plus: ['Người kế rút 2', 'Đánh nối cộng 2'],
    hold: ['Giữ 1 quả bom', 'Còn mỗi bom thì nổ'],
    pool: ['Mỗi người góp 1 lá', 'Xáo vào chồng rút'],
    blind: ['Úp tay đối thủ', 'trong 1 lượt'],
    cluster: ['Chèn 3 bom liền nhau', 'Chọn vị trí đầu'],
    shuffle: ['Xáo chồng rút', 'Giữ mức báo động'],
    coal: ['Gỡ hoặc giữ bom', 'để sống sót'],
    ice: ['Đánh để gỡ', '1 quả bom'],
    look: ['Xem riêng 3 lá', 'trên cùng'],
    wind: ['Xáo bài', 'Báo động +1'],
    skip: ['Bỏ 1 lần rút', 'Báo động −1'],
    push: ['Người kế rút thay', 'và thêm 1 lá'],
    hook: ['Chọn 1 lá úp', 'của đối thủ'],
    wall: ['Chặn cướp bài', 'hoặc giao dịch'],
    back: ['Đảo chiều', 'Đưa lá đầu xuống đáy'],
    deep: ['Rút lá dưới đáy', 'thay lá đầu'],
    spark: ['Mở 1 sự kiện', 'Vẫn phải rút'],
    sort: ['Xem và xếp lại', '3 lá trên cùng'],
    aim: ['Chọn người rút thay', 'và thêm 1 lá'],
    clear: ['Bỏ mọi lần rút', 'trong lượt này'],
    swap: ['Tráo lá đầu', 'với lá đáy'],
    trade: ['Mỗi bên chọn 1 lá', 'Đổi úp cùng lúc'],
    chill: ['Báo động về 0', 'Nhận 1 Mắt cú'],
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
      'Ai có nhiều bài nhất mất ngẫu nhiên 1 lá. Giữ lại bom và Gỡ Bom.',
    ],
    thief: ['Lộ bài', 'Đưa lá đầu xuống đáy, công bố lá đầu mới.'],
    fair: ['Đổi bài', 'Người vừa kích hoạt đổi toàn bộ bài với người kế tiếp.'],
    carousel: [
      'Chuyền cả tay',
      'Mọi người chuyển toàn bộ bài trên tay một ghế theo chiều đang chơi.',
    ],
    swap: [
      'Đảo đầu đuôi',
      'Đổi chỗ lá đầu và lá đáy. Các lá ở giữa giữ nguyên.',
    ],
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
    // Draw from identical pools without replacement. Seat order is independent
    // of the deal. The singletons only enter the shared pile.
    const utility = mix(
      Array.from({ length: n }, () => ['wind', 'back', 'deep']).flat(),
    )
    const players = names.map((name) => ({
      name,
      hand: ['ice', 'look', 'skip', utility.pop()],
      alive: true,
    }))
    const deck = [
      ...utility,
      ...Array(n === 4 ? 2 : 1).fill('ice'),
      'aim',
      'sort',
      'clear',
      'swap',
      'cluster',
      'shuffle',
      ...Array(Math.ceil(n / 2)).fill('hold'),
      ...Array(n - 1).fill('trade'),
      'pool',
      'blind',
      ...Array(n).fill('plus'),
    ]
    for (let j = 0; j < n; j++) {
      deck.push('push', 'spark', 'chill')
      if (j < Math.ceil(n / 2)) deck.push('hook', 'wall')
      else deck.push('look', 'skip')
    }
    const turn = Math.floor(Math.random() * n)
    return {
      players,
      deck: mix(deck.concat(Array(n).fill('coal'))),
      events: mix(Object.keys(events)),
      turn,
      dir: 1,
      due: 1,
      bonus: 0,
      heat: 0,
      phase: 'play',
      rev: 0,
    }
  }
  const live = (g) => g.players.filter((p) => p.alive)
  function next(g, i = g.turn) {
    do i = (i + g.dir + g.players.length) % g.players.length
    while (!g.players[i].alive)
    return i
  }
  const actor = (g) =>
    g.phase === 'trade' && g.offers[g.turn] != null ? g.target :
    g.phase === 'pool' ? g.queue[0] : g.phase === 'block' ? g.target : g.turn
  // A play budget belongs to one owed draw. Interruptions have their own
  // deadlines, and a return to play resumes the saved budget.
  const playMs = 30000
  function phaseMs(phase, budget = playMs) {
    return phase === 'play'
      ? budget
      : {
          peek: 10000,
          sort: 15000,
          block: 10000,
          trade: 10000,
          pick: 10000,
          defuse: 10000,
          pool: 10000,
          hide: 15000,
          plant: 15000,
          end: 0,
        }[phase]
  }
  function nextBudget(g, phase, remaining, saved = playMs) {
    if (g.freshDraw) return playMs
    return phase === 'play' ? Math.max(0, remaining) : saved
  }
  function timeoutAction(g, seat = actor(g)) {
    const opts = actions(g, seat)
    if (g.phase === 'hide' || g.phase === 'plant') return random(opts)
    if (g.phase === 'defuse') return 'explode'
    if (['pick', 'pool', 'trade'].includes(g.phase)) return random(opts)
    if (g.phase === 'sort') return opts[0]
    return { block: 'allow', play: 'draw', peek: 'ok' }[g.phase]
  }
  // Keep a bomb's original age across transfers, including two-way swaps.
  function take(p, index) {
    const [card] = p.hand.splice(index, 1)
    const age = card === 'coal' ? p.fuse : null
    if (card === 'coal') delete p.fuse
    return { card, age }
  }
  function receive(p, { card, age }) {
    p.hand.push(card)
    if (card === 'coal') p.fuse = Math.min(p.fuse ?? Infinity, age ?? 0)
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
          x.alive && x.hand.length
            ? take(x, Math.floor(Math.random() * x.hand.length))
            : null,
        )
        sent.forEach((a, i) => {
          if (a) receive(g.players[next(g, i)], a)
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
            const c = random(x.hand.filter((k) => k !== 'ice' && k !== 'coal'))
            if (c) x.hand.splice(x.hand.indexOf(c), 1)
          })
        break
      case 'thief':
        g.deck.push(g.deck.shift())
        g.reveal = 'Lá đầu mới · ' + cards[g.deck[0]][0]
        break
      case 'fair':
        ;[p.hand, q.hand] = [q.hand, p.hand]
        ;[p.fuse, q.fuse] = [q.fuse, p.fuse]
        break
      case 'carousel': {
        const hands = g.players.map(({ hand, fuse }) => ({ hand, fuse }))
        g.players.forEach((x, i) => {
          if (x.alive) Object.assign(g.players[next(g, i)], hands[i])
        })
        break
      }
      case 'swap':
        swapEnds(g)
        break
      case 'scout':
        g.reveal = 'Lá đáy · ' + cards[g.deck.at(-1)][0]
        break
      case 'bounty':
        for (const x of all) {
          const eligible = x.hand.filter((k) => k !== 'ice')
          if (eligible.length >= 2)
            g.deck.push(take(x, x.hand.indexOf(random(eligible))).card)
        }
        mix(g.deck)
        break
      case 'truce':
        g.bonus = 0
        g.due = Math.min(1, g.due)
        break
    }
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
    g.freshDraw = true
    if (--g.due === 0) advance(g)
    else g.phase = 'play'
  }
  function draw(g, deep) {
    const p = g.players[g.turn],
      c = deep ? g.deck.pop() : g.deck.shift()
    // Only the drawer may read the face, even when an event moves it immediately.
    g.drawn = c
    if (c !== 'coal') {
      p.hand.push(c)
      if (g.deck.length) heat(g)
      paid(g)
      return
    }
    // No snapshot may leave a held bomb while the pile is bombless.
    // Recall it immediately, before the newly drawn bomb is resolved.
    if (!g.deck.includes('coal')) {
      const oldest = live(g).filter(x => x.hand.includes('coal'))
        .sort((a, b) => a.fuse - b.fuse)[0]
      if (oldest) recall(g, oldest)
    }
    if (p.hand.length && (p.blind || p.hand.includes('ice') || canHold(g, p)))
      g.phase = 'defuse'
    else eliminate(g, g.turn)
  }
  function canHold(g, p) {
    return (
      !p.departed &&
      !p.hand.includes('coal') &&
      !p.blind &&
      p.hand.includes('hold') &&
      p.hand.length > 1 &&
      g.deck.includes('coal')
    )
  }
  function recall(g, p) {
    take(p, p.hand.lastIndexOf('coal'))
    g.deck.push('coal')
    mix(g.deck)
    for (const player of g.players) player.known = []
  }
  function eliminate(g, i) {
    const p = g.players[i]
    // The exploding bomb is already outside the hand.
    while (p.hand.includes('coal')) recall(g, p)
    p.alive = false
    p.hand = []
    if (g.move.out != null) (g.move.outs ??= [g.move.out]).push(i)
    g.move.out = i
    if (live(g).length === 1) {
      g.turn = g.players.findIndex((x) => x.alive)
      g.phase = 'end'
    } else if (g.turn === i) advance(g)
  }
  function settleDeparted(g) {
    if (g.phase === 'end' || g.trading) return
    let returned = false
    for (const p of g.players) {
      while (p.departed && p.hand.includes('coal')) {
        returned = true
        recall(g, p)
      }
    }
    if (returned) {
      g.autoSaved = []
      g.rev++
      g.move = null
      g.drawn = null
      g.received = null
    }
  }
  // A disconnected seat can resume. Only an explicit departure returns its bomb.
  function leave(g, i, locked = false) {
    if (g.phase === 'end') return
    g.players[i].departed = true
    if (!locked) settleDeparted(g)
  }
  function settleHeld(g) {
    for (const [i, p] of g.players.entries()) {
      if (g.phase === 'end') break
      if (!p.alive || !p.hand.includes('coal')) continue
      if (p.departed) {
        while (p.hand.includes('coal')) recall(g, p)
        continue
      }
      const double = p.hand.indexOf('coal') !== p.hand.lastIndexOf('coal')
      if (double && p.hand.includes('ice')) {
        p.hand.splice(p.hand.indexOf('ice'), 1)
        const age = p.fuse
        recall(g, p)
        p.fuse = age
        g.autoSaved.push(i)
        if (p.hand.length > 1) continue
      } else if (!double && p.hand.length > 1) continue
      take(p, p.hand.indexOf('coal'))
      eliminate(g, i)
    }
  }
  function options(g, i) {
    if (g.phase === 'trade') {
      if ((i !== g.turn && i !== g.target) || g.offers[i] != null) return []
      return g.players[i].hand.map((_, j) => 'offer:' + j)
    }
    if (i !== actor(g) || g.phase === 'end') return []
    const h = g.players[i].hand
    switch (g.phase) {
      case 'defuse':
        return [
          'explode',
          ...(g.players[i].blind
            ? h.map((_, j) => 'save:' + j)
            : [
                ...(h.includes('ice') ? ['ice'] : []),
                ...(canHold(g, g.players[i]) ? ['hold'] : []),
              ]),
        ]
      case 'pick':
        return g.players[g.target].hand.map((_, j) => 'pick:' + j)
      case 'pool':
        return h.map((_, j) => 'give:' + j)
      case 'plant':
        return Array.from({ length: g.deck.length + 1 }, (_, j) => 'place:' + j)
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
    if (h.includes('coal') && h.includes('ice')) out.push('release')
    for (const k of new Set(h)) {
      if (k === 'aim' || k === 'blind')
        g.players.forEach((x, j) => {
          if (i !== j && x.alive && (k !== 'blind' || !x.marked))
            out.push(k + ':' + j)
        })
      else if (k === 'hook' || (k === 'trade' && h.length > 1))
        g.players.forEach((x, j) => {
          if (i !== j && x.alive && x.hand.length) out.push(k + ':' + j)
        })
      else if (!['ice', 'wall', 'hold', 'trade', 'coal'].includes(k)) out.push(k)
    }
    return out
  }
  function actions(g, i) {
    if (g.phase === 'play' && i === g.turn && g.players[i].blind)
      return ['draw', ...g.players[i].hand.map((_, j) => 'try:' + j)]
    return options(g, i)
  }
  function act(g, i, a) {
    if (!actions(g, i).includes(a)) return false
    if (g.phase === 'trade') {
      g.offers[i] = Number(a.split(':')[1])
      // The first commitment leaves the public revision and deadline intact.
      if (g.offers[g.turn] == null || g.offers[g.target] == null) return true
      i = g.turn
      a = 'exchange'
    }
    g.received = null
    g.autoSaved = []
    g.privateReturn = false
    g.freshDraw = false
    const before = g.turn,
      p = g.players[i]
    let [k, num] = a.split(':')
    let index = -1
    if (k === 'save') {
      index = +num
      k = p.hand[index] === 'ice' ? 'ice' : 'explode'
    } else if (k === 'try') {
      index = +num
      const card = p.hand[index]
      const key = card === 'ice' && p.hand.includes('coal') ? 'release' : card
      const legal = options(g, i)
      let cmd = card === 'coal' ? 'ignite' : legal.includes(key) ? key : 'draw'
      if (['aim', 'blind', 'hook', 'trade'].includes(key)) {
        for (let j = next(g); j !== i; j = next(g, j)) {
          if (legal.includes(key + ':' + j)) {
            cmd = key + ':' + j
            break
          }
        }
      }
      ;[k, num] = cmd.split(':')
    }
    // Never expose the parameter of at:, place: or order: in a public motion.
    g.move = { actor: i, kind: k }
    if (['blind', 'hook', 'aim', 'trade'].includes(k)) g.move.target = +num
    if (['allow', 'pick', 'exchange'].includes(k)) g.move.target = g.target
    g.drawn = null
    g.reveal = null
    // Spending the last free card triggers the held bomb before any bonus,
    // extra draw or attack could refill the hand or transfer its cost.
    if (
      p.hand.includes('coal') &&
      p.hand.length === 2 &&
      !['trade', 'pool'].includes(k) &&
      g.phase === 'play' &&
      Object.hasOwn(cards, k)
    ) {
      take(p, p.hand.indexOf('coal'))
      k = 'explode'
      g.move = { actor: i, kind: k }
    }
    if (Object.hasOwn(cards, k)) {
      p.hand.splice(index < 0 ? p.hand.indexOf(k) : index, 1)
    }
    switch (k) {
      case 'draw':
      case 'deep':
        draw(g, k === 'deep')
        break
      case 'ignite':
        take(p, index)
        g.releasing = true
        g.phase = 'defuse'
        break
      case 'explode':
        g.releasing = false
        eliminate(g, i)
        break
      case 'ice':
        if (g.releasing) {
          // A blind save of a bomb already in hand is a private release too.
          k = 'release'
          g.move.kind = k
        }
        g.phase = 'hide'
        break
      case 'hold':
        receive(p, { card: 'coal', age: g.rev + 1 })
        paid(g)
        break
      case 'release':
        p.hand.splice(p.hand.indexOf('ice'), 1)
        take(p, p.hand.indexOf('coal'))
        g.releasing = true
        g.phase = 'hide'
        break
      case 'plus':
        advance(g, g.due === 1 && !g.stacked ? 2 : g.due + 2)
        break
      case 'blind':
        g.players[+num].marked = true
        break
      case 'pool':
        g.queue = []
        g.contributions = []
        for (let j = i; ;) {
          if (g.players[j].hand.length) g.queue.push(j)
          j = next(g, j)
          if (j === i) break
        }
        if (g.queue.length) g.phase = 'pool'
        break
      case 'give':
        g.contributions.push(take(p, +num).card)
        g.queue.shift()
        if (!g.queue.length) {
          g.deck.push(...g.contributions)
          g.contributions = []
          mix(g.deck)
          g.phase = 'play'
          g.move.mixed = true
        }
        break
      case 'cluster':
        g.phase = 'plant'
        break
      case 'place':
        g.extraBombs = (g.extraBombs || 0) + 3
        g.deck.splice(+num, 0, 'coal', 'coal', 'coal')
        g.phase = 'play'
        break
      case 'shuffle':
        mix(g.deck)
        break
      case 'at':
        g.deck.splice(+num, 0, 'coal')
        if (g.releasing) {
          g.privateReturn = true
          g.releasing = false
          g.phase = 'play'
        } else paid(g)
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
      case 'trade':
      case 'hook':
        g.trading = k === 'trade'
        g.target = +num
        g.phase = 'block'
        break
      case 'block':
        g.trading = false
        p.hand.splice(p.hand.indexOf('wall'), 1)
        g.phase = 'play'
        break
      case 'allow':
        g.phase = g.trading ? 'trade' : 'pick'
        if (g.trading) g.offers = {}
        break
      case 'exchange': {
        const q = g.players[g.target]
        const left = take(p, g.offers[i])
        const right = take(q, g.offers[g.target])
        receive(p, right)
        receive(q, left)
        g.received = { [i]: right.card, [g.target]: left.card }
        delete g.offers
        g.trading = false
        g.phase = 'play'
        break
      }
      case 'pick':
        receive(p, take(g.players[g.target], +num))
        g.phase = 'play'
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
    // Settle only after both hands (or the entire contribution queue) commit.
    if (!['trade', 'pool', 'defuse', 'hide'].includes(g.phase) &&
        !(g.phase === 'block' && g.trading)) settleHeld(g)
    // Draws, hidden decisions and turn changes leave the last public play intact.
    const face = playedFace(k)
    if (face) g.previousCard = { actor: i, face }
    if (g.turn !== before) g.stacked = k === 'plus'

    if (['draw', 'deep'].includes(k) && ['defuse', 'end'].includes(g.phase))
      g.move.bomb = true
    if (['draw', 'deep'].includes(k) && !p.alive) g.move.bomb = true
    updateKnowledge(g, i, k, +num)
    if (g.move.mixed)
      for (const player of g.players) player.known = []
    if (g.turn !== before) g.freshDraw = true
    if (g.turn !== before || g.phase === 'end') {
      g.players[before].blind = false
      const active = g.players[g.turn]
      active.blind = !!active.marked
      active.marked = false
    }
    g.rev++
    return true
  }
  // Store only observed bomb flags. A private reorder invalidates the other
  // seats' observations, regardless of the permutation actually chosen.
  function updateKnowledge(g, actor, kind, position) {
    const event = g.eventRev === g.rev + 1 ? g.event : null
    for (const [i, player] of g.players.entries()) {
      let known = player.known || []
      if (kind === 'draw') known.shift()
      if (kind === 'deep') known.length = Math.min(g.deck.length, known.length)
      if (
        (kind === 'order' && i !== actor) ||
        kind === 'wind' ||
        kind === 'shuffle'
      )
        known = []
      if (kind === 'at' || kind === 'place') {
        // Only the player placing the bombs knows their slots. Unknown gaps
        // must stay unknown, including when the first known bomb is far down.
        if (i !== actor) known = []
        else {
          while (known.length < position) known.push(null)
          known.splice(
            position,
            0,
            ...Array(kind === 'place' ? 3 : 1).fill(true),
          )
        }
      }
      if (i === actor && ['look', 'sort', 'order'].includes(kind)) {
        known.splice(0, 3, ...g.deck.slice(0, 3).map((k) => k === 'coal'))
      }
      if (kind === 'back') known.shift()
      if (kind === 'swap') known = []
      if (['storm', 'bounty', 'bottom', 'swap'].includes(event)) known = []
      if (event === 'thief') known = [g.deck[0] === 'coal']
      player.known = known
    }
  }
  function danger(view, top = view.knownTop) {
    if (!view.left || ['defuse', 'hide', 'plant', 'end'].includes(view.phase))
      return null
    const exact = typeof top === 'boolean'
    const percent = exact ? (top ? 100 : 0) : (100 * view.bombs) / view.left
    const marks = [0, 10, 20, 35, 50, 100]
    const level =
      percent === 100 ? 5 : marks.slice(1).findIndex((x) => percent <= x)
    const position =
      level === 5
        ? 100
        : 20 *
          (level + (percent - marks[level]) / (marks[level + 1] - marks[level]))
    return { percent, level, position, exact }
  }

  const readMs = 2500
  const speeds = Object.freeze({ fast: 1200, normal: readMs, relaxed: 4000 })
  const readTime = (v) =>
    Object.hasOwn(speeds, v?.pace) ? speeds[v.pace] : readMs
  // This plan contains no private faces or choices. Timings are shared by
  // both quality settings, bots and the authoritative room timer.
  function playedFace(kind) {
    if (kind === 'hold' || kind === 'release') return null
    const key = kind === 'block' ? 'wall' : kind
    return Object.hasOwn(cards, key) ? key : null
  }
  function timeline(v) {
    const { kind, actor } = v.move || {}
    const steps = []
    const add = (type, key, duration) =>
      steps.push({ type, key, duration: duration + readTime(v) - readMs })
    if (!kind) return steps
    const played = playedFace(kind)
    if (played) add('play', played, 4800)
    if (kind === 'draw' || kind === 'deep') {
      const hazard = v.move.bomb
      add('draw', hazard ? 'coal' : null, 3800)
    }
    if (v.eventRev === v.rev && v.event) add('event', v.event, 5100)
    return steps
  }
  function lockMs(v) {
    if (v.move?.kind === 'exchange') return 2450 + (v.move.out != null ? 2700 : 0)
    const steps = timeline(v)
    const total = steps.reduce((n, step) => n + step.duration, 0)
    // A blast replaces the final card flight after the reading window.
    if (v.move?.out != null)
      return steps.length
        ? total - steps[steps.length - 1].duration + 800 + readTime(v) + 2700
        : 2700
    if (v.move?.mixed) return 1350
    return (
      total ||
      {
        place: 950,
        at: 400,
        ok: 460,
        order: 460,
        pick: 650,
        hold: 850,
        release: 850,
        ignite: 850,
        give: 600,
        explode: 1300,
      }[v.move?.kind] ||
      0
    )
  }
  function drawsDue(v) {
    if (v.turn !== v.me || v.phase === 'end' || !v.players[v.me].alive) return 0
    // A bomb already drawn pays one draw when it is put back.
    return Math.max(
      0,
      v.due -
        Number(v.phase === 'defuse' || (v.phase === 'hide' && !v.releasing)),
    )
  }
  function view(g, i) {
    const { turn, dir, due, bonus, heat, phase, rev, event, eventRev } = g
    const mine = g.players[i]
    let move = g.move && { ...g.move, ...(g.move.outs && { outs: [...g.move.outs] }) }
    const secret = i !== turn && (phase === 'defuse' || (phase === 'hide' && g.releasing))
    if (move && move.actor !== i) {
      if (move.out == null) delete move.bomb
      if (['hold', 'release', 'ignite'].includes(move.kind) ||
          (move.kind === 'at' && g.privateReturn)) move = null
    }
    const submitted = phase === 'trade' && g.offers[i] != null
    return {
      turn,
      dir,
      due,
      bonus,
      heat,
      phase: secret ? 'play' : phase,
      rev,
      pace: g.pace || 'normal',
      cast: g.cast || [4, 1, 2, 3],
      previousCard: g.previousCard && { ...g.previousCard },
      move,
      trading: !!g.trading,
      submitted,
      sealedIndex: submitted ? g.offers[i] : null,
      autoSaved: !!g.autoSaved?.includes(i) && !mine.blind,
      received: mine.blind ? null : g.received?.[i] || null,
      drawn: g.move?.actor === i && !g.players[i].blind ? g.drawn : null,
      knownTop: g.players[i].known?.[0] ?? null,
      event: eventRev === rev ? event : null,
      reveal: g.reveal,
      eventRev,
      me: i,
      actor: phase === 'trade'
        ? !submitted && (i === turn || i === g.target) ? i : i === turn ? g.target : turn
        : actor(g),
      left: g.deck.length,
      bombs: Math.min(g.deck.length, live(g).length + (g.extraBombs || 0)),
      hand: g.players[i].blind
        ? g.players[i].hand.map(() => 'fog')
        : [...g.players[i].hand],
      blind: !!g.players[i].blind,
      releasing: turn === i && !!g.releasing,
      target: ['block', 'pick', 'trade'].includes(phase) ? g.target : null,
      contributed: phase === 'pool' ? g.contributions.length : 0,
      actions: actions(g, i),
      peek:
        ['peek', 'sort'].includes(phase) && turn === i
          ? g.deck.slice(0, 3)
          : [],
      players: g.players.map(({ name, alive, hand, marked, blind }) => ({
        marked: !!marked,
        blind: !!blind,
        name,
        alive,
        count: hand.length,
      })),
    }
  }
  function bot(g) {
    const i = actor(g),
      opts = actions(g, i)
    if (g.phase === 'trade') {
      const j = g.players[i].hand.indexOf('coal')
      return j >= 0 && !g.players[i].blind ? 'offer:' + j : random(opts)
    }
    if (g.phase === 'defuse')
      return opts.includes('ice')
        ? 'ice'
        : opts.includes('hold')
          ? 'hold'
          : random(opts.slice(1)) || 'explode'
    if (g.phase === 'play' && g.players[i].blind) return 'draw'
    if (
      g.phase === 'play' &&
      g.players[i].hand.includes('coal') &&
      g.players[i].hand.length === 2
    )
      return opts.find(a => a.startsWith('trade:')) || (opts.includes('release') ? 'release' : 'draw')
    if (g.phase === 'block') return opts[0]
    if (g.phase === 'plant') return 'place:' + Math.min(g.deck.length, g.due)
    if (g.phase === 'sort') {
      const peek = g.deck.slice(0, 3)
      return (
        'order:' +
        peek
          .map((_, j) => j)
          .sort(
            (a, b) => Number(peek[a] === 'coal') - Number(peek[b] === 'coal'),
          )
          .join('')
      )
    }
    if (g.phase !== 'play') return random(opts)
    const top = g.players[i].known?.[0]
    if (top === true) {
      const avoid = opts.filter((a) =>
        [
          'skip',
          'clear',
          'push',
          'deep',
          'back',
          'swap',
          'shuffle',
          'wind',
          'aim',
          'sort',
        ].includes(a.split(':')[0]),
      )
      if (avoid.length) return random(avoid)
    }
    if (opts.includes('cluster') && top !== true) return 'cluster'
    if (top == null && opts.includes('look')) return 'look'
    const choices = opts.filter((a) => !['draw', 'look'].includes(a))
    return choices.length && Math.random() < 0.45 ? random(choices) : 'draw'
  }
  return {
    start,
    leave,
    settleDeparted,
    act,
    actor,
    view,
    bot,
    cards,
    cues,
    events,
    danger,
    drawsDue,
    playMs,
    phaseMs,
    nextBudget,
    timeoutAction,
    readMs,
    speeds,
    readTime,
    timeline,
    lockMs,
  }
})()
if (typeof module !== 'undefined') module.exports = Ember

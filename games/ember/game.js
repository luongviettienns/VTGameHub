const $ = (q) => document.querySelector(q),
  main = $('main'),
  modal = $('dialog')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const { cards, events } = Ember
const marks = {
  bomb: 'M23 19V13H35V19A20 20 0 1 1 23 19ZM29 13Q32 4 43 10M49 8L52 3M53 12H59M49 16L53 21M15 37Q16 30 22 28',
  snow: 'M32 6V58M9 19L55 45M9 45L55 19M25 12L32 19L39 12M25 52L32 45L39 52M11 27L20 25L18 16M53 37L44 39L46 48M11 37L20 39L18 48M53 27L44 25L46 16',
  bolt: 'M38 5L12 37H30L24 59L53 25H34Z',
  moon: 'M43 10A23 23 0 1 0 55 43A25 25 0 0 1 43 10ZM43 20V34M36 27H50',
  eye: 'M5 32Q32 2 59 32Q32 62 5 32ZM42 32A10 10 0 1 1 22 32A10 10 0 1 1 42 32M32 7V12M32 52V57',
  wind: 'M8 25H34C52 25 42 3 30 15M5 33H49C64 33 55 15 48 23M12 41H35C51 41 40 61 30 51',
  hook: 'M39 19V42Q39 55 25 55Q11 55 11 34L22 41M46 12A7 7 0 1 1 32 12A7 7 0 1 1 46 12M29 24L48 31M29 30L48 37',
  shield:
    'M32 6L53 16Q53 47 32 57Q11 47 11 16ZM32 14L45 21Q44 40 32 48Q20 40 19 21Z',
  turn: 'M12 30A20 20 0 0 1 50 22L53 12M50 22L39 20M52 34A20 20 0 0 1 14 42L11 52M14 42L25 44',
  spade: 'M20 33L32 45L12 55L8 52ZM26 39L48 17M39 9L56 26Q36 30 39 9Z',
}
function icon(k) {
  return (
    '<svg class="icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    marks[k] +
    '"/></svg>'
  )
}
const button = (a, label, css = '', disabled = false) =>
  '<button class="' +
  css +
  '" data-a="' +
  a +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  label +
  '</button>'

function eventCard(k) {
  const [name, rule] = events[k]
  const n = String(Object.keys(events).indexOf(k) + 1).padStart(2, '0')
  return (
    '<div class="omen"><div>' +
    printArt(k, true) +
    '<small>✦ ' +
    n +
    '</small></div><div><strong>' +
    name +
    '</strong><p>' +
    rule +
    '</p></div></div>'
  )
}
function card(k, a = 'info') {
  const [title, , mark] = cards[k]
  const cues = {
    coal: 'BÙM!',
    ice: 'Tự động cứu',
    look: 'Xem 3 lá',
    skip: 'Bớt 1 lần rút',
    push: 'Chuyển lượt +1',
    hook: 'Lấy 1 lá',
    wind: 'Xáo bài',
    wall: 'Chặn móc',
    back: 'Đảo chiều',
    deep: 'Rút đáy',
    spark: 'Mở sự kiện',
    chill: 'Đặt lại về 0',
    aim: 'Chọn đối thủ',
    clear: 'Bỏ mọi lần rút',
    sort: 'Xếp lại 3 lá',
    swap: 'Đổi đỉnh đáy',
  }
  return button(
    a + ':' + k,
    '<strong>' +
      title +
      '</strong>' +
      printArt(k) +
      '<small>' +
      cues[k] +
      '</small>',
    'card ' + mark,
  )
}
const online = location.protocol.startsWith('http')
let game,
  v,
  room,
  busy = false,
  timer,
  epoch = 0
function alertText(s) {
  $('[role=alert]').textContent = s
  clearTimeout(timer)
  timer = setTimeout(() => ($('[role=alert]').textContent = ''), 3900)
}
function show(html) {
  $('article').innerHTML = html
  modal.showModal()
  modal.scrollTop = 0
}
function home() {
  epoch++
  game = v = room = null
  modal.close()
  $('#exit').hidden = true
  main.innerHTML =
    '<section class="hero"><div class="fan">' +
    card('ice') +
    card('coal') +
    card('look') +
    '</div><label>◆ &nbsp; ĐẤU BÀI SINH TỒN &nbsp; ◆</label><h1>Bom Nổ</h1><p>Né Lá Bom Nổ, gài bẫy bạn bè và trụ lại đến cuối ván!</p><div class="row"><select aria-label="Số ghế"><option value="4">4 người</option><option value="3">3 người</option><option value="2">2 người</option></select>' +
    button('solo', 'Chơi với máy', 'gold') +
    '</div>' +
    button('friends', 'Chơi cùng bạn &nbsp; ↗', 'link') +
    '</section>'
}
function friends() {
  if (!online)
    return show(
      '<h2>Chơi cùng bạn</h2><p>Chạy <code>node games/ember/server.cjs</code> từ thư mục VTGameHub và mở <a href="http://127.0.0.1:4173">bàn chơi</a>. Để bạn bè trong cùng mạng tham gia, xem hướng dẫn LAN trong README.</p>',
    )
  show(
    '<h2>Chơi cùng bạn</h2><input id="name" maxlength="16" placeholder="Biệt danh">' +
      button('create', 'Tạo phòng', 'gold') +
      '<hr><input id="code" maxlength="6" placeholder="Mã phòng">' +
      button('join', 'Vào phòng'),
  )
}
async function request(op, action) {
  if (busy) return
  const id = epoch
  busy = true
  try {
    const data = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op,
        action,
        rev: v?.rev,
        match: room?.match,
        key: room?.key,
        code: room?.code || $('#code')?.value.trim().toUpperCase(),
        name: $('#name')?.value,
      }),
    }).then((r) => r.json())
    if (id !== epoch) return
    if (data.error) throw Error(data.error)
    const changed =
      data.match !== room?.match ||
      data.state?.rev !== v?.rev ||
      data.names.length !== room?.names.length
    room = data
    if (!changed) return
    sessionStorage.setItem(
      'ember',
      JSON.stringify({ code: data.code, key: data.key }),
    )
    modal.close()
    $('#exit').hidden = false
    if (data.state) {
      v = data.state
      render()
    } else
      main.innerHTML =
        '<section class="hero"><label>MÃ PHÒNG</label><h2>' +
        data.code +
        '</h2><p>' +
        data.names.map(esc).join(' · ') +
        '</p>' +
        (data.i === 0
          ? button(
              'start',
              'Bắt đầu · ' + data.names.length + '/4',
              'gold',
              data.names.length < 2,
            )
          : 'Đang đợi chủ phòng…') +
        '</section>'
  } catch (e) {
    if (op !== 'sync') alertText(e.message)
    else if (!room?.names) room = null
    else alertText('Đang thử kết nối lại…')
  } finally {
    busy = false
  }
}
function solo(n) {
  game = Ember.start(['Bạn', 'Linh', 'Minh', 'Long'].slice(0, n))
  v = Ember.view(game, 0)
  render()
}
function act(a) {
  modal.close()
  if (room) return request('act', a)
  if (Ember.act(game, 0, a)) {
    v = Ember.view(game, 0)
    render()
  }
}
function render() {
  $('#exit').hidden = false
  const mine = v.actor === v.me,
    p = v.players[v.actor],
    name = esc(p.name),
    can = (a) => v.actions.includes(a)
  const seats = v.players
    .map(
      (x, i) =>
        '<div class="seat ' +
        (i === v.actor ? 'hot ' : '') +
        (x.alive ? '' : 'out') +
        '"><img src="' +
        i +
        '.svg" alt=""><div>' +
        esc(x.name) +
        (i === v.me && room ? ' • Bạn' : '') +
        '<small>' +
        (x.alive ? x.count + ' lá' : 'Đã loại') +
        '</small></div></div>',
    )
    .join('')
  let title = mine ? 'Lượt của bạn' : 'Lượt của ' + name
  let control = button('do:draw', 'Rút bài', 'gold', !can('draw'))
  if (v.phase === 'end') {
    title = v.turn === v.me ? 'Bạn thắng!' : name + ' thắng!'
    control = !room
      ? button('again', 'Chơi lại', 'gold')
      : room.i === 0
        ? button('start', 'Chơi lại', 'gold')
        : 'Chờ chủ phòng'
  } else if (v.phase === 'block') {
    title = mine ? 'Có người định lấy bài của bạn!' : name + ' đang phản ứng'
    control = mine
      ? button('do:block', 'Chặn', 'gold', !can('block')) +
        button('do:allow', 'Cho lấy 1 lá')
      : ''
  } else if (v.phase === 'hide') {
    title = mine ? 'Đặt lại Lá Bom Nổ' : name + ' đang giấu bom'
    control = mine
      ? '<select aria-label="Vị trí đặt lại Lá Bom Nổ">' +
        v.actions
          .map(
            (a, i) =>
              '<option value="' +
              a +
              '">' +
              (i === 0
                ? 'Trên cùng'
                : i === v.left
                  ? 'Dưới đáy'
                  : 'Vị trí ' + (i + 1)) +
              '</option>',
          )
          .join('') +
        '</select>' +
        button('hide', 'Xác nhận', 'gold')
      : ''
  } else if (v.phase === 'sort') {
    title = mine ? 'Chọn thứ tự rút' : name + ' đang xếp bài'
    control = mine ? button('reorder', 'Xếp bài', 'gold') : ''
  } else if (v.phase === 'peek') {
    title = mine ? 'Từ trên xuống' : name + ' đang xem bài'
    control = mine
      ? '<p>' +
        v.peek.map((k) => cards[k][0]).join(' → ') +
        '</p>' +
        button('do:ok', 'Đã xem', 'gold')
      : ''
  }
  const ev = events[v.event]
  const risk =
    v.phase === 'end'
      ? ''
      : v.phase === 'hide'
        ? 'Đang giấu bom'
        : v.phase === 'peek' && mine
          ? 'Bom ở lá đầu · ' + (v.peek[0] === 'coal' ? '100%' : '0%')
          : 'Tỷ lệ bom · ' +
            ((100 * v.bombs) / v.left).toLocaleString('vi-VN', {
              maximumFractionDigits: 1,
            }) +
            '%  (' +
            v.bombs +
            '/' +
            v.left +
            ')'
  main.innerHTML =
    '<section class="table"><div class="seats">' +
    seats +
    '</div><div class="center"><aside><label>MỨC BÁO ĐỘNG</label><div class="heat">' +
    [0, 1, 2, 3]
      .map((j) => '<i class="' + (j < v.heat ? 'lit' : '') + '"></i>')
      .join('') +
    '</div>' +
    (ev ? eventCard(v.event) : 'Đủ 4 vạch sẽ mở 1 thẻ sự kiện.') +
    '</aside><div class="focus"><div class="stack">' +
    icon('bomb') +
    '<small>' +
    v.left +
    ' lá</small></div>' +
    (risk
      ? '<div class="risk" title="Tỷ lệ bom trung bình trong chồng bài. Khi xem trước, hiển thị kết quả lá đầu.">' +
        risk +
        '</div>'
      : '') +
    '<h2>' +
    title +
    '</h2><small>' +
    (v.phase === 'end'
      ? 'Kết thúc ván'
      : (v.dir === 1 ? '↻' : '↺') +
        ' &nbsp; Còn ' +
        v.due +
        ' lần rút' +
        (v.bonus ? ' · Người kế tiếp +' + v.bonus : '')) +
    '</small><div class="actions">' +
    control +
    '</div></div><aside class="recent"><label>DIỄN BIẾN</label>' +
    v.log
      .slice(0, 3)
      .map((s) => '<p>' + esc(s) + '</p>')
      .join('') +
    button('log', 'Xem nhật ký', 'link') +
    '</aside></div><div class="hand"><div class="bar"><label>BÀI CỦA BẠN · ' +
    v.hand.length +
    '</label>' +
    button('log', 'Nhật ký') +
    '</div><div class="strip">' +
    (v.hand.map((k) => card(k, 'hand')).join('') ||
      (v.players[v.me].alive
        ? 'Hết bài trên tay'
        : 'Bạn đã bị loại · Đang xem bàn')) +
    '</div></div></section>'
  if (v.eventRev === v.rev) alertText('✦ ' + ev.join(' · '))
  if (game && !mine && v.phase !== 'end') {
    const current = game,
      rev = v.rev
    setTimeout(() => {
      if (game !== current || game.rev !== rev || modal.open) return
      Ember.act(game, Ember.actor(game), Ember.bot(game))
      v = Ember.view(game, 0)
      render()
    }, 1050)
  }
}
modal.addEventListener('close', () => {
  if (game && v.actor !== 0 && v.phase !== 'end') render()
})
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]')?.dataset.a
  if (!a) return
  if (a === 'close') return modal.close()
  if (a === 'home')
    return show(
      '<h2>Rời bàn?</h2><p>' +
        (room
          ? 'Sau 60 giây mất kết nối trong ván, máy sẽ chơi thay bạn.'
          : 'Ván với máy sẽ kết thúc.') +
        '</p>' +
        button('leave', 'Rời bàn') +
        button('close', 'Ở lại', 'gold'),
    )
  if (a === 'leave') {
    if (online) sessionStorage.removeItem('ember')
    return home()
  }
  if (a === 'friends') return friends()
  if (['join', 'create', 'start'].includes(a)) return request(a)
  if (a === 'solo') return solo(+$('select').value)
  if (a === 'again') return solo(v.players.length)
  if (a === 'hide') return act($('select').value)
  if (a.startsWith('do:')) return act(a.slice(3))
  if (a === 'reorder')
    return show(
      '<h2>Xếp từ trên xuống</h2><p>Chọn thứ tự mới. Lá bên trái sẽ được rút trước.</p>' +
        v.actions
          .map((x) =>
            button(
              'do:' + x,
              [...x.split(':')[1]].map((j) => cards[v.peek[+j]][0]).join(' → '),
              'order',
            ),
          )
          .join(''),
    )
  if (a === 'log')
    return show(
      '<h2>Nhật ký</h2>' + v.log.map((s) => '<p>' + esc(s) + '</p>').join(''),
    )
  if (a === 'guide')
    return show(
      '<h2>Cách chơi</h2>' +
      '<p><b>Né Lá Bom Nổ và trụ lại đến cuối ván!</b> Mỗi người bắt đầu với 1 lá Gỡ Bom và 3 lá ngẫu nhiên. Bàn 4 người có 3 quả bom, bàn 3 người có 2, còn đấu tay đôi chỉ có 1.</p>' +
      '<p><b>Đến lượt bạn</b>, hãy đánh bao nhiêu lá tùy thích rồi rút bài. Bạn cũng có thể rút ngay. Mỗi lần rút an toàn, mức báo động tăng 1 vạch. Đủ 4 vạch, cả bàn mở 1 thẻ sự kiện.</p>' +
      '<p><b>Rút trúng Lá Bom Nổ?</b> Lá Gỡ Bom tự động cứu bạn một lần. Giờ hãy bí mật đặt bom trở lại chồng bài. Đặt trên cùng để gài bẫy người rút tiếp theo, nhưng nhớ kiểm tra xem bạn còn phải rút nữa không!</p>' +
      '<p><b>Hết lá Gỡ Bom?</b> Rút trúng bom là bị loại. Người cuối cùng còn trong ván sẽ thắng.</p>' +
      '<p><b>Phải rút nhiều lá?</b> Bạn có thể đánh bài giữa các lần rút. Lối thoát giúp bỏ qua 1 lần. Thoát hiểm giúp bỏ qua tất cả. Đánh lá Chuyển lượt để người kế tiếp rút thay bạn số lá còn phải rút, cộng thêm 1 lá.</p>' +
      '<p><b>Tỷ lệ bom</b> cho biết có bao nhiêu Lá Bom Nổ trong chồng bài. Ví dụ, 2 bom trong 10 lá là 20%. Khi dùng Mắt cú, chỉ bạn thấy lá trên cùng có phải bom hay không.</p>' +
        button('catalog', 'Xem tất cả thẻ', 'gold'),
    )
  if (a === 'catalog')
    return show(
      '<h2>16 loại thẻ</h2>' +
        Object.entries(cards)
          .map(
            ([k, c]) =>
              '<div class="entry">' +
              printArt(k) +
              '<div><strong>' +
              c[0] +
              '</strong><p>' +
              c[1] +
              '</p></div></div>',
          )
          .join('') +
        '<h2>16 sự kiện</h2>' +
        Object.keys(events).map(eventCard).join(''),
    )
  const [kind, k] = a.split(':')
  if (kind === 'hand' || kind === 'info') {
    const actions =
      kind === 'hand' ? v.actions.filter((x) => x.split(':')[0] === k) : []
    show(
      '<div class="detail">' +
        card(k) +
        '<p>' +
        cards[k][1] +
        '</p>' +
        actions
          .map((x) =>
            button(
              'do:' + x,
              ['aim', 'hook'].includes(k)
                ? 'Nhắm ' + esc(v.players[x.split(':')[1]].name)
                : 'Đánh bài',
              'gold',
            ),
          )
          .join('') +
        button('close', 'Đóng') +
        '</div>',
    )
  }
})
home()
if (online) {
  room = JSON.parse(sessionStorage.getItem('ember') || 'null')
  if (room) request('sync')
  setInterval(() => {
    if (room) request('sync')
  }, 650)
}

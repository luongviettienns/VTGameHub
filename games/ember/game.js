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
// Eight columns in the same order as the offline print sheets. Events have
// a separate namespace because two different illustrations are called swap.
const faceIds = Object.keys(cards)
const eventIds = Object.keys(events)
function illustration(k, event = false) {
  const index = event ? faceIds.length + eventIds.indexOf(k) : faceIds.indexOf(k)
  return '<span class="illustration" aria-hidden="true" style="--col:' +
    (index % 8) + ';--row:' + Math.floor(index / 8) + '"></span>'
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
    illustration(k, true) +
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
  return button(
    a + ':' + k,
    '<strong>' +
      title +
      '</strong>' +
      illustration(k) +
      '<small>' +
      Ember.cues[k]
        .map(
          (line) =>
            '<span class="' +
            (line.length > 16 ? 'long' : '') +
            '">' +
            line +
            '</span>',
        )
        .join('') +
      '</small>',
    'card ' + mark,
  )
}
const online = location.protocol.startsWith('http')
let game,
  v,
  prevV = null,
  currentSortOrder = '',
  room,
  busy = false,
  timer,
  epoch = 0
window.onDeckClick3D = () => {
  if (v && !targeting && v.actions?.includes('draw') && !modal.open && !$('.in-flight'))
    act('draw')
}
window.onSortOrderChange = (perm) => {
  currentSortOrder = perm
  const btn = document.getElementById('confirm-sort')
  if ($('.peek-meter')) {
    $('.peek-meter').innerHTML = meter()
    syncRisk()
  }
  if (btn) btn.dataset.a = 'do:order:' + perm
  document.querySelectorAll('.peek-anchor').forEach((el, i) => {
    el.classList.remove('chosen')
    const k = v.peek[+perm[i]]
    el.setAttribute('aria-label', cards[k][0])
    el.innerHTML = illustration(k) + '<b>' + (i + 1) + '</b>'
  })
}
function slotOf(i, me, n) {
  const r = (i - me + n) % n
  if (r === 0) return 'self'
  if (n === 2) return 'across'
  if (n === 3) return r === 1 ? 'right' : 'left'
  return ['self', 'right', 'across', 'left'][r]
}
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
let pace = 'normal'
const paceTitles = {
  fast: 'Nhanh · 1,2 s',
  normal: 'Chuẩn · 2,5 s',
  relaxed: 'Chậm · 4 s',
}
function paceChoice(value, host) {
  return (
    '<div class="pace">Đọc thẻ ' +
    (host
      ? '<select id="pace" aria-label="Tốc độ đọc thẻ">' +
        Object.entries(paceTitles)
          .map(
            ([p, label]) =>
              '<option value="' +
              p +
              '" ' +
              (p === value ? 'selected' : '') +
              '>' +
              label +
              '</option>',
          )
          .join('') +
        '</select>'
      : paceTitles[value]) +
    '</div>'
  )
}
const rotateTip = '<span class="rotate-tip">' +
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  '<rect x="3" y="10" width="18" height="11" rx="2"/><path d="M18 14v3M5 7V3h4M5 3l4 4M12 3q5 0 7 4"/></svg>' +
  'Xoay ngang điện thoại để nhìn rõ cả bàn.</span>'

function lobby(data) {
  main.innerHTML =
    '<section class="hero"><div class="waiting"><label>MÃ PHÒNG</label><h2>' +
    data.code +
    '</h2>' +
    button('invite', 'Sao chép link mời') +
    '<div class="players">' +
    data.names
      .map(
        (n, i) =>
          '<span><img src="cast-' +
          data.cast[i] +
          '.webp" alt="">' +
          esc(n) +
          (i === data.i ? ' · Bạn' : '') + ' · ' + Live.label(data,i) +
          '</span>',
      )
      .join('') +
    '</div>' +
    '<label>NHÂN VẬT CỦA BẠN</label>' +
    VT.picker('', data.cast[data.i]) +
    paceChoice(data.pace, data.i === 0) +
    (data.i === 0
      ? button(
          'start',
          'Bắt đầu · ' + data.names.length + '/4',
          'gold',
          !Live.canStart(data),
        )
      : 'Đang đợi chủ phòng…') +
    rotateTip + '</div></section>'
}
document.addEventListener('change', (e) => {
  if (e.target.id !== 'pace') return
  if (room) request('pace', e.target.value)
  else pace = e.target.value
})
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-cast]')
  if (!el) return
  if (room) return request('character', +el.dataset.cast)
  VT.select(+el.dataset.cast)
  el.parentNode.outerHTML = VT.picker('')
})
$('#switch-game').onclick = () => VT.switchGame(room, request)
function watchRoom() {
  Live.watch('ember', () => room, () => {
    if (busy) return false
    request('sync')
    return true
  })
}
function disconnect() {
  Live.close()
  $('#switch-game').hidden = true
  epoch++
  busy = false
  polling = null
  VT.leaveLobby('/api', room)
  room = null
  if (online) sessionStorage.removeItem('vt.room')
}
function home() {
  resetPresentation()
  clearDrag()
  cancelTarget()
  closeMenu()
  clearTimeout(turnTimer)
  document.body.classList.remove('playing')
  document.body.dataset.hand = ''
  game = v = prevV = room = null
  currentSortOrder = ''
  modal.close()
  $('#exit').hidden = true
  document.body.dataset.seats = '4'
  document.body.dataset.phase = 'home'
  if (typeof Stage3D !== 'undefined') Stage3D.clearTablePiles()
  if (typeof EmberFX !== 'undefined') EmberFX.setSeats(4)
  main.innerHTML =
    '<section class="hero"><div class="fan">' +
    card('ice') +
    card('coal') +
    card('look') +
    '</div><label>◆ &nbsp; ĐẤU BÀI SINH TỒN &nbsp; ◆</label><h1>Bom Nổ</h1><p><span class="intro">Né Lá Bom Nổ, gài bẫy bạn bè và trụ lại đến cuối ván!</span>' +
    rotateTip + '</p><div class="row"><select aria-label="Số ghế"><option value="4">4 người</option><option value="3">3 người</option><option value="2">2 người</option></select>' +
    button('solo', 'Chơi với máy', 'gold') +
    '</div>' +
    button('friends', 'Chơi cùng bạn &nbsp; ↗', 'link') +
    '<div class="preferences">' +
    button(
      'options',
      'Nhân vật · ' + VT.roster[VT.cast] + ' / ' + paceTitles[pace],
    ) +
    '</div>' +
    '</section>'
  modal.onclose = () => {
    const opt = $('[data-a="options"]')
    if (opt)
      opt.textContent =
        'Nhân vật · ' + VT.roster[VT.cast] + ' / ' + paceTitles[pace]
  }
  $('.hero select')?.addEventListener('change', (e) => {
    document.body.dataset.seats = e.target.value
    if (typeof EmberFX !== 'undefined') EmberFX.setSeats(+e.target.value)
  })
}
function friends() {
  if (!online)
    return show(
      '<h2>Chơi cùng bạn</h2><p>Chạy <code>node games/ember/server.cjs</code> từ thư mục VTGameHub và mở <a href="http://127.0.0.1:4173">bàn chơi</a>. Để bạn bè trong cùng mạng tham gia, xem hướng dẫn LAN trong README.</p>',
    )
  show(
    '<h2>Chơi cùng bạn</h2><input id="name" maxlength="16" value="' +
      esc(VT.name) +
      '" placeholder="Biệt danh">' +
      button('create', 'Tạo phòng', 'gold') +
      '<hr><input id="code" maxlength="6" placeholder="Mã phòng">' +
      button('join', 'Vào phòng'),
  )
}
// A click may coincide with a background poll. Keep the click only if the
// poll leaves the player on the same turn and in the same room.
let polling = null
async function request(op, action) {
  if (op === 'sync') {
    if (busy || $('.in-flight')) return
    const current = sendRequest(op)
    polling = current
    await current
    if (polling === current) polling = null
    return
  }
  if (polling) {
    const state = v,
      id = epoch
    await polling
    if (v !== state || id !== epoch) return
  }
  if (!busy) return sendRequest(op, action)
}
async function sendRequest(op, action) {
  const id = epoch
  busy = true
  try {
    const data = await Live.rpc('/api', {
      op,
      action,
      rev: v?.rev,
      match: room?.match,
      ...(op === 'switch' ? action : {}),
      key: room?.key,
      code: room?.code || $('#code')?.value.trim().toUpperCase(),
      name: $('#name')?.value || VT.name,
      character:
        op === 'character'
          ? action
          : op === 'join' && !VT.chosen
            ? null
            : VT.cast,
      pace: op === 'pace' ? action : pace,
      ...(['kick','lock','lobby'].includes(op) ? action : {}),
    })
    if (id !== epoch) {
      if (op === 'create' || op === 'join') VT.leaveLobby('/api', data)
      return
    }
    if (data.error) {
      if (op === 'sync') {
        disconnect()
        home()
      }
      return alertText(data.error)
    }
    if (VT.followRoom(data, 'ember')) return
    const statusChanged = Live.changed(room,data)
    const changed =
      ((!data.state || data.state.phase === 'end') && statusChanged) ||
      data.match !== room?.match ||
      data.state?.rev !== v?.rev ||
      data.state?.submitted !== v?.submitted ||
      data.i !== room?.i ||
      JSON.stringify(data.names) !== JSON.stringify(room?.names) ||
      data.pace !== room?.pace ||
      data.cast.join() !== room?.cast?.join()
    if (room?.match !== data.match) {
      resetPresentation()
      Stage3D.clearTablePiles()
      v = null
      prevV = null
    }
    room = data
    watchRoom()
    if (changed || statusChanged) Live.tools(data, request)
    if (op === 'character') VT.select(data.cast[data.i])
    if (['join', 'create'].includes(op) && $('#name')?.value.trim())
      VT.rename($('#name').value)
    if (data.i === 0) pace = data.pace
    room.clockEnd = performance.now() + data.clockMs
    if (!changed) return
    modal.close()
    $('#exit').hidden = false
    if (data.state) {
      v = data.state
      render()
    } else {
      if (v) {
        resetPresentation()
        Stage3D.clearTablePiles()
        v = prevV = null
      }
      document.body.classList.remove('playing')
      document.body.dataset.phase = 'lobby'
      closeMenu()
      lobby(data)
    }
  } catch (e) {
    if (id !== epoch) return
    if (op !== 'sync') alertText(e.message)
    else alertText('Đang thử kết nối lại…')
  } finally {
    if (id === epoch) busy = false
  }
}
function solo(n) {
  disconnect()
  modal.close()
  resetPresentation()
  if (typeof Stage3D !== 'undefined') Stage3D.clearTablePiles()
  localBudget = Ember.playMs
  game = Ember.start([VT.name || 'Bạn', 'Linh', 'Minh', 'Long'].slice(0, n))
  game.pace = pace
  game.cast = [VT.cast, ...[1, 2, 3, 4].filter((i) => i !== VT.cast)].slice(
    0,
    n,
  )
  prevV = null
  v = Ember.view(game, 0)
  render()
}
let localBudget = Ember.playMs,
  localEnd = 0
function startClock() {
  if (game && !(v.phase === 'trade' && v.submitted))
    localEnd = performance.now() + Ember.phaseMs(v.phase, localBudget)
  tickClock()
}
function tickClock() {
  const el = $('.timer')
  if (!el || !v || $('.in-flight') || v.phase === 'end') return
  const remaining = (room ? room.clockEnd : localEnd) - performance.now()
  const secs = Math.max(0, Math.ceil(remaining / 1000))
  if (el.dataset.sec !== String(secs)) {
    el.dataset.sec = secs
    el.querySelector('b').textContent = secs + 's'
    el.classList.toggle('urgent', secs <= 5)
  }
  if (remaining <= 0 && game && v.actor === v.me) {
    closeMenu()
    act(Ember.timeoutAction(game, 0))
  }
}
setInterval(tickClock, 100)
function act(a) {
  if ($('.in-flight')) return
  modal.close()
  if (room) return request('act', a)
  if (!game) return
  const left = localEnd - performance.now()
  if (left <= 0) a = Ember.timeoutAction(game, 0)
  if (Ember.act(game, 0, a)) {
    localBudget = Ember.nextBudget(game, v.phase, left, localBudget)
    v = Ember.view(game, 0)
    render()
  }
}
// Rows on hud/icons.svg, from top left.
const icons = [
  'menu', 'clock', 'sound', 'mute',
  'cards', 'fan', 'siren', 'draw',
  'bomb', 'shield', 'arrow', 'skull',
  'eye', 'target', 'close', 'trophy',
  'star', 'bolt', 'wind', 'hook',
]
function glyph(k) {
  const i = icons.indexOf(k)
  return '<i class="icon" aria-hidden="true" style="--col:' +
    (i % 4) + ';--row:' + Math.floor(i / 4) + '"></i>'
}
function tool(action, key, label, cls = '') {
  return (
    '<button class="tool ' +
    cls +
    '" data-a="' +
    action +
    '" aria-label="' +
    esc(label) +
    '" title="' +
    esc(label) +
    '">' +
    glyph(key) +
    '</button>'
  )
}
$('#menu').innerHTML = glyph('menu')
$('header nav').addEventListener('toggle', (event) => {
  const details = event.target
  if (details.id !== 'room-tools' || !details.closest('.playing header.open')) return
  event.currentTarget.scrollTop = details.open ? details.offsetTop - 10 : 0
}, true)
let targeting = '',
  picked = -1,
  drag = null,
  turnTimer
let sound = false,
  audioCtx, output
function audioOutput() {
  if (!output) {
    output = audioCtx.createGain()
    output.connect(audioCtx.destination)
  }
  return output
}
function silence() {
  output?.disconnect()
  output = null
}
function chime(notes) {
  if (!sound || !audioCtx) return
  notes.forEach((hz, i) => {
    const osc = audioCtx.createOscillator(),
      gain = audioCtx.createGain(),
      at = audioCtx.currentTime + 0.09 * i
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.035, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.25)
    osc.connect(gain).connect(audioOutput())
    osc.start(at)
    osc.stop(at + 0.26)
  })
}
function closeMenu() {
  $('header').classList.remove('open')
  $('#menu').setAttribute('aria-expanded', 'false')
}
function moveAnchor(el, pos) {
  if (!el || !pos) return
  const x = Math.round(pos.x) + 'px',
    y = Math.round(pos.y) + 'px'
  if (el.style.left !== x) el.style.left = x
  if (el.style.top !== y) el.style.top = y
}
window.alignTableHUD = () => {
  if (!v) return
  const table = $('.table')
  if (!table) return
  const layout = Stage3D.anchors()
  table.classList.toggle('physical', !!layout)
  if (!layout) return
  moveAnchor($('.deck-window'), layout.deck)
  moveAnchor($('.meter-anchor'), layout.deck)
  for (const [slot, pos] of Object.entries(layout.seats)) {
    const el = $('.seat[data-slot="' + slot + '"]')
    if (!el) continue
    el.classList.toggle('offscreen', pos.x < 0 || pos.x > innerWidth)
    // Reserve room for the 1.12x target highlight and its outline.
    const margin = innerWidth > 760 && innerHeight > 550
      ? Math.max(102, Math.ceil(el.offsetWidth * .56) + 7)
      : Math.min(102, innerWidth * .16)
    moveAnchor(el, {
      x: Math.min(innerWidth - margin, Math.max(margin, pos.x)),
      y: Math.max(
        innerHeight < 480 ? 28 : Math.max(87, Math.min(28, innerWidth * .02) + 67),
        Math.min(innerHeight * 0.15, pos.y - 18),
      ),
    })
  }
  layout.peek.forEach((pos, i) =>
    moveAnchor($('.peek-anchor[data-pos="' + i + '"]'), pos),
  )
}
function seatMarkup(x, i) {
  const slot = slotOf(i, v.me, v.players.length)
  const cls = 'seat ' + (v.phase !== 'end' && v.actor === i ? 'hot ' : '') + (x.alive ? '' : 'out')
  return (
    '<button type="button" class="' +
    cls +
    '" data-slot="' +
    slot +
    '" data-seat="' +
    i +
    '" tabindex="-1" data-a="seat:' +
    i +
    '" title="' +
    (game && i !== 0 ? 'BOT · ' : '') + esc(x.name) +
    (x.alive ? ' · ' + x.count + ' lá' : '') +
    '"><img src="cast-' +
    v.cast[i] +
    '.webp" alt=""><span>' +
    (game && i !== 0 ? '<small>BOT · </small>' : '') + esc(x.name) +
    '</span>' +
    glyph(x.alive ? 'cards' : 'skull') +
    (x.alive
      ? x.count +
        (x.marked || x.blind ? glyph('eye') : '')
      : '') +
    '</button>'
  )
}
function privateAction() {
  const mine = v.actor === v.me
  if (v.phase === 'end')
    return (
      '<div class="winner">' +
      glyph('trophy') +
      '<h2>' +
      (mine ? 'Bạn' : esc(v.players[v.actor].name)) +
      ' thắng!</h2>' +
      (!room || room.i === room.host
        ? room && !Live.canStart(room) ? button('lobby', 'Về sảnh', 'gold')
          : button(room ? 'start' : 'again', 'Chơi lại', 'gold')
        : 'Chờ chủ phòng') +
      '</div>'
    )
  if (v.phase === 'trade') {
    const partner = v.turn === v.me ? v.target : v.turn
    const hint = v.submitted ? 'Đã khóa lá · Đang chờ đổi'
      : mine ? 'Chọn 1 lá úp đổi với ' + esc(v.players[partner].name)
        : 'Hai bên đang chọn bài úp'
    return '<div class="prompt notice trade-prompt" role="status">' +
      illustration('trade') + '<span>' + hint + '</span></div>'
  }
  if (v.phase === 'pool')
    return (
      '<div class="prompt notice">' +
      glyph('cards') +
      (mine
        ? 'Chạm 1 lá để góp'
        : esc(v.players[v.actor].name) + ' đang chọn') +
      ' · ' +
      v.contributed +
      ' lá úp</div>'
    )
  if (!mine) return ''
  if (v.phase === 'pick')
    return (
      '<div class="pick-label">' +
      glyph('hook') +
      ' Chọn 1 lá của <b>' +
      esc(v.players[v.target].name) +
      '</b></div>'
    )
  if (v.phase === 'defuse')
    return (
      '<div class="prompt fuse">' +
      glyph('bomb') +
      (v.blind
        ? 'Chọn đúng Gỡ Bom · 1 lần'
        : v.actions.includes('hold')
          ? v.actions.includes('ice')
            ? 'Đánh Gỡ Bom hoặc Giữ Bom'
            : 'Đánh Giữ Bom'
          : 'Đánh Gỡ Bom') +
      '</div>'
    )
  if (v.blind && v.phase === 'play')
    return '<div class="prompt notice">Mù · Chạm lá úp để đánh hoặc rút bài</div>'
  if (v.phase === 'block')
    return (
      '<div class="prompt">' +
      illustration(v.trading ? 'trade' : 'hook') +
      button(
        'do:block',
        glyph('shield') + ' Chặn',
        'gold',
        !v.actions.includes('block'),
      ) +
      button('do:allow', v.trading ? 'Đổi bài úp' : 'Cho lấy 1 lá') +
      '</div>'
    )
  if (v.phase === 'plant') {
    const slot = Math.min(v.due, v.left)
    const choices = v.actions
      .map(
        (a, i) =>
          '<option value="' +
          a +
          '"' +
          (i === slot ? ' selected' : '') +
          '>' +
          (i + 1) +
          ' – ' +
          (i + 3) +
          (i === 0 ? ' · Đầu' : i === v.left ? ' · Đáy' : '') +
          '</option>',
      )
      .join('')
    return (
      '<div class="prompt plant">' +
      glyph('bomb') +
      '<select aria-label="Vị trí ba quả bom tính từ trên cùng">' +
      choices +
      '</select>' +
      button('plant', 'Chèn 3 bom', 'gold') +
      '</div>'
    )
  }
  if (v.phase === 'hide')
    return (
      '<div class="prompt">' +
      glyph('bomb') +
      '<select aria-label="Vị trí đặt lại Lá Bom Nổ">' +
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
      button('hide', 'Đặt bom', 'gold') +
      '</div>'
    )
  if (v.phase === 'peek' || v.phase === 'sort') {
    const sort = v.phase === 'sort'
    picked = -1
    return (
      '<div class="inspection">' +
      v.peek
        .map(
          (k, i) =>
            '<button class="peek-anchor" style="left:' +
            (50 + (i - (v.peek.length - 1) / 2) * 26) +
            '%" data-a="swap:' +
            i +
            '" data-pos="' +
            i +
            '" aria-label="' +
            esc(cards[k][0]) +
            '">' +
            illustration(k) +
            '<b>' +
            (i + 1) +
            '</b></button>',
        )
        .join('') +
      '</div><div class="prompt">' +
      (sort && v.peek.length > 1 ? '<span>Chọn 2 lá để đổi chỗ</span>' : '') +
      (sort
        ? '<button id="confirm-sort" class="gold" data-a="do:order:' +
          currentSortOrder +
          '">Xác nhận</button>'
        : button('do:ok', 'Đã xem', 'gold')) +
      '</div>'
    )
  }
  return ''
}
let lastRisk = null,
  reading = null,
  noticeTimer,
  lockUntil = 0,
  unlockTimer
function meter() {
  const top =
    v.phase === 'sort' && v.peek.length
      ? v.peek[+currentSortOrder[0] || 0] === 'coal'
      : v.knownTop
  const info = Ember.danger(v, top)
  if (!info) return ''
  const { percent, level, position, exact } = info
  const amount =
    percent.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%'
  const label =
    (exact ? 'Đã biết lá đầu' : 'Tối đa ' + v.bombs + ' bom trong ' + v.left + ' lá') +
    ' · ' +
    amount
  return (
    '<button type="button" data-a="risk" class="meter" data-level="' +
    level +
    '" title="' +
    label +
    '" aria-label="' +
    label +
    '" style="--needle:' +
    position +
    '%;--was:' +
    (lastRisk?.position ?? position) +
    '%"><span class="risk-count">' +
    glyph('cards') +
    v.left +
    '</span><span class="scale"><i></i></span><em>' +
    glyph(level === 5 && exact ? 'skull' : exact ? 'eye' : 'bomb') +
    (exact ? '' : '≤') + amount +
    '</em></button>'
  )
}
function syncRisk() {
  const el = $('.meter')
  if (!el) return
  const level = Number(el.dataset.level)
  if (level >= 3 && lastRisk?.level < 3) chime([330, 247])
  lastRisk = {
    level,
    position: parseFloat(el.style.getPropertyValue('--needle')),
  }
  $('.deck-window').dataset.level = level
}
function showEffect(key, label, theme) {
  const el = $('#impact')
  if (!el) return
  clearTimeout(noticeTimer)
  el.className = theme
  el.innerHTML = '<span>' + glyph(key) + esc(label) + '</span>'
  noticeTimer = setTimeout(() => {
    el.innerHTML = ''
    el.className = ''
  }, 1750)
}
function effect(before, after, step) {
  if (after.move?.out != null || after.autoSaved ||
      (!after.blind && after.hand.includes('coal') && !before.hand.includes('coal'))) return
  const i = after.move?.actor ?? before.actor
  const from = after.players[i].name,
    me = after.me
  const { type, key } = step
  if (
    type === 'event' &&
    before.hand.filter((k) => k === 'ice').length >
      after.hand.filter((k) => k === 'ice').length
  )
    return
  if (type === 'event') {
    const change =
      after.hand.length -
      before.hand.length -
      (i === me
        ? after.move.kind === 'draw'
          ? 1
          : after.move.kind === 'deep'
            ? 0
            : -1
        : 0)
    const live = after.players
      .map((_, j) => j)
      .filter((j) => after.players[j].alive)
    const other =
      live[(live.indexOf(i) + after.dir + live.length) % live.length]
    if (!after.players[me].alive) return
    if (key === 'carousel' || (key === 'fair' && [i, other].includes(me)))
      showEffect('arrow', 'Bạn đã đổi cả tay bài', 'swap')
    else if (change > 0)
      showEffect('star', 'Bạn nhận thêm ' + change + ' lá', 'good')
    else if (change < 0)
      showEffect('cards', 'Bạn mất ' + -change + ' lá', 'bad')
    else if (key === 'pass') showEffect('arrow', 'Cả bàn chuyền bài', 'swap')
    else if (key === 'reverse') showEffect('arrow', 'Đảo chiều chơi', 'swap')
    else if (key === 'rush' && other === me)
      showEffect(
        'bolt',
        after.bonus
          ? 'Lượt tới bạn phải rút thêm 1 lá'
          : 'Bạn phải rút ' + after.due + ' lá',
        'bad',
      )
    else if (key === 'thief' || key === 'scout')
      showEffect('eye', after.reveal, 'swap')
    return
  }
  if (key === 'place')
    showEffect(
      'bomb',
      (i === me ? 'Bạn' : from) +
        ' đã chèn 3 quả bom · Tối đa ' +
        after.bombs +
        ' bom / ' +
        after.left +
        ' lá',
      'bad',
    )
  if (key === 'shuffle') {
    if (Stage3D.ready()) $('.table > .sr').textContent = 'Đã xáo chồng rút'
    else showEffect('wind', 'Đã xáo chồng rút', 'swap')
  }
  if (key === 'ice' && i === me && after.players[me].alive)
    showEffect('shield', 'Gỡ bom thành công', 'good')
  if (key === 'back') showEffect('arrow', 'Đảo chiều chơi', 'swap')
  if (['aim', 'push', 'plus'].includes(key) && after.turn === me)
    showEffect('bolt', from + ' → Bạn phải rút ' + after.due + ' lá', 'bad')
  if (['hook', 'trade'].includes(key) && after.actor === me)
    showEffect(
      'target',
      from +
        ' nhắm vào bạn' +
        (after.actions.includes('block') ? ' · Có thể chặn' : ''),
      'bad',
    )
  if (key === 'blind' && after.move.target === me)
    showEffect('eye', from + ' gây Mù cho lượt tới của bạn', 'bad')
  if (key === 'pick') {
    if (after.move.target === me)
      showEffect('cards', from + ' lấy 1 lá của bạn', 'bad')
    else if (i === me)
      showEffect(
        'star',
        'Bạn lấy 1 lá từ ' + after.players[after.move.target].name,
        'good',
      )
  }
  if (key === 'wall' && after.turn === me)
    showEffect('shield', from + ' đã chặn bằng Cửa sắt', 'swap')
}
function readCard(step, next) {
  const actor = next.move.actor,
    self = actor === next.me
  const name = (i) => (i === next.me ? 'Bạn' : esc(next.players[i].name))
  const target = ['hook', 'trade', 'blind'].includes(step.key)
    ? next.move.target
    : ['aim', 'push', 'plus'].includes(step.key)
      ? next.turn
      : null
  const event = step.type === 'event',
    draw = step.type === 'draw'
  const k = step.key || (self ? next.drawn : null)
  const el = document.createElement('button')
  el.className =
    'reading ' + (event ? 'reading-event' : '') + (!k ? ' reading-back' : '')
  el.dataset.a = 'dismiss'
  el.title = 'Chạm để thu gọn'
  const source = event
    ? $('.status')
    : draw
      ? $('.deck-window')
      : $('.seat[data-seat="' + actor + '"]')
  const rect = source?.getBoundingClientRect()
  el.style.setProperty(
    '--x',
    (rect?.left || 0) + (rect?.width || 0) / 2 - innerWidth * 0.5 + 'px',
  )
  el.style.setProperty(
    '--y',
    (rect?.top || 0) + (rect?.height || 0) / 2 - innerHeight * 0.5 + 'px',
  )
  const title = event
    ? 'SỰ KIỆN'
    : name(actor) + (draw ? ' rút bài' : ' đã đánh')
  const text = event ? events[k] : cards[k]
  el.innerHTML =
    '<section><div class="byline">' +
    title +
    '</div>' +
    (k
      ? '<div class="read-face ' +
        (event ? '' : text[2]) +
        '"><strong>' +
        esc(text[0]) +
        '</strong>' +
        illustration(k, event) +
        '<p>' +
        esc(text[1]) +
        '</p></div>'
      : '<div class="red-back"></div>') +
    (target === null
      ? ''
      : '<div class="victim">' +
        glyph('target') +
        name(actor) +
        ' → ' +
        name(target) +
        '</div>') +
    '<i></i></section>'
  document.body.append(el)
  el.focus({ preventScroll: true })
  return el
}
function dismissReading() {
  if (!reading) return
  if (room) reading.el?.remove()
  else reading.advance()
}
function resetPresentation() {
  silence()
  clearTimeout(dealTimer)
  clearTimeout(unlockTimer)
  unlockTimer = null
  clearTimeout(noticeTimer)
  clearTimeout(reading?.timer)
  reading?.el?.remove()
  reading = null
  lastRisk = null
  lockUntil = 0
  $('#impact').replaceChildren()
  $('#impact').className = ''
}
function present(before, next, steps, commit) {
  const stamp = epoch
  const t = $('.table')
  t.classList.add('in-flight')
  t.inert = true
  clearTimeout(turnTimer)
  const started =
    performance.now() -
    (room ? Math.max(0, Ember.lockMs(next) - room.remaining) : 0)
  let index = 0,
    elapsed = 0
  function stepStart() {
    if (stamp !== epoch) return
    const step = steps[index++]
    const hold = 800 + Ember.readTime(next)
    const last = index === steps.length
    const end = elapsed + step.duration
    const skipOwn = step.type === 'play' && next.move.actor === next.me
    const el = skipOwn ? null : readCard(step, next)
    if (skipOwn && !last) {
      const played =
        $('.strip [data-index="' + chosenCard + '"]') ||
        $('.strip [data-a="hand:' + step.key + '"]')
      if (played) played.style.visibility = 'hidden'
    }
    el?.style.setProperty('--read-time', Ember.readTime(next) + 'ms')
    const state = { el }
    reading = state
    function advance() {
      if (reading !== state) return
      clearTimeout(state.timer)
      const visible = el?.isConnected
      const face = el?.querySelector('.read-face,.red-back')
      const rect = visible ? cardRect(face) : null
      el?.remove()
      if (last) {
        reading = null
        lockUntil = room
          ? started + Ember.lockMs(next)
          : performance.now() + (skipOwn ? 0 : step.duration - hold)
        commit({ step, rect })
        if (room && skipOwn) {
          const bar = document.createElement('div')
          bar.className = 'other-read'
          bar.setAttribute('aria-label', 'Chờ mọi người đọc thẻ')
          bar.style.animationDuration =
            Math.max(0, lockUntil - performance.now()) + 'ms'
          $('.table').append(bar)
        }
        effect(before, next, step)
      } else {
        // Finish the preceding public play before displaying the next card.
        if (step.type === 'play')
          Stage3D.onAction({
            type: 'play',
            actorSlot: slotOf(next.move.actor, next.me, next.players.length),
            source: skipOwn ? handSnapshot().origin(step.key) : null,
            cardKey: step.key,
            shown: rect,
          })
        if (step.type === 'draw' && !step.key)
          Stage3D.onAction({
            type: 'draw',
            actorSlot: slotOf(next.move.actor, next.me, next.players.length),
            cardKey: next.drawn,
            shown: rect,
            isDeep: next.move.kind === 'deep',
          })
        state.advance = () => {}
        const shuffle = skipOwn && Stage3D.ready() && ['wind', 'shuffle'].includes(step.key)
        const ownFlight = shuffle ? Stage3D.shuffleMs : 580
        const nextAt = room
          ? started + end
          : performance.now() + (skipOwn ? ownFlight : step.duration - hold)
        elapsed = end
        function continuePlay() {
          if (reading !== state) return
          if (!room && shuffle && Stage3D.isMoving()) return requestAnimationFrame(continuePlay)
          stepStart()
        }
        state.timer = setTimeout(continuePlay, Math.max(0, nextAt - performance.now()))
      }
    }
    state.advance = advance
    if (skipOwn) return advance()
    state.timer = setTimeout(
      advance,
      room ? Math.max(0, started + elapsed + hold - performance.now()) : hold,
    )
  }
  stepStart()
}

function lastPlay() {
  const last = v.previousCard
  if (!last || v.phase === 'end') return ''
  const who = esc(v.players[last.actor].name)
  return '<div class="last-play" role="status" aria-atomic="true">' +
    card(last.face) + '<b><span class="sr">Vừa đánh · </span>' + who + '</b></div>'
}

function board(mine, can) {
  const taking = mine && v.phase === 'pick'
  const inspecting = mine && ['peek', 'sort'].includes(v.phase)
  if (inspecting) currentSortOrder = v.peek.map((_, i) => i).join('')
  const due = Ember.drawsDue(v)
  const drawHUD = due
    ? '<div class="draw-due ' +
      (due > 1 ? 'debt' : '') +
      '" role="status" aria-label="Bạn phải rút ' +
      due +
      ' lá">' +
      glyph('draw') +
      '<span>Cần rút</span><strong>' +
      due +
      '</strong></div>'
    : ''
  const spectator =
    !v.players[v.me].alive && v.phase !== 'end'
      ? '<div class="spectator">' +
        glyph('skull') +
        ' <span class="sr">Đang xem</span></div>'
      : ''
  const drawLabel = 'Rút bài · Còn ' + v.due + ' lần rút'
  const fanOpen = document.body.dataset.hand === 'fan'
  const timer =
    v.phase === 'end'
      ? ''
      : '<div class="timer" title="Thời gian còn lại">' +
        glyph('clock') +
        '<b></b></div>'
  const yourTurn =
    mine && v.phase === 'play' && v.players[v.me].alive
      ? '<div class="your-turn">' +
        glyph('star') +
        '<span>Đến lượt của bạn</span></div>'
      : ''
  return (
    '<section class="table ' +
    (mine ? 'mine ' : '') +
    (inspecting ? 'inspecting ' : '') +
    (taking ? 'taking ' : '') +
    (can('draw') ? 'drawable' : '') +
    '">' +
    '<div class="seats">' +
    v.players.map(seatMarkup).join('') +
    '</div>' +
    '<div class="utilities">' +
    tool(
      'sound',
      sound ? 'sound' : 'mute',
      sound ? 'Tắt âm báo' : 'Bật âm báo',
    ) +
    timer +
    '</div>' +
    yourTurn +
    '<div class="deck-window"><button class="draw" title="' +
    drawLabel +
    '" aria-label="' +
    drawLabel +
    '" data-a="do:draw" ' +
    (can('draw') ? '' : 'disabled') +
    '><span>' +
    glyph('draw') +
    '</span></button>' +
    '</div>' +
    (inspecting ? '' : '<div class="meter-anchor">' + meter() + '</div>') +
    (inspecting ? '<div class="peek-meter">' + meter() + '</div>' : '') +
    lastPlay() +
    '<div class="status">' +
    '<button class="heat" data-a="alarm" title="Báo động ' +
    v.heat +
    '/4">' +
    glyph('siren') +
    [0, 1, 2, 3]
      .map((j) => '<span class="' + (j < v.heat ? 'lit' : '') + '"></span>')
      .join('') +
    '</button></div>' +
    '<div class="hand-bar"><div class="hand-tools">' +
    tool('fan', 'fan', fanOpen ? 'Thu gọn bài' : 'Xòe rộng bài', 'fan-btn') +
    '</div>' +
    drawHUD +
    '<output class="range"></output></div>' +
    spectator +
    '<div class="hand"><div class="strip" style="--n:' +
    Math.max(1, taking ? v.actions.length : v.hand.length) +
    '">' +
    (taking ? v.actions : v.hand)
      .map((k, i) =>
        taking
          ? '<button class="card covered stolen-back" data-a="do:' +
            k +
            '" aria-label="Cướp lá ' +
            (i + 1) +
            '" style="--i:' +
            i +
            '"><small>' +
            (i + 1) +
            '</small></button>'
          : k === 'fog'
            ? '<button class="card covered" data-a="hand:fog" data-index="' +
              i +
              '" style="--i:' +
              i +
              '" aria-label="Lá úp ' +
              (i + 1) +
              '"><small>' +
              (i + 1) +
              '</small></button>'
            : card(k, 'hand').replace(
                '<button ',
                '<button aria-label="' +
                  cards[k][0] +
                  ' · ' +
                  Ember.cues[k].join(' ') +
                  '" data-index="' +
                  i +
                  '" style="--i:' +
                  i +
                  '" ',
              ),
      )
      .join('') +
    '</div></div>' +
    '<div class="drop">' +
    glyph('draw') +
    '</div><div class="target-mode">' +
    glyph('target') +
    ' Chọn đối thủ ' +
    tool('cancel', 'close', 'Hủy') +
    '</div>' +
    privateAction() +
    '<div class="sr" role="status">' +
    (v.phase === 'end' ? 'Ván đã kết thúc' : mine ? 'Đến lượt của bạn' : 'Lượt của ' + esc(v.players[v.actor].name)) +
    '</div></section>'
  )
}
function cancelTarget() {
  const draw = $('.drawable .draw')
  if (targeting && draw) draw.disabled = false
  targeting = ''
  delete document.body.dataset.target
  document.querySelectorAll('.eligible').forEach((el) => {
    el.classList.remove('eligible')
    el.tabIndex = -1
  })
}
function startTarget(k) {
  const draw = $('.drawable .draw')
  if (draw) draw.disabled = true
  targeting = k
  document.body.dataset.target = k
  document.querySelectorAll('.seat').forEach((el) => {
    el.classList.toggle(
      'eligible',
      v.actions.includes(k + ':' + el.dataset.seat),
    )
    el.tabIndex = el.classList.contains('eligible') ? 0 : -1
  })
}
function seatAt(x, y) {
  const direct = document.elementFromPoint(x, y)?.closest('.seat')
  if (direct) return direct
  const slot = Stage3D.playerAt(x, y)
  if (slot) return $('.seat[data-slot="' + slot + '"]')
  if (Stage3D.ready() || y < innerHeight * 0.12 || y > innerHeight * 0.54)
    return null
  return [...document.querySelectorAll('.seat:not([data-slot="self"])')].find(
    (el) => {
      const r = el.getBoundingClientRect()
      return Math.abs(x - r.left - r.width / 2) < innerWidth * 0.145
    },
  )
}
function clearDrag() {
  drag?.ghost?.remove()
  drag?.el.classList.remove('dragging')
  drag = null
  delete document.body.dataset.drag
  $('.drop')?.classList.remove('over')
}
function inTable(x, y) {
  return (
    x > innerWidth * 0.13 &&
    x < innerWidth * 0.87 &&
    y > innerHeight * 0.34 &&
    y < innerHeight * 0.75
  )
}
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.strip .card')
  if (
    !el ||
    el.classList.contains('stolen-back') ||
    drag ||
    targeting ||
    !e.isPrimary ||
    e.button !== 0
  )
    return
  const k = el.dataset.a.split(':')[1]
  released = null
  chosenCard = +el.dataset.index
  if (!v.actions.some((a) => a.split(':')[0] === k)) return
  drag = { el, k, x: e.clientX, y: e.clientY, id: e.pointerId }
  el.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const { x, y, el, k } = drag
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - x, e.clientY - y) < 10) return
    if (
      e.pointerType === 'touch' &&
      y - e.clientY < Math.abs(e.clientX - x) * 1.2
    )
      return
    const ghost = el.cloneNode(true)
    ghost.classList.add('ghost')
    ghost.removeAttribute('data-a')
    ghost.tabIndex = -1
    document.body.append(ghost)
    drag.ghost = ghost
    el.classList.add('dragging')
    document.body.dataset.drag = k
    if (['aim', 'hook', 'trade', 'blind'].includes(k)) startTarget(k)
  }
  moveAnchor(drag.ghost, { x: e.clientX, y: e.clientY })
  $('.drop').classList.toggle('over', inTable(e.clientX, e.clientY))
})
document.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const { ghost, k } = drag
  const dragDistance = drag.y - e.clientY
  if (ghost) released = { key: k, rect: cardRect(ghost) }
  clearDrag()
  if (!ghost) return
  // Swallow only the synthetic click belonging to this drag, never a new press.
  const stop = (ev) => {
    if (
      !ev.detail ||
      Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 3
    )
      return
    ev.preventDefault()
    ev.stopImmediatePropagation()
  }
  document.addEventListener('click', stop, { once: true, capture: true })
  const resetClick = () => document.removeEventListener('click', stop, true)
  document.addEventListener('pointerdown', resetClick, {
    once: true,
    capture: true,
  })
  setTimeout(resetClick, 350)
  if (targeting) {
    const el = seatAt(e.clientX, e.clientY)
    const command = k + ':' + el?.dataset.seat
    if (v.actions.includes(command)) act(command)
    else if (!inTable(e.clientX, e.clientY)) cancelTarget()
  } else if (
    inTable(e.clientX, e.clientY) ||
    (e.pointerType === 'touch' && dragDistance > 55)
  )
    act(k)
})
document.addEventListener('pointercancel', () => {
  if (drag) {
    clearDrag()
    cancelTarget()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (reading) return dismissReading()
    clearDrag()
    cancelTarget()
    closeMenu()
  }
})
// Measure before replacing the hand. A dragged card leaves from the drop point.
let released = null,
  chosenCard = null
function cardRect(el) {
  if (!el) return null
  const r = el.getBoundingClientRect()
  const matrix = new DOMMatrix(
    getComputedStyle(el).transform === 'none'
      ? undefined
      : getComputedStyle(el).transform,
  )
  const scale = Math.hypot(matrix.a, matrix.b)
  return {
    x: r.x + r.width / 2,
    y: r.y + r.height / 2,
    w: el.offsetWidth * scale,
    h: el.offsetHeight * scale,
    angle: Math.atan2(matrix.b, matrix.a),
  }
}
function handSnapshot() {
  const items = [...document.querySelectorAll('.strip .card')].map((el) => ({
    key: el.dataset.a.split(':')[1],
    index: +el.dataset.index,
    rect: cardRect(el),
  }))
  const last = released
  released = null
  const chosen = chosenCard
  chosenCard = null
  return {
    items,
    origin(k) {
      if (!k) return null
      if (last?.key === k) return last.rect
      if (items[chosen]?.key === k) return items[chosen].rect
      return items.find((x) => x.key === k)?.rect
    },
  }
}
function reserveIncoming(index) {
  const el = document.querySelector('.strip [data-index="' + index + '"]')
  if (!el || !Stage3D.ready()) return null
  const strip = el.parentElement
  if (strip.scrollWidth > strip.clientWidth)
    strip.scrollLeft = Math.max(
      0,
      el.offsetLeft + el.offsetWidth - strip.clientWidth + 16,
    )
  el.classList.add('incoming')
  return (land) => {
    if (!el.isConnected) return null
    const r = cardRect(el)
    if (land && el.classList.contains('incoming')) revealCard(el)
    return r
  }
}
function revealCard(el) {
  el.classList.remove('incoming')
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el.animate(
      [
        { translate: '0 0' },
        { translate: '0 4px' },
        { translate: '0 -3px' },
        { translate: '0 0' },
      ],
      { duration: 210 },
    )
}
function spreadHand(items) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const el of document.querySelectorAll('.strip .card:not(.incoming)')) {
    const idx = items.findIndex((it) => it.key === el.dataset.a.split(':')[1])
    if (idx < 0) continue
    const old = items.splice(idx, 1)[0].rect,
      r = cardRect(el)
    const dx = old.x - r.x,
      dy = old.y - r.y
    if (Math.abs(dx) + Math.abs(dy) > 2 && Math.abs(dx) < innerWidth * 0.45)
      el.animate(
        [{ translate: dx + 'px ' + dy + 'px' }, { translate: '0 0' }],
        { duration: 330, easing: 'cubic-bezier(.2,.82,.27,1)' },
      )
  }
}
window.finishCardMotion = () => {
  const table = $('.table.in-flight')
  if (!table || reading) return
  if (performance.now() < lockUntil) {
    if (!unlockTimer)
      unlockTimer = setTimeout(
        () => {
          unlockTimer = null
          window.finishCardMotion()
        },
        lockUntil - performance.now() + 1,
      )
    return
  }
  if (Stage3D.ready() && Stage3D.isMoving()) return
  table.querySelectorAll('.incoming').forEach(revealCard)
  table.querySelector('.other-read')?.remove()
  table.classList.remove('in-flight')
  table.inert = false
  startClock()
}
window.emberCue = (cue) => {
  if (!sound || !audioCtx) return
  if (cue === 'shuffle') {
    for (let i = 0; i < 10; i++)
      window.cardSound('riffle', i % 2 ? .21 : -.34, .035 * i)
    return
  }
  if (cue === 'fuse') return window.cardSound('fuse', 0)
  if (cue === 'crown') return chime([1047, 1568, 2093])
  const tease = cue === 'tease'
  // Two lilting syllables, then a shorter, cheeky upward inflection.
  const notes = tease
    ? [[0, 535, 403, .22], [.26, 466, 329, .29], [.64, 420, 618, .14]]
    : [[0, 1468, 1047, .13], [.17, 1244, 784, .14], [.37, 988, 587, .22]]
  for (const [delay, hz, end, duration] of notes) {
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain()
    const t = audioCtx.currentTime + delay
    osc.type = tease ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    gain.gain.setValueAtTime(.0001, t)
    gain.gain.linearRampToValueAtTime(tease ? .055 : .024, t + .023)
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration)
    osc.connect(gain).connect(audioOutput())
    osc.start(t)
    osc.stop(t + duration + .01)
  }
}
window.cardSound = (type, pan, delay = 0) => {
  if (!sound || !audioCtx) return
  const boom = type === 'boom',
    land = type === 'land'
  const fuse = type === 'fuse'
  const len = boom ? .65 : fuse ? .4 : type === 'riffle' ? .052 : land ? .085 : .16
  const buffer = audioCtx.createBuffer(
    1,
    Math.ceil(audioCtx.sampleRate * len),
    audioCtx.sampleRate,
  )
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = audioCtx.createBufferSource(),
    filter = audioCtx.createBiquadFilter()
  const volume = audioCtx.createGain(),
    pos = audioCtx.createStereoPanner(),
    t = audioCtx.currentTime + delay
  src.buffer = buffer
  filter.type = boom ? 'lowpass' : 'bandpass'
  filter.frequency.setValueAtTime(boom ? 650 : fuse ? 1200 : land ? 800 : 3800, t)
  filter.frequency.exponentialRampToValueAtTime(
    boom ? 55 : fuse ? 7100 : land ? 350 : 1300,
    t + len,
  )
  volume.gain.setValueAtTime(0.001, t)
  volume.gain.linearRampToValueAtTime(
    boom ? 0.45 : land ? 0.13 : 0.055,
    t + (fuse ? .36 : .012),
  )
  volume.gain.exponentialRampToValueAtTime(0.001, t + len)
  pos.pan.value = Math.max(-1, Math.min(1, pan))
  src.connect(filter).connect(volume).connect(pos).connect(audioOutput())
  src.start(t)
}

// Keep the previous hands on screen until the two sealed cards cross.
// This also queues a resulting elimination behind the private reveal.
let dealTimer
function exchangeMotion(table, duration) {
  const next = v
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const low = document.body.dataset.gfx === 'low'
  table.inert = true
  table.classList.add('in-flight', 'dealing')
  clearTimeout(turnTimer)
  const layer = document.createElement('div')
  layer.className = 'sealed-deal'
  layer.setAttribute('aria-hidden', 'true')
  table.append(layer)
  const w = innerWidth, h = innerHeight
  const size = Math.min(144, w * .246, h * .275)
  layer.style.setProperty('--piece', size + 'px')
  const cx = w / 2, cy = h * .46
  const point = i => {
    if (i === next.me) {
      const sealed = cardRect($('.strip .sealed'))
      return sealed ? [sealed.x, sealed.y] : [cx, h * .86]
    }
    const seat = $('.seat[data-seat="' + i + '"]')
    const r = seat.getBoundingClientRect()
    return r.width ? [r.left + r.width / 2, r.bottom + 8] :
      [w * ({left:.09, right:.91, across:.5}[seat.dataset.slot]), h * .2]
  }
  const timing = { duration, fill: 'both' }
  const path = (x, y, tilt, scale) =>
    'translate3d(' + (x - cx) + 'px,' + (y - cy) + 'px,0) rotate(' + tilt + 'deg) scale(' + scale + ')'
  const a = next.move.actor, b = next.move.target
  for (const [from, to, side] of [[a,b,-1],[b,a,1]]) {
    const [x0,y0] = point(from), [x1,y1] = point(to)
    const face = to === next.me && next.received
    const piece = document.createElement('div')
    piece.className = 'deal-piece'
    piece.innerHTML = '<div class="deal-flip"><div class="seal-back"></div>' +
      (face ? card(face) : '') + '</div>'
    layer.append(piece)
    const offset = size * .69 * side
    const rest = path(cx + offset, cy, side * 7, .94)
    const show = path(face ? cx : cx - offset, cy, face ? 0 : -side * 7, face ? 1.2 : .94)
    const frames = reduced ? [
      { opacity: 0 }, { opacity: 1, offset:.15 }, { opacity:1, offset:.86 }, { opacity:0 }
    ] : [
      { transform:path(x0,y0,side * 23,.35), opacity:0, easing:'ease-out' },
      { transform:rest, opacity:1, offset:.22 },
      { transform:rest, offset:.31, easing:'ease-in' },
      { transform:path(cx,cy + side * size * .36,-side * 13, side > 0 ? 1.1 : .82), offset:.43, easing:'ease-out' },
      { transform:path(cx - offset,cy,-side * 5,.96), offset:.56, opacity:1 },
      { transform:show, offset:.68, opacity:face || next.received == null ? 1 : 0 },
      { transform:show, offset:.83, easing:'ease-in' },
      { transform:path(x1,y1,-side * 18,.38), opacity:0 },
    ]
    if (reduced) piece.style.transform = rest
    piece.animate(frames, timing)
    if (face) {
      piece.style.zIndex = 2
      const flip = piece.firstElementChild
      const bomb = face === 'coal'
      flip.animate([
        { transform:'rotateY(0)' }, { transform:'rotateY(0)', offset:.54 },
        { transform:'rotateY(180deg)', offset:reduced ? .55 : .67 },
        { transform:'rotateY(180deg)' },
      ], timing)
      if (bomb && !reduced) flip.lastElementChild.animate(
        [0, -4, 5, -3, 2, 0].map(deg => ({transform:'rotateY(180deg) rotate(' + deg + 'deg)'})),
        {delay:duration * .66, duration:duration * .15})
    }
  }
  const sealed = $('.strip .sealed')
  if (sealed) sealed.style.visibility = 'hidden'
  if (!low && !reduced) {
    for (let j = 0; j < (document.body.dataset.gfx === 'high' ? 14 : 6); j++) {
      const spark = document.createElement('i')
      layer.append(spark)
      const angle = j * 2.4
      const reach = size * (j % 2 ? 1.6 : 1.18)
      spark.animate([{opacity:0}, {opacity:1,offset:.18}, {
        opacity:0, transform:path(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach, j * 40, .3)
      }], {delay:duration * .41, duration:duration * .28, easing:'ease-out'})
    }
  }
  window.cardSound('riffle', -.45)
  window.cardSound('riffle', .45, duration * .00016)
  window.cardSound('slide', 0, duration * .00038)
  window.cardSound(next.received === 'coal' ? 'fuse' : 'land', 0, duration * .00063)
  dealTimer = setTimeout(() => {
    if (v === next && table.isConnected) drawBoard(null)
  }, duration)
}
function render() {
  clearTimeout(dealTimer)
  const fresh = prevV && v.rev === prevV.rev + 1
  if (fresh && v.move?.kind === 'exchange' && $('.table')) {
    const blast = v.move.out == null ? 0 : 2700
    const remaining = room ? room.remaining : Ember.lockMs(v)
    lockUntil = performance.now() + remaining
    if (remaining - blast > 180) return exchangeMotion($('.table'), remaining - blast)
  }
  const steps = fresh ? Ember.timeline(v) : []
  if (steps.length && $('.table')) {
    return present(prevV, v, steps, drawBoard)
  }
  const privateBeat = fresh && ['hold','release','ignite'].includes(v.move?.kind)
  lockUntil = performance.now() + (room ? room.remaining : privateBeat ? Ember.lockMs(v) : 0)
  drawBoard(null)
}
function handRange() {
  const strip = $('.strip'),
    label = $('.range')
  if (!strip || !label) return
  const cards = [...strip.children]
  const overflow =
    strip.scrollWidth > strip.clientWidth + 1 &&
    getComputedStyle(strip).overflowX === 'auto'
  label.hidden = !overflow
  if (!overflow) return
  const visible = cards
    .map((c, i) => [c.offsetLeft - strip.scrollLeft + c.offsetWidth / 2, i + 1])
    .filter(([x]) => x >= 0 && x <= strip.clientWidth)
  if (visible.length === cards.length) {
    label.hidden = true
    return
  }
  if (visible.length)
    label.textContent =
      (strip.scrollLeft > 2 ? '‹ ' : '') +
      visible[0][1] +
      '–' +
      visible.at(-1)[1] +
      ' / ' +
      cards.length +
      (strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 2 ? ' ›' : '')
}
window.addEventListener('resize', handRange)
function attackLine(from, to) {
  if (
    document.body.dataset.gfx === 'low' ||
    matchMedia('(prefers-reduced-motion:reduce)').matches
  )
    return
  const point = (i) => {
    if (i === v.me) return [innerWidth / 2, innerHeight * 0.76]
    const r = $('.seat[data-seat="' + i + '"]').getBoundingClientRect()
    return [r.left + r.width / 2, r.bottom + 10]
  }
  window.alignTableHUD()
  const [x, y] = point(from),
    [a, b] = point(to)
  const el = document.createElement('div')
  el.className = 'attack-path'
  el.style.cssText =
    'left:' +
    x +
    'px;top:' +
    y +
    'px;width:' +
    Math.hypot(a - x, b - y) +
    'px;rotate:' +
    Math.atan2(b - y, a - x) +
    'rad'
  $('.table').append(el)
  setTimeout(() => el.remove(), 1000)
}
function drawBoard(presentation) {
  const before = handSnapshot()
  $('#exit').hidden = false
  document.body.dataset.seats = String(v.players.length)
  document.body.dataset.phase = v.phase
  if (typeof EmberFX !== 'undefined') EmberFX.setSeats(v.players.length)
  const mine = v.actor === v.me,
    can = (a) => v.actions.includes(a)
  clearDrag()
  cancelTarget()
  clearTimeout(turnTimer)
  document.body.classList.add('playing')
  if (v.phase !== 'play') document.body.dataset.hand = ''
  if (v.phase !== 'end' && prevV?.actor !== v.actor && mine) chime([440, 660])
  main.innerHTML = board(mine, can)
  if (room) Live.tools(room, request)
  const table = $('.table')
  table.classList.toggle('duel', v.players.filter((p) => p.alive).length === 2)
  table.classList.toggle('new-turn', mine && prevV?.actor !== v.me)
  const strip = $('.strip')
  if (v.submitted) {
    const sealed = strip.children[v.sealedIndex]
    sealed.className = 'card covered sealed'
    sealed.disabled = true
    sealed.setAttribute('aria-label', 'Đã khóa lá đổi')
    sealed.replaceChildren()
    sealed.scrollIntoView({ block:'nearest', inline:'center' })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sealed.animate([
        { transform:'perspective(500px) rotateY(88deg) translateY(-12px)' },
        { transform:'perspective(500px) rotateY(0deg) translateY(0)' },
      ], {duration:250, easing:'ease-out'})
    }
    window.cardSound('riffle', 0)
  }
  const counts = {
    cluster: '+3',
    plus: '+2',
    aim: '+1',
    push: '+1',
    hook: '1',
    look: '3',
    sort: '3',
    skip: '−1',
  }
  Array.from(strip.children).forEach((el, i) => {
    if (!el.disabled && !table.classList.contains('taking') && counts[v.hand[i]])
      el.dataset.count = counts[v.hand[i]]
  })
  if (mine && v.phase === 'block')
    strip
      .querySelector('[data-a="hand:wall"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' })
  strip.addEventListener('scroll', handRange, { passive: true })
  strip.addEventListener(
    'wheel',
    (e) => {
      if (
        strip.scrollWidth <= strip.clientWidth ||
        Math.abs(e.deltaX) >= Math.abs(e.deltaY)
      )
        return
      e.preventDefault()
      strip.scrollLeft += e.deltaY
    },
    { passive: false },
  )
  if (mine && v.phase === 'defuse' && !v.blind) {
    for (const card of strip.children)
      if (v.actions.includes(card.dataset.a.split(':')[1]))
        card.classList.add('rescue')
    strip
      .querySelector('.rescue')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }
  handRange()
  syncRisk()
  if (['hide', 'plant'].includes(v.phase) && mine) {
    $('.prompt select')?.addEventListener('change', (e) => {
      const slot = Number(e.target.value.split(':')[1] || 0)
      if (typeof Stage3D !== 'undefined') Stage3D.previewBombSlot(slot)
    })
  }
  if (typeof EmberFX !== 'undefined') {
    EmberFX.onUpdate(
      prevV,
      v,
      slotOf,
      before.origin,
      reserveIncoming,
      presentation,
    )
    if (
      (Stage3D.ready() && Stage3D.isMoving()) ||
      lockUntil > performance.now()
    ) {
      const table = $('.table')
      table.classList.add('in-flight')
      table.inert = true
      spreadHand(before.items)
      window.finishCardMotion()
    }
  }
  if (['pick', 'place'].includes(v.move?.kind) && prevV && prevV.rev !== v.rev)
    effect(prevV, v, { key: v.move.kind })
  if (prevV && prevV.rev !== v.rev) {
    const bomb = strip.querySelector('[data-a="hand:coal"]')
    const acquired = bomb && !prevV.blind && (!prevV.hand.includes('coal') || v.received === 'coal')
    if (acquired && v.players[v.me].alive) {
      bomb.scrollIntoView({ block:'nearest', inline:'center' })
      bomb.classList.add('lit-fuse')
      if (v.move?.kind === 'hold' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const from = before.origin('hold')
        const end = cardRect(bomb)
        const dx = (from?.x ?? end.x) - end.x
        bomb.animate([
          { transform:'translate(' + dx + 'px,-12%) rotateY(86deg)', opacity:.35 },
          { transform:'translate(' + dx * .5 + 'px,-26%) scale(1.16) rotate(-5deg)', opacity:1, offset:.34 },
          { transform:'translateY(5%) rotate(2deg)', offset:.79 },
          { transform:'translateY(-3%)', offset:.91 },
          { transform:'translateY(0)' },
        ], {duration:740, easing:'ease-out'})
        window.cardSound('land', 0, .48)
      }
      if (v.move?.kind !== 'exchange') window.cardSound('fuse', 0)
      if (!v.autoSaved) showEffect('bomb', 'Bạn đang giữ bom · Chỉ bạn thấy', 'bad')
    }
    if (v.autoSaved && v.players[v.me].alive)
      showEffect('shield', 'Đã tự gỡ 1 bom · Bạn vẫn giữ 1 bom', 'good')
    const shields = (hand) => hand.filter((k) => k === 'ice').length
    if (
      v.players[v.me].alive &&
      !v.blind &&
      !prevV.blind &&
      !v.autoSaved && !acquired && v.move?.kind !== 'exchange' &&
      v.phase !== 'hide' &&
      shields(prevV.hand) > shields(v.hand)
    ) {
      const source =
        v.move?.kind === 'pick'
          ? v.players[v.turn].name + ' đã lấy Gỡ Bom của bạn'
          : 'Bạn mất Gỡ Bom khi chuyển bài'
      showEffect('shield', source, 'bad broken')
    }
    if (v.move?.kind === 'release') showEffect('shield', 'Chọn nơi đặt lại bom', 'good')
    if (v.move?.out != null) {
      const outs = v.move.outs || [v.move.out]
      const label =
        outs.map((i) => (i === v.me ? 'Bạn' : v.players[i].name)).join(', ') +
        ' đã bị loại'
      $('.table > .sr').textContent = label
      $('#impact').replaceChildren()
    }
    if (v.move?.mixed)
      showEffect('cards', 'Đã xáo các lá góp vào chồng rút', 'swap')
    if (v.move?.kind === 'place') table.classList.add('bomb-wave')
    if (['aim', 'push', 'hook', 'trade', 'blind', 'plus'].includes(v.move?.kind))
      attackLine(v.move.actor, v.move.target ?? v.turn)
  }
  prevV =
    typeof structuredClone === 'function'
      ? structuredClone(v)
      : JSON.parse(JSON.stringify(v))
  window.alignTableHUD()
  if (!table.inert) startClock()
  if (game && !mine && v.phase !== 'end') {
    const current = game,
      rev = v.rev
    turnTimer = setTimeout(
      function botTurn() {
        if (game !== current || game.rev !== rev) return
        if ($('.in-flight')) {
          turnTimer = setTimeout(botTurn, 120)
          return
        }
        modal.close()
        Ember.act(game, Ember.actor(game), Ember.bot(game))
        localBudget = Ember.nextBudget(
          game,
          v.phase,
          localEnd - performance.now(),
          localBudget,
        )
        v = Ember.view(game, 0)
        render()
      },
      v.eventRev === v.rev ||
        v.move?.kind === 'place' ||
        (v.move && !v.players[v.move.actor].alive)
        ? 1900
        : 1050,
    )
  }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]')?.dataset.a
  if (e.target.closest('#room-tools')) return
  if (a === 'dismiss') return dismissReading()
  if (a === 'risk')
    return show(
      '<h2>Tỷ lệ bom</h2><p>' +
        esc($('.meter').title) +
        '</p><p>Dấu ≤ là mức tối đa vì có thể có bom được giữ kín. Nếu bạn đã biết lá đầu, kim chỉ 0% hoặc 100%. Vùng đỏ bắt đầu khi tỷ lệ vượt 35%.</p>',
    )
  if (targeting && (a === 'cancel' || a === 'menu')) {
    cancelTarget()
    return
  }
  if (a === 'menu') {
    const open = $('header').classList.toggle('open')
    $('#menu').setAttribute('aria-expanded', String(open))
    return
  }
  closeMenu()
  if (targeting) {
    e.preventDefault()
    const el = e.target.closest('.eligible') || seatAt(e.clientX, e.clientY)
    const cmd = targeting + ':' + el?.dataset.seat
    cancelTarget()
    if (v.actions.includes(cmd)) act(cmd)
    return
  }
  if (!a) return
  if (a === 'close') return modal.close()
  if (a === 'invite') return room && VT.copyInvite(room.code, e.target.closest('button'))
  if (a === 'gfx') return EmberFX.toggle()
  if (a === 'sound') {
    audioCtx ||= new AudioContext()
    audioCtx.resume()
    sound = !sound
    if (!sound) silence()
    chime([440, 660])
    e.target.closest('button').outerHTML = tool(
      'sound',
      sound ? 'sound' : 'mute',
      sound ? 'Tắt âm báo' : 'Bật âm báo',
    )
    return
  }
  if (a === 'alarm')
    return show(
      '<h2>Báo động · ' +
        v.heat +
        '/4</h2><p>Mỗi lần rút an toàn tăng 1 vạch. Đủ 4 vạch sẽ mở 1 thẻ sự kiện.</p>',
    )
  if (a === 'fan') {
    const open = document.body.dataset.hand !== 'fan'
    const label = open ? 'Thu gọn bài' : 'Xòe rộng bài'
    const btn = e.target.closest('button')
    document.body.dataset.hand = open ? 'fan' : ''
    requestAnimationFrame(handRange)
    btn.title = label
    btn.setAttribute('aria-label', label)
    return
  }
  if (a.startsWith('swap:') && v.phase === 'sort') {
    const idx = +a.split(':')[1]
    if (picked < 0) {
      picked = idx
      Stage3D.selectPeek(idx)
      e.target.closest('button').classList.add('chosen')
      return
    }
    const order = [...currentSortOrder]
    ;[order[picked], order[idx]] = [order[idx], order[picked]]
    picked = -1
    window.onSortOrderChange(order.join(''))
    Stage3D.applySortOrder(currentSortOrder)
    return
  }
  if (a.startsWith('target:')) {
    modal.close()
    startTarget(a.split(':')[1])
    return
  }
  if (a === 'home')
    return show(
      '<h2>Rời bàn?</h2><p>' +
        (room
          ? room.state && room.state.phase !== 'end'
            ? 'Rời ván sẽ giao ghế cho máy. Bạn không thể vào lại ván này.'
            : 'Ghế của bạn sẽ được trả lại cho phòng.'
          : 'Ván với máy sẽ kết thúc.') +
        '</p>' +
        button('leave', 'Rời bàn') +
        button('close', 'Ở lại', 'gold'),
    )
  if (a === 'leave') {
    disconnect()
    return home()
  }
  if (a === 'options')
    return show(
      '<h2>Chọn nhân vật</h2>' +
        VT.picker('') +
        paceChoice(pace, true) +
        button('close', 'Xong', 'gold'),
    )
  if (a === 'friends') return friends()
  if (['join', 'create', 'start', 'lobby'].includes(a)) return request(a)
  if (a === 'solo') return solo(+$('select').value)
  if (a === 'again') return solo(v.players.length)
  if (a === 'hide' || a === 'plant') return act($('.prompt select').value)
  if (a.startsWith('do:pick:'))
    released = { key: 'pick', rect: cardRect(e.target.closest('button')) }
  if (a.startsWith('do:')) return act(a.slice(3))
  if (a === 'guide')
    return show(
      '<h2>Cách chơi</h2><p>Chạm chồng bài sáng trên bàn để rút. Kéo lá bài ra giữa bàn hoặc chạm để xem và đánh. Với Mù, Cướp bài, Giao Dịch Ngầm và Chỉ định, chọn người có viền sáng.</p>' +
        '<p><b>Né Lá Bom Nổ và trụ lại đến cuối ván!</b> Mỗi người nhận Gỡ Bom, Mắt cú, Lối thoát và 1 lá ngẫu nhiên trong nhóm Quay gót, Gây nhiễu, Đào sâu. Bàn 2, 3, 4 người có lần lượt 2, 3, 4 bom và 1, 1, 2 lá Gỡ Bom dự phòng trong chồng rút.</p>' +
        '<p><b>Đến lượt bạn</b>, hãy đánh bao nhiêu lá tùy thích rồi rút bài. Bạn cũng có thể rút ngay. Mỗi lần rút an toàn, mức báo động tăng 1 vạch. Đủ 4 vạch, cả bàn mở 1 thẻ sự kiện.</p>' +
        '<p><b>Rút trúng Lá Bom Nổ?</b> Đánh Gỡ Bom trong 10 giây, rồi chọn vị trí đặt lại. Khi bị Mù, chọn sai một lần là nổ. Không có lá cứu hợp lệ hoặc hết giờ cũng bị loại.</p>' +
        '<p><b>Giữ Bom</b> đổi lấy quả vừa rút nếu còn lá khác trên tay và còn bom trong chồng. Không ai thấy bạn giữ bom. Có thể gỡ trong lượt mình, góp úp hoặc chuyển qua cướp bài, trao đổi và sự kiện. Chỉ còn bom trên tay thì nổ. Khi rút quả cuối, quả giữ lâu nhất trở về chồng.</p>' +
        '<p><b>Hai bom</b> trên tay sau khi đổi hoặc cướp sẽ tự dùng một Gỡ Bom và xáo lại quả dư. Không đủ lá cứu thì nổ. Nếu rút thêm bom từ chồng, bạn có 10 giây để gỡ như thường lệ.</p>' +
        '<p><b>Giao Dịch Ngầm</b> cần còn ít nhất 1 lá để đổi. Chọn một người còn bài. Họ có thể chặn bằng Cửa sắt. Mỗi bên chạm một lá để khóa, kể cả bom. Hết 10 giây máy chọn ngẫu nhiên cho bên chưa chọn. Hai lá đổi cùng lúc, chỉ người nhận thấy mặt lá.</p>' +
        '<p><b>Rút +2</b> chuyển 2 lần rút cho người kế. Đánh nối sẽ cộng thêm 2. Cướp bài cho chọn 1 lá úp nếu đối thủ không chặn. Góp bài lần lượt thu 1 lá do mỗi người tự chọn và xáo vào chồng rút.</p>' +
        '<p><b>Phải rút nhiều lá?</b> Ô Cần rút bên phải cho biết bạn còn phải rút bao nhiêu lá. Bạn có thể đánh bài giữa các lần rút. Lối thoát giúp bỏ qua 1 lần. Thoát hiểm giúp bỏ qua tất cả. Đánh lá Chuyển lượt để người kế tiếp rút thay bạn số lá còn phải rút, cộng thêm 1 lá.</p>' +
        '<p><b>Bom chùm</b> có một bản trong chồng rút. Chọn vị trí tính từ trên cùng. Chọn 2–4 sẽ chèn bom ở vị trí 2, 3 và 4. Chỉ bạn biết vị trí. Bạn vẫn phải rút. Xáo bài trộn lại cả chồng, kể cả cụm bom, và giữ nguyên mức báo động.</p>' +
        '<p><b>Đồng hồ</b> cho bạn 30 giây mỗi lần rút. Hết giờ, bạn tự rút. Xem bài và chặn có 10 giây, xếp bài và đặt bom có 15 giây. Hết giờ sẽ đóng phần xem, cho lấy bài, giữ nguyên thứ tự hoặc đặt bom ngẫu nhiên. Thời gian đọc thẻ và làm các thao tác này không tính vào 30 giây.</p>' +
        '<p><b>Đọc thẻ</b> theo nhịp chủ phòng chọn. Lá bạn vừa đánh bay thẳng xuống bàn. Chạm để thu gọn thẻ khác. Trong phòng mạng, thu gọn không chuyển lượt sớm.</p>' +
        '<p><b>Tỷ lệ bom</b> hiển thị giới hạn trên (≤) để giữ bí mật cho người cầm bom. Khi dùng Mắt cú hoặc Xếp bẫy, kim chỉ 0% hoặc 100% nếu bạn biết lá trên cùng. Vùng đỏ bắt đầu trên 35%.</p>' +
        button('catalog', 'Xem tất cả thẻ', 'gold'),
    )
  if (a === 'catalog')
    return show(
      '<h2>' +
        Object.keys(cards).length +
        ' loại thẻ</h2>' +
        Object.entries(cards)
          .map(
            ([k, c]) =>
              '<div class="entry">' +
              illustration(k) +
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
    if (kind === 'hand') {
      chosenCard = +e.target.closest('button').dataset.index
      released = null
    }
    if (kind === 'hand' && v.actor === v.me) {
      if (v.phase === 'trade') return act('offer:' + chosenCard)
      if (v.phase === 'pool') return act('give:' + chosenCard)
      if (v.phase === 'defuse') {
        if (v.blind) return act('save:' + chosenCard)
        if (v.actions.includes(k)) return act(k)
        return
      }
      if (k === 'fog' && v.phase === 'play')
        return show(
          '<h2>Lá úp ' +
            (chosenCard + 1) +
            '</h2><p>Đánh lá này mà không xem trước. Nếu lá cần mục tiêu, máy chọn đối thủ kế tiếp hợp lệ. Nếu không đánh được, bạn phải rút.</p>' +
            button('do:try:' + chosenCard, 'Đánh lá úp', 'gold') +
            button('close', 'Hủy'),
        )
    }
    if (k === 'fog') return
    const actions =
      kind === 'hand' ? v.actions.filter((x) => x.split(':')[0] === k) : []
    show(
      '<div class="detail">' +
        card(k) +
        '<p>' +
        cards[k][1] +
        '</p>' +
        (kind === 'hand' && k === 'ice' && v.actions.includes('release')
          ? button('do:release', 'Gỡ bom đang giữ', 'gold')
          : '') +
        (actions.length
          ? ['aim', 'hook', 'trade', 'blind'].includes(k)
            ? button('target:' + k, glyph('target') + ' Chọn đối thủ', 'gold')
            : button('do:' + k, 'Đánh bài', 'gold')
          : '') +
        button('close', 'Đóng') +
        '</div>',
    )
  }
})
if (typeof EmberFX !== 'undefined') EmberFX.init()
home()

function readyTable() {
  if (Stage3D.ready() || Stage3D.fallback()) Live.ready()
  else setTimeout(readyTable, 100)
}
readyTable()
if (online) {
  room = JSON.parse(sessionStorage.getItem('vt.room') || 'null')
  if (room) {
    watchRoom()
    request('sync')
  }
}

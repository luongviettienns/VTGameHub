const $ = (s) => document.querySelector(s),
  main = $('main'),
  R = PortraitRace
const online = location.protocol.startsWith('http')
let room,
  game,
  v,
  d = DECKS[0],
  timer,
  phaseEnd = 0,
  staged,
  waiting = false,
  hostEpoch = 0
const escapeText = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
// Each deck is one six-by-four contact sheet. The lobby loads only nine samples.
function portrait(deck, i, sample) {
  const sheet = sample == null ? deck.id : 'samples'
  const columns = sample == null ? 6 : 3
  const cell = sample ?? i
  return '<span class="portrait" style="--col:' + (cell % columns) +
    ';--row:' + Math.floor(cell / columns) + '"><img draggable="false" src="hud/' +
    sheet + '.webp" alt="' + deck.cards[i].name + '"></span>'
}
const cast = (id) =>
  '<img class="avatar" src="../ember/cast-' + id + '.webp" alt="">'
function warn(s) {
  $('output').textContent = s
  clearTimeout(warn.timer)
  warn.timer = setTimeout(() => ($('output').textContent = ''), 3300)
}
$('#switch-game').onclick = () => VT.switchGame(room, send)
function watchRoom() {
  Live.watch('guess', () => room, () => {
    if (waiting) return false
    send('sync')
    return true
  })
}
function disconnect() {
  Live.close()
  Live.ready(false)
  sheet = loading = null
  $('#switch-game').hidden = true
  hostEpoch++
  waiting = false
  VT.leaveLobby('/guess-api', room)
  room = null
  if (online) sessionStorage.removeItem('vt.room')
}
function home() {
  clearTimeout(timer)
  game = room = v = null
  document.body.className = ''
  $('#exit').hidden = true
  main.innerHTML =
    '<div class="eyebrow">GUESS WHO? &nbsp; / &nbsp; ĐUA SUY LUẬN</div><h1>Vòng chân dung</h1><p>Hỏi người kế bên, gập thẻ theo manh mối rồi đoán nhân vật bí mật của họ. Đoán sai, lượt tới bạn phải hỏi.</p>' +
    '<div class="decks">' +
    DECKS.map(
      (deck, i) =>
        '<button data-deck="' +
        i +
        '" aria-pressed="' +
        (d === deck) +
        '"><div>' +
        [0, 5, 8].map((k, j) => portrait(deck, k, i * 3 + j)).join('') +
        '</div>' +
        deck.title +
        '</button>',
    ).join('') +
    '</div>' +
    '<div class="setup">' +
    cast(VT.cast) +
    '<input id="nick" maxlength="16" placeholder="Biệt danh" value="' +
    escapeText(VT.name) +
    '"><button class="gold" data-op="bot">Chơi với máy</button>' +
    (online
      ? '<button data-op="create">Tạo phòng</button><input id="code" maxlength="6" aria-label="Mã phòng" placeholder="Mã phòng"><button data-op="join">Tham gia</button>'
      : '<span>Mở Hub qua máy chủ để chơi cùng bạn.</span>') +
    '</div>'
}
function reset() {
  disconnect()
  $('dialog').close()
  home()
}
function saveName() {
  if ($('#nick')) VT.rename($('#nick').value)
}
let sheet, loading
function prepareSheet(playSolo = false) {
  const deck = d, epoch = hostEpoch
  const image = new Image()
  loading = image
  const note = document.createElement('p')
  note.role = 'status'
  note.id = 'sheet-status'
  note.textContent = 'Đang tải chân dung…'
  main.append(note)
  image.src = 'hud/' + deck.id + '.webp'
  const current = () => epoch === hostEpoch && d === deck && loading === image
  return image.decode().then(() => {
    if (!current()) return
    if (image.naturalWidth !== 2400 || image.naturalHeight !== 1800) throw Error()
    sheet = {deck, image}
    loading = null
    note.remove()
    if (playSolo) startDemo()
    else Live.ready(deck.id)
  }).catch(() => {
    if (!current()) return
    note.innerHTML = 'Không tải được chân dung. <button data-op="retry">Thử lại</button>'
  })
}
function demo() {
  saveName()
  disconnect()
  clearTimeout(timer)
  game = v = null
  main.replaceChildren()
  $('#exit').hidden = false
  return prepareSheet(true)
}
function startDemo() {
  game = R.start(
    [VT.name || VT.roster[VT.cast], 'Linh · BOT'],
    [VT.cast, VT.cast === 2 ? 4 : 2],
    d,
  )
  refresh()
}
function refresh() {
  clearTimeout(timer)
  show(R.status(game, 0))
  if (game.phase !== 'end' && R.actor(game) === 1)
    timer = setTimeout(() => {
      R.act(game, 1, R.bot(game, d), d)
      refresh()
    }, 1150)
}
async function send(op, action) {
  if (waiting) {
    const epoch = hostEpoch
    if (op !== 'sync' && room)
      setTimeout(() => {
        if (epoch === hostEpoch && (op !== 'act' || v === action.snapshot))
          send(op, action)
      }, 120)
    return
  }
  waiting = true
  const epoch = hostEpoch
  try {
    saveName()
    const data = await Live.rpc('/guess-api', {
      op,
      code: room?.code || $('#code')?.value.trim().toUpperCase(),
      key: room?.key,
      name: VT.name,
      character: op === 'join' && !VT.chosen ? null : VT.cast,
      deck: op === 'deck' ? action : d.id,
      match: room?.match,
      ...(op === 'switch' ? action : {}),
      rev: v?.rev,
      action: action && { kind: action.kind, value: action.value },
      ...(['kick','lock','lobby'].includes(op) ? action : {}),
    })
    if (epoch !== hostEpoch) {
      if (op === 'create' || op === 'join') VT.leaveLobby('/guess-api', data)
      return
    }
    if (data.error) {
      if (op === 'sync') reset()
      return warn(data.error)
    }
    if (VT.followRoom(data, 'guess')) return
    const statusChanged = Live.changed(room,data)
    const changed =
      ((!data.state || data.state.phase === 'end') && statusChanged) ||
      room?.deck !== data.deck ||
      room?.i !== data.i ||
      JSON.stringify(room?.names) !== JSON.stringify(data.names) ||
      room?.cast?.join() !== data.cast.join() ||
      room?.match !== data.match ||
      v?.rev !== data.state?.rev
    if (room?.match !== data.match) v = null
    room = data
    watchRoom()
    if (changed || statusChanged) Live.tools(data, send)
    d = DECKS.find((x) => x.id === data.deck)
    if (!changed) {
      if (v?.phase === 'answer') phaseEnd = Date.now() + data.state.remaining
      return
    }
    $('#exit').hidden = false
    const needsSheet = sheet?.deck !== d
    const note = $('#sheet-status')
    if (data.state && needsSheet) main.replaceChildren()
    else if (data.state) show(data.state)
    else {
      $('dialog').close()
      document.body.className = ''
      main.innerHTML =
        '<div class="lobby">' +
        (room.i ? '<small>' + d.title + '</small>' :
          '<select id="room-deck" aria-label="Bộ đề">' +
          DECKS.map(x => '<option value="' + x.id + '"' +
            (x === d ? ' selected' : '') + '>' + x.title + '</option>').join('') +
          '</select>') +
        '<h2>' +
        room.code +
        '</h2><p><button type="button" data-op="invite">Sao chép link mời</button></p>' +
        room.names
          .map(
            (n, i) => '<div>' + cast(room.cast[i]) + escapeText(n) + ' · ' + Live.label(room,i) + '</div>',
          )
          .join('') +
        (room.i
          ? 'Đang chờ chủ phòng…'
          : '<button class="gold" data-op="start" ' +
            (needsSheet || !Live.canStart(room) ? 'disabled' : '') +
            '>Bắt đầu</button>') +
        '</div>'
    }
    if (needsSheet) {
      if (note && loading?.getAttribute('src') === 'hud/' + d.id + '.webp') main.append(note)
      else prepareSheet()
    }
  } catch {
    if (epoch === hostEpoch) warn(room ? 'Mất kết nối. Đang nối lại…' : 'Không thể kết nối. Bấm Tạo phòng hoặc Tham gia để thử lại.')
  } finally {
    if (epoch === hostEpoch) waiting = false
  }
}
function act(kind, value) {
  if (game) {
    R.act(game, 0, { kind, value }, d)
    if (game.rev !== v.rev) refresh()
  } else send('act', { kind, value, snapshot: v })
}
function foldLabel() {
  const folded = v.seats[v.me].folded
  return folded.length !== staged.size || folded.some((i) => !staged.has(i))
    ? 'Xác nhận'
    : 'Giữ nguyên'
}
function controls() {
  const me = v.seats[v.me],
    mine = v.me === v.actor
  if (v.phase === 'end') {
    const ordered = [...v.seats].sort(
      (a, b) =>
        Number(a.away) - Number(b.away) ||
        (a.done || Infinity) - (b.done || Infinity) ||
        a.miss - b.miss,
    )
    let rank = 1
    return (
      '<h3>Kết quả</h3>' +
      (v.result ? '<p>' + escapeText(v.seats[v.result.i].name) +
        (v.result.correct ? ' đoán đúng!' : ' đoán sai.') + '</p>' : '') +
      ordered
        .map((p, i) => {
          const prev = ordered[i - 1]
          if (
            i &&
            (p.done !== prev.done ||
              p.miss !== prev.miss ||
              p.away !== prev.away)
          )
            rank = i + 1
          return (
            '<div class="reveal-result">' + portrait(d,p.secret) +
            '<p>' + rank +
            '. ' +
            escapeText(p.name) +
            ' · ' +
            d.cards[p.secret].name +
            '<br>' +
            (p.away
              ? 'Đã rời bàn'
              : (p.done ? 'Vòng ' + p.done : 'Chưa đoán đúng') +
                ' · Sai ' +
                p.miss) +
            '</p></div>'
          )
        })
        .join('') +
      (game || v.me === room.host
        ? '<button class="gold" data-op="' +
          (game ? 'bot' : Live.canStart(room) ? 'start' : 'lobby') +
          '">' + (game || Live.canStart(room) ? 'Chơi lại' : 'Về sảnh') + '</button>'
        : 'Chờ chủ phòng')
    )
  }
  if (v.paused) return '<h3>Tạm dừng</h3>Chờ người chơi kết nối lại…'
  const target = escapeText(v.seats[v.target].name),
    name = escapeText(v.seats[v.turn].name)
  const q = d.questions[v.q]
  let s = v.result
    ? '<p>' +
      escapeText(v.seats[v.result.i].name) +
      (v.result.correct ? ' đoán đúng!' : ' đoán sai.') +
      '</p>'
    : ''
  if (v.phase === 'turn' && mine) {
    s +=
      '<h3>Hỏi ' +
      target +
      '</h3><div class="ask-row"><div class="picker"><span aria-hidden="true">' +
      d.questions[0].text +
      '</span><select aria-label="Câu hỏi" id="question">' +
      d.questions
        .map((q, i) => '<option value="' + i + '">' + q.text + '</option>')
        .join('') +
      '</select></div><p id="cue">' +
      d.questions[0].cue +
      '</p><button class="gold" data-op="ask">Gửi<span> câu hỏi</span></button></div>' +
      '<div class="ask-help"><p>' +
      (me.mustAsk
        ? 'Bạn vừa đoán sai. Lượt này cần hỏi.'
        : 'Chạm chân dung để đoán.') +
      '</p><button data-op="cue" aria-controls="cue" aria-expanded="false">Gợi ý</button></div>'
  } else if (v.phase === 'turn')
    s += '<h3>Lượt của ' + name + '</h3><p>Mục tiêu · ' + target + '</p>'
  else {
    s +=
      '<h3>' +
      name +
      ' hỏi ' +
      target +
      '</h3><p class="question">' +
      q.text +
      '</p>'
    if (v.phase === 'answer') {
      s += '<div id="timer"></div>'
      if (mine)
        s +=
          '<div class="answers"><button class="gold" data-op="yes">Có</button><button data-op="no">Không</button></div><p>' +
          q.cue +
          '</p>'
    } else {
      s +=
        '<b>' +
        (v.system ? 'Hệ thống · ' : '') +
        (v.answer == null ? 'Chưa trả lời' : v.answer ? 'Có' : 'Không') +
        '</b>'
      if (mine)
        s +=
          '<p>Chọn thẻ để gập hoặc mở lại.</p><div class="fold-actions"><span>Đã gập <b>' +
          staged.size + '</b>/' + d.cards.length +
          '</span><button class="gold" data-op="fold">' + foldLabel() + '</button></div>'
      else s += '<p>' + name + ' đang xem bảng riêng.</p>'
    }
  }
  return s
}
function show(state) {
  const keepDraft =
    state.phase === 'edit' && v?.phase === 'edit' &&
    state.turn === v.turn && state.round === v.round && state.me === v.me
  v = state
  $('dialog').close()
  const me = v.seats[v.me]
  if (!keepDraft) staged = new Set(me.folded)
  phaseEnd = Date.now() + v.remaining
  document.body.className = 'playing'
  $('#exit').hidden = false
  main.innerHTML =
    '<div class="bar"><small>' +
    d.title +
    ' · Vòng ' +
    v.round +
    '</small>' +
    v.seats
      .map(
        (p, i) =>
          '<span class="' +
          (v.phase !== 'end' && v.actor === i ? 'active' : '') +
          '">' +
          cast(p.cast) +
          '<span class="player-name">' + escapeText(p.name) +
          (v.me === i && p.name !== 'Bạn' ? ' · Bạn' : '') +
          '</span>' + (p.done ? ' ✓' : '') +
          '</span>',
      )
      .join('') +
    '</div>' +
    '<div class="layout"><div class="gallery">' +
    d.cards
      .map(
        (c, i) =>
          '<button data-id="' +
          i +
          '" aria-pressed="' +
          staged.has(i) +
          '">' +
          portrait(d, i) +
          '<span aria-hidden="true" class="caption">' +
          c.name +
          '</span></button>',
      )
      .join('') +
    '</div>' +
    '<aside><button class="secret" data-op="secret">' +
    portrait(d, me.secret) +
    '<span>Bí mật của bạn<b>' +
    d.cards[me.secret].name +
    '</b></span></button>' +
    controls() +
    '</aside></div>'
  if (room) Live.tools(room, send)
  if ($('.answers')) $('aside').scrollIntoView({ block: 'nearest' })
  clock()
}
function clock() {
  if (!v || v.phase !== 'answer' || v.paused) return
  const left = Math.max(0, Math.ceil((phaseEnd - Date.now()) / 1000))
  const cue = v.me === v.actor ? 'Bạn cần trả lời' : 'Chờ ' + v.seats[v.actor].name + ' trả lời'
  $('#timer').textContent = (left <= 25 ? cue + ' · ' : '') + left + ' s'
  if (left === 0 && game) {
    R.tick(game, d)
    refresh()
  }
}
function zoom(i, guess) {
  $('article').innerHTML =
    portrait(d, i) +
    '<h3>' +
    d.cards[i].name +
    '</h3>' +
    (guess
      ? '<button class="gold" data-guess="' + i + '">Xác nhận đoán</button>'
      : '')
  $('dialog').showModal()
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'room-deck') send('deck', e.target.value)
  if (e.target.id === 'question') {
    $('.picker span').textContent = d.questions[e.target.value].text
    $('#cue').textContent = d.questions[e.target.value].cue
  }
})
document.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el) return
  const { op, deck, id, guess } = el.dataset
  if (el.id === 'exit') return reset()
  if (el.id === 'close') return $('dialog').close()
  if (deck != null) {
    d = DECKS[+deck]
    document
      .querySelectorAll('[data-deck]')
      .forEach((b) => b.setAttribute('aria-pressed', b === el))
    return
  }
  if (op === 'cue') {
    el.setAttribute('aria-expanded', el.getAttribute('aria-expanded') !== 'true')
    return
  }
  if (op === 'invite') return room && VT.copyInvite(room.code, el)
  if (op === 'bot') return demo()
  if (op === 'retry') {
    $('#sheet-status').remove()
    return prepareSheet(!room)
  }
  if (['create', 'join', 'start', 'lobby'].includes(op)) return send(op)
  if (op === 'secret') return zoom(v.seats[v.me].secret, false)
  if (op === 'ask') return act('ask', +$('#question').value)
  if (op === 'yes' || op === 'no') return act('reply', op === 'yes')
  if (op === 'fold') return act('fold', [...staged])
  if (guess != null) {
    $('dialog').close()
    return act('guess', +guess)
  }
  if (id != null) {
    const i = +id
    if (v.phase === 'edit' && v.me === v.actor && !v.paused) {
      if (staged.has(i)) staged.delete(i)
      else staged.add(i)
      el.setAttribute('aria-pressed', staged.has(i))
      $('.fold-actions b').textContent = staged.size
      $('[data-op="fold"]').textContent = foldLabel()
    } else
      zoom(
        i,
        v.phase === 'turn' &&
          v.me === v.turn &&
          !v.seats[v.me].mustAsk &&
          !v.paused,
      )
  }
})
home()
if (online) {
  room = JSON.parse(sessionStorage.getItem('vt.room') || 'null')
  if (room) {
    watchRoom()
    send('sync')
  }
}
setInterval(clock, 250)

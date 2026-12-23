const $ = (s) => document.querySelector(s)
let room,
  local,
  v,
  names,
  busy = false,
  selected = null,
  stamp = 0,
  previous = '',
  elapsed = 0
let muted = false,
  audio,
  warning,
  handKey = '',
  epoch = 0,
  request = 0,
  refreshAt = 0,
  emoteUntil = 0,
  matchId = -1
const EMOTE_DUR = { taunt: 2100, scared: 2200, hehe: 2150 }
const EMOTE_COOLDOWN = 3000
const emotes = [null, null, null, null]
const hasActiveEmote = (ts = performance.now()) =>
  emotes.some((em) => em && ts >= em.start && ts < em.start + em.dur)
function resetEmotes() {
  emotes.fill(null)
  emoteUntil = 0
}
function triggerEmote(i, kind, at = performance.now()) {
  if (!v || v.phase === 'end' || !(v.life[i] > 0) || !Object.hasOwn(EMOTE_DUR, kind)) return false
  emotes[i] = { kind, start: at, dur: EMOTE_DUR[kind] }
  sound(kind, audio?.currentTime, 0.62)
  frameUI()
  return true
}
const nameOf = (i) => (i === v.i ? 'Bạn' : names[i])
const now = () => Date.now()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function warn(message) {
  $('output').textContent = message
  clearTimeout(warning)
  warning = setTimeout(() => ($('output').textContent = ''), 3200)
}
document.addEventListener('pointerdown', () => {
  if (!muted && window.AudioContext) {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume().then(cueAudio)
  }
})
// Web Audio runs the cues on its own clock. A delayed paint must not replay an old hit.
const voices = new Set()
function stopCues() {
  for (const voice of voices) voice.stop()
  voices.clear()
}
function sound(kind, at = audio?.currentTime, gain = 1, ctx = audio) {
  if (!ctx || (ctx === audio && (muted || ctx.state !== 'running'))) return
  const seconds = {
    hit: 0.27,
    slap: 0.22,
    card: 0.086,
    swish: 0.22,
    pulse: 0.18,
    thud: 0.34,
    ring: 0.76,
    tick: 0.085,
    taunt: 0.34,
    scared: 0.36,
    hehe: 0.38,
  }[kind]
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let noise = 0,
    seed = 321
  for (let i = 0; i < data.length; i++) {
    const x = i / data.length,
      t = i / ctx.sampleRate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const white = seed / 2147483648 - 1
    noise = noise * 0.81 + white * 0.19
    const tone = (f) => Math.sin(2 * Math.PI * f * t)
    const env = Math.exp(-x * 6)
    const kick = tone(108 - 45 * x) + 0.45 * tone(174 - 49 * x)
    const snap = (white - noise) * Math.exp(-x * 26)
    let value
    switch (kind) {
      case 'slap':
        value = 0.63 * snap + (0.62 * noise + 0.24 * tone(235 - 122 * x)) * env
        break
      case 'hit':
        value = (kick * 0.27 + noise * 0.28) * env + 0.16 * snap
        break
      case 'thud':
        value = (kick * 0.32 + noise * 0.5) * env + 0.09 * snap
        break
      case 'card':
        value = (0.34 * noise + 0.045 * tone(817)) * env + 0.09 * snap
        break
      case 'swish':
        value = noise * 0.39 * Math.sin(x * Math.PI) ** 2
        break
      case 'tick':
        value = 0.12 * tone(660) * env
        break
      case 'ring':
        value = 0.044 * tone(1190 - 45 * t) * Math.min(1, t * 28) * (1 - x) ** 2
        break
      case 'pulse':
        value = 0.16 * tone(68) * Math.sin(Math.PI * x) ** 2
        break
      case 'taunt': {
        const f = x < 0.33 ? 660 : x < 0.66 ? 785 : 645
        const u = (x % 0.33) / 0.33
        value = (0.14 * tone(f) + 0.05 * tone(f * 2)) * Math.sin(Math.PI * u)
        break
      }
      case 'scared': {
        const vib = 430 + 38 * Math.sin(2 * Math.PI * 18 * t)
        value = (0.11 * tone(vib) + 0.06 * noise) * Math.sin(Math.PI * x) ** 1.4
        break
      }
      case 'hehe': {
        const idx = x < 0.33 ? 0 : x < 0.66 ? 1 : 2
        const u = (x - idx * 0.33) / 0.3
        const f = [156, 142, 128][idx]
        value = u >= 0 && u <= 1 ? (0.19 * tone(f) + 0.08 * tone(f * 2.02) + 0.05 * noise) * Math.sin(Math.PI * u) ** 2 : 0
        break
      }
    }
    data[i] = gain * value
  }
  const node = ctx.createBufferSource()
  node.buffer = buffer
  node.connect(ctx.destination)
  if (ctx === audio) {
    voices.add(node)
    node.onended = () => voices.delete(node)
  }
  node.start(at)
}
function cues(state) {
  const e = state.event,
    list = []
  if (e?.type === 'call') {
    const out = !state.life[e.loser]
    const { hit, land } = out ? Xao.duel.out : Xao.duel.first
    list.push(
      [350, 'hit'],
      [1000, 'swish', 0.48],
      [1200, 'card'],
      [1440, 'card', 0.62],
      [1810, 'pulse'],
      [2090, 'pulse'],
      [2280, 'pulse', 0.75],
      [hit - 226, 'swish', 0.75],
      [hit, 'slap'],
    )
    if (e.loser === state.i && !reduced.matches) list.push([hit + 65, 'ring'])
    if (out) {
      if (state.counts[e.loser]) list.push([3640, 'card'], [3750, 'card', 0.6])
      list.push([4170, 'hit', 0.4], [land, 'thud'], [land + 155, 'hit', 0.18])
    }
    if (e.draw) list.push([e.ms - 100, 'card'])
  }
  if (e?.type === 'deal' || e?.recycle) {
    const start = e.recycle ? 400 : 0
    for (const t of [150, 440, 576, 694, 812, 1010]) list.push([start + t, 'card', 0.58])
    if (!e.recycle)
      for (let j = 0; j < 13 * state.life.length; j += 3) list.push([1200 + j * 65, 'card', 0.72])
  }
  if (e?.type === 'play') list.push([180, 'swish', 0.5], [430, 'card'])
  if (e?.type === 'pass') list.push([e.ms - 130, 'card'])
  if (state.phase === 'last')
    for (const left of [3000, 2000, 1000]) list.push([(e?.ms || 0) + 5000 - left, 'tick'])
  return list
}
function cueAudio() {
  stopCues()
  if (!v || muted || !audio || audio.state !== 'running' || v.paused) return
  const t =
    (v.event ? v.event.ms - v.lock : v.phase === 'last' ? 5000 - v.remaining : 0) +
    performance.now() -
    stamp
  const base = audio.currentTime - t / 1000
  for (const [ms, kind, gain] of cues(v)) if (ms >= t) sound(kind, base + ms / 1000, gain)
}
$('#sound').onclick = () => {
  muted = !muted
  if (!muted && !audio && window.AudioContext) audio = new AudioContext()
  cueAudio()
  $('#sound').textContent = muted ? 'Âm tắt' : 'Âm bật'
}
document.addEventListener('click', (e) => {
  const menu = $('#options')
  if (!menu.contains(e.target) || e.target.closest('button')) menu.open = false
  const emMenu = $('#emotes')
  if (emMenu && (!emMenu.contains(e.target) || e.target.closest('button'))) emMenu.open = false
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('#options').open) {
      $('#options').open = false
      $('#options summary').focus()
    } else if ($('#emotes').open) {
      $('#emotes').open = false
      $('#emotes summary').focus()
    }
  }
})
for (const btn of document.querySelectorAll('#emotes [data-emote]')) {
  btn.onclick = () => {
    const kind = btn.dataset.emote
    $('#emotes').open = false
    const ts = performance.now()
    if (!v || v.phase === 'end' || !(v.life[v.i] > 0) || ts < emoteUntil) return
    emoteUntil = ts + EMOTE_COOLDOWN
    triggerEmote(v.i, kind, ts)
    if (room) {
      Live.rpc('/xao-api', {
        op: 'emote',
        key: room.key,
        code: room.code,
        match: room.match,
        action: kind,
      }).catch(() => {})
    }
  }
}
Live.onEmote(({ i, kind }) => {
  if (!v || v.phase === 'end' || !(v.life[i] > 0)) return
  const ts = performance.now()
  if (i === v.i && emotes[i]?.kind === kind && ts - emotes[i].start < 900) return
  triggerEmote(i, kind, ts)
})
$('#help').onclick = () => $('#rules').showModal()
for (const el of document.querySelectorAll('dialog>button')) el.onclick = () => el.parentElement.close()
function solo() {
  if (busy || room) return
  $('#retry').hidden = true
  local = Xao.start(Number($('#size').value))
  local.auto = local.auto.map((_, i) => i !== 0)
  names = [VT.name || 'Bạn', 'Mít', 'Bơ', 'Mướp'].slice(0, local.life.length)
  resetEmotes()
  previous = ''
  update(Xao.view(local, 0))
}
$('#solo').onclick = solo
$('#join').onsubmit = (e) => {
  e.preventDefault()
  send('join')
}
$('#create').onclick = () => send('create')
$('#start').onclick = () => send('start')
$('#invite').onclick = () => room && VT.copyInvite(room.code, $('#invite'))
$('#again').onclick = () => (room ? send(Live.canStart(room) ? 'start' : 'lobby') : solo())
$('#switch-game').onclick = () => VT.switchGame(room, send)
window.addEventListener('pagehide', stopCues)
function exit() {
  if (v && v.phase !== 'end' && v.life[v.i] && !confirm('Rời bàn sẽ xử thua. Rời ngay?')) return
  epoch++
  if (room) {
    VT.leaveLobby('/xao-api', room)
    sessionStorage.removeItem('vt.room')
    Live.close()
  }
  location.assign('../../')
}
$('#exit').onclick = exit
$('#brand').onclick = (e) => {
  e.preventDefault()
  exit()
}
function watch() {
  Live.watch(
    'xao',
    () => room,
    () => {
      if (busy) return false
      send('sync')
      return true
    },
  )
}
function seatPicker(r) {
  const box = $('#members'), offer = r.seatOffer
  const hint = document.createElement('p')
  hint.textContent = offer
    ? r.names[offer[0]] + ' muốn đổi ghế với ' + r.names[offer[1]]
    : 'Chọn ghế trống hoặc đề nghị đổi ghế'
  box.replaceChildren(hint)
  for(let seat=0;seat<4;seat++){
    const i = r.chairs.indexOf(seat), own = i===r.i
    const accept = offer && offer[1]===r.i && offer[0]===i
    const button = document.createElement('button')
    button.dataset.chair = seat
    button.setAttribute('aria-pressed',String(own))
    button.disabled = own ? !offer?.includes(i) : !!offer && i>=0 && !accept
    button.textContent = (seat+1)+' · '+(i<0?'Ghế trống':r.names[i])
    const label = document.createElement('small')
    label.textContent = accept ? 'Đồng ý đổi' : own && offer
      ? offer[0]===i?'Hủy đề nghị':offer[1]===i?'Từ chối':'Bạn'
      : i<0?'Ngồi đây':(own?'Bạn · ':'')+Live.label(r,i)
    button.append(label)
    button.onclick = ()=>send('chair',{seat,rev:r.roster,match:r.match})
    box.append(button)
  }
}
async function send(op, extras = {}) {
  // A time-sensitive move supersedes a background read. Ignore its late reply.
  if (busy && !(busy === 'sync' && (op === 'act' || op === 'chair'))) return
  busy = op
  const token = ++request
  const id = epoch
  $('#retry').hidden = true
  try {
    const data = await Live.rpc('/xao-api', {
      op,
      key: room?.key,
      code: room?.code || $('#code').value.toUpperCase(),
      name: VT.name,
      character: VT.cast,
      match: room?.match,
      ...extras,
    })
    if (id !== epoch || token !== request) return
    if (data.error) {
      if (op === 'sync' && room) {
        Live.close()
        sessionStorage.removeItem('vt.room')
        location.replace('./')
      } else warn(data.error)
      return
    }
    if (VT.followRoom(data, 'xao')) return
    room = data
    names = data.names
    watch()
    Live.tools(room, send)
    $('#exit').hidden = false
    if (!data.state) {
      document.body.classList.remove('duel', 'one-eye', 'eye-fresh')
      $('#world').style.filter = ''
      stopCues()
      resetEmotes()
      v = null
      previous = ''
      document.body.classList.remove('playing')
      $('#menu').hidden = false
      $('#table').hidden = $('#home').hidden = true
      $('#lobby').hidden = false
      $('#lobby h2').textContent = room.code
      seatPicker(room)
      $('#start').hidden = room.i !== 0
      $('#start').disabled = !Live.canStart(room)
      $('#picker').close()
    } else update(data.state)
  } catch (err) {
    if (id !== epoch || token !== request) return
    if (op === 'create' || op === 'join') {
      const retry = $('#retry')
      retry.textContent = op === 'create' ? 'Thử tạo phòng lại' : 'Thử vào phòng lại'
      retry.hidden = false
      retry.onclick = () => op === 'join' ? $('#join').requestSubmit() : send('create')
      warn('Chưa nhận được phản hồi từ máy chủ.')
    } else {
      warn('Mất phản hồi. Đang đồng bộ lại…')
      if (op !== 'sync' && room) queueMicrotask(() => send('sync'))
    }
    console.error(err)
  } finally {
    if (token === request) busy = false
  }
}
function action(a) {
  if (!v || (busy && busy !== 'sync') || v.paused || elapsed < v.lock) return
  if (a.type === 'play') playedRect = $('.card[aria-pressed=true]')?.getBoundingClientRect()
  if (room) return send('act', { action: a, rev: v.rev })
  if (Xao.act(local, 0, a)) update(Xao.view(local, 0))
}
$('#pass').onclick = () => action({ type: 'pass' })
$('#call').onclick = () => action({ type: 'call' })
$('#manual').onclick = () => action({ type: 'manual' })
$('#play').onclick = () => {
  if (selected === null) return
  if (v.phase === 'open') {
    $('#picker').showModal()
    XaoHUD.paintPicker()
  } else action({ type: 'play', card: selected })
}
Xao.ranks.forEach((s, claim) => {
  const btn = document.createElement('button')
  btn.textContent = s
  btn.onclick = () => {
    $('#picker').close()
    action({ type: 'play', card: selected, claim })
  }
  $('#picker div').append(btn)
})
let playedRect
function renderHand(cards, incoming = null) {
  const key = cards.join(',') + '/' + incoming
  if (handKey === key) return
  handKey = key
  const hand = $('#hand')
  hand.style.setProperty(
    '--step',
    'clamp(25px,calc((100vw - 105px) / ' + Math.max(1, cards.length - 1) + '),min(55px,var(--card)))',
  )
  const existing = new Map([...hand.children].map((b) => [Number(b.dataset.card), b]))
  const before = new Map([...existing].map(([c, b]) => [c, b.getBoundingClientRect().left]))
  hand.replaceChildren(
    ...cards.map((c) => {
      if (existing.has(c)) {
        const b = existing.get(c)
        b.setAttribute('aria-pressed', selected === c)
        return b
      }
      const b = document.createElement('button')
      b.dataset.card = c
      b.className = 'card' + ([1, 2].includes(c % 4) ? ' warm' : '')
      b.setAttribute('aria-label', Xao.label(c))
      b.setAttribute('aria-pressed', selected === c)
      b.onclick = () => {
        if (v.paused || v.auto || elapsed < v.lock || v.turn !== v.i) return
        selected = selected === c ? null : c
        for (const el of hand.children) el.setAttribute('aria-pressed', false)
        b.setAttribute('aria-pressed', selected === c)
        $('#play').disabled = selected === null
        sound('card')
      }
      return b
    }),
  )
  for (const b of hand.children) b.classList.toggle('incoming', Number(b.dataset.card) === incoming)
  // Return to the first rank after the last dealt card has flown in.
  if (v.event?.type === 'deal' && cards.length === 13 && incoming === null) hand.scrollLeft = 0
  if (incoming !== null) {
    const b = hand.querySelector('.incoming')
    if (b.offsetLeft + b.offsetWidth > hand.scrollLeft + hand.clientWidth)
      hand.scrollLeft = b.offsetLeft + b.offsetWidth - hand.clientWidth + 8
  }
  if (!reduced.matches)
    for (const b of hand.children) {
      const dx = before.get(Number(b.dataset.card)) - b.getBoundingClientRect().left
      if (dx)
        b.animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], {
          duration: v.event?.type === 'deal' && cards.length === 13 && incoming === null ? 550 : 155,
          easing: 'ease-out',
        })
    }
}
function update(state) {
  v = state
  stamp = performance.now()
  elapsed = 0
  const m = room?.match || 0
  if (m !== matchId) {
    matchId = m
    resetEmotes()
  }
  const id = m + '/' + v.rev
  if (previous !== id) {
    previous = id
    $('#picker').close()
    selected = null
    handKey = 'reset'
    $('#result').hidden = true
    $('#notice').textContent = ''
    $('#menu').hidden = true
    $('#exit').hidden = $('#table').hidden = false
    document.body.classList.add('playing')
    $('#table').setAttribute(
      'aria-label',
      'Vòng ' +
        v.round +
        ', bốc ' +
        v.stock +
        '. ' +
        names.map((n, i) => n + ' ' + v.counts[i] + ' lá, ' + v.life[i] + ' mạng').join('. '),
    )
    refreshAt = 0
  }
  cueAudio()
  frameUI()
}
let uiKey = ''
function frameUI() {
  const e = v.event,
    locked = v.paused ? v.lock > 0 : elapsed < v.lock,
    t = e ? e.ms - v.lock + (v.paused ? 0 : elapsed) : 0
  const acting = locked && e
  const duel = !!acting && e.type === 'call'
  const out = duel && !v.life[e.loser]
  const shot = out ? Xao.duel.out : Xao.duel.first
  const pov = duel && !reduced.matches && e.loser === v.i
  const self = v.turn === v.i
  const last = v.phase === 'last'
  const canCall = last ? v.last !== v.i && v.life[v.i] > 0 : self && v.phase === 'play'
  const key = [
    previous,
    room && Live.canStart(room),
    room?.host,
    !!acting,
    !!v.paused,
    !!v.auto,
    t >= 1200,
    t >= 1450,
    t >= 1600,
    t >= shot.hit,
    t >= shot.povEnd,
    t >= e?.ms - 420,
  ].join(':')
  const lowGfx = $('#quality').value === 'low'
  document.body.classList.toggle('low-gfx', lowGfx)
  document.body.classList.toggle('duel', duel)
  const ownHit = duel && e.loser === v.i
  const eyeLife = ownHit && t < shot.hit ? (e.lifeBefore ?? v.life[v.i] + 1) : v.life[v.i]
  const oneEye = v.phase !== 'end' && eyeLife === 1 && (!duel || ownHit)
  document.body.classList.toggle('one-eye', oneEye)
  document.body.classList.toggle('eye-fresh', oneEye && ownHit && t >= shot.hit)
  // Fade only the world. Card proof and the connection overlay stay legible.
  const pulse = (at, width) => Math.max(0, 1 - Math.abs(t - at) / width)
  let cut = 0, blur = 0
  if (duel && !reduced.matches) {
    cut = 0.84 * Math.max(pulse(1800, 96), pulse(pov && out ? shot.povEnd : shot.wide, 108))
    if (pov) {
      const since = t - shot.hit
      cut = Math.max(cut, pulse(2290, 65), 0.88 * pulse(shot.hit + 54, 83))
      if (!out) cut = Math.max(cut, pulse(shot.povEnd, 75))
      else if (t >= shot.land - 35)
        cut = Math.max(cut, Math.min(1, (t - shot.land + 35) / 65, (5190 - t) / 290))
      if (since >= 0 && t < shot.povEnd)
        blur = 3 * Math.max(0, 1 - since / 370) + (out ? 1.6 * pulse(shot.land, 770) : 0)
    }
  }
  document.body.style.setProperty('--cut', cut)
  $('#world').style.filter = blur > 0.1 && !lowGfx ? 'blur(' + blur.toFixed(1) + 'px)' : ''
  if (duel) $('#notice').classList.toggle('reveal', t >= 1450)
  else $('#notice').classList.remove('reveal')
  document.body.classList.toggle('receiving', duel && e.draw && t >= e.ms - 420)
  if (key !== uiKey) {
    uiKey = key
    const end = v.phase === 'end' && !acting
    $('#again').textContent = room && !Live.canStart(room) ? 'Về sảnh' : 'Chơi lại'
    $('#result').hidden = !end
    if (end) {
      $('#result h2').textContent = v.winner == null ? 'Hòa · Mất kết nối' : nameOf(v.winner) + ' thắng!'
      $('#again').hidden = !!room && room.i !== room.host
    }
    $('#panel').hidden = end
    $('#pause').hidden = !v.paused
    const canAct = !acting && !v.paused && !end && !v.auto
    $('#panel').classList.toggle('opening', !!(canAct && self && v.phase === 'open'))
    $('#pass').hidden = !(canAct && self && v.phase === 'play')
    $('#pass').disabled = !v.pass
    $('#play').hidden = !(canAct && self)
    $('#play').disabled = selected === null
    $('#call').hidden = !(canAct && canCall)
    $('#manual').hidden = !(v.auto && v.life[v.i] && !acting)
    $('#notice').textContent = ''
    let prompt = ''
    if (acting) {
      if (e.type === 'call') {
        if (t < 1450) $('#notice').textContent = nameOf(e.i) + ' hô XẠO!'
        else {
          const miniature = document.createElement('strong')
          miniature.textContent = Xao.label(e.card)
          if ([1, 2].includes(e.card % 4)) miniature.className = 'warm'
          $('#notice').replaceChildren(
            miniature,
            ' Đã hô ' + Xao.ranks[e.claim] + ' · ' + (e.lie ? 'Nói dối!' : 'Nói thật!'),
          )
        }
        prompt =
          t < 1450
            ? e.last === v.i
              ? 'Lật bài của bạn'
              : 'Lật bài của ' + names[e.last]
            : t < shot.hit
              ? nameOf(e.lie ? e.i : e.last) + ' thắng đối chất'
              : nameOf(e.loser) +
                (e.empty ? ' hết đường lui' : v.life[e.loser] ? ' mất một mạng' : ' bị loại')
      } else if (e.type === 'pass')
        prompt = e.recycle && t < 1600 ? 'Gom và tráo bài…' : nameOf(e.i) + ' bỏ lượt · +1'
      else if (e.type === 'deal') prompt = t < 1200 ? 'Đang xào bài…' : 'Chia 13 lá mỗi người'
      else prompt = nameOf(e.i) + ' đánh ' + Xao.ranks[v.claim]
    } else if (last) {
      $('#notice').textContent = nameOf(v.last) + ' đánh lá cuối · ' + Xao.ranks[v.claim]
      prompt = v.last === v.i ? 'Chờ cả bàn…' : canCall ? 'Nhanh tay bắt xạo!' : 'Đang xem'
    } else if (!end) {
      const who = self ? 'Đến lượt bạn' : nameOf(v.turn)
      prompt =
        v.phase === 'open'
          ? who + (self ? ' · Chọn lá để mở vòng' : ' mở vòng')
          : who + ' · Đánh ' + Xao.ranks[v.claim] + (self && !v.pass ? ' · Không thể bỏ' : '')
      if (!v.life[v.i]) prompt = 'Đang xem · ' + prompt
      if (self && v.hand.length === 1 && !v.stock) $('#notice').textContent = 'Bị bắt đúng sẽ bị loại'
    }
    if (out && v.i === e.loser && t >= shot.povEnd && v.phase !== 'end') prompt = 'Bạn đã bị loại · Đang xem'
    $('#turn').textContent = !acting && v.auto && v.life[v.i] ? 'Máy đang chơi thay' : prompt
  }
  if (v.paused) {
    const j = v.wait.findIndex((x) => x > 0)
    $('#pause').textContent =
      j >= 0
        ? 'Chờ ' + names[j] + ' nối lại · ' + Math.max(0, Math.ceil((v.wait[j] - elapsed) / 1000)) + 's'
        : 'Tiếp tục sau ' + Math.max(0, Math.ceil((v.resume - elapsed) / 1000)) + 's'
  }
  const left = v.paused ? v.remaining : Math.max(0, v.remaining - Math.max(0, elapsed - v.lock))
  const timer = $('time')
  const seconds = acting || v.phase === 'end' ? '' : Math.ceil(left / 1000) + 's'
  if (timer.textContent !== seconds) timer.textContent = seconds
  let target = null
  if (acting && !reduced.matches && e.type === 'deal') {
    const n = names.length
    const k = Xao.distance(v,v.opener,v.i,v.dir)
    const since = t - 1620 - k * 65
    const count = Math.max(0, 1 + Math.floor(since / (65 * n)))
    const incoming = count < 13 && count * 65 * n - since <= 122
    const cards = v.hand.slice(0, count + Number(incoming))
    if (t >= e.ms - 550) cards.sort((a, b) => a - b)
    renderHand(cards, incoming ? cards.at(-1) : null)
  } else {
    const waiting =
      acting &&
      !reduced.matches &&
      ((e.type === 'pass' && e.i === v.i) || (e.type === 'call' && e.draw && e.loser === v.i))
    const reserve = waiting && t >= e.ms - 122
    renderHand(
      (waiting && !reserve ? v.hand.slice(0, -1) : v.hand.slice()).sort((a, b) => a - b),
      reserve ? v.hand.at(-1) : null,
    )
  }
  if (acting && !reduced.matches) {
    if (e.type === 'play' && e.i === v.i) target = playedRect
    else target = $('.incoming')?.getBoundingClientRect()
  }
  const canEmote = v.phase !== 'end' && v.life[v.i] > 0 && !duel
  const cooling = performance.now() < emoteUntil
  const emBox = $('#emotes')
  emBox.hidden = !canEmote
  if (!canEmote) emBox.open = false
  emBox.classList.toggle('cooling', cooling)
  for (const b of emBox.querySelectorAll('button')) b.disabled = !canEmote || cooling
  XaoStage.draw(v, acting, t, reduced.matches, target, emotes)
  XaoHUD.draw(v, names, acting, t, selected, emotes)
}
let lastFrame = -Infinity
function animate(ts = performance.now()) {
  if (document.hidden) {
    requestAnimationFrame(animate)
    return
  }
  const moving =
    v &&
    ((!v.paused && elapsed < v.lock) ||
      hasActiveEmote(ts) ||
      (emoteUntil > 0 && ts >= emoteUntil && $('#emotes').classList.contains('cooling')))
  const rate = !v ? 4 : moving ? (XaoStage.fps || 60) : Math.max(4, XaoStage.idle || 0)
  const interval = 1000 / rate
  const delta = ts - lastFrame
  if (delta < interval - 0.5) {
    requestAnimationFrame(animate)
    return
  }
  lastFrame = delta > 2 * interval ? ts : lastFrame + interval
  if (v) {
    elapsed = performance.now() - stamp
    if (local) {
      Xao.tick(local, now())
      if (local.rev !== v.rev) update(Xao.view(local, 0))
    } else if (
      !busy &&
      v.phase !== 'end' &&
      elapsed > refreshAt &&
      (v.paused || elapsed > v.lock + v.remaining + 250)
    ) {
      refreshAt = elapsed + 1500
      send('sync')
    }
    frameUI()
  } else XaoStage.draw(null, null, 0, reduced.matches)
  requestAnimationFrame(animate)
}
$('#quality').addEventListener('change', () => {
  document.body.classList.toggle('low-gfx', $('#quality').value === 'low')
  if (v) frameUI()
})
if (location.protocol === 'file:') $('#join').hidden = true
Live.ready()
room = JSON.parse(sessionStorage.getItem('vt.room') || 'null')
if (room) {
  watch()
  send('sync')
}
animate()

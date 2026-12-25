const { randomBytes } = require('node:crypto')
const X = require('../games/xao/rules.js')
const P = require('../games/typhu/game.js')
const PR = require('../games/typhu/rules.js')
const modes = ['ember','guess','xao','typhu']
const E = require('../games/ember/rules.js')
const R = require('../games/guess/rules.js')
const lobby = require('./lobby.cjs')
const decks = ['night', 'trail', 'studio'].map(id => require('./decks/' + id + '.json'))
const rooms = new Map()
const check = (ok, why) => {
  if (!ok) throw Error(why)
}
function applyMove(room, i, action, now = Date.now()) {
  if (now < room.unlockAt) return false
  const { phase, rev } = room.game
  if (!E.act(room.game, i, action)) return false
  if (room.game.rev === rev) return true
  room.budget = E.nextBudget(
    room.game,
    phase,
    room.deadline - now,
    room.budget,
  )
  room.unlockAt = now + E.lockMs(room.game)
  room.deadline = room.unlockAt + E.phaseMs(room.game.phase, room.budget)
  return true
}
function checkClock(room, now = Date.now()) {
  const g = room.game
  if (!g || g.phase === 'end' || now < room.unlockAt) return
  E.settleDeparted(g)
  if (g.phase === 'end') return
  const i = E.actor(g)
  if (now >= room.deadline) {
    applyMove(room, i, E.timeoutAction(g), now)
    if (g.phase === 'trade' && now >= room.deadline)
      applyMove(room, E.actor(g), E.timeoutAction(g), now)
  }
  else if (now - room.seen[i] >= 60000) applyMove(room, i, E.bot(g), now)
}
function processRequest(
  { op, code, key, name, action, rev, match, character, pace, deck, rounds, variant, target, confirmEnd, locked, ready, actionId, entryId, seat },
  page,
) {
  check(typeof name === 'string' || name == null, 'Tên không hợp lệ.')
  check(modes.includes(page), 'Game không hợp lệ.')
  check(['create','join','sync','beat','emote','leave','switch','lobby','kick','lock','deck','chair','character','pace','rounds','variant','start','act'].includes(op), 'Thao tác không hợp lệ.')
  if ((op === 'create' || op === 'join') && !api.storageReady)
    throw Object.assign(Error('Đang khôi phục lưu trữ. Hãy thử lại sau.'), {status:503})
  if ((op === 'create' || op === 'join') && entryId != null) {
    check(typeof entryId === 'string' && /^[a-f0-9]{48}$/.test(entryId), 'Mã yêu cầu không hợp lệ.')
    const token = op + ':' + entryId
    const retry = (id, r) => {
      const seat = r?.entries?.indexOf(token) ?? -1
      if (seat < 0 || !r.keys[seat]) return
      return processRequest({ op:'sync', code:id, key:r.keys[seat], ready, match }, page)
    }
    if (op === 'create') {
      for (const [id, r] of rooms) {
        const result = retry(id, r)
        if (result) return result
      }
    } else {
      const result = retry(code, rooms.get(code))
      if (result) return result
    }
  }
  if (op === 'create') {
    check(rooms.size < 2000, 'Máy chủ đã đầy.')
    check(page !== 'ember' || pace === undefined || Object.hasOwn(E.speeds, pace), 'Tốc độ không hợp lệ.')
    check(page !== 'typhu' || rounds === undefined || PR.validRounds(rounds), 'Số vòng không hợp lệ.')
    check(page !== 'typhu' || variant === undefined || PR.validVariant(variant, true), 'Luật chơi không hợp lệ.')
    const d = decks.find(d => d.id === (page === 'guess' ? deck : 'night'))
    check(d, 'Chọn một bộ đề.')
    do code = randomBytes(3).toString('hex').toUpperCase()
    while (rooms.has(code))
    rooms.set(code, {
      mode: page,
      d,
      keys: [],
      ready: [],
      lastAction: [],
      locked: false,
      roster: 0,
      seen: [],
      names: [],
      cast: [],
      pace: 'normal',
      rounds: page === 'typhu' && PR.validRounds(rounds) ? rounds : PR.defaultRounds,
      variant: page === 'typhu' && PR.validVariant(variant, true) ? variant : PR.defaultVariant,
      match: 0,
      time: Date.now(),
    })
  }
  const now = Date.now()
  const room = lobby.getRoom(rooms, code, now)
  if (op === 'create' || op === 'join') {
    check(!room.locked, 'Phòng đang khóa.')
    check(!room.game && room.keys.length < 4, 'Phòng đã đầy hoặc đã bắt đầu.')
    key = randomBytes(24).toString('hex')
    room.roster++
    room.entries ??= Array(room.keys.length).fill(null)
    room.entries.push(entryId ? op + ':' + entryId : null)
    room.keys.push(key)
    room.ready.push(false)
    room.lastAction.push(null)
    room.cast.push(
      [1, 2, 3, 4].includes(character)
        ? character
        : [4, 1, 2, 3].find((id) => !room.cast.includes(id)),
    )
    room.names.push(
      String(name || '')
        .trim()
        .slice(0, 16) || 'Khách ' + room.keys.length,
    )
  }
  let i = room.keys.indexOf(key)
  check(typeof key === 'string' && i >= 0, 'Phiên không hợp lệ.')
  const city = room.mode === 'typhu'
  const xao = room.mode === 'xao'
  if (op === 'leave') {
    check(page === room.mode && match === room.match, 'Phòng đã đổi game hoặc ván.')
    if (i === 0 && room.game?.phase === 'end') {
      returnToLobby(room)
      i = room.keys.indexOf(key)
    }
    if (room.game) {
      // Preserve the ring until the end, even if the user explicitly exits.
      if (room.mode === 'ember') E.leave(room.game, i, now < (room.unlockAt || 0))
      if (city) P.forfeit(room.game,i,now)
      if (xao) X.forfeit(room.game,i,now)
      room.seen[i] = 0
      room.roster++
      room.keys[i] = null
      return { left: true }
    }
    return lobby.leave(rooms, code, i)
  }
  if (city && room.game) P.tick(room.game,now)
  const guess = room.mode === 'guess'
  if (guess && room.game) R.tick(room.game, room.d, room.seen, now)
  if (xao && room.game) X.tick(room.game,now,room.seen)
  room.time = room.seen[i] = now
  if (guess && room.game) R.tick(room.game, room.d, room.seen, now)
  if (xao && room.game) X.tick(room.game,now,room.seen)
  if (room.mode === 'ember') checkClock(room, now)
  if (op === 'emote') {
    const emotes = xao ? ['taunt', 'scared', 'hehe'] : city ? ['haha', 'salty', 'mercy', 'gg'] : null
    const live = xao ? room.game?.life[i] > 0 : !room.game?.out[i]
    check(emotes && room.game && match === room.match && room.game.phase !== 'end' && live, 'Không thể thả biểu cảm lúc này.')
    check(emotes.includes(action), 'Biểu cảm không hợp lệ.')
    room.emoteAt ??= []
    if (now - (room.emoteAt[i] || 0) < 2800) return { ok: false }
    room.emoteAt[i] = now
    api.emote?.(code, { i, kind: action })
    return { ok: true }
  }
  if (op === 'beat') return { beat: true, mode: room.mode }
  const redirect = () => ({ key, code, mode: room.mode, match: room.match })
  if (page !== room.mode) {
    check(['sync', 'join'].includes(op), 'Phòng đã đổi game.')
    return redirect()
  }
  if (ready === false && op === 'sync' && !room.game) room.ready[i] = false
  if (ready === true && match === room.match && (!guess || !deck || deck === room.d.id))
    room.ready[i] = true
  const hostSeat = () => city || room.game?.phase === 'end' ? room.keys.findIndex(Boolean) : 0
  if (['lock', 'kick', 'lobby'].includes(op)) {
    check(i === (op === 'lobby' ? room.keys.findIndex(Boolean) : 0) && match === room.match, 'Chỉ chủ phòng được thực hiện.')
    if (op === 'lobby') {
      check(room.game?.phase === 'end', 'Ván chưa kết thúc.')
      returnToLobby(room)
      i = room.keys.indexOf(key)
    } else {
      check(!room.game, 'Ván đã bắt đầu.')
      if (op === 'lock') {
        check(typeof locked === 'boolean', 'Thiếu trạng thái khóa phòng.')
        room.locked = locked
      } else {
        check(Number.isInteger(seat) && seat > 0 && seat < room.keys.length &&
          rev === room.roster, 'Danh sách ghế đã thay đổi.')
        lobby.removeSeat(room, seat)
      }
    }
  }
  if (op === 'switch') {
    check(i === hostSeat() && match === room.match, 'Chỉ chủ phòng được đổi game.')
    check(modes.includes(target) && target !== room.mode, 'Game không hợp lệ.')
    check(!room.game || room.game.phase === 'end' || confirmEnd === true,
      'Cần xác nhận kết thúc ván hiện tại.')
    room.mode = target
    returnToLobby(room)
    return redirect()
  }
  if (op === 'deck') {
    const d = decks.find(d => d.id === deck)
    check(guess && i === 0 && !room.game && match === room.match && d,
      'Chỉ chủ phòng được chọn bộ đề ở sảnh.')
    if (room.d !== d) room.ready.fill(false)
    room.d = d
  }
  if (op === 'chair') {
    check(xao && !room.game && match === room.match, 'Chỉ chọn ghế ở sảnh XẠO!')
    lobby.chooseChair(room,i,seat,rev)
  }
  if (op === 'character') {
    check(
      !room.game && [1, 2, 3, 4].includes(character),
      'Không thể đổi nhân vật.',
    )
    room.cast[i] = character
  }
  if (op === 'pace' || (op === 'create' && pace !== undefined)) {
    check(
      room.mode === 'ember' && !room.game && i === 0 && Object.hasOwn(E.speeds, pace),
      'Chỉ chủ phòng được chỉnh tốc độ ở sảnh.',
    )
    room.pace = pace
  }
  if (op === 'rounds') {
    check(
      city && i === 0 && !room.game && match === room.match && PR.validRounds(rounds),
      'Chỉ chủ phòng được chỉnh số vòng ở sảnh.',
    )
    room.rounds = rounds
  }
  if (op === 'variant') {
    check(
      city && i === 0 && !room.game && match === room.match && PR.validVariant(variant, true),
      'Chỉ chủ phòng được chỉnh luật chơi ở sảnh.',
    )
    room.variant = variant
  }
  if (op === 'start') {
    check(
      i === 0 &&
        room.names.length >= 2 &&
        match === room.match &&
        Date.now() >= (room.unlockAt || 0) &&
        (!room.game || room.game.phase === 'end'),
      'Chưa thể bắt đầu.',
    )
    lobby.prepareStart(room, now)
    check(room.ready.every(Boolean), 'Chờ tất cả người chơi tải xong.')
    room.match++
    if (city) {
      room.emoteAt = []
      room.game = {...P.start(room.names.length,now,undefined,undefined,room.rounds ?? PR.defaultRounds,room.variant ?? PR.defaultVariant),online:true}
    }
    else if (xao) {
      const chairs = lobby.chairs(room)
      const order = chairs.map((_,j)=>j).sort((a,b)=>chairs[a]-chairs[b])
      room.game = X.start(room.names.length,now,X.random,order)
      room.seatOffer = null
      room.emoteAt = []
    }
    else if (guess) room.game = R.start(room.names, room.cast, room.d)
    else {
      room.game = E.start(room.names)
      room.game.pace = room.pace
      room.game.cast = room.cast.slice()
      room.unlockAt = 0
      room.budget = E.playMs
      room.deadline = now + room.budget
    }
  }
  if (op === 'act' && !(actionId && room.match === match && room.lastAction[i] === actionId)) {
    check(actionId == null || (typeof actionId === 'string' && actionId.length <= 64), 'Mã thao tác không hợp lệ.')
    check(
      room.game &&
        room.match === match &&
        Date.now() >= (room.unlockAt || 0) &&
        room.game.rev === rev &&
        (city ? P.act(room.game,i,action,now) : xao ? X.act(room.game,i,action,now) : guess
          ? R.act(room.game, i, action, room.d, now)
          : applyMove(room, i, action)),
      'Lượt đã thay đổi.',
    )
    room.lastAction[i] = actionId || null
    // Sealed submissions share one revision. Persist them without broadcasting who has voted.
    if ((city || room.mode === 'ember') && room.game.rev === rev && store) {
      try { store.save.run(code, snapshot(room, now)) } catch (err) { storageFailure(err) }
    }
  }
  return {
    key,
    code,
    i,
    host: hostSeat(),
    mode: room.mode,
    deck: room.d.id,
    ready: room.ready,
    connected: room.seen.map(t => now - t <= 3500),
    roster: room.roster,
    ...(xao && !room.game ? {chairs:lobby.chairs(room).slice(),seatOffer:room.seatOffer || null} : {}),
    locked: room.locked,
    names: room.names,
    cast: room.cast,
    pace: room.pace,
    rounds: room.rounds ?? PR.defaultRounds,
    variant: room.variant ?? PR.defaultVariant,
    match: room.match,
    clockMs: Math.max(0, (room.deadline || 0) - Date.now()),
    remaining: Math.max(0, (room.unlockAt || 0) - Date.now()),
    state: room.game && (city ? P.view(room.game,i,now) : xao ? X.view(room.game,i,now) : guess ? R.status(room.game, i, now) : E.view(room.game, i)),
  }
}

function returnToLobby(r) {
  r.seatOffer = null
  r.emoteAt = []
  r.match++
  r.game = null
  r.ready.fill(false)
  r.lastAction.fill(null)
  r.unlockAt = r.deadline = r.budget = 0
  for (let i = r.keys.length - 1; i >= 0; i--)
    if (!r.keys[i]) lobby.removeSeat(r, i)
}

const versions = new Map()
const active = new Set()
const presence = new Map()
const connectedMask = (r, now) => r.seen.reduce((mask, t, i) =>
  now - t <= 3500 ? mask | (1 << i) : mask, 0)
let store
api.storageReady = true
api.storageErrors = 0
const pendingDeletes = new Set()
function storageFailure(err) {
  api.storageReady = false
  api.storageErrors++
  console.error('sqlite', err.code || 'write failed')
}
function snapshot(r, now) {
  return JSON.stringify({ ...r, d: r.d.id, savedAt: now })
}
function checkpoint() {
  if (!store) return
  try {
    store.db.exec('BEGIN IMMEDIATE')
    for (const code of pendingDeletes) store.remove.run(code)
    const now = Date.now()
    for (const [code, r] of rooms) store.save.run(code, snapshot(r, now))
    store.db.exec('COMMIT')
    pendingDeletes.clear()
    api.storageReady = true
  } catch (err) {
    if (store.db.isTransaction) {
      try { store.db.exec('ROLLBACK') } catch (rollback) { storageFailure(rollback) }
    }
    storageFailure(err)
  }
}
function publish(code) {
  const r = rooms.get(code)
  if (!r) {
    active.delete(code)
    presence.delete(code)
    if (versions.delete(code)) {
      try { store?.remove.run(code) } catch (err) {
        pendingDeletes.add(code)
        storageFailure(err)
      }
      api.changed?.(code)
    }
    return
  }
  if (r.game && r.game.phase !== 'end') active.add(code)
  else active.delete(code)
  const now = Date.now()
  const mask = connectedMask(r, now)
  presence.set(code, mask)
  const version = JSON.stringify([r.match, r.roster, r.game?.rev, r.cast, r.pace, r.rounds, r.variant,
    r.d.id, r.ready, r.locked, mask])
  const changed = versions.get(code) !== version
  if (changed) {
    try { store?.save.run(code, snapshot(r, now)) } catch (err) { storageFailure(err) }
    versions.set(code, version)
    api.changed?.(code)
  }
}

function api(body, page) {
  let result
  try {
    result = processRequest(body, page)
    return result
  } finally {
    publish(result?.code || body?.code)
  }
}
api.open = (file) => {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, body TEXT)')
  store = {
    db,
    save: db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?)'),
    remove: db.prepare('DELETE FROM rooms WHERE code=?'),
  }
  for (const {code, body} of db.prepare('SELECT * FROM rooms').all()) {
    const r = JSON.parse(body)
    const now = Date.now()
    if (now - r.time > 3600000) {
      store.remove.run(code)
      continue
    }
    r.d = decks.find(d => d.id === r.d)
    const gap = Math.max(0, now - (r.savedAt ?? r.time))
    for (const field of ['deadline', 'unlockAt']) if (r[field]) r[field] += gap
    if (r.mode === 'ember' && r.game) {
      for (const p of r.game.players) {
        if (p.held) {
          p.hand.push('coal')
          p.fuse = 0
        }
        delete p.held
      }
      if (r.game.move) delete r.game.move.returned
      if (r.game.previousCard?.face === 'hold') r.game.previousCard = null
      if (r.game.turnCard && r.game.turnCard.face !== 'hold') r.game.previousCard = r.game.turnCard
      delete r.game.turnCard
    }
    if (r.mode === 'typhu' && !PR.validVariant(r.variant, true)) r.variant = PR.defaultVariant
    if (r.mode === 'typhu' && r.game?.until) {
      r.game.until += gap
      if (r.game.last?.at) r.game.last.at += gap
    }
    if (r.mode === 'xao' && r.game) {
      for (const k of ['deadline','unlock','paused','resume']) if (r.game[k]) r.game[k]+=gap
      r.game.away = r.game.away.map(t=>t===null ? null : t+gap)
    }
    if (r.mode === 'guess' && r.game?.end && !r.game.paused) r.game.end += gap
    r.seen = r.seen.map(t => t ? t + gap : 0)
    r.time += gap
    if (!r.game) r.ready.fill(false)
    rooms.set(code, r)
    publish(code)
  }
}
api.close = () => {
  checkpoint()
  store?.db.close()
  store = null
}
api.count = () => rooms.size
setInterval(() => {
  const now = Date.now()
  for (const code of active) {
    const r = rooms.get(code)
    if (now - r.time > 60000) continue
    const rev = r.game.rev
    if (r.mode === 'ember') checkClock(r, now)
    else if (r.mode === 'typhu') P.tick(r.game, now)
    else if (r.mode === 'xao') X.tick(r.game, now, r.seen)
    else R.tick(r.game, r.d, r.seen, now)
    if (r.game.rev !== rev) publish(code)
  }
}, 100).unref()

// Presence and seat expiry do not need the match clock's 100 ms cadence.
setInterval(() => {
  const now = Date.now()
  for (const [code, r] of rooms) {
    const { match, roster } = r
    if (now - r.time > 3600000) rooms.delete(code)
    else {
      if (r.game?.phase === 'end' && now - (r.seen[r.keys.findIndex(Boolean)] || 0) >= 60000) returnToLobby(r)
      if (!r.game) {
        lobby.prune(r, now)
        if (!r.keys.length) rooms.delete(code)
      }
    }
    if (!rooms.has(code) || match !== r.match || roster !== r.roster ||
        connectedMask(r, now) !== presence.get(code)) publish(code)
  }
}, 1000).unref()
setInterval(checkpoint, 10000).unref()
module.exports = api

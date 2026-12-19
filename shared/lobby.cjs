// Seat indices may change in the lobby, never during a match.
function removeSeat(room, i) {
  room.roster++
  room.entries?.splice(i, 1)
  for (const field of ['keys', 'names', 'cast', 'seen', 'ready', 'lastAction']) room[field].splice(i, 1)
}

function prune(room, now) {
  for (let i = room.seen.length - 1; i >= 0; i--)
    if (now - room.seen[i] >= 60000) removeSeat(room, i)
}

function getRoom(rooms, code, now) {
  const room = rooms.get(code)
  if (!room) throw Error('Không tìm thấy phòng.')
  if (!room.game && room.keys.length) {
    prune(room, now)
    if (!room.keys.length) {
      rooms.delete(code)
      throw Error('Phòng đã hết hạn.')
    }
  }
  return room
}

function leave(rooms, code, i) {
  const room = rooms.get(code)
  removeSeat(room, i)
  if (!room.keys.length) rooms.delete(code)
  return { left: true }
}

function prepareStart(room, now) {
  // Keep a disconnected player's reservation, but don't start without them.
  const present = room.seen.filter((t) => now - t < 60000)
  if (present.length < 2 || present.some((t) => now - t > 3500))
    throw Error('Cần ít nhất 2 người và tất cả ghế đang giữ phải kết nối.')
  prune(room, now)
}

module.exports = { prune, removeSeat, getRoom, leave, prepareStart }

const { createServer } = require('node:http')
const { readFile } = require('node:fs/promises')
const { randomBytes } = require('node:crypto')
const path = require('node:path')
const E = require('./rules.js')
const rooms = new Map()
const files = [
  'index.html',
  'rules.js',
  'game.js',
  'game.css',
  'art.js',
  '0.svg',
  '1.svg',
  '2.svg',
  '3.svg',
]
const mime = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
}
const check = (ok, why) => {
  if (!ok) throw Error(why)
}
function api({ op, code, key, name, action, rev, match }) {
  if (op === 'create') {
    do code = randomBytes(3).toString('hex').toUpperCase()
    while (rooms.has(code))
    rooms.set(code, {
      keys: [],
      seen: [],
      names: [],
      match: 0,
      time: Date.now(),
    })
  }
  const room = rooms.get(code)
  check(room, 'Không tìm thấy phòng.')
  if (op === 'create' || op === 'join') {
    check(!room.game && room.keys.length < 4, 'Phòng đã đầy hoặc đã bắt đầu.')
    key = randomBytes(24).toString('hex')
    room.keys.push(key)
    room.names.push(
      String(name || '')
        .trim()
        .slice(0, 16) || 'Khách ' + room.keys.length,
    )
  }
  const i = room.keys.indexOf(key)
  check(i >= 0, 'Phiên không hợp lệ.')
  room.time = room.seen[i] = Date.now()
  if (op === 'start') {
    check(
      i === 0 &&
        room.names.length >= 2 &&
        match === room.match &&
        (!room.game || room.game.phase === 'end'),
      'Chưa thể bắt đầu.',
    )
    room.game = E.start(room.names)
    room.match++
  }
  if (op === 'act') {
    check(
      room.game &&
        room.match === match &&
        room.game.rev === rev &&
        E.act(room.game, i, action),
      'Lượt đã thay đổi.',
    )
  }
  return {
    key,
    code,
    i,
    names: room.names,
    match: room.match,
    state: room.game && E.view(room.game, i),
  }
}
setInterval(() => {
  for (const [id, r] of rooms)
    if (Date.now() - r.time > 3600000) rooms.delete(id)
}, 60000).unref()
// Keep disconnected seats recoverable while the other players finish the game.
setInterval(() => {
  for (const room of rooms.values()) {
    const g = room.game
    if (!g || g.phase === 'end' || Date.now() - room.time > 60000) continue
    const i = E.actor(g)
    if (Date.now() - room.seen[i] >= 60000) E.act(g, i, E.bot(g))
  }
}, 1200).unref()
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const url = req.url.split('?')[0]
    if (req.method === 'POST' && url === '/api') {
      check(req.headers['content-type'] === 'application/json', 'Yêu cầu JSON')
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        check(body.length <= 2048, 'Quá dài')
      }
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(api(JSON.parse(body))))
      return
    }
    const file = url === '/' ? 'index.html' : url.slice(1)
    if (!files.includes(file) && file !== 'docs/art/study-ember.jpg') {
      res.writeHead(404)
      res.end()
      return
    }
    const data = await readFile(
      path.join(__dirname, file.endsWith('.jpg') ? '../..' : '.', file),
    )
    res.setHeader('Content-Type', mime[file.split('.').pop()])
    res.end(data)
  } catch (e) {
    res.writeHead(400)
    res.end(JSON.stringify({ error: e.message }))
  }
}).listen(
  Number(process.env.PORT || 4173),
  process.env.HOST || '127.0.0.1',
  function () {
    console.log(
      'Bom Nổ · http://' + this.address().address + ':' + this.address().port,
    )
  },
)

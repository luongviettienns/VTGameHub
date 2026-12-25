const { createServer } = require('node:http')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const api = require('../../shared/rooms.cjs')
const files = [
  'index.html',
  ...[1,2,3,4].map(i => 'cast-' + i + '.webp'),
  'rules.js',
  'game.js',
  'game.css',
  'art.js',
  'three-bundle.min.js',
  'assets3d.js',
  'cinema.js',
  'stage3d.js',
  'fx.js',
  '0.svg',
  'scene-4p.webp',
  'scene-low.webp',
]
const mime = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}
const hudFiles = [
  ...['plate', 'lit', 'danger', 'brass', 'dial', 'faces', 'gauge', 'on', 'off', 'stock']
    .map(name => 'games/ember/hud/' + name + '.webp'),
  'games/ember/hud/back.svg',
  'games/ember/hud/icons.svg',
  'games/ember/hud/needle.svg',
  ...['felt', 'rail', 'paper', 'jade', 'ruby', 'ivory', 'samples', 'night', 'trail', 'studio']
    .map(name => 'games/guess/hud/' + name + '.webp'),
  'games/guess/hud/kit.svg',
  'games/guess/hud/eliminated.svg',
]
const cityFiles = ['index.html','board.js','rules.js','city.js','sprites.js','stickers.webp','companion.js','world3d.js','hud.js','map.js','cover.webp','game.js','hoa.js','table.js','extras.webp','cinema.js','porcelain.js','lore.js','effects.js']
  .map(f => 'games/typhu/' + f)
const check = (ok, why) => {
  if (!ok) throw Error(why)
}
const { WebSocketServer } = require('ws')
const { createHash } = require('node:crypto')
const zlib = require('node:zlib')
const { promisify } = require('node:util')
const gzip = promisify(zlib.gzip)
const brotli = promisify(zlib.brotliCompress)
const { mkdirSync, statSync } = require('node:fs')
const railway = !!process.env.RAILWAY_ENVIRONMENT_ID
const prod = process.env.NODE_ENV === 'production' || railway
const domain = process.env.RAILWAY_PUBLIC_DOMAIN
const origin = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL || (domain ? 'https://' + domain : '')
if (origin && (new URL(origin).origin !== origin || !origin.startsWith('https://')))
  throw Error('PUBLIC_ORIGIN phải là https://tên-miền, không thêm dấu / ở cuối.')
const volume = process.env.RAILWAY_VOLUME_MOUNT_PATH
const db = process.env.ROOM_DB || (volume ? path.join(volume, 'rooms.sqlite') :
  process.env.PORT === '0' ? ':memory:' : path.resolve(__dirname, '../../data/rooms.sqlite'))
if (process.env.NODE_ENV === 'production' || railway) {
  for (const file of [...hudFiles, ...cityFiles, ...files.map(f => 'games/ember/' + f), 'docs/art/study-board.webp']) {
    const asset = statSync(path.resolve(__dirname, '../..', file))
    check(asset.isFile() && asset.size > 0, 'Missing asset: ' + file)
  }
}
if (railway && !volume) console.warn('No volume attached. Rooms may be lost on redeployment.')
mkdirSync(path.dirname(db), { recursive: true })
api.open(db)
const cache = new Map()
const rates = new Map()
const sockets = new WebSocketServer({ noServer: true, maxPayload: 4096 })
let draining = false
let errors = 0, rejected = 0, connectionErrors = 0
function recordError(e) {
  if (e.code || e.status >= 500) errors++
  else rejected++
}
function allowedOrigin(req) {
  return req.headers.origin === (origin || 'http://' + req.headers.host)
}
function limit(req, op) {
  const ip = (!railway && origin && req.headers['x-real-ip']) || req.socket.remoteAddress
  const auth = op === 'join' || op === 'create'
  const id = ip + (auth ? 'entry' : 'play')
  const now = Date.now()
  let rate = rates.get(id)
  if (!rate || rate.until <= now) {
    rate = { until: now + 10000, count: 0 }
    rates.set(id, rate)
  }
  if (++rate.count > (auth ? 30 : 2500)) {
    throw Object.assign(Error('Quá nhiều yêu cầu. Hãy thử lại sau.'), {status:429})
  }
  if (draining && auth) throw Error('Đang bảo trì. Vui lòng thử lại sau.')
}
setInterval(() => {
  for (const [key, rate] of rates) if (Date.now() > rate.until) rates.delete(key)
}, 30000).unref()
api.changed = code => {
  for (const ws of sockets.clients)
    if (ws.session?.code === code && ws.readyState === 1) ws.send('changed')
}
api.emote = (code, emote) => {
  const packet = JSON.stringify({ emote })
  for (const ws of sockets.clients)
    if (ws.session?.code === code && ws.readyState === 1) ws.send(packet)
}
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const url = req.url.split('?')[0]
    if (url === '/healthz') {
      res.writeHead(draining || !api.storageReady ? 503 : 200, {'Content-Type':'application/json'})
      res.end(JSON.stringify({rooms:api.count(), connections:sockets.clients.size, errors:errors + api.storageErrors, rejected, connectionErrors, storageReady:api.storageReady, temporary:db === ':memory:' || (railway && !volume), draining, uptime:Math.round(process.uptime()), cpu:process.cpuUsage(), rss:process.memoryUsage().rss}))
      return
    }
    if (req.method === 'POST' && ['/api', '/guess-api', '/xao-api', '/typhu-api'].includes(url)) {
      check(!req.headers.origin || allowedOrigin(req), 'Nguồn yêu cầu không hợp lệ.')
      check(req.headers['content-type'] === 'application/json', 'Yêu cầu JSON')
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        check(body.length <= 2048, 'Quá dài')
      }
      res.setHeader('Content-Type', 'application/json')
      const data = JSON.parse(body)
      limit(req, data.op)
      res.end(JSON.stringify(api(data, url === '/api' ? 'ember' : url === '/typhu-api' ? 'typhu' : url === '/xao-api' ? 'xao' : 'guess')))
      return
    }
    const routes = {
      '/': 'index.html',
      '/index.html': 'index.html',
      '/status': 'status.html',
      '/games/xao/': 'games/xao/index.html',
      '/games/typhu/': 'games/typhu/index.html',
      '/games/ember/': 'games/ember/index.html',
      '/games/guess/': 'games/guess/index.html',
      '/favicon.ico': 'games/ember/0.svg',
    }
    const file = Object.hasOwn(routes, url) ? routes[url] : url.slice(1)
    const allowed = [
      'index.html',
      'status.html',
      'profile.js',
      ...['index.html','game.js','game.css','rules.js','stage.js','salon.js','hud.js'].map(f => 'games/xao/'+f),
      'shared/online.js',
      'shared/room.css',
      'hub.css',
      ...cityFiles,
      ...hudFiles,
      'docs/art/study-board.webp',
      'tools/decks/portrait.js',
      'games/guess/index.html',
      'games/guess/game.css',
      'games/guess/game.js',
      'games/guess/rules.js',
      'shared/decks/catalog.js',
      ...files.map((name) => 'games/ember/' + name),
    ]
    if (!allowed.includes(file)) {
      res.writeHead(404)
      res.end()
      return
    }
    let entry = cache.get(file)
    if (!entry) {
      entry = (async () => {
        const raw = await readFile(path.join(__dirname, '../..', file))
        const ext = file.split('.').pop()
        const tag = 'W/"' + createHash('sha256').update(raw).digest('hex') + '"'
        const canZip = ['js','svg','css','html'].includes(ext)
        const zipped = canZip ? await gzip(raw, {level: 9}) : null
        const br = canZip && raw.length > 100000
          ? await brotli(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } })
          : null
        return {raw, gzip:zipped, br, tag, type: mime[ext]}
      })()
      cache.set(file, entry)
      entry.then(() => { if (!prod) cache.delete(file) }, () => cache.delete(file))
    }
    const asset = await entry
    res.setHeader('Content-Type', asset.type)
    res.setHeader('Cache-Control', 'public, no-cache')
    res.setHeader('ETag', asset.tag)
    res.setHeader('Vary', 'Accept-Encoding')
    if (req.headers['if-none-match'] === asset.tag) {
      res.writeHead(304)
      return res.end()
    }
    const accept = req.headers['accept-encoding'] || ''
    const useBr = asset.br && /\bbr\b/.test(accept)
    const useGz = !useBr && asset.gzip && /\bgzip\b/.test(accept)
    if (useBr) res.setHeader('Content-Encoding', 'br')
    else if (useGz) res.setHeader('Content-Encoding', 'gzip')
    res.end(useBr ? asset.br : useGz ? asset.gzip : asset.raw)
  } catch (e) {
    recordError(e)
    if (e.code) console.error('http', e.code)
    res.writeHead(e.status || (e.code ? 500 : 400), {'Content-Type':'application/json'})
    res.end(JSON.stringify({ error: e.code ? 'Lỗi máy chủ.' : e.message }))
  }
})
server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/live' || !allowedOrigin(req) || draining || sockets.clients.size >= 2000) return socket.destroy()
  try { limit(req, 'connect') } catch { return socket.destroy() }
  sockets.handleUpgrade(req, socket, head, ws => {
    ws.on('error', () => { connectionErrors++; ws.terminate() })
    ws.last = Date.now()
    let count = 0
    ws.on('message', raw => {
      if (++count > 100 || ws.bufferedAmount > 65536) return ws.terminate()
      ws.last = Date.now()
      let id
      try {
        const packet = JSON.parse(raw)
        id = packet.id
        const {page, body} = packet
        check(['ember','guess','xao','typhu'].includes(page) && !['create','join'].includes(body.op), 'Yêu cầu không hợp lệ.')
        limit(req, body.op)
        const result = api(body, page)
        ws.session = {code:body.code}
        ws.send(JSON.stringify({id,result}))
      } catch (e) {
        recordError(e)
        if (e.code) console.error('ws', e.code)
        ws.send(JSON.stringify({id,result:{error:e.code ? 'Lỗi máy chủ.' : e.message}}))
      }
    })
    const timer = setInterval(() => {
      count = 0
      if (Date.now() - ws.last > 15000) ws.terminate()
    }, 10000)
    ws.on('close', () => clearInterval(timer))
  })
})
function shutdown() {
  if (draining) return
  draining = true
  server.close(() => { api.close(); process.exit(0) })
  for (const ws of sockets.clients) ws.close(1012, 'restart')
  setTimeout(() => { api.close(); process.exit(0) }, 5000).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
server.listen(
  Number(process.env.PORT || 4173),
  process.env.HOST || (railway ? '0.0.0.0' : '127.0.0.1'),
  function () {
    console.log(
      'VTGameHub · http://' +
        this.address().address +
        ':' +
        this.address().port,
    )
  },
)

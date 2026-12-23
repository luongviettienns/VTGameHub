const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const path = require('node:path')
const WebSocket = require('ws')
const api = require('./rooms.cjs')

function table() {
  const host = api({op:'create',deck:'night',name:'A'},'guess')
  const {code} = host
  const guest = api({op:'join',code,name:'B'},'guess')
  const call = (player,op,args={}) => api({op,code,key:player.key,match:0,ready:true,...args},'guess')
  return {host,guest,call}
}

test('Switching portraits invalidates readiness, including late acknowledgements', () => {
  const {host,guest,call} = table()
  call(guest,'sync',{deck:'night'})
  assert.deepEqual(call(host,'deck',{deck:'trail'}).ready, [false,false])
  call(guest,'sync',{deck:'night'})
  assert.throws(() => call(host,'start',{deck:'trail'}), /tải xong/)
  call(guest,'sync',{deck:'trail'})
  assert.ok(call(host,'start',{deck:'trail'}).state)
})

test('Lock, guest restrictions, kick and a fresh roster', () => {
  const {host,guest,call} = table()
  assert.throws(() => call(guest,'lock',{locked:true}))
  assert.throws(() => call(host,'lock'))
  for (const locked of [true,true,false,false,true])
    assert.equal(call(host,'lock',{locked}).locked, locked)
  assert.throws(() => api({op:'join',code:host.code},'ember'))
  const room = call(host,'sync')
  assert.throws(() => call(host,'kick',{seat:1,rev:room.roster-1}))
  assert.equal(call(host,'kick',{seat:1,rev:room.roster}).names.length,1)
  assert.throws(() => call(guest,'sync'))
})

test('A duplicate action is harmless and the host can exit the result screen', () => {
  const {host,guest,call} = table()
  call(guest,'sync')
  const start = call(host,'start')
  const first = start.state.turn ? guest : host
  const second = first === host ? guest : host
  for (const [rev,actor,target] of [[0,first,second],[1,second,first]]) {
    const v = call(target,'sync').state
    const action = {kind:'guess',value:v.seats[v.me].secret}
    const body = {action,rev,match:1,actionId:'guess-'+rev}
    const result = call(actor,'act',body)
    assert.equal(result.state.rev,rev+1)
    assert.equal(call(actor,'act',body).state.rev,rev+1)
  }
  assert.equal(call(host,'sync').state.phase,'end')
  call(host,'leave',{match:1})
  const remaining = call(guest,'sync')
  assert.equal(remaining.i,0)
  assert.deepEqual(remaining.names,['B'])
  assert.ok(!remaining.state)
})

test('Railway uses the public HTTPS origin and stores SQLite on its volume', async t => {
  const dir = mkdtempSync(path.join(tmpdir(),'vt-railway-'))
  const proc = spawn(process.execPath,[path.join(__dirname,'../games/ember/server.cjs')],{
    env:{...process.env,ROOM_DB:'',HOST:'127.0.0.1',PORT:'0',PUBLIC_ORIGIN:'',
      RAILWAY_ENVIRONMENT_ID:'test',RAILWAY_PUBLIC_DOMAIN:'game.example',
      RAILWAY_VOLUME_MOUNT_PATH:dir},
    stdio:['ignore','pipe','inherit']
  })
  t.after(async () => {
    if (proc.exitCode === null && !proc.signalCode) {
      const exit = once(proc,'exit')
      proc.kill()
      await exit
    }
    rmSync(dir,{recursive:true,force:true})
  })
  const [line] = await once(proc.stdout,'data')
  const url = line.toString().trim().split(' ').at(-1)
  const health = await (await fetch(url+'/healthz')).json()
  assert.equal(health.temporary,false)
  assert.equal(health.storageReady,true)
  assert.ok(require('node:fs').existsSync(path.join(dir,'rooms.sqlite')))
  assert.equal((await fetch(url+'/status')).status,200)
  assert.equal((await fetch(url+'/rooms.sqlite')).status,404)
  const ws = new WebSocket(url.replace('http','ws')+'/live',{origin:'https://game.example'})
  await once(ws,'open')
  ws.close()
  await once(ws,'close')
})

test('SQLite restores a live private board after restart, HTTP cache and WS origin checks', async t => {
  const dir = mkdtempSync(path.join(tmpdir(),'vt-test-'))
  let proc
  async function boot() {
    proc = spawn(process.execPath,[path.join(__dirname,'../games/ember/server.cjs')],{
      env:{...process.env,ROOM_DB:path.join(dir,'test.sqlite'),HOST:'127.0.0.1',PORT:'0',PUBLIC_ORIGIN:'',NODE_ENV:'production'},
      stdio:['ignore','pipe','inherit']
    })
    const [line] = await once(proc.stdout,'data')
    return line.toString().trim().split(' ').at(-1)
  }
  async function stop() {
    if (proc && proc.exitCode === null && !proc.signalCode) {
      const exit = once(proc,'exit')
      proc.kill()
      await exit
    }
  }
  t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})})
  let url = await boot()
  async function post(body) {
    return (await fetch(url+'/guess-api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json()
  }
  const health = async () => (await fetch(url+'/healthz')).json()
  const baseline = await health()
  await post({op:'join',code:'ABCDEF'})
  const after = await health()
  assert.equal(after.errors,baseline.errors)
  assert.equal(after.rejected,baseline.rejected+1)
  const asset = await fetch(url+'/profile.js')
  assert.equal(asset.headers.get('content-encoding'),'gzip')
  await asset.text()
  assert.equal((await fetch(url+'/profile.js',{headers:{'If-None-Match':asset.headers.get('etag')}})).status,304)
  const wrong = new WebSocket(url.replace('http','ws')+'/live',{origin:'https://invalid.example'})
  await once(wrong,'error')
  const {code,key} = await post({op:'create',deck:'night'})
  const b = await post({op:'join',code})
  await post({op:'sync',code,key:b.key,match:0,ready:true})
  const start = await post({op:'start',code,key,match:0,ready:true})
  const ask = {op:'act',code,key:start.state.turn ? b.key : key,match:1,rev:0,action:{kind:'ask',value:2},actionId:'q'}
  assert.equal((await post(ask)).state.phase,'answer')
  await stop()
  url = await boot()
  const restored = await post({op:'sync',code,key})
  assert.equal(restored.state.seats[0].secret,start.state.seats[0].secret)
  assert.equal(restored.state.seats[1].secret,undefined)
  assert.equal(restored.state.q,2)
  assert.equal((await post(ask)).state.rev,1)
})

test('restart compensates only downtime after the SQLite snapshot', t => {
  const dir = mkdtempSync(path.join(tmpdir(),'vt-clock-'))
  const file = path.join(dir, 'clock.sqlite')
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  api.open(file)
  t.after(() => { api.close(); rmSync(dir,{recursive:true,force:true}) })
  const { host, guest, call } = table()
  call(guest, 'sync')
  const start = call(host, 'start')
  const who = start.state.turn ? guest : host
  call(who, 'act', {match:1, rev:0, action:{kind:'ask',value:2}})
  now += 2000
  api.close()
  now += 9000
  api.open(file)
  assert.equal(call(host, 'sync').state.remaining, 43000)
})

test('retry after lost entry response recovers exactly one room and seat', () => {
  const create = { op:'create', entryId:'a'.repeat(48) }
  const host = api(create,'xao')
  assert.equal(api(create,'xao').key,host.key)
  const join = { op:'join', code:host.code, entryId:'b'.repeat(48) }
  const guest = api(join,'xao')
  const retry = api(join,'xao')
  assert.equal(retry.key,guest.key)
  assert.equal(retry.names.length,2)
  assert.ok(!('entries' in retry))
})

test('checkpoint failure blocks admission until a full save succeeds', t => {
  const { DatabaseSync } = require('node:sqlite')
  const prepare = DatabaseSync.prototype.prepare
  let db
  t.mock.method(DatabaseSync.prototype,'prepare',function(sql){
    db = this
    return prepare.call(this,sql)
  })
  const pathToRooms = require.resolve('./rooms.cjs')
  const original = require.cache[pathToRooms]
  delete require.cache[pathToRooms]
  t.mock.timers.enable({apis:['setInterval']})
  const isolated = require(pathToRooms)
  require.cache[pathToRooms] = original
  isolated.open(':memory:')
  t.after(()=>isolated.close())
  const host = isolated({op:'create'},'xao')
  db.exec('PRAGMA query_only=ON')
  t.mock.timers.tick(10000)
  assert.equal(isolated.storageReady,false)
  assert.throws(()=>isolated({op:'join',code:host.code},'xao'),{status:503})
  db.exec('PRAGMA query_only=OFF')
  t.mock.timers.tick(10000)
  assert.equal(isolated.storageReady,true)
  assert.equal(isolated({op:'join',code:host.code},'xao').i,1)
})

test('slow heartbeat does not block a changed notification', t => {
  t.mock.timers.enable({apis:['setTimeout','setInterval']})
  let socket, beats = 0, updates = 0
  class Socket {
    constructor() { socket = this; this.readyState = 1 }
    send() { beats++ } // Leave the heartbeat pending past the next interval.
  }
  const live = require('node:vm').runInNewContext(
    require('node:fs').readFileSync(path.join(__dirname,'online.js'),'utf8')+';Live', {
      setTimeout, clearTimeout, setInterval, clearInterval, WebSocket:Socket, performance,
      window:{addEventListener(){}}, location:{origin:'http://localhost'},
      document:{body:{append(){}},createElement(){return {}},querySelector(){},addEventListener(){}}
    })
  live.watch('guess',()=>({key:'key',i:0,names:['A','B'],ready:[true,true]}),
    ()=>{ updates++; return true })
  socket.onopen()
  updates = 0
  t.mock.timers.tick(2800)
  socket.onmessage({data:'changed'})
  assert.equal(beats,1)
  assert.equal(updates,1)
})

test('Ember keeps a single private trade deadline for both seats and auto-picks missing offers', t => {
  const E = require('../games/ember/rules.js')
  const start = E.start
  t.mock.method(E, 'start', names => {
    const g = start(names)
    g.turn = 0
    g.players[0].hand = ['trade','coal','look']
    g.players[1].hand = ['skip','ice']
    return g
  })
  t.mock.timers.enable({apis:['Date'], now:Date.now()})
  for (const submitted of [true,false]) {
    const host = api({op:'create'}, 'ember')
    const {code} = host
    const guest = api({op:'join',code}, 'ember')
    const call = (p,op,args={}) => api({op,code,key:p.key,match:1,ready:true,...args},'ember')
    call(guest,'sync',{match:0})
    call(host,'start',{match:0})
    const played = call(host,'act',{rev:0,action:'trade:1'})
    t.mock.timers.tick(played.remaining)
    const allowed = call(guest,'act',{rev:1,action:'allow'})
    assert.equal(allowed.clockMs,10000)
    t.mock.timers.tick(4100)
    if (submitted) {
      const sealed = call(host,'act',{rev:2,action:'offer:0'})
      assert.equal(sealed.state.submitted,true)
      assert.equal(sealed.clockMs,5900)
      assert.deepEqual(call(guest,'sync').state,allowed.state)
      assert.throws(()=>call(host,'act',{rev:2,action:'offer:1'}))
    }
    t.mock.timers.tick(5900)
    const swapped = call(guest,'sync')
    assert.equal(swapped.state.move.kind,'exchange')
    assert.equal(swapped.state.rev,3)
    assert.equal(swapped.remaining,2450)
    if (submitted) assert.equal(swapped.state.received,'coal')
    assert.equal(swapped.state.phase,'play')
  }
})

test('Ember defers departed bomb recall until the room unlock window expires', t => {
  const E = require('../games/ember/rules.js')
  const start = E.start
  t.mock.method(E, 'start', names => {
    const g = start(names)
    g.turn = 0
    g.players[0].hand = ['look', 'skip']
    g.players[1].hand = ['coal', 'wind']
    g.deck = ['skip', 'look', 'coal']
    return g
  })
  t.mock.timers.enable({apis:['Date'], now:Date.now()})
  const host = api({op:'create'}, 'ember')
  const {code} = host
  const guest = api({op:'join', code}, 'ember')
  const call = (p,op,args={}) => api({op,code,key:p.key,match:1,ready:true,...args},'ember')
  call(guest, 'sync', {match:0})
  call(host, 'start', {match:0})
  const played = call(host, 'act', {rev:0, action:'look'})
  assert.equal(played.remaining, 4800)
  assert.equal(played.state.move.kind, 'look')
  assert.equal(call(guest, 'leave').left, true)
  const duringLock = call(host, 'sync')
  assert.equal(duringLock.state.rev, 1)
  assert.equal(duringLock.state.move.kind, 'look')
  assert.equal(duringLock.state.players[1].count, 2)
  t.mock.timers.tick(played.remaining)
  const unlocked = call(host, 'sync')
  assert.equal(unlocked.state.rev, 2)
  assert.equal(unlocked.state.move, null)
  assert.equal(unlocked.state.players[1].count, 1)
  assert.equal(unlocked.state.left, 4)
})

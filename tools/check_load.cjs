// Isolated loopback exercise. Seed 25 rooms before launching the test server.
const { once } = require('node:events')
const { spawn } = require('node:child_process')
const { mkdtempSync, rmSync } = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { setTimeout: wait } = require('node:timers/promises')
const assert = require('node:assert/strict')
const WebSocket = require('ws')
const mixed = process.argv.includes('--mixed')
const modes = ['guess','ember','xao','typhu']
const api = require('../shared/rooms.cjs')

async function run() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'vt-load-'))
  const file = path.join(dir, 'load.sqlite')
  const peers = [], times = []
  const duration = Number(process.env.SOAK_SECONDS || 0)
  assert.ok(Number.isFinite(duration) && duration >= 0)
  let requests = 0
  let proc, changes = 0
  try {
    api.open(file)
    for (let n=0; n<25; n++) {
      const {code,key} = api({op:'create',deck:'night'},'guess')
      peers.push({code,key})
      for (let i=1;i<4;i++) peers.push({code,key:api({op:'join',code},'guess').key})
    }
    api.close()
    proc = spawn(process.execPath,[path.resolve(__dirname,'../games/ember/server.cjs')],{
      env:{...process.env,HOST:'127.0.0.1',PORT:'0',ROOM_DB:file,NODE_ENV:'production',PUBLIC_ORIGIN:''},
      stdio:['ignore','pipe','inherit']
    })
    const origin = (await once(proc.stdout,'data'))[0].toString().trim().split(' ').at(-1)
    if (mixed) {
      await Promise.all(['/', '/games/ember/assets3d.js','/games/ember/three-bundle.min.js',
        '/games/typhu/city.js', '/games/typhu/city.js', '/games/typhu/porcelain.js', '/games/typhu/porcelain.js',
        '/games/xao/', '/games/guess/', '/games/typhu/'].map(async file => {
        const res = await fetch(origin+file)
        assert.ok(res.ok)
        await res.arrayBuffer()
      }))
    }
    async function connect(p) {
      const ws = p.ws = new WebSocket(origin.replace('http','ws')+'/live',{origin})
      await once(ws,'open')
      ws.on('message',buf=>{
        if (buf.toString()==='changed') {changes++; return}
        p.reply(JSON.parse(buf).result)
      })
      p.send = async (op,match,extra={})=>{
        const start = performance.now()
        const result = await new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>reject(Error('timeout')),5000)
          p.reply = r=>{clearTimeout(timeout);resolve(r)}
          ws.send(JSON.stringify({id:1,page:p.mode || 'guess',body:{op,match,code:p.code,key:p.key,ready:true,...extra}}))
        })
        assert.ok(!result.error,result.error)
        times[requests++ % 20000] = performance.now()-start
        return mixed ? result : result.state
      }
    }
    await Promise.all(peers.map(connect))
    if (mixed) {
      const started = Date.now()
      const cpu = process.cpuUsage()
      const hosts = peers.filter((_,i)=>i%4===0)
      let rounds = 0, actions = {guess:0,ember:0,xao:0,typhu:0}
      do {
        await Promise.all(hosts.map(async (host,i)=>{
          const target = modes[(i+rounds+1)%modes.length]
          if (!rounds && target === 'guess') return
          await host.send('switch',host.match ?? 0,{target,confirmEnd:true})
          for (const p of peers.slice(4*i,4*i+4)) { p.mode = target; p.match = (p.match ?? 0)+1 }
        }))
        await Promise.all(peers.map(p=>p.send('sync',p.match ?? 0)))
        await Promise.all(hosts.map(p=>p.send('start',p.match ?? 0)))
        for (const p of peers) { p.match = (p.match ?? 0)+1; p.mode ??= 'guess' }
        for (let j=0;j<9;j++) {
          if (j===3) await Promise.all(peers.filter((_,i)=>i%4===1).map(async p=>{
            p.ws.terminate()
            await connect(p)
          }))
          await Promise.all(peers.map(async p=>{
            const {state:s,i,remaining}=await p.send('sync',p.match)
            if (s.phase==='end') return
            let action
            if (p.mode==='guess' && i===s.actor)
              action={turn:{kind:'ask',value:1},answer:{kind:'reply',value:true},edit:{kind:'fold',value:[]}}[s.phase]
            if (p.mode==='ember' && i===s.actor && !remaining && s.phase==='play') action='draw'
            if (p.mode==='xao' && i===s.turn && !s.lock)
              action={type:'play',card:s.hand[0],claim:Math.floor(s.hand[0]/4)}
            if (p.mode==='typhu') {
              if (s.phase==='hoa') {
                if (s.hoa.stage==='bet' && !s.hoa.submitted) action={op:'bet',side:-1,n:0}
                else if (s.hoa.stage==='raise' && i===s.hoa.actor) action={op:'stop'}
                else if (s.hoa.stage==='peek' && !s.hoa.submitted) action={op:'keep'}
                else if (s.hoa.stage==='result' && i===s.current) action={op:'resume'}
              } else if (i===s.current) {
                if (s.phase==='pick') action={op:'pick',target:[0,1,2,3].find(h=>!s.hero.includes(h))}
                else if (s.phase==='choose') action={op:'roll',mode:s.plain[i]?'P':'Y'}
                else if (s.phase==='swap' || s.phase==='fly') action={op:'skip'}
                else if (s.phase==='manage') action={op:'done'}
              }
            }
            if (action) {
              await p.send('act',p.match,{rev:s.rev,action,actionId:p.match+'-'+j})
              actions[p.mode]++
            }
          }))
          await wait(850)
        }
        rounds++
        const health=await (await fetch(origin+'/healthz')).json()
        assert.equal(health.errors,0)
        assert.equal(health.connections,100)
        console.log({rounds,actions,requests, ...health})
      } while (rounds<2 || Date.now()-started<duration*1000)
      assert.ok(Object.values(actions).every(n=>n>0))
      times.sort((a,b)=>a-b)
      console.log({p95ms:times[Math.floor(times.length*.95)],clientCpu:process.cpuUsage(cpu)})
      return
    }
    const all = (op,match)=>Promise.all(peers.map(p=>p.send(op,match)))
    await all('sync',0)
    await Promise.all(peers.filter((_,i)=>i%4===0).map(p=>p.send('start',0)))
    const started = Date.now()
    let j=0, lastLog=started
    for (;j<9 || Date.now()-started<duration*1000;j++) {
      const states = await all('sync',1)
      await Promise.all(states.map((s,i)=>{
        assert.equal(s.rev,j)
        assert.equal(s.seats.filter(x=>'secret' in x).length,1)
        if (s.me !== s.actor) return
        const action = {turn:{kind:'ask',value:1},answer:{kind:'reply',value:true},edit:{kind:'fold',value:[]}}[s.phase]
        return peers[i].send('act',1,{rev:j,action,actionId:'a'+j})
      }))
      if (Date.now()-lastLog>60000) {
        lastLog=Date.now()
        const health=await (await fetch(origin+'/healthz')).json()
        console.log({elapsedSeconds:Math.round((lastLog-started)/1000),requests,...health})
        assert.equal(health.connections,100)
        assert.equal(health.errors,0)
      }
      await wait(duration ? 1200 : 150)
    }
    const final = await all('sync',1)
    assert.ok(final.every(s=>s.rev===j))
    assert.ok(changes>=100*j)
    times.sort((a,b)=>a-b)
    console.log({clients:peers.length,rooms:25,requests,changes,p95ms:times[Math.floor(times.length*.95)].toFixed(1)})
  } finally {
    for (const p of peers) p.ws?.terminate()
    if (proc && proc.exitCode===null) {
      const exit=once(proc,'exit')
      proc.kill()
      await exit
    }
    rmSync(dir,{recursive:true,force:true})
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})

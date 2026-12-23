const test = require('node:test')
const assert = require('node:assert/strict')
const api = require('../../shared/rooms.cjs')
test('same keys across games, distinct private hands, stale actions rejected, leave forfeits', () => {
  const host = api({ op: 'create' }, 'ember'),
    code = host.code
  const guest = api({ op: 'join', code }, 'guess')
  const send = (who, op, opts = {}) =>
    api({ op, key: who.key, code, ready: true, match: 1, ...opts }, 'xao')
  api({ op: 'switch', key: host.key, code, match: 0, target: 'xao' }, 'ember')
  send(guest, 'sync')
  const a = send(host, 'start')
  const b = send(guest, 'sync')
  assert.equal(new Set([...a.state.hand, ...b.state.hand]).size, 26)
  assert.equal(b.state.hands, undefined)
  assert.throws(() => send(guest, 'act', { match: 2, rev: 0, action: { type: 'pass' } }))
  assert.throws(() => send(guest, 'leave'))
  assert.throws(() => api({ op:'leave', code, key:guest.key, match:2 }, 'ember'))
  assert.equal(send(host,'sync').state.phase, 'open')
  send(guest, 'leave', { match: 2 })
  assert.equal(send(host, 'sync').state.winner, 0)
  assert.equal(send(host, 'switch', { match: 2, target: 'guess' }).mode, 'guess')
})

test('guest leaving results preserves the board until host returns to lobby', t => {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const { code, key } = api({ op:'create' }, 'xao')
  const guest = api({ op:'join', code }, 'xao')
  const send = (op, token, match) => api({ op, code, key:token, ready:true, match }, 'xao')
  send('sync', guest.key, 0)
  send('start', key, 0)
  for (let i = 0; i < 35; i++) {
    now += 1000
    send('beat', key, 1)
  }
  send('leave', guest.key, 1)
  assert.equal(send('sync', key, 1).state.winner, 0)
  assert.deepEqual(send('lobby', key, 1).names, ['Khách 1'])
})

test('host forfeits mid-game, survivor controls result and can take over', () => {
  const h = api({op:'create'},'xao')
  const {code} = h
  const guest = api({op:'join',code},'xao')
  const send = (who,op,match)=>api({code,key:who.key,op,match,ready:true},'xao')
  send(guest,'sync',0)
  send(h,'start',0)
  send(h,'leave',1)
  const result = send(guest,'sync',1)
  assert.equal(result.host,1)
  assert.equal(result.state.winner,1)
  assert.equal(send(guest,'lobby',1).i,0)
})
test('chair changes need consent, keep private hands and host, freeze at deal',()=>{
  const a=api({op:'create',match:0,ready:true},'xao'), code=a.code
  const keys=[a.key,...[1,2].map(()=>api({op:'join',code,match:0,ready:true},'xao').key)]
  const call=(i,op,opts={})=>api({op,code,match:0,key:keys[i],ready:true,...opts},'xao')
  let r=call(0,'sync')
  const sit=(i,seat)=>r=call(i,'chair',{seat,rev:r.roster})
  sit(2,3)
  assert.deepEqual(r.chairs,[0,1,3])
  sit(0,1)
  assert.deepEqual(r.chairs,[0,1,3])
  assert.throws(()=>sit(2,0))
  sit(1,1)
  assert.equal(r.seatOffer,null)
  sit(0,1);sit(1,0)
  assert.deepEqual(r.chairs,[1,0,3])
  assert.throws(()=>call(0,'chair',{seat:3,rev:r.roster-1}))
  assert.throws(()=>call(1,'start'))
  const state=call(0,'start').state
  assert.deepEqual(state.order,[1,0,2])
  const turn=state.order.indexOf(state.opener)
  assert.equal(state.next,state.order[(turn+state.dir+3)%3])
  assert.equal(new Set(keys.flatMap((_,i)=>call(i,'sync',{match:1}).state.hand)).size,39)
  assert.throws(()=>call(1,'chair',{match:1,seat:2,rev:r.roster}))
})

test('emotes broadcast ephemerally for live seats only, enforce cooldown and reject spectators or end', t => {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const sent = []
  const prevEmote = api.emote
  api.emote = (code, emote) => sent.push({ code, ...emote })
  t.after(() => { api.emote = prevEmote })
  const a = api({ op: 'create', match: 0, ready: true }, 'xao'), code = a.code
  const b = api({ op: 'join', code, match: 0, ready: true }, 'xao')
  const c = api({ op: 'join', code, match: 0, ready: true }, 'xao')
  const call = (who, op, opts = {}) => api({ op, code, key: who.key, ready: true, match: 1, ...opts }, 'xao')
  call(b, 'sync', { match: 0 }); call(c, 'sync', { match: 0 })
  const seats = [a, b, c]
  const step = (ms) => {
    for (let left = ms; left > 0; left -= 1500) {
      now += Math.min(1500, left)
      for (const s of seats) call(s, 'beat')
    }
  }
  const started = call(a, 'start', { match: 0 })
  const rev0 = started.state.rev
  assert.deepEqual(call(a, 'emote', { action: 'hehe' }), { ok: true })
  assert.equal(sent.length, 1)
  assert.deepEqual(sent[0], { code, i: 0, kind: 'hehe' })
  assert.equal(call(a, 'sync').state.rev, rev0)
  // Cooldown suppresses bursts without throwing or advancing rev.
  step(1000)
  assert.deepEqual(call(a, 'emote', { action: 'taunt' }), { ok: false })
  assert.equal(sent.length, 1)
  step(1800)
  assert.deepEqual(call(a, 'emote', { action: 'scared' }), { ok: true })
  assert.equal(sent.length, 2)
  assert.throws(() => call(a, 'emote', { action: 'invalid' }))
  // Eliminate one seat in a live 3-player match and verify spectator cannot emote.
  let cur = call(a, 'sync').state
  const targetIdx = cur.turn
  for (let hit = 0; hit < 2; hit++) {
    while (cur.turn !== targetIdx) {
      step(cur.lock + 50)
      const w = seats[cur.turn]
      const wc = call(w, 'sync').state.hand[0]
      const p = call(w, 'act', { rev: cur.rev, action: { type: 'play', card: wc, claim: 0 } }).state
      step(p.lock + 50)
      cur = call(seats[p.turn], 'act', { rev: p.rev, action: { type: 'pass' } }).state
    }
    step(cur.lock + 50)
    const who = seats[targetIdx]
    const card = call(who, 'sync').state.hand[0]
    const fakeClaim = (Math.floor(card / 4) + 1) % 13
    const played = call(who, 'act', { rev: cur.rev, action: { type: 'play', card, claim: fakeClaim } }).state
    step(played.lock + 50)
    const caller = seats[played.turn]
    cur = call(caller, 'act', { rev: played.rev, action: { type: 'call' } }).state
  }
  assert.equal(cur.phase, 'open')
  assert.equal(cur.life[targetIdx], 0)
  step(3500)
  assert.throws(() => call(seats[targetIdx], 'emote', { action: 'taunt' }))
  // Finished match cannot emote either.
  for (const s of seats) if (s !== seats[(targetIdx + 1) % 3]) try { call(s, 'leave') } catch {}
  const winner = seats[(targetIdx + 1) % 3]
  assert.equal(call(winner, 'sync').state.phase, 'end')
  assert.throws(() => call(winner, 'emote', { action: 'taunt' }))
})

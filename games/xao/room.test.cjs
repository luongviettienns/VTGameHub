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

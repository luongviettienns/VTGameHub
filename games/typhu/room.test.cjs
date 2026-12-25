const test=require('node:test'),assert=require('node:assert/strict')
const api=require('../../shared/rooms.cjs')
test('shared room redirects, private reconnect, duplicate act, host switches back',()=>{
  const {code,key}=api({op:'create',name:'A'},'ember')
  const guest=api({op:'join',code,name:'B'},'ember')
  const keys=[key,guest.key]
  const change=api({op:'switch',code,key,match:0,target:'typhu'},'ember')
  assert.equal(change.mode,'typhu')
  assert.equal(api({op:'sync',key:guest.key,code},'ember').mode,'typhu')
  const call=(i,op,body={})=>api({code,key:keys[i],op,ready:true,match:change.match,...body},'typhu')
  call(1,'sync')
  const r=call(0,'start'),match=r.match,i=r.state.current
  const body={match,rev:r.state.rev,actionId:'pick',action:{op:'pick',target:2}}
  assert.throws(()=>call(1-i,'act',body))
  const next=call(i,'act',body).state
  assert.equal(next.rev,call(i,'act',body).state.rev)
  assert.equal(next.hero[i],2)
  const back=call(1-i,'sync',{match})
  assert.deepEqual(back.state.hand[i],[null,null])
  assert.ok(back.state.hand[1-i].every(Boolean))
  assert.throws(()=>call(1,'switch',{match,target:'xao',confirmEnd:true}))
  assert.equal(call(0,'switch',{match,target:'xao',confirmEnd:true}).code,code)
  assert.equal(call(1,'sync').mode,'xao')
})


test('host passes to next seat on leave, switch keeps surviving keys and rejects stale turns',()=>{
  const {code,key}=api({op:'create',ready:true,match:0},'typhu')
  const keys=[key,...[1,2].map(()=>api({op:'join',code,ready:true,match:0},'typhu').key)]
  const send=(i,op,mode,match,extra={})=>api({code,key:keys[i],op,ready:true,match,...extra},mode)
  let {match,state}=send(0,'start','typhu',0)
  for(let n=0;n<3;n++){
    state=send(state.current,'act','typhu',match,{rev:state.rev,action:{op:'pick',target:n}}).state
  }
  const stale={rev:state.rev,action:{op:'roll',mode:'Y'}}
  send(0,'leave','typhu',match)
  const r=send(1,'sync','typhu',match)
  assert.equal(r.host,1)
  assert.equal(r.state.out[0],true)
  assert.throws(()=>send(2,'switch','typhu',match,{target:'xao',confirmEnd:true}))
  let mode='typhu'
  for(const target of ['xao','typhu','ember','typhu','guess','typhu']){
    match=send(1,'switch',mode,match,{target,confirmEnd:true}).match
    assert.equal(send(2,'sync',mode,match).mode,target)
    mode=target
    const view=send(1,'sync',mode,match)
    assert.equal(view.i,0)
    assert.equal(view.names.length,2)
    assert.equal(view.code,code)
  }
  send(2,'sync',mode,match)
  send(1,'start',mode,match)
  assert.throws(()=>send(1,'act',mode,1,stale))
})

test('Chiếu Hoa survives SQLite reload with sealed votes, single reveal and a single payout',t=>{
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pho-'))
  const file=path.join(dir,'game.sqlite')
  t.after(()=>{api.close();fs.unlinkSync(file);fs.rmdirSync(dir)})
  let clock=Date.now(),roll=0
  t.mock.method(Date,'now',()=>clock)
  t.mock.method(Math,'random',()=>roll)
  api.open(file)
  const {code,key}=api({op:'create',ready:true,match:0},'typhu')
  const keys=[key,api({op:'join',code,ready:true,match:0},'typhu').key]
  const read=(i,op='sync',args={})=>api({op,code,key:keys[i],match:1,ready:true,...args},'typhu').state
  let s=read(0,'start',{match:0})
  function play(i,op,fields={}){
    s=read(i,'act',{rev:s.rev,action:{op,...fields}})
    return s
  }
  play(0,'pick',{target:1});play(1,'pick',{target:0})
  for(const i of [0,1]){
    roll=.999;play(i,'roll',{mode:i?'Y':'B'});play(i,'done')
  }
  roll=.34;play(1,'roll',{mode:'Y'}) // 16 + 10 = 26 (Chiếu Hoa · Đại lộ)
  roll=0
  assert.equal(s.hoa.stage,'shake')
  clock+=s.ms
  s=read(0)
  const publicLog=structuredClone(s.history)
  play(0,'bet',{side:0,n:3000})
  assert.equal(s.hoa.submitted,true)
  api.close();clock+=70000;api.open(file)
  assert.equal(read(0).hoa.submitted,true)
  s=read(1)
  assert.deepEqual(s.history,publicLog)
  assert.equal(s.ms,15000);assert.deepEqual(s.hoa,{stage:'bet',submitted:false})
  play(1,'bet',{side:1,n:3000})
  play(s.hoa.actor,'add');play(s.hoa.actor,'add')
  clock+=s.ms;s=read(1)
  assert.deepEqual(s.hoa.dice,[1]);assert.ok(!s.hoa.fold)
  play(1,'fold');assert.equal(read(0).hoa.submitted,false)
  play(0,'keep');assert.deepEqual(s.hoa.delta,[3000,-3000])
  assert.equal(s.history.length,publicLog.length+1)
  assert.deepEqual(s.history.at(-1).delta,[3000,-3000])
  assert.equal(s.stats[0].profit,3000)
  const balance=s.bank.slice()
  assert.deepEqual(read(1).bank,balance)
  play(1,'resume');assert.deepEqual(s.bank,balance)
  assert.throws(()=>play(1,'resume'))
})


test('returning to lobby immediately reindexes the successor after host exits',()=>{
  const {code,key}=api({op:'create',match:0,ready:true},'typhu')
  const b=api({op:'join',code,match:0,ready:true},'typhu')
  const {match}=api({op:'start',code,key,match:0,ready:true},'typhu')
  api({op:'leave',code,key,match},'typhu')
  const lobby=api({op:'lobby',code,key:b.key,match},'typhu')
  assert.equal(lobby.i,0)
  assert.equal(lobby.host,lobby.i)
  assert.equal(lobby.names.length,1)
})

test('host configures preset and custom rounds in typhu lobby with validation and SQLite persistence',t=>{
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pho-r-'))
  const file=path.join(dir,'game.sqlite')
  t.after(()=>{api.close();fs.unlinkSync(file);fs.rmdirSync(dir)})
  api.open(file)
  const host=api({op:'create',match:0,ready:true},'typhu')
  assert.equal(host.rounds,36)
  const guest=api({op:'join',code:host.code,match:0,ready:true},'typhu')
  assert.equal(guest.rounds,36)
  assert.throws(()=>api({op:'rounds',code:host.code,key:guest.key,match:0,rounds:20},'typhu'))
  assert.throws(()=>api({op:'rounds',code:host.code,key:host.key,match:0,rounds:11},'typhu'))
  assert.throws(()=>api({op:'rounds',code:host.code,key:host.key,match:0,rounds:61},'typhu'))
  assert.equal(api({op:'rounds',code:host.code,key:host.key,match:0,rounds:20},'typhu').rounds,20)
  assert.equal(api({op:'rounds',code:host.code,key:host.key,match:0,rounds:48},'typhu').rounds,48)
  assert.equal(api({op:'sync',code:host.code,key:guest.key,match:0,ready:true},'typhu').rounds,48)
  api.close();api.open(file)
  assert.equal(api({op:'sync',code:host.code,key:host.key,match:0,ready:true},'typhu').rounds,48)
  api({op:'sync',code:host.code,key:guest.key,match:0,ready:true},'typhu')
  const started=api({op:'start',code:host.code,key:host.key,match:0,ready:true},'typhu')
  assert.equal(started.state.rounds,48)
  assert.throws(()=>api({op:'rounds',code:host.code,key:host.key,match:started.match,rounds:12},'typhu'))
})

test('Kéo Búa Bao survives SQLite reload with sealed picks and single payout',t=>{
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pho-rps-'))
  const file=path.join(dir,'game.sqlite')
  t.after(()=>{api.close();fs.unlinkSync(file);fs.rmdirSync(dir)})
  let clock=Date.now(),roll=0
  t.mock.method(Date,'now',()=>clock)
  t.mock.method(Math,'random',()=>roll)
  api.open(file)
  const {code,key}=api({op:'create',ready:true,match:0},'typhu')
  const keys=[key,api({op:'join',code,ready:true,match:0},'typhu').key]
  const read=(i,op='sync',args={})=>api({op,code,key:keys[i],match:1,ready:true,...args},'typhu').state
  let s=read(0,'start',{match:0})
  const play=(i,op,fields={})=>(s=read(i,'act',{rev:s.rev,action:{op,...fields}}))
  play(0,'pick',{target:0});play(1,'pick',{target:1})
  play(0,'roll',{mode:'B'});play(0,'done') // P0 lands on tile 4
  play(1,'roll',{mode:'B'})                // P1 lands on tile 4 -> triggers RPS (a:1, b:0)
  assert.equal(s.phase,'rps');assert.equal(s.rps.stage,'wait')
  clock+=s.ms;s=read(0)
  assert.equal(s.rps.stage,'pick')
  const publicLog=structuredClone(s.history)
  play(0,'rps',{move:1,extra:2000}) // P0 picks Búa +2tr
  assert.equal(s.rps.submitted,true)
  assert.equal(s.rps.picks,undefined)
  api.close();clock+=70000;api.open(file)
  assert.deepEqual(read(0).rps,{stage:'pick',a:1,b:0,tile:4,submitted:true})
  s=read(1)
  assert.deepEqual(s.history,publicLog)
  assert.equal(s.ms,10000)
  assert.deepEqual(s.rps,{stage:'pick',a:1,b:0,tile:4,submitted:false})
  play(1,'rps',{move:0,extra:1000}) // P1 picks Kéo +1tr -> P0 wins matched 1tr+1tr=2tr
  assert.equal(s.rps.stage,'result')
  assert.equal(s.rps.winner,0);assert.equal(s.rps.matched,1000)
  assert.deepEqual(s.rps.delta,[2000,-2000])
  assert.equal(s.history.length,publicLog.length+1)
  const balance=s.bank.slice()
  play(1,'resume')
  assert.equal(s.phase,'manage');assert.equal(s.rps,null)
  assert.deepEqual(s.bank,balance)
  assert.throws(()=>play(1,'resume'))
})

test('host configures typhu match variant (classic/gold/fast/combo/random), resolves on start, persists across SQLite',t=>{
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pho-v-'))
  const file=path.join(dir,'game.sqlite')
  t.after(()=>{api.close();fs.unlinkSync(file);fs.rmdirSync(dir)})
  t.mock.method(Math,'random',()=>0.1)
  api.open(file)
  const host=api({op:'create',match:0,ready:true},'typhu')
  assert.equal(host.variant,'classic')
  const guest=api({op:'join',code:host.code,match:0,ready:true},'typhu')
  assert.equal(guest.variant,'classic')
  assert.throws(()=>api({op:'variant',code:host.code,key:guest.key,match:0,variant:'gold'},'typhu'))
  assert.throws(()=>api({op:'variant',code:host.code,key:host.key,match:0,variant:'mega'},'typhu'))
  assert.equal(api({op:'variant',code:host.code,key:host.key,match:0,variant:'random'},'typhu').variant,'random')
  assert.equal(api({op:'sync',code:host.code,key:guest.key,match:0,ready:true},'typhu').variant,'random')
  api.close();api.open(file)
  assert.equal(api({op:'sync',code:host.code,key:host.key,match:0,ready:true},'typhu').variant,'random')
  api({op:'sync',code:host.code,key:guest.key,match:0,ready:true},'typhu')
  const started=api({op:'start',code:host.code,key:host.key,match:0,ready:true},'typhu')
  assert.ok(['gold','fast','combo'].includes(started.state.variant))
  assert.throws(()=>api({op:'variant',code:host.code,key:host.key,match:started.match,variant:'classic'},'typhu'))
})

test('typhu online emotes validate kinds, active seats, match end, and cooldown without breaking Xao',t=>{
  let now=10000
  t.mock.method(Date,'now',()=>now)
  const sent=[]
  const prevEmote=api.emote
  api.emote=(code,pkt)=>sent.push({code,...pkt})
  t.after(()=>{api.emote=prevEmote})
  const host=api({op:'create',match:0,ready:true},'typhu')
  const guest=api({op:'join',code:host.code,match:0,ready:true},'typhu')
  const code=host.code,call=(key,op,extra={})=>api({op,code,key,match:1,ready:true,...extra},'typhu')
  // Rejected in lobby before start and unknown/xao emote kinds rejected
  assert.throws(()=>api({op:'emote',code,key:host.key,match:0,action:'haha'},'typhu'))
  api({op:'start',code,key:host.key,match:0,ready:true},'typhu')
  assert.throws(()=>call(host.key,'emote',{action:'taunt'}))
  for(const k of ['haha','salty','mercy','gg']){
    assert.deepEqual(call(host.key,'emote',{action:k}),{ok:true})
    now+=3000
  }
  assert.equal(sent.length,4)
  // Rate limit rejects < 2800ms cooldown on same seat
  assert.deepEqual(call(guest.key,'emote',{action:'salty'}),{ok:true})
  now+=1000
  assert.deepEqual(call(guest.key,'emote',{action:'gg'}),{ok:false})
  // Forfeited seat cannot emote; switching to end also blocks emote
  call(guest.key,'leave')
  assert.throws(()=>call(guest.key,'emote',{action:'haha'}))
  now+=3000
  assert.throws(()=>call(host.key,'emote',{action:'haha'}))
})

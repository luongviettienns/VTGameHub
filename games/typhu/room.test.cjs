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
    roll=.999;play(i,'roll',{mode:'Y'});play(i,'done')
  }
  roll=0;play(1,'roll',{mode:'B'})
  assert.equal(s.hoa.stage,'shake')
  clock+=s.ms
  s=read(0)
  play(0,'bet',{side:0,n:3})
  assert.equal(s.hoa.submitted,true)
  api.close();clock+=70000;api.open(file)
  assert.equal(read(0).hoa.submitted,true)
  s=read(1)
  assert.equal(s.ms,8000);assert.deepEqual(s.hoa,{stage:'bet',submitted:false})
  play(1,'bet',{side:1,n:3})
  play(s.hoa.actor,'add');play(s.hoa.actor,'add')
  clock+=s.ms;s=read(1)
  assert.deepEqual(s.hoa.dice,[1]);assert.ok(!s.hoa.fold)
  play(1,'fold');assert.equal(read(0).hoa.submitted,false)
  play(0,'keep');assert.deepEqual(s.hoa.delta,[3,-3])
  const balance=s.bank.slice()
  assert.deepEqual(read(1).bank,balance)
  play(1,'resume');assert.deepEqual(s.bank,balance)
  assert.throws(()=>play(1,'resume'))
})

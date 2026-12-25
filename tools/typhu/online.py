"""Independent Chrome sessions over the real HTTP and WebSocket room transports."""
from pathlib import Path

def check_tile_actions(p):
    # Use the live four-seat lobby. Stage each board locally for a single synchronous frame.
    for w,h in [(568,320),(640,360),(667,375),(740,360),(844,390),(390,844),(1280,720)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_function('w=>W===w&&!dirty',arg=w)
        p.evaluate("""()=>{
          if(game||room.names.length!==4||me!==0)throw Error('expected four-seat lobby')
          try{
            for(const kind of ['fly','build','banana','bomb','deal']){
              game=PhoGame.start(4,0,0)
              game.hero=[3,1,2,0];game.turn=4;game.online=true
              game.phase=kind==='fly'?'fly':kind==='build'?'manage':'choose'
              game.pos=[32,1,2,3];game.last={price:2000}
              picking=game.phase==='choose'
              building=kind==='build'
              aim=picking?{kind,op:kind==='deal'?'skill':'card'}:null
              if(building||kind==='bomb')PhoRules.plots.forEach((plot,t)=>{
                if(plot){game.owner[t]=building?0:1;game.house[t]=!building}
              })
              const starts=kind==='deal'?[0,6,12,18,24,30,36,42,48,54,60]:[32]
              for(const start of starts){
                game.pos[0]=start
                overview();dirty=true;tick(performance.now())
                const tiles=building?game.owner.map((_,i)=>i).filter(i=>PhoRules.canBuild(game,i)):PhoGame.targets(game,kind)
                if(!tiles.length)throw Error('empty '+kind)
                for(const i of tiles){
                  const [x,y]=tilePoint(i),key=hit(x,y)
                  if(x<0||x>=W||y<0||y>=H||key!=='tile'+i)
                    throw Error(W+'x'+H+' '+kind+' tile '+(i+1)+' hit '+key)
                }
              }
            }
          }finally{
            aim=null;building=picking=false;receive(null)
          }
        }""")
    p.set_viewport_size({'width':390,'height':844})
    print('OK: all legal tile centres, 5 actions, 7 viewport sizes, 4 online seats')

def run(browser,url,full=False):
    count=4 if full else 2
    players=[]
    errors=[]
    disconnected=set()
    def console_error(p,m):
        if m.type!='error':return
        if p in disconnected and 'net::ERR_INTERNET_DISCONNECTED' in m.text and m.location['url'].endswith('/typhu-api'):
            return  # Expected HTTP fallback while the test deliberately cuts the connection.
        errors.append((m.text[:200],m.location['url']))
    out=Path('build/typhu')
    out.mkdir(exist_ok=True,parents=True)
    def tap(p,key):
        p.wait_for_function("key=>!dirty&&regions.some(r=>r.action===key)",arg=key)
        p.touchscreen.tap(*p.evaluate("""key=>{
          const r=regions.find(r=>r.action===key)
          if(hit(r.x,r.y)!==key)throw Error(key)
          return [r.x,r.y]
        }""",key))
    for n in range(count):
        p=browser.new_page(viewport={'width':390,'height':844} if n==0 else {'width':960,'height':540},
                           has_touch=True,reduced_motion='reduce')
        p.set_default_timeout(11000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m,p=p:console_error(p,m))
        if full:
            p.add_init_script("""window.WebSocket=class extends WebSocket {
              constructor(...args){super(...args);window.testSocket=this}
            }""")
        players.append(p)
        p.goto(url if full else url+'games/typhu/')
        if not full:
            p.wait_for_function('ready&&!dirty')
            if n==0:
                tap(p,'createRoom')
            else:
                tap(p,'joinRoom')
                tap(p,'keyF')
                tap(p,'erase')
                for ch in code:tap(p,'key'+ch)
                tap(p,'connect')
        elif n==0:
            p.select_option('#room select','typhu')
            p.click('#create')
        else:
            p.fill('#code',code)
            p.press('#code','Enter')
        p.wait_for_url('**/games/typhu/')
        p.wait_for_function('ready && room?.names && !busy')
        if n==0:code=p.evaluate('room.code')
        assert p.evaluate('room.code')==code
        if n>0:
            lines=p.evaluate("""()=>{
              const lines=[],original=ctx.fillText
              try{
                ctx.fillText=text=>lines.push(text)
                Book.handle('book');Book.handle('next');Book.paint()
              }finally{
                ctx.fillText=original;Book.close();dirty=true
              }
              return lines.join(' ')
            }""")
            assert f'Ba cách tung · {n+1} người' in lines,lines
            assert ('Lấy 1tr ·' if n==1 else 'Trúng lấy 2tr') in lines,lines
            assert ('Thuê nhà 2tr' if n==1 else 'Thuê nhà 1tr') in lines,lines
            assert 'Trùng số hoặc tổng từ 11' in lines,lines
            assert ('Nhận 2tr' if n==3 else 'Nhận 3tr') in lines,lines
    host,guest=players[:2]
    if full:
        host.wait_for_function('room.names.length===4')
        check_tile_actions(host)
        host.wait_for_function('W===390&&Live.canStart(room)&&!busy&&!dirty')
        tap(host,'rounds20')
        for p in players:p.wait_for_function('room.rounds===20')
    tap(host,'variantrandom')
    for p in players:p.wait_for_function("room.variant==='random'")
    tap(host,'variantgold')
    for p in players:p.wait_for_function("room.variant==='gold'")
    host.wait_for_function('Live.canStart(room)&&!busy&&!dirty')
    host.screenshot(path=out/'online-lobby.jpg',quality=94)
    tap(host,'startGame')
    for p in players:p.wait_for_function("game?.phase==='pick' && game?.variant==='gold' && game?.hot>=0 && game?.hot<8")
    for i in range(count):
        j=host.evaluate('game.current')
        tap(players[j],'hero'+str(j+4))
        if players[j].evaluate('c=>game.phase==="pick"&&game.current===c',j):
            tap(players[j],'pickFocus')
        for p in players:p.wait_for_function('i=>game.rev>i',arg=i)
    for p in players:
        assert p.evaluate("game.hand.every((a,i)=>a.every(v=>me===i?!!v:v===null))")
    j=host.evaluate('game.current')
    players[(j+1)%count].reload()
    players[(j+1)%count].wait_for_function("game?.phase==='choose'&&!busy")
    host.screenshot(path=out/'online-turn.jpg',quality=94)
    if full:
        observer=players[(j+1)%count]
        observer.wait_for_function('window.testSocket?.readyState===1')
        disconnected.add(observer)
        observer.evaluate('window.testSocket.close()')
        observer.context.set_offline(True)
    tap(players[j],'go0')
    if full:
        players[j].wait_for_function("game.phase==='manage'")
        observer.context.set_offline(False)
        observer.wait_for_function("window.testSocket.readyState===1&&game.phase==='manage'")
        disconnected.remove(observer)
        assert observer.evaluate('room.code')==code
        assert observer.evaluate('game.history')==players[j].evaluate('game.history')
        assert observer.evaluate("game.hand.every((a,i)=>a.every(v=>me===i?!!v:v===null))")
        print('OK: disconnected during roll, restored shared history and private hand')
    for p in players:p.wait_for_function("game?.phase==='manage'&&!rolling&&!travel&&!busy")
    assert host.evaluate('game.pos')==guest.evaluate('game.pos')
    tap(players[j],'done')
    for p in players:p.wait_for_function('game?.turn===1')
    # Verify real WebSocket emote broadcast after both tabs have completed WS turn sync
    em_sender=players[host.evaluate('game.current')]
    em_sender_seat=em_sender.evaluate('me')
    tap(em_sender,'emoteToggle')
    tap(em_sender,'emote:haha')
    em_sender.wait_for_function("emotes[me]?.kind==='haha'")
    players[(em_sender_seat+1)%count].wait_for_function("k=>emotes[k]?.kind==='haha'",arg=em_sender_seat)
    if full:
        total_turns=host.evaluate('game.rounds*game.count')
        for turn in range(1,total_turns):
            host.wait_for_function("i=>game.turn===i&&game.phase==='choose'",arg=turn)
            actor=players[host.evaluate('game.current')]
            actor.wait_for_function("i=>game.turn===i&&game.phase==='choose'&&!busy",arg=turn)
            if actor.evaluate("game.jail?.[game.current]>0"):
                if actor.evaluate("game.bank[game.current]>=PhoGame.bailCost(game,game.current)"):
                    tap(actor,'bail')
                    actor.wait_for_function("!game.jail[game.current]&&!busy")
                    tap(actor,'go2')
                else:
                    tap(actor,'escape')
            else:
                tap(actor,'go2')
            actor.wait_for_function("game.phase!=='choose'&&!travel&&!rolling&&!busy")
            phase=actor.evaluate("game.phase")
            if phase in ('fly','swap'):tap(actor,'skip')
            if phase=='rps':
                a_i,b_i=actor.evaluate('[game.rps.a,game.rps.b]')
                for seat in (a_i,b_i):
                    players[seat].wait_for_function("game.rps?.stage==='pick'")
                    tap(players[seat],'rps'+str(seat%3))
                actor.wait_for_function("game.rps?.stage==='result'")
                tap(actor,'resume')
                print('Kéo Búa Bao online, turn',turn+1)
            if phase=='hoa':
                for p in players:
                    p.wait_for_function("game.hoa?.stage==='bet'")
                    if p.evaluate("regions.some(r=>r.action==='hoaGo')"):
                        tap(p,'hoaGo')
                balances=actor.evaluate('game.bank')
                if min(balances)<6000:
                    for i,p in enumerate(players):
                        if balances[i]:tap(p,'skip')
                else:
                    for i,p in enumerate(players):
                        tap(p,'stake3')
                        tap(p,'tai' if i%2 else 'xiu')
                    actor.wait_for_function("game.hoa.stage==='raise'")
                    for k in ('add','add','stop','stop'):
                        if actor.evaluate("game.hoa.stage!=='raise'"):break
                        rev=actor.evaluate("game.rev")
                        tap(players[actor.evaluate('game.hoa.actor')],k)
                        actor.wait_for_function("rev=>game.rev>rev",arg=rev)
                    for p in players:
                        p.wait_for_function("game.hoa.stage==='peek'")
                        assert p.evaluate("game.hoa.dice.length===1&&!game.hoa.fold")
                    for p in players:tap(p,'keep')
                    tap(actor,'resume')
                    print('Chiếu Hoa online, turn',turn+1)
            tap(actor,'done')
        for p in players:p.wait_for_function("game.phase==='end'")
        assert all(p.evaluate("game.bank")==host.evaluate("game.bank") for p in players)
        print(f'OK: {total_turns} turns / 4 seats, final wallets agree')
    tap(host,'room')
    host.once('dialog',lambda d:d.accept())
    host.get_by_role('button',name='Đổi sang XẠO!').click()
    for p in players:
        p.wait_for_url('**/games/xao/')
        assert p.evaluate("JSON.parse(sessionStorage.getItem('vt.room')).code")==code
    for p in players:p.close()
    assert not errors,errors
    print('OK: private hands, reload, shared movement, lobby switch')

if __name__=='__main__':
    import sys
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome')
        run(b,sys.argv[1],'--full' in sys.argv)
        b.close()

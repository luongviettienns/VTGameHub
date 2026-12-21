"""Independent Chrome sessions over the real HTTP and WebSocket room transports."""
from pathlib import Path

def run(browser,url,full=False):
    count=4 if full else 2
    players=[]
    errors=[]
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
        p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
        players.append(p)
        p.goto(url)
        if n==0:
            p.select_option('#room select','typhu')
            p.click('#create')
        else:
            p.fill('#code',code)
            p.press('#code','Enter')
        p.wait_for_url('**/games/typhu/')
        p.wait_for_function('ready && room?.names && !busy')
        if n==0:code=p.evaluate('room.code')
        assert p.evaluate('room.code')==code
    host,guest=players[:2]
    host.wait_for_function('Live.canStart(room)&&!busy&&!dirty')
    host.screenshot(path=out/'online-lobby.jpg',quality=94)
    tap(host,'startGame')
    for p in players:p.wait_for_function("game?.phase==='pick'")
    for i in range(count):
        j=host.evaluate('game.current')
        tap(players[j],'hero'+str(j))
        for p in players:p.wait_for_function('i=>game.rev>i',arg=i)
    for p in players:
        assert p.evaluate("game.hand.every((a,i)=>a.every(v=>me===i?!!v:v===null))")
    j=host.evaluate('game.current')
    players[(j+1)%count].reload()
    players[(j+1)%count].wait_for_function("game?.phase==='choose'&&!busy")
    host.screenshot(path=out/'online-turn.jpg',quality=94)
    tap(players[j],'go0')
    for p in players:p.wait_for_function("game?.phase==='manage'&&!rolling&&!travel&&!busy")
    assert host.evaluate('game.pos')==guest.evaluate('game.pos')
    tap(players[j],'done')
    for p in players:p.wait_for_function('game?.turn===1')
    if full:
        for turn in range(1,48):
            host.wait_for_function("i=>game.turn===i&&game.phase==='choose'",arg=turn)
            actor=players[host.evaluate('game.current')]
            tap(actor,'go2')
            actor.wait_for_function("game.phase!=='choose'&&!travel&&!rolling&&!busy")
            phase=actor.evaluate("game.phase")
            if phase in ('fly','swap'):tap(actor,'skip')
            if phase=='hoa':
                for p in players:
                    p.wait_for_function("game.hoa?.stage==='bet'")
                balances=actor.evaluate('game.bank')
                if min(balances)<6:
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
        print('OK: 48 turns / 4 seats, final wallets agree')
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

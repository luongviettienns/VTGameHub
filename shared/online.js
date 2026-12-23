const Live = (() => {
  let ws, retry, timer, heartbeat, sync, current, page, backoff = 1000
  let sequence = 0, ping = 0, loaded = false
  let beating = false, emoteHandler = null
  const pending = new Map()
  const status = document.createElement('div')
  status.id = 'connection'
  status.role = 'status'
  document.body.append(status)
  const message = text => { status.textContent = text }
  function refresh() {
    clearTimeout(timer)
    if (!current?.()) return
    if (document.querySelector('.in-flight') || [...pending.values()].some(p => !p.beat) || !sync())
      timer = setTimeout(refresh, 100)
  }
  function close() {
    current = null
    clearTimeout(retry)
    clearTimeout(timer)
    clearInterval(heartbeat)
    for (const complete of pending.values()) complete(null)
    ws?.close()
    ws = null
    message('')
    document.getElementById('room-tools')?.remove()

  }
  function connect() {
    if (!current?.() || ws) return
    const socket = new WebSocket(location.origin.replace(/^http/, 'ws') + '/live')
    ws = socket
    const timeout = setTimeout(() => socket.close(), 5000)
    socket.onopen = () => {
      clearTimeout(timeout)
      if (socket !== ws) return
      message('')
      backoff = 1000
      refresh()
    }
    socket.onmessage = ({data}) => {
      if (ws !== socket) return
      if (data === 'changed') return refresh()
      const packet = JSON.parse(data)
      if (packet.emote) return emoteHandler?.(packet.emote)
      pending.get(packet.id)?.(packet.result)
    }
    socket.onclose = () => {
      clearTimeout(timeout)
      if (socket !== ws) return
      ws = null
      message('Đang nối lại phòng…')
      for (const complete of pending.values()) complete(null)
      retry = setTimeout(connect, backoff)
      backoff = Math.min(8000, backoff * 2)
    }
  }
  async function rpc(url, body) {
    if (body.op === 'act') body.actionId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
    if (body.op === 'join' || body.op === 'create') body.entryId = VT.entryId(body.op, body.code, url)
    body.ready = loaded === true || loaded === body.deck
    const start = performance.now()
    let data
    if (ws?.readyState === 1 && body.key) {
      const socket = ws
      const id = ++sequence
      data = await new Promise(resolve => {
        const timeout = setTimeout(() => { pending.get(id)?.(null); socket.close() }, 4500)
        pending.set(id, result => {
          clearTimeout(timeout)
          pending.delete(id)
          resolve(result)
        })
        pending.get(id).beat = body.op === 'beat' || body.op === 'emote'
        socket.send(JSON.stringify({id, page, body}))
      })
    }
    if (!data) {
      if (body.op === 'beat' || (!current && body.key && body.op !== 'sync')) throw Error('Mất kết nối')
      const res = await fetch(url, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(body), signal: AbortSignal.timeout(6000),
      })
      if (res.status >= 500) throw Error('Máy chủ đang bận.')
      data = await res.json()
    }
    const elapsed = performance.now() - start
    if (elapsed < 3000) ping = Math.round(elapsed)
    if (data.error && !['Không tìm thấy phòng.', 'Phòng đã hết hạn.', 'Phiên không hợp lệ.'].includes(data.error) && body.op === 'sync') {
      timer = setTimeout(refresh, 2000)
      throw Error(data.error)
    }
    if (data.mode && ws?.readyState === 1) message('')
    if (data.mode === 'typhu' && data.state) {
      data.state.ms = Math.max(0, data.state.ms - ping / 2)
      data.state.elapsed = (data.state.elapsed || 0) + ping / 2
    }
    if (data.clockMs) data.clockMs = Math.max(0, data.clockMs - ping / 2)
    if (data.remaining) data.remaining = Math.max(0, data.remaining - ping / 2)
    if (data.state?.remaining && !data.state.paused)
      data.state.remaining = Math.max(0, data.state.remaining - ping / 2)
    return data
  }
  function watch(mode, getRoom, requestSync) {
    if (current) return
    page = mode
    current = getRoom
    sync = requestSync
    if (!getRoom().names) message('Đang vào phòng ' + getRoom().code + '…')
    connect()
    heartbeat = setInterval(async () => {
      const r = current?.()
      if (!r) return
      if (ws?.readyState !== 1 || !r.names || (!r.ready?.[r.i] && loaded)) return refresh()
      if (beating) return
      beating = true
      try {
        const reply = await rpc('', {op:'beat',code:r.code,key:r.key,match:r.match})
        if (reply.error || (reply.mode && reply.mode !== page)) refresh()
        const label = document.querySelector('#room-ping')
        if (label) label.textContent = ping + ' ms'
      } catch {} finally { beating = false }
    }, 1400)
  }
  function tools(r, send) {
    const host = r.i === (r.host ?? 0)
    const lobby = !r.state
    let el = document.querySelector('#room-tools')
    if (!el) {
      el = document.createElement('details')
      el.id = 'room-tools'
      document.querySelector('#exit').before(el)
    }
    const lines = r.names.map((name,i) => {
      const row = document.createElement('div')
      row.textContent = (r.mode === 'typhu' ? 'P' + (i + 1) + ' · ' : '') + name + (i === (r.host ?? 0) ? ' · Chủ phòng' : '') +
        (i === r.i ? ' · Bạn' : '') + ' · ' + label(r,i)
      if (host && lobby && i !== 0) {
        const btn = document.createElement('button')
        btn.textContent = 'Mời ra'
        btn.onclick = () => {
          if (confirm('Mời ' + name + ' ra khỏi phòng?')) send('kick',{seat:i,rev:r.roster,match:r.match})
        }
        row.append(btn)
      }
      return row
    })
    const panel = document.createElement('section')
    panel.append(...lines)
    const invite = document.createElement('button')
    invite.type = 'button'
    invite.textContent = 'Sao chép link mời'
    invite.onclick = () => VT.copyInvite(r.code, invite)
    panel.append(invite)
    if (host && (lobby || r.state.phase === 'end')) {
      const btn = document.createElement('button')
      btn.textContent = lobby ? (r.locked ? 'Mở khóa phòng' : 'Khóa phòng') : 'Về sảnh cùng nhóm'
      btn.onclick = () => { el.open = false; send(lobby ? 'lock' : 'lobby',{match:r.match, locked:!r.locked}) }
      panel.append(btn)
    }
    const games = {ember:'Bom Nổ', guess:'Guess Who?', xao:'XẠO!', typhu:'Tỷ Phú Phố Việt'}
    const shortcut = r.mode === 'ember' ? 'guess' : 'ember'
    if (host) for (const [target,title] of Object.entries(games)) {
      if (target === r.mode || (r.mode !== 'typhu' && target === shortcut)) continue
      const change = document.createElement('button')
      change.textContent = 'Đổi sang ' + title
      change.onclick = () => {
        const active = !lobby && r.state.phase !== 'end'
        if (active && !confirm('Kết thúc ván hiện tại và chuyển cả phòng sang ' + title + '?')) return
        send('switch',{target,confirmEnd:active,match:r.match})
      }
      panel.append(change)
    }
    const summary = document.createElement('summary')
    summary.textContent = (r.locked ? '🔒 ' : '') + r.code + ' · '
    const ms = document.createElement('small')
    ms.id = 'room-ping'
    ms.textContent = ping + ' ms'
    summary.append(ms)
    el.replaceChildren(summary,panel)
    if (!lobby) document.querySelectorAll('.seat[data-seat],.bar > span').forEach((node,index) => {
      const i = Number(node.dataset.seat ?? index)
      node.classList.toggle('offline-seat', !r.connected[i])
    })
  }
  function label(r,i) {
    return !r.connected[i] ? 'Mất kết nối' : r.ready[i] ? 'Sẵn sàng' : 'Đang tải…'
  }
  function ready(deck = true) { loaded = deck; refresh() }
  function canStart(r) {
    return r.names.length >= 2 && r.ready.every(Boolean) && r.connected.every(Boolean)
  }
  function changed(a,b) {
    return a?.host !== b.host || a?.locked !== b.locked || a?.roster !== b.roster ||
      a?.ready?.join() !== b.ready.join() || a?.connected?.join() !== b.connected.join()
  }
  window.addEventListener('pageshow', e => {
    if (e.persisted) return location.reload()
    connect()
    refresh()
  })
  window.addEventListener('online', () => { connect(); refresh() })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  document.addEventListener('click', e => {
    const tools = document.querySelector('#room-tools')
    if (tools && !tools.contains(e.target)) tools.open = false
  })
  return {watch, close, rpc, tools, ready, label, changed, canStart, onEmote(fn) { emoteHandler = fn }}
})()

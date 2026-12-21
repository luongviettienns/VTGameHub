// One local identity shared by both tables. Room credentials stay in sessionStorage.
window.VT = (() => {
  const roster = ['', 'An', 'Hạ', 'Bảo', 'Mai']
  const get = (key, fallback) => {
    try {
      return localStorage.getItem('vt.' + key) || fallback
    } catch {
      return fallback
    }
  }
  const save = (key, value) => {
    try {
      localStorage.setItem('vt.' + key, value)
    } catch {}
  }
  let cast = Number(get('cast', 4)),
    name = get('name', '')
  if (!roster[cast]) cast = 4
  function select(id) {
    if (!Number.isInteger(id) || !roster[id]) return
    cast = id
    save('cast', id)
  }
  function rename(s) {
    name = s.trim().slice(0, 16)
    save('name', name)
  }
  // Keep the same private retry token until the client receives a seat.
  let attempt
  function entryId(op, code, page) {
    if (op !== 'create' && op !== 'join') return
    const scope = op === 'join' ? op + code : op + page
    if (attempt?.scope !== scope) {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(24)),
        b => b.toString(16).padStart(2, '0')).join('')
      attempt = { scope, id }
    }
    return attempt.id
  }
  function followRoom(data, page) {
    attempt = null
    const { code, key, mode, match } = data
    const session = JSON.stringify({ code, key, mode, match })
    if (sessionStorage.getItem('vt.room') !== session)
      sessionStorage.setItem('vt.room', session)
    if (mode !== page) {
      const screen = document.createElement('div')
      screen.id = 'transfer'
      screen.role = 'status'
      screen.textContent = 'Đang vào ' + (mode === 'typhu' ? 'Tỷ Phú Phố Việt' : mode === 'xao' ? 'XẠO!' : mode === 'guess' ? 'Guess Who?' : 'Bom Nổ') + ' · Phòng ' + code
      document.body.append(screen)
      const path = '/games/' + mode + '/'
      if (page === 'hub') location.assign(path)
      else location.replace(path)
      return true
    }
    const switcher = document.getElementById('switch-game')
    if (switcher) switcher.hidden = data.i !== 0
    return false
  }
  function switchGame(room, send) {
    if (room?.i !== 0) return
    const active = room.state && room.state.phase !== 'end'
    const target = room.mode === 'ember' ? 'guess' : 'ember'
    const title = target === 'guess' ? 'Guess Who?' : 'Bom Nổ'
    if (active && !confirm('Kết thúc ván hiện tại và chuyển cả phòng sang ' + title + '?')) return
    send('switch', { target, confirmEnd: !!active, match: room.match })
  }
  function leaveLobby(url, room) {
    if (!room?.key) return
    const { code, key } = room
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'leave', code, key, match: room.match }),
      keepalive: true,
    }).catch(() => {}) // An unreachable lobby releases the seat after 60s.
  }
  function picker(prefix, chosen = cast) {
    return (
      '<div class="cast-list" role="group" aria-label="Chọn nhân vật">' +
      [1, 2, 3, 4]
        .map(
          (i) =>
            '<button type="button" data-cast="' +
            i +
            '" aria-pressed="' +
            (i === chosen) +
            '"><img src="' +
            prefix +
            'cast-' +
            i +
            '.webp" alt="">' +
            roster[i] +
            '</button>',
        )
        .join('') +
      '</div>'
    )
  }
  function inviteUrl(code) {
    return location.origin + '/?room=' + encodeURIComponent(code)
  }
  async function copyInvite(code, btn) {
    const url = inviteUrl(code)
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) {
        await navigator.share({ title: 'VTGameHub', text: 'Vào phòng ' + code, url })
        return
      }
    } catch (e) {
      if (e?.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      const i = document.createElement('input')
      i.value = url
      document.body.append(i)
      i.select()
      document.execCommand('copy')
      i.remove()
    }
    if (btn) {
      const old = btn.textContent
      btn.textContent = 'Đã chép link!'
      setTimeout(() => (btn.textContent = old), 1800)
    }
  }
  return {
    get chosen() {
      return !!get('cast', '')
    },
    get cast() {
      return cast
    },
    get name() {
      return name
    },
    roster,
    select,
    rename,
    leaveLobby,
    entryId,
    followRoom,
    switchGame,
    inviteUrl,
    copyInvite,
    picker,
  }
})()

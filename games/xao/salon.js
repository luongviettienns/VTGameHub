// Original painted materials. Built once, no network or texture uploads in the render loop.
function buildSalon(T, { scene, group, mesh, box, shape, brass }, initialScale = 1) {
  let seed = 475
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const room = group(scene),
    fine = group(room),
    deluxe = group(room)
  function paint(w, h, s, fn) {
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(w * s))
    c.height = Math.max(1, Math.round(h * s))
    const ctx = c.getContext('2d')
    ctx.scale(c.width / w, c.height / h)
    fn(ctx, c.width, c.height, s)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  function fade(c, x, y, r, a, b) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function ring(c, r, weight, color) {
    c.strokeStyle = color
    c.lineWidth = weight
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
  }
  function makeFelt(s) {
    seed = 475
    return paint(1536, 1536, s, (c, pw, ph) => {
      c.fillStyle = '#072325'
      c.fillRect(0, 0, 1536, 1536)
      fade(c, 764, 740, 790, '#14644f', '#051d20')
      const image = c.getImageData(0, 0, pw, ph),
        d = image.data,
        stride = pw * 4
      for (let i = 0; i < d.length; i += 4) {
        const grain = rand() * 19 - 9 + ((i / 4 + Math.floor(i / stride)) % 4 === 0 ? 5 : -1)
        for (let j = 0; j < 3; j++) d[i + j] += grain
      }
      c.putImageData(image, 0, 0)
      c.translate(768, 768)
      c.rotate(-Math.PI / 2)
      const gold = '#dca95caa'
      for (const radius of [677, 683, 726]) ring(c, radius, 2, gold)
      for (let i = 0; i < 96; i++) {
        c.save()
        c.rotate((Math.PI * i) / 48)
        c.translate(0, -704)
        c.rotate(Math.PI / 4)
        const r = i % 4 === 0 ? 9 : 3
        c.fillStyle = gold
        c.fillRect(-r, -r, 2 * r, 2 * r)
        c.restore()
      }
      ring(c, 227, 2, '#ffc77955')
      ring(c, 237, 2, '#ffc77955')
      for (let i = 0; i < 32; i++) {
        c.save()
        c.rotate((i * Math.PI) / 16)
        c.beginPath()
        c.moveTo(-6, 242)
        c.lineTo(0, i % 4 === 0 ? 296 : 255)
        c.lineTo(6, 242)
        c.fillStyle = '#ffcf7a44'
        c.fill()
        c.restore()
      }
      c.fillStyle = '#e3c88548'
      c.textAlign = 'center'
      c.font = 'italic bold 112px Georgia'
      c.fillText('XẠO!', 0, 28)
      c.font = '48px Georgia'
      c.fillText('♠   ♥   ♦   ♣', 0, 118)
      c.font = 'bold 56px Georgia'
      c.fillText('✦', 0, -81)
      for (const sign of [-1, 1]) {
        c.save()
        c.scale(sign, 1)
        for (let k = -7; k <= 7; k++) {
          c.save()
          c.rotate(k * 0.057)
          for (const j of [-1, 1]) {
            c.beginPath()
            c.ellipse(339 + j * 9, 0, 5, 14, j * 0.7, 0, Math.PI * 2)
            c.fill()
          }
          c.restore()
        }
        c.restore()
      }
    })
  }
  function makeTimber(s) {
    seed = 912
    const strokes = Math.round(2300 * s)
    return paint(1024, 256, s, (c) => {
      c.fillStyle = '#582419'
      c.fillRect(0, 0, 1024, 256)
      for (let i = 0; i < strokes; i++) {
        const y = rand() * 256
        c.strokeStyle = rand() < 0.45 ? '#180a0b38' : '#ef93431c'
        c.beginPath()
        c.moveTo(0, y)
        c.bezierCurveTo(420, y + 15 * Math.sin(y), 615, y - 18, 1024, y)
        c.stroke()
      }
    })
  }
  let builtScale = initialScale
  const timberMat = new T.MeshStandardMaterial({ map: makeTimber(initialScale) })
  const feltMat = new T.MeshStandardMaterial({ map: makeFelt(initialScale), roughness: 0.96 })
  function band(r, y, height, material) {
    return mesh(room, new T.CylinderGeometry(r, r, height, 96), material, 0, y, 0)
  }
  band(3.08, -0.25, 0.4, timberMat)
  band(3.085, -0.18, 0.035, brass)
  band(3.09, -0.385, 0.016, brass)
  band(2.95, -0.043, 0.086, feltMat)
  function rail(parent, r, y, thick, c) {
    const m = mesh(parent, new T.TorusGeometry(r, thick, 8, 96), c, 0, y, 0)
    m.rotation.x = Math.PI / 2
  }
  rail(room, 2.994, -0.045, 0.088, 0x592321)
  rail(room, 2.903, 0.004, 0.012, brass)
  rail(fine, 3.063, -0.01, 0.012, brass)
  const stud = new T.SphereGeometry(1, 6, 4)
  for (let j = 0; j < 72; j++) {
    const a = (j * Math.PI) / 36
    shape(deluxe, stud, brass, 2.945 * Math.cos(a), 0.028, 2.945 * Math.sin(a), 0.012, 0.009, 0.012)
  }
  // A midnight skyline behind warmly lit wood panelling.
  function makeWall(s) {
    seed = 1337
    return paint(3072, 1024, s, (c) => {
      c.fillStyle = '#21141d'
      c.fillRect(0, 0, 3072, 1024)
      for (let x = 0; x < 3072; x += 48) {
        c.fillStyle = '#522728'
        c.fillRect(x, 0, 2, 1024)
        for (let y = 0; y < 1024; y += 90) {
          c.strokeStyle = '#a7503729'
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + 24, y + 45)
          c.lineTo(x, y + 90)
          c.lineTo(x - 24, y + 45)
          c.closePath()
          c.stroke()
        }
      }
      for (const x of [864, 1536, 2208]) {
        c.save()
        c.translate(x, 555)
        c.beginPath()
        c.roundRect(-190, -478, 380, 590, [190, 190, 0, 0])
        c.strokeStyle = '#935736'
        c.lineWidth = 22
        c.stroke()
        c.strokeStyle = '#261318'
        c.lineWidth = 15
        c.stroke()
        c.clip()
        const night = c.createLinearGradient(0, -470, 0, 40)
        night.addColorStop(0, '#151433')
        night.addColorStop(0.58, '#28466a')
        night.addColorStop(1, '#ba7381')
        c.fillStyle = night
        c.fillRect(-200, -500, 400, 640)
        for (let i = 0; i < 110; i++) {
          c.fillStyle = '#fff4ccab'
          c.fillRect(rand() * 370 - 185, -rand() * 465, 2, 2)
        }
        if (x === 1536) {
          fade(c, 70, -275, 110, '#ffe09a77', '#ffc86600')
          c.fillStyle = '#ffe6a6'
          c.beginPath()
          c.arc(70, -275, 32, 0, 7)
          c.fill()
        }
        for (let bx = -190; bx < 190; bx += 31) {
          const h = rand() * 128 + 80
          c.fillStyle = '#151931'
          c.fillRect(bx, -h, 32, h + 140)
          for (let y = -h + 8; y < 100; y += 14)
            for (let k = 0; k < 3; k++) {
              if (rand() < 0.32) {
                c.fillStyle = '#ffe2a9b0'
                c.fillRect(bx + 3 + 9 * k, y, 4, 6)
              }
            }
        }
        c.fillStyle = '#26161c'
        for (const mx of [-125, 0, 125]) c.fillRect(mx - 5, -500, 10, 640)
        for (const y of [-320, -120, 48]) c.fillRect(-200, y, 400, 9)
        c.restore()
      }
      for (const x of [510, 1200, 1872, 2562]) fade(c, x, 375, 240, '#ff884aaf', '#ef672200')
      for (let x = 0; x < 3072; x += 192) {
        c.fillStyle = '#160f19'
        c.fillRect(x, 672, 192, 352)
        c.strokeStyle = '#71402c'
        c.lineWidth = 4
        c.strokeRect(x + 8, 696, 176, 306)
      }
    })
  }
  const wallMat = new T.MeshBasicMaterial({ map: makeWall(initialScale), fog: false, color: 0x938a9d })
  box(room, 0x160e18, 0, 0, -6.3, 44, 44, 0.12)
  mesh(room, new T.PlaneGeometry(20, 20 / 3), wallMat, 0, 0.67, -6)
  seed = 2029
  const bottle = new T.CylinderGeometry(0.083, 0.09, 1, 10),
    neck = new T.CylinderGeometry(0.033, 0.033, 1, 8)
  for (const x of [-6.68, -2.19, 2.19, 6.68]) {
    box(room, 0x45211b, x, 0.5, -5.84, 0.68, 7, 0.11)
    for (const s of [-1, 1]) box(room, brass, x + s * 0.31, 1, -5.73, 0.024, 6, 0.028)
    const glow = new T.MeshBasicMaterial({ color: 0xd39b53, fog: false })
    mesh(room, new T.CylinderGeometry(0.095, 0.18, 0.46, 8), glow, x, 1.53, -5.41)
    for (const y of [1.29, 1.79]) box(room, brass, x, y, -5.42, 0.39, 0.05, 0.39)
    for (const s of [-1, 1]) box(fine, 0x471f18, x + s * 0.112, 1.54, -5.31, 0.026, 0.49, 0.024)
  }
  for (const y of [-0.44, 0.39]) {
    box(room, 0x48201c, 0, y, -5.66, 20, 0.115, 0.54)
    box(room, brass, 0, y + 0.035, -5.38, 20, 0.018, 0.024)
    for (let j = -34; j <= 34; j++) {
      if (rand() < 0.42 || Math.abs(j) < 4) continue
      const x = j * 0.241,
        h = 0.19 + rand() * 0.26,
        c = [0x19463d, 0x782c28, 0x442338, 0x8c4c27][Math.floor(rand() * 4)]
      const shelf = y > 0 ? fine : room
      shape(shelf, bottle, c, x, y + 0.06 + h / 2, -5.61, 1, h, 1)
      shape(shelf, neck, c, x, y + 0.14 + h, -5.61, 1, 0.18, 1)
      box(deluxe, 0x675037, x, y + 0.06 + h * 0.51, -5.52, 0.11, h * 0.39, 0.012)
      shape(deluxe, neck, brass, x, y + 0.23 + h, -5.61, 1.15, 0.04, 1.15)
    }
  }
  return {
    room,
    setDetail(level, texScale = initialScale) {
      fine.visible = level >= 1
      deluxe.visible = level === 2
      if (texScale > builtScale) {
        builtScale = texScale
        for (const [mat, next] of [
          [feltMat, makeFelt(texScale)],
          [timberMat, makeTimber(texScale)],
          [wallMat, makeWall(texScale)],
        ]) {
          mat.map.dispose()
          mat.map = next
          mat.needsUpdate = true
        }
      }
    },
  }
}

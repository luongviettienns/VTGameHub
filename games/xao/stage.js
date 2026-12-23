// Seat-relative theatre. No hidden card values enter the scene.
const XaoStage = (() => {
  const T = window.EMBER_THREE,
    canvas = document.querySelector('#world')
  const selector = document.querySelector('#quality')
  const profiles = {
    low: { dpr: 1, pixels: 1050000, fps: 30, idle: 0, segments: 12, extra: 0, tex: 0.5 },
    medium: { dpr: 1.25, pixels: 1700000, fps: 60, idle: 10, segments: 16, extra: 1, tex: 0.75 },
    high: { dpr: 1.6, pixels: 3000000, fps: 60, idle: 20, segments: 20, extra: 2, tex: 1 },
  }
  let preference
  try {
    preference = localStorage.getItem('vt.gfx') || localStorage.getItem('vt.xao.quality')
  } catch {}
  selector.value = Object.hasOwn(profiles, preference)
    ? preference
    : matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'low'
      : matchMedia('(pointer:coarse)').matches
        ? 'medium'
        : 'high'
  let quality = profiles[selector.value]
  let renderer
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: selector.value !== 'low', alpha: true })
  } catch {
    selector.hidden = true
    return { draw() {}, debugState: () => ({ quality: selector.value, renders: 0 }) }
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.05, 55)
  scene.fog = new T.Fog(0x190f18, 7, 18)
  const pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const smoother = (x) => {
    const u = clamp(x)
    return u * u * u * (u * (u * 6 - 15) + 10)
  }
  const colors = new Map()
  function group(root, x = 0, y = 0, z = 0) {
    const obj = new T.Group()
    obj.position.set(x, y, z)
    root.add(obj)
    return obj
  }
  function mesh(root, geo, c, x, y, z) {
    if (!colors.has(c))
      colors.set(c, c.isMaterial ? c : new T.MeshStandardMaterial({ color: c, roughness: 0.68 }))
    const m = new T.Mesh(geo, colors.get(c))
    root.add(m)
    m.position.set(x, y, z)
    return m
  }
  const sphere = new T.SphereGeometry(1, 20, 14),
    cube = new T.BoxGeometry(1, 1, 1)
  function shape(root, geo, c, x, y, z, a, b, d) {
    const m = mesh(root, geo, c, x, y, z)
    m.scale.set(a, b, d)
    return m
  }
  const oval = (p, ...args) => shape(p, sphere, ...args)
  const box = (p, ...args) => shape(p, cube, ...args)
  const dark = 0x231826,
    ivory = 0xffe1ad,
    brass = 0xe8ad4b
  scene.add(new T.HemisphereLight(0xfff1d2, 0xa57792, 1.55))
  const key = new T.DirectionalLight(0xffe3ae, 2.1)
  key.position.set(-3, 6, 4)
  scene.add(key)
  const rim = new T.DirectionalLight(0xff915b, 2.5)
  rim.position.set(2, 3, -4)
  scene.add(rim)
  const lamp = new T.PointLight(0xffda8c, 14, 9)
  lamp.position.set(0, 3, -0.4)
  scene.add(lamp)
  const salon = buildSalon(T, { scene, group, mesh, box, shape, brass }, quality.tex)
  const detail = salon.setDetail
  // Soft contact shadows on the felt, shared texture for the cast and cards.
  function shadowMap() {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d'),
      grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 64)
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.6, '#ffffff75')
    grad.addColorStop(1, '#ffffff00')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
    return new T.CanvasTexture(c)
  }
  const shadeMap = shadowMap()
  const shadePlane = new T.PlaneGeometry(1, 1)
  const occlusion = Array.from({ length: 4 }, () => {
    const m = mesh(
      scene,
      shadePlane,
      new T.MeshBasicMaterial({ map: shadeMap, color: 0x100608, transparent: true, depthWrite: false }),
      0,
      0.012,
      0,
    )
    m.rotation.x = -pi / 2
    return m
  })
  const cone = new T.ConeGeometry(1, 1, 4)
  function gloomMap() {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')
    const g = ctx.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, 'rgba(9, 4, 16, 0.95)')
    g.addColorStop(0.56, 'rgba(12, 5, 22, 0.88)')
    g.addColorStop(0.8, 'rgba(14, 6, 24, 0.46)')
    g.addColorStop(1, 'rgba(14, 6, 24, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    ctx.strokeStyle = 'rgba(4, 1, 10, 0.36)'
    ctx.lineWidth = 1.5
    for (let x = 2; x < 64; x += 5) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 42 + ((x * 7) % 14))
      ctx.stroke()
    }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  const gloomTex = gloomMap()
  const gloomGeo = new T.SphereGeometry(1, 20, 10, 0, pi * 2, 0, pi * 0.52)
  const palettes = [
    [0xe28738, 0x305367],
    [0x817195, 0x8d2835],
    [0xeed1a3, 0x24544a],
    [0x545160, 0x963e27],
  ]
  function character(index) {
    const [fur, coat] = palettes[index]
    const root = group(scene),
      body = group(root, 0, -0.18, 0),
      neck = group(body, 0, 1, 0)
    const head = group(neck, 0, 0.36, 0)
    oval(body, coat, 0, 0.43, 0, 0.54, 0.68, 0.44)
    oval(body, ivory, 0, 0.61, 0.27, 0.32, 0.53, 0.21)
    const eyes = [],
      arms = []
    oval(head, fur, 0, 0.02, 0, 0.72, 0.6, 0.59)
    for (const s of [-1, 1]) {
      const ear = group(head, s * 0.46, 0.48, 0)
      ear.rotation.z = -s * 0.39
      shape(ear, cone, fur, 0, 0, 0, 0.31, 0.68, 0.34)
      shape(ear, cone, 0xc26b63, 0, 0.07, 0.11, 0.18, 0.4, 0.21)
      const eye = group(head, s * 0.27, 0.06, 0.51)
      const bruise = group(eye, 0, -0.035, -0.015)
      bruise.rotation.z = -s * 0.19
      oval(bruise, 0x9a525b, 0, -0.04, -0.34, 1.06, 1, 0.9)
      oval(bruise, 0x613051, 0, 0, 0, 0.93, 0.87, 0.93)
      oval(bruise, 0x40233e, 0, -0.16, 0.45, 0.81, 0.52, 0.6)
      const lid = group(eye)
      const shut = oval(eye, dark, 0, 0, 0.078, 0.128, 0.016, 0.02)
      oval(lid, 0xffedbd, 0, 0, 0.01, 0.145, 0.155, 0.075)
      const pupil = oval(lid, dark, -s * 0.02, 0.002, 0.07, 0.084, 0.119, 0.038)
      const glint = oval(lid, 0xffffff, -0.045, 0.055, 0.11, 0.024, 0.027, 0.014)
      const brow = oval(eye, dark, 0, 0.185, -0.02, 0.135, 0.028, 0.034)
      brow.rotation.z = s * 0.19
      const cheek = oval(head, ivory, s * 0.116, -0.139, 0.502, 0.19, 0.128, 0.11)
      eyes.push({ lid, bruise, brow, ear, pupil, glint, cheek, s, shut })
      for (let k = 0; k < 2; k++)
        box(head, dark, s * 0.52, -0.113 - k * 0.082, 0.478, 0.41, 0.012, 0.012).rotation.z =
          s * (0.06 - k * 0.22)
      const arm = group(body, s * 0.425, 0.62, 0.03)
      oval(arm, coat, 0, -0.12, 0.16, 0.176, 0.19, 0.307).rotation.x = 0.55
      const elbow = group(arm, 0, -0.23, 0.34)
      oval(elbow, fur, 0, 0, 0.15, 0.13, 0.12, 0.22)
      const paw = group(elbow, 0, 0, 0.32)
      oval(paw, ivory, 0, 0, 0.07, 0.174, 0.155, 0.163)
      const toes = [-1, 0, 1].map((d) => oval(paw, ivory, 0.086 * d, 0.035, 0.18, 0.062, 0.088, 0.08))
      oval(paw, 0xc6716a, 0, -0.132, 0.09, 0.098, 0.027, 0.074)
      const pads = toes.map(toe => oval(toe, 0xd17f73, 0, -0.077, 0.01, 0.039, 0.016, 0.045))
      arms.push({ arm, elbow, paw, toes, pads })
      oval(body, 0xa2242e, s * 0.125, 0.843, 0.45, 0.14, 0.089, 0.063).rotation.z = s * 0.3
    }
    oval(body, brass, 0, 0.84, 0.51, 0.06, 0.06, 0.055)
    oval(head, 0x622f33, 0, -0.055, 0.622, 0.081, 0.053, 0.044)
    const mouth = oval(head, dark, 0, -0.24, 0.515, 0.075, 0.044, 0.043)
    const tongue = oval(head, 0xf06277, 0, -0.275, 0.548, 0.064, 0.078, 0.042)
    tongue.visible = false
    const fang = oval(head, 0xfff6e0, 0.078, -0.228, 0.546, 0.022, 0.026, 0.018)
    fang.visible = false
    const gloom = new T.Mesh(
      gloomGeo,
      new T.MeshBasicMaterial({ map: gloomTex, transparent: true, opacity: 0, depthWrite: false }),
    )
    gloom.position.set(0, 0.025, 0.018)
    gloom.scale.set(0.752, 0.625, 0.662)
    gloom.rotation.x = 0.22
    gloom.renderOrder = 2
    gloom.visible = false
    head.add(gloom)
    const tuft = group(head, 0, 0.574, 0.08)
    for (const s of [-1, 0, 1]) oval(tuft, fur, 0.087 * s, 0, 0, 0.085, 0.125, 0.09).rotation.z = -0.48
    const hat = group(head, 0, 0.54, 0)
    if (index % 2) {
      hat.rotation.z = index === 1 ? 0.18 : -0.15
      mesh(hat, new T.CylinderGeometry(0.56, 0.56, 0.052, 32), dark, 0, 0, 0)
      mesh(hat, new T.CylinderGeometry(0.32, 0.37, 0.32, 32), dark, 0, 0.16, 0)
      mesh(hat, new T.CylinderGeometry(0.37, 0.38, 0.078, 32), brass, 0, 0.095, 0)
    }
    const sweat = oval(head, 0x98dfea, 0.53, 0.15, 0.4, 0.042, 0.084, 0.043)
    return { root, body, neck, head, eyes, arms, hat, tuft, mouth, sweat, tongue, fang, gloom }
  }
  // Two rigid segments. The elbow bends toward the floor, the wrist keeps its own orientation.
  const V = T.Vector3
  const upperAxis = new V(0, -0.23, 0.34),
    lowerAxis = new V(0, 0, 0.32)
  const handAxis = new V(0, 0, 1)
  const upperNorm = upperAxis.clone().normalize()
  const reachA = upperAxis.length(),
    reachB = lowerAxis.length()
  const _rP = new V(), _rPole = new V(), _rUpper = new V(), _rLower = new V()
  const _rQ1 = new T.Quaternion(), _rQ2 = new T.Quaternion()
  const _aim = new V(), _tPos = new V(), _up = new V(0, 1, 0)
  const _pPath = new V(), _pContact = new V(), _from = new V(), _to = new V(), _hand = new V()
  const _defAnchor = new V(0.2, 0.32, 2.9), _sCenter = new V()
  const _palmE = new T.Euler(), _palmQ = new T.Quaternion(), _localQ = new T.Quaternion()
  function reach({ arm, elbow }, point, weight, bend = -1) {
    if (weight <= 0) return
    _rP.copy(point)
    arm.parent.worldToLocal(_rP).sub(arm.position)
    const d = Math.max(0.1, Math.min(_rP.length(), reachA + reachB - 0.001))
    _rP.normalize()
    _rPole.set(0.22, bend, 0.28)
    _rPole.addScaledVector(_rP, -_rPole.dot(_rP)).normalize()
    const along = (reachA ** 2 - reachB ** 2 + d * d) / (2 * d)
    _rUpper
      .copy(_rP)
      .multiplyScalar(along)
      .addScaledVector(_rPole, Math.sqrt(Math.max(0, reachA ** 2 - along ** 2)))
    _rLower.copy(_rP).multiplyScalar(d).sub(_rUpper)
    _rQ1.setFromUnitVectors(upperNorm, _rUpper.normalize())
    _rQ2.setFromUnitVectors(handAxis, _rLower.normalize())
    arm.quaternion.slerp(_rQ1, weight)
    elbow.quaternion.slerp(_rQ1.invert().multiply(_rQ2), weight)
  }
  const cats = palettes.map((_, i) => character(i))
  function texture() {
    const c = document.createElement('canvas')
    c.width = 128
    c.height = 180
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#ffdf9c'
    ctx.fillRect(0, 0, 128, 180)
    ctx.fillStyle = '#822636'
    ctx.fillRect(5, 5, 118, 170)
    ctx.strokeStyle = '#e7ad64'
    ctx.lineWidth = 2
    ctx.strokeRect(11, 11, 106, 158)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 7; j++) {
        ctx.fillStyle = i === 2 && j === 3 ? '#ffdf9c' : '#b0594b'
        ctx.save()
        ctx.translate(24 + i * 20, 24 + j * 22)
        ctx.rotate(0.785)
        ctx.fillRect(-5, -5, 10, 10)
        ctx.restore()
      }
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    return new T.MeshStandardMaterial({ map: tex })
  }
  const back = texture()
  const cardGeo = new T.PlaneGeometry(0.47, 0.66)
  const card = (p, x, y, z) => {
    const m = mesh(p, cardGeo, back, x, y, z)
    m.rotation.x = -pi / 2
    return m
  }
  const stock = box(scene, ivory, -0.45, 0, 0, 0.47, 1, 0.66)
  const top = card(scene, -0.45, 0.12, 0)
  const pile = card(scene, 0.33, 0.03, 0)
  const other = card(scene, 0.4, 0.02, 0.025)
  other.rotation.z = 0.24
  const shuffleCards = Array.from({ length: 18 }, () => card(scene, 0, 0, 0))
  const shadows = Array.from({ length: 8 }, () => {
    const mat = new T.MeshBasicMaterial({
      color: 0x081a17,
      map: shadeMap,
      transparent: true,
      depthWrite: false,
    })
    const m = mesh(scene, cardGeo, mat, 0, 0.014, 0)
    m.rotation.x = -pi / 2
    return m
  })
  const fly = Array.from({ length: 8 }, () => card(scene, 0, 0, 0))
  const fans = cats.map(() => Array.from({ length: 5 }, () => card(scene, 0, 0, 0)))
  const paperEdge = box(scene, ivory, 0, 0, 0, 0.47, 0.006, 0.66)
  const faceCanvas = document.createElement('canvas')
  faceCanvas.width = 256
  faceCanvas.height = 360
  const tex = new T.CanvasTexture(faceCanvas)
  tex.colorSpace = T.SRGBColorSpace
  const face = mesh(scene, cardGeo, new T.MeshBasicMaterial({ map: tex }), 0, 0, 0)
  let shown = -1
  function paint(card) {
    if (card === shown) return
    shown = card
    const c = faceCanvas.getContext('2d')
    c.fillStyle = '#fff3d0'
    c.fillRect(0, 0, 256, 360)
    c.fillStyle = [1, 2].includes(card % 4) ? '#ad2030' : '#191722'
    c.font = 'bold 78px Georgia'
    c.fillText(Xao.ranks[Xao.rank(card)], 18, 77)
    c.textAlign = 'center'
    c.font = '152px Georgia'
    c.fillText(Xao.label(card).slice(-1), 128, 247)
    c.textAlign = 'left'
    tex.needsUpdate = true
  }
  let w,
    h,
    last = -Infinity,
    wasAnimating = false,
    dirty = true,
    staticDirty = true,
    lastStateKey = '',
    renders = 0,
    staticUploads = 0,
    colorUploads = 0
  // The near paw is separate from the seated rig, whose head sits behind the POV camera.
  const grip = group(scene)
  oval(grip, ivory, 0.145, -0.085, -0.075, 0.183, 0.145, 0.13)
  oval(grip, 0xe28738, 0.315, -0.18, -0.16, 0.145, 0.25, 0.148).rotation.z = 0.75
  const cuff = group(grip, 0.43, -0.25, -0.17)
  cuff.rotation.z = 0.58
  mesh(cuff, new T.CylinderGeometry(0.215, 0.29, 3.6, 18), 0x305367, 0, -1.75, 0)
  mesh(cuff, new T.CylinderGeometry(0.229, 0.228, 0.066, 18), brass, 0, -0.02, 0)
  const thumb = oval(grip, ivory, 0, 0, 0, 0.068, 0.103, 0.067)
  const fingers = [-1, 0, 1].map((j) =>
    oval(grip, ivory, 0.045 + j * 0.073, 0.008, -0.16, 0.051, 0.125, 0.056),
  )
  // First-person forearms face into the table. They never need a private card face.
  const nearPaws = [-1, 1].map(s => {
    const wrist = group(scene)
    const sleeve = oval(wrist, palettes[0][1], 0.15 * s, 0.015, 0.93, 0.19, 0.17, 0.88)
    sleeve.rotation.y = s * 0.18
    oval(wrist, brass, 0.02 * s, 0, 0.133, 0.17, 0.16, 0.058)
    oval(wrist, ivory, 0, 0, 0, 0.17, 0.14, 0.18)
    for (let k = -1; k <= 1; k++)
      oval(wrist, ivory, k * 0.088, 0.01, -0.14, 0.066, 0.092, 0.09)
    return { wrist, sleeve, s }
  })
  // Keep the animated hierarchy as the source of transforms. Draw repeated opaque
  // meshes in batches, with a separate instance colour for each original mesh.
  // Static salon meshes only upload when quality detail changes.
  const isInRoom = (obj) => {
    let n = obj
    while (n) {
      if (n === salon.room) return true
      n = n.parent
    }
    return false
  }
  const solids = new T.MeshStandardMaterial({ roughness: 0.68 })
  const batches = new Map()
  scene.traverse((obj) => {
    if (!obj.isMesh || obj.material.transparent || !obj.material.isMeshStandardMaterial) return
    if (obj.material.map && obj.material !== back) return
    const geo = obj.geometry
    const isStatic = isInRoom(obj)
    const id = geo.type + JSON.stringify(geo.parameters) + (obj.material === back ? 'back' : '') + (isStatic ? 'S' : 'D')
    if (!batches.has(id))
      batches.set(id, { geo, items: [], material: obj.material === back ? back : solids, isStatic })
    batches.get(id).items.push(obj)
  })
  const groups = []
  for (const { geo, items, material, isStatic } of batches.values()) {
    if (items.length < 2) continue
    const batch = new T.InstancedMesh(geo, material, items.length)
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(isStatic ? T.StaticDrawUsage : T.DynamicDrawUsage)
    for (const item of items) item.layers.set(1)
    scene.add(batch)
    groups.push({ batch, items, geo, isStatic, colorCache: new Int32Array(items.length).fill(-1), lastCount: -1 })
  }
  function syncBatches() {
    scene.updateMatrixWorld()
    for (const g of groups) {
      const { batch, items, isStatic, colorCache } = g
      if (isStatic && !staticDirty) continue
      if (isStatic) staticUploads++
      let k = 0
      let colorChanged = false
      for (const item of items) {
        let node = item
        while (node && node.visible) node = node.parent
        if (node) continue
        batch.setMatrixAt(k, item.matrixWorld)
        const hex = item.material.color.getHex()
        if (colorCache[k] !== hex) {
          colorCache[k] = hex
          batch.setColorAt(k, item.material.color)
          colorChanged = true
        }
        k++
      }
      if (k !== g.lastCount) {
        g.lastCount = k
        colorChanged = true
      }
      batch.count = k
      batch.visible = k > 0
      batch.instanceMatrix.needsUpdate = true
      if (colorChanged && batch.instanceColor) {
        batch.instanceColor.needsUpdate = true
        colorUploads++
      }
    }
    staticDirty = false
  }
  scene.matrixWorldAutoUpdate = false
  const lod = new Map()
  function setQuality() {
    quality = profiles[selector.value]
    detail(quality.extra, quality.tex)
    const seg = quality.segments
    if (!lod.has(seg))
      lod.set(seg, seg === 20 ? sphere : new T.SphereGeometry(1, seg, Math.round(seg * 0.7)))
    for (const { batch, geo } of groups) if (geo === sphere) batch.geometry = lod.get(seg)
    w = 0
    dirty = staticDirty = true
  }
  selector.onchange = () => {
    setQuality()
    try {
      localStorage.setItem('vt.gfx', selector.value)
    } catch {}
  }
  setQuality()
  const heads = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ]
  const headVisible = [false, false, false, false]
  function draw(v, e, t, reduced, target, emotes = null, at = performance.now()) {
    const resized = w !== innerWidth || h !== innerHeight
    const nowTs = at
    const hasEmote = !!emotes?.some((em) => em && nowTs >= em.start && nowTs < em.start + em.dur)
    const stateKey = v ? `${v.rev}|${v.phase}|${v.turn}|${v.stock}|${v.pile}|${v.counts.join(',')}|${v.life.join(',')}|${reduced ? 1 : 0}|${hasEmote ? 1 : 0}` : 'menu'
    if (stateKey !== lastStateKey) {
      lastStateKey = stateKey
      dirty = true
    }
    const animating = !!e || hasEmote
    if (!resized && !dirty && !animating && !wasAnimating) {
      if (!v || quality.idle === 0 || nowTs - last < 1000 / quality.idle - 0.5) return
    }
    wasAnimating = animating
    dirty = false
    last = nowTs
    if (resized) {
      w = innerWidth
      h = innerHeight
      const ratio = Math.min(devicePixelRatio || 1, quality.dpr, Math.sqrt(quality.pixels / Math.max(1, w * h)))
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ratio = w / h,
      compact = ratio < 0.91,
      n = v?.life.length || 4,
      me = v?.i || 0
    const call = e?.type === 'call',
      deal = e?.type === 'deal',
      play = e?.type === 'play',
      pass = e?.type === 'pass'
    // Cut on the movement of the card. The two-shot is independent of seat distance.
    const ramp = (a, b) => ease((t - a) / (b - a))
    const out = call && !v.life[e.loser]
    const shot = out ? Xao.duel.out : Xao.duel.first
    const ownLoss = call && e.loser === me && !reduced
    const pov = ownLoss && t >= 2290 && t < shot.povEnd
    const returnAt = ownLoss && out ? shot.povEnd : shot.wide
    const cinematic = call && !reduced && t >= 1800 && t < returnAt
    const spectator = !!v && !v.life[me] && (!call || reduced || t >= returnAt)
    const sideHit = call && e.lifeBefore === 1 ? -1 : 1
    const impact = t - shot.hit
    const kick = impact - shot.hold
    const after = (a,b) => ease((kick - a) / (b - a))
    const recoil = cinematic ? after(0, 165) * (1 - after(275, 765)) : 0
    const sway = out && cinematic ? sin((t - 3100) / 140) * ramp(3090, 3370) * (1 - ramp(3970,4550)) : 0
    const dizzy = out ? ramp(3080, 3730) : 0
    const slump = out ? ramp(3740, 4390) : 0
    const plunge = out ? clamp((t - 4310) / (shot.land - 4310)) ** 2 : 0
    const rebound = out ? sin(pi * clamp((t - shot.land) / 175)) : 0
    const intro = call && !reduced && t < 920
    const insert = call && !reduced && t >= 920 && t < 1800
    const frozen = call ? Math.min(shot.hold, Math.max(0, impact)) : 0
    const clock = reduced ? 0 : call ? (t - frozen) * 0.001 : last * 0.001
    const hit = cinematic ? sin(clamp(kick / 172) * pi * 3) * (1 - clamp(kick / 172)) : 0
    const baseY = compact ? 0.55 : 0.42
    const shotDistance = Math.max(4.52, 4.64 / ratio)
    const pullback = out ? ramp(3880, 4780) : ramp(3500, returnAt)
    const wind = cinematic ? ramp(2160, shot.hit - 195) * (1 - ramp(shot.hit - 195, shot.hit)) : 0
    const strike = cinematic ? ramp(shot.hit - 205, shot.hit) * (1 - after(0, 390)) : 0
    const fov = pov ? Math.min(101, Math.max(64, 2 * Math.atan(0.54 / ratio) * 180 / pi)) : 39
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const aim = _aim.set(0, baseY, 0)
    camera.position.set(0, 3.25, 6.4)
    if (intro) {
      const dive = ramp(600, 925)
      const d = Math.max(1.9, 1.54 / ratio)
      camera.position.set(
        0.33 * dive,
        1.52 + (d - 1.52) * dive,
        Math.max(3.55, 2.45 / ratio) * (1 - dive) + d * 0.53 * dive,
      )
      aim.set(0.33 * dive, 0.95 * (1 - dive), 0)
    } else if (call && !reduced && t >= 920 && t < 1800) {
      const follow = ramp(950, 1450)
      const x = 0.33 + 0.47 * follow
      const d = Math.max(1.9, 1.54 / ratio) - 0.17 * ramp(950, 1750)
      camera.position.set(x, d, 0.53 * d)
      aim.set(x, 0.06, 0)
    } else if (pov) {
      // The chin dips first, then the shoulders give way. Keep a small near-plane
      // clearance even during the downward acceleration and the contact bounce.
      const pan = sideHit * (0.54 * recoil + 0.085 * sway)
      camera.position.set(
        -pan * 0.31,
        1.16 + 0.08 * recoil - 0.18 * dizzy - 0.28 * slump - 0.39 * plunge + 0.035 * rebound,
        1.96 - (compact ? 0.34 : 0.46) * strike + 0.28 * dizzy - 0.12 * slump - 0.32 * plunge,
      )
      aim.set(-pan, 1.03 - 0.17 * recoil - 0.86 * dizzy - 0.16 * slump, 0.13 + 1.32 * dizzy + 0.23 * plunge)
    } else if (cinematic) {
      const close = 1 - ramp(2080, 2550)
      const focus = sideHit * close * 0.68
      camera.position.set(
        focus + 0.009 * hit,
        1.53 + 0.55 * pullback,
        shotDistance * (1 - 0.3 * close + 0.16 * pullback),
      )
      aim.set(focus + 0.006 * hit, 0.92 + 0.23 * close - 0.18 * pullback + 0.008 * hit, 0)
    } else if (call && !reduced) {
      const settle = 1 - ramp(returnAt, e.ms)
      if (spectator && ownLoss) {
        camera.position.y -= 0.53 * settle
        aim.y -= 0.18 * settle
      }
      camera.position.z -= 0.48 * settle
      camera.position.y -= 0.22 * settle
    }
    camera.lookAt(aim)
    if (pov) camera.rotateZ(sideHit * (0.18 * recoil + 0.058 * sway + 0.04 * hit + 0.09 * plunge))
    const drama = call && !reduced ? ramp(0, 220) * (1 - ramp(returnAt - 80, e.ms)) : 0
    key.intensity = 2.1 + 0.62 * drama
    rim.intensity = 2.5 + 2.2 * drama
    lamp.intensity = 14 - 6 * drama
    scene.fog.near = camera.position.distanceTo(aim) + 0.4
    scene.fog.far = scene.fog.near + 12 - 5.3 * drama
    const stacked = pass && e.recycle && t < 1600
    const mixing = !reduced && ((deal && t < 1200) || stacked)
    const beforeDraw = (pass || (call && e.draw)) && t < e.ms - 420
    const amount = deal
      ? 52 - Math.max(0, Math.min(13 * n, Math.floor((t - 1200) / 65) + 1))
      : (v?.stock ?? 20) + (beforeDraw && !stacked ? 1 : 0)
    stock.visible = top.visible = amount > 0 && !mixing
    stock.scale.y = 0.006 * amount
    stock.position.y = stock.scale.y / 2
    top.position.y = stock.scale.y + 0.01
    top.position.x = -0.45
    top.rotation.z = 0
    shuffleCards.forEach((m, j) => {
      const count = Math.min(18, amount + (stacked ? 1 : 0))
      m.visible = mixing && j < count
      if (!m.visible) return
      const s = j % 2 ? 1 : -1,
        start = stacked ? 400 : 0
      const x = clamp((t - start) / 1200)
      const join = stacked ? ease(t / 400) : 1
      const spread = ease((x - 0.208) / 0.208) * (1 - ease((x - 0.417 - (j / count) * 0.22) / 0.155))
      const height = amount * 0.006
      m.position.set(
        -0.45 + 0.79 * (1 - join) + s * (0.32 * spread + 0.042 * (1 - ease(x / 0.208))),
        0.025 + (j / count) * height + spread * (0.18 + 0.04 * s) + 0.18 * sin(join * pi),
        0.05 * s * spread,
      )
      m.rotation.set(-pi / 2, 0.18 * s * spread, 0.11 * s * spread)
    })
    pile.visible = !!v?.pile && (!play || v.pile > 1 || reduced)
    other.visible = (v?.pile || 0) > (play ? 2 : 1) || (stacked && !mixing)
    paperEdge.visible = false
    face.visible = false
    face.scale.setScalar(1)
    pile.position.set(0.33, 0.03, 0)
    pile.rotation.set(-pi / 2, 0, 0)
    if (call && (reduced || t < 1800)) {
      // Both faces use the same long edge and opposite normals. No face can be seen before 90Â°.
      const angle = pi * (reduced ? Number(t >= 1200) : ramp(950, 1450))
      pile.visible = angle < pi / 2
      face.visible = !pile.visible
      const sheet = pile.visible ? pile : face
      if (face.visible) paint(e.card)
      sheet.position.set(0.565 - 0.235 * cos(angle), 0.03 + 0.235 * sin(angle), 0)
      sheet.rotation.set(-pi / 2, angle - (pile.visible ? 0 : pi), 0)
      paperEdge.visible = Math.abs(cos(angle)) < 0.12
      paperEdge.position.copy(sheet.position)
      paperEdge.rotation.z = -angle
    } else if (cinematic) {
      pile.visible = other.visible = top.visible = stock.visible = false
    }
    const positions = []
    const lag = cinematic ? after(95, 260) * (1 - after(365, 925)) : 0
    const flinch = cinematic ? ramp(shot.hit - 70, shot.hit) * (1 - after(195, 355)) : 0
    const brace = cinematic ? ramp(1800, 2220) * (1 - ramp(shot.hit - 50, shot.hit)) : 0
    const compress = cinematic ? ramp(shot.hit - 20, shot.hit) * (1 - after(0, 85)) : 0
    const bodyLag = cinematic ? after(75, 245) * (1 - after(385, 885)) : 0
    const brush = cinematic && out ? ramp(4730, 4930) * (1 - ramp(5210, 5440)) : 0
    const plea = cinematic && out ? ramp(1860, 2190) * (1 - ramp(2340, 2570)) : 0
    const widthScale = Math.min(1, ratio * 1.17)
    const ownEm = !pov && !spectator && !call && !deal && !(play && e.i === me) && !(pass && e.i === me)
      ? emotes?.[me]
      : null
    const ownTe = ownEm ? nowTs - ownEm.start : -1
    const ownW = ownEm && ownTe >= 0 && ownTe < ownEm.dur
      ? smoother(ownTe / 240) * (1 - smoother((ownTe - (ownEm.dur - 320)) / 320))
      : 0
    nearPaws.forEach(({wrist, sleeve, s}) => {
      if (pov || spectator) {
        wrist.visible = true
        sleeve.material = colors.get(palettes[me][1])
        const down = s === 1 ? ramp(3370, 4120) : ramp(3760, 4200)
        const scale = spectator ? widthScale : 1
        wrist.scale.setScalar(scale)
        wrist.position.set(
          s * (spectator ? 0.87 * scale : 0.38 - 0.17 * down),
          spectator ? 0.15 * scale : 0.15 + (1 - down) * (s > 0 ? 0.41 : 0.31 + 0.16 * plea),
          spectator ? 2.54 : 1.38 + 0.16 * down,
        )
        wrist.rotation.set(spectator ? 0 : (1 - down) * 0.28, s * 0.18, 0)
        return
      }
      if (ownW <= 0.004 || (ownEm.kind === 'taunt' && s !== 1)) {
        wrist.visible = false
        return
      }
      sleeve.material = colors.get(palettes[me][1])
      wrist.scale.setScalar(1)
      const mot = reduced ? 0 : 1
      if (ownEm.kind === 'taunt') {
        wrist.visible = true
        wrist.position.set(0.44 + 0.06 * sin(ownTe * 0.015) * mot * ownW, -0.28 + 0.56 * ownW, 1.44)
        wrist.rotation.set(0.32 * ownW, 0.14, 0.28 * sin(ownTe * 0.018) * mot * ownW)
      } else if (ownEm.kind === 'scared') {
        const ownTremble = smoother(ownTe / 190) * (1 - smoother((ownTe - 1360) / 220)) * ownW
        wrist.visible = ownTremble > 0.004
        if (!wrist.visible) return
        const sh = sin(ownTe * 0.052) * mot * ownTremble
        const mc = cos(ownTe * 0.078) * mot * ownTremble
        wrist.position.set(s * (0.42 - 0.06 * ownTremble) + 0.014 * sh, -0.28 + 0.54 * ownTremble + 0.01 * mc, 1.44)
        wrist.rotation.set(0.42 * ownTremble, s * 0.24, s * (-0.18 * ownTremble + 0.04 * sh))
      } else {
        let ownChuckle = 0
        if (!reduced) {
          for (const c0 of [320, 650, 980]) {
            const u = (ownTe - c0) / 240
            if (u > 0 && u < 1) ownChuckle += sin(pi * u) ** 2
          }
        }
        wrist.visible = true
        wrist.position.set(s * (0.36 - 0.1 * ownW), -0.3 + 0.42 * ownW + 0.025 * ownChuckle * ownW, 1.48)
        wrist.rotation.set(0.18 * ownW, s * 0.34 * ownW, s * (-0.22 * ownW - 0.05 * ownChuckle * ownW))
      }
    })
    cats.forEach(({ root, body, neck, head, eyes, arms, hat, tuft, mouth, sweat, tongue, fang, gloom }, i) => {
      const slot = v ? Xao.distance(v,me,i) : i
      const side = slot - n / 2
      const width = Math.min(2.18, ratio * 1.98)
      const x = slot ? side * width : 0,
        z = slot ? -2.25 + Math.abs(side) * 0.86 : 2.3
      positions[i] = [x * 0.83, z * 0.73]
      const victim = call && e.loser === i
      const striker = call && i === (e.lie ? e.i : e.last)
      const caller = intro && e.i === i
      const seatedSelf = spectator && !slot
      root.visible =
        !insert &&
        (v || i !== 2) &&
        i < n &&
        (cinematic ? (victim && !pov) || striker : intro ? caller : slot !== 0 || seatedSelf)
      const lean = striker ? strike : 0
      root.position.set(
        pov ? 0 : cinematic ? sideHit * (victim ? 0.79 : -0.79 + lean * 0.14) : caller ? 0 : x,
        pov ? 0.26 * lean : 0.045 * lean,
        pov ? 0.48 * lean : cinematic ? -0.16 + lean * 0.23 : caller ? -0.56 : seatedSelf ? (compact ? 3.52 : 3.75) + 1.23 * widthScale : z,
      )
      root.rotation.y = pov ? 0 : cinematic ? sideHit * (victim ? -0.44 : 0.61) : caller ? 0.13 : seatedSelf ? pi : -side * 0.38
      // Turn the fallen torso slightly away from the other actor as it drops.
      if (cinematic && victim && out) root.rotation.y += 0.31 * sideHit * slump
      const size = cinematic || caller ? 1 : widthScale
      root.scale.setScalar(size)
      const oldLife = victim ? (e.lifeBefore ?? (e.empty ? 2 : v.life[i] + 1)) : (v?.life[i] ?? 2)
      const life = victim && kick < 0 ? oldLife : (v?.life[i] ?? 2)
      const fall = life === 0 ? (victim && !reduced ? 0.32 * slump + 0.68 * plunge : 1) : 0
      const collapse = life === 0 ? (victim && !reduced ? 0.42 * ramp(3870,4380) + 0.58 * plunge : 1) : 0
      const bounce = victim && !reduced && life === 0 ? 0.048 * rebound : 0
      const introPose = caller ? ramp(20, 170) * (1 - ramp(180, 350)) : 0
      const point = caller ? ramp(350, 505) * (1 - ramp(600, 765)) : 0
      const tension = victim ? brace : 0
      const guard = victim && life === 1 && !reduced ? ramp(3130, 3510) * (1 - ramp(3650, 4140)) : 0
      const fluster = victim ? 0.105 * plea * sin((t - 1850) / 63) : 0
      const move = (seat) => !reduced && play && e.i === seat
      const breathing = 0.014 * sin(clock * 1.7 + i) * (cinematic || fall || reduced ? 0 : 1)
      const em = emotes?.[i]
      const te = em ? nowTs - em.start : -1
      const duelFade = victim || striker || caller ? (reduced ? 0 : 1 - ease(t / 200)) : 1
      const env = em && te >= 0 && te < em.dur && !fall
        ? smoother(te / 300) * (1 - smoother((te - (em.dur - 360)) / 360)) * duelFade
        : 0
      const armEnv = em && te >= 0 && te < em.dur && !fall
        ? ease(te / 380) * (1 - ease((te - (em.dur - 420)) / 420)) * duelFade
        : 0
      const emKind = env > 0.004 ? em.kind : ''
      const mot = reduced ? 0 : 1
      const swayA = emKind === 'taunt' ? sin((te - 120) * 0.011) * mot : 0
      const swayLag = emKind === 'taunt' ? sin((te - 195) * 0.011) * mot : 0
      const trembleW = emKind === 'scared' ? ease(te / 380) * (1 - ease((te - 1260) / 380)) * duelFade : 0
      const peekW = emKind === 'scared' ? smoother((te - 1380) / 260) * (1 - smoother((te - 1820) / 300)) * duelFade : 0
      const shiver = sin(te * 0.052) * mot * trembleW
      const micro = cos(te * 0.056) * mot * trembleW
      let chuckle = 0
      if (emKind === 'hehe' && !reduced) {
        for (const c0 of [320, 650, 980]) {
          const u = (te - c0) / 240
          if (u > 0 && u < 1) chuckle += sin(pi * u) ** 2
        }
      }
      body.position.set(
        0,
        -0.18 +
          breathing +
          fall * 0.48 +
          bounce +
          0.055 * tension +
          (emKind === 'taunt' ? 0.028 * env : emKind === 'scared' ? 0.045 * trembleW : emKind === 'hehe' ? 0.026 * chuckle * env : 0),
        0,
      )
      body.rotation.set(
        fall * 1.17 +
          0.07 * point +
          0.11 * brush * Number(striker) +
          (emKind === 'scared' ? -0.09 * trembleW : emKind === 'hehe' ? (0.065 + 0.035 * chuckle) * env : 0),
        victim ? sideHit * (0.1 * bodyLag + 0.055 * sway) : striker ? sideHit * (-wind * 0.64 + strike * 0.14) : 0,
        (victim ? sideHit * (-0.105 * bodyLag + 0.085 * sway) : 0) +
          0.05 * introPose +
          (emKind === 'taunt' ? 0.045 * env * swayA : 0),
      )
      neck.rotation.set(
        0.3 * collapse -
          0.1 * tension +
          (striker ? brush * 0.22 : 0) +
          (emKind === 'taunt'
            ? -0.08 * env
            : emKind === 'scared'
              ? 0.08 * trembleW - 0.04 * peekW
              : emKind === 'hehe'
                ? (0.21 + 0.03 * chuckle) * env
                : 0),
        (cinematic
          ? victim
            ? sideHit * (0.36 * recoil + 0.1 * sway) + fluster
            : sideHit * ((pov ? 0 : -0.07) + 0.42 * wind)
          : reduced || fall
            ? 0
            : 0.06 * sin(clock * 0.97 + i)) +
          (emKind === 'taunt' ? 0.09 * env * swayA : emKind === 'scared' ? 0.032 * shiver + 0.12 * peekW : 0),
        0,
      )
      const shade = occlusion[i]
      shade.visible = root.visible
      shade.position.set(
        root.position.x + sin(root.rotation.y) * fall * 1.1,
        0.012,
        root.position.z + size * (0.35 + fall * 0.73),
      )
      shade.scale.set(size * 2.16, size * (1.35 + fall * 0.36), 1)
      shade.material.opacity = 0.7 + fall * 0.16
      head.rotation.z =
        (victim ? sideHit * (-0.26 * recoil + 0.065 * tension - 0.11 * sway) : caller ? -0.07 * point : 0) +
        (emKind === 'taunt'
          ? env * (0.16 + 0.14 * swayLag)
          : emKind === 'scared'
            ? 0.028 * micro - 0.08 * peekW
            : emKind === 'hehe'
              ? -0.06 * env
              : 0)
      head.scale.x = 1 - (victim ? 0.065 * compress : 0)
      const drift = victim ? sideHit * (lag + 0.34 * sway) : 0
      hat.rotation.z = (i === 1 ? 0.18 : -0.15) - 0.27 * drift - (emKind === 'taunt' ? 0.12 * env * swayLag : 0)
      hat.position.y = 0.54 + 0.074 * Math.abs(drift)
      tuft.rotation.z = -0.33 * drift - (emKind === 'taunt' ? 0.16 * env * swayLag : 0)
      const scareSweat = emKind === 'scared' && trembleW > 0.08
      sweat.visible = tension > 0.01 || scareSweat
      sweat.position.y =
        tension > 0.01 ? 0.24 - 0.23 * ramp(1930, 2700) : scareSweat ? 0.24 - 0.22 * ((te % 720) / 720) : 0.24
      tongue.visible = false
      fang.visible = false
      gloom.visible = emKind === 'hehe' && root.visible && env > 0.005
      gloom.material.opacity = emKind === 'hehe' ? 0.84 * env : 0
      mouth.position.set(0, -0.24, 0.515)
      mouth.rotation.set(0, 0, 0)
      mouth.scale.y = 0.035 + 0.082 * tension + 0.012 * guard * sin(t/22) + 0.088 * point + (victim ? 0.05 * recoil : 0)
      mouth.scale.x = 0.078 - 0.036 * tension
      if (emKind === 'taunt') {
        const tongueW = smoother((te - 130) / 180) * (1 - smoother((te - 1680) / 230)) * env
        mouth.scale.x += 0.022 * env
        mouth.scale.y += 0.032 * tongueW
        if (tongueW > 0.02) {
          const wag = sin(te * 0.022) * mot
          tongue.visible = true
          tongue.position.set(0.018 * wag * tongueW, -0.258 - 0.062 * tongueW, 0.532 + 0.056 * tongueW)
          tongue.scale.set(0.072 * (0.55 + 0.45 * tongueW), 0.11 * tongueW, 0.05 * tongueW)
          tongue.rotation.set(0.36 * tongueW + 0.14 * sin(te * 0.031) * mot, 0, 0.18 * wag * tongueW)
        }
      } else if (emKind === 'scared') {
        mouth.scale.x = mouth.scale.x * (1 - 0.18 * trembleW) + 0.01 * micro + 0.038 * peekW
        mouth.scale.y = (mouth.scale.y + 0.042 * trembleW + 0.008 * shiver) * (1 - 0.32 * peekW)
        mouth.rotation.z = -0.11 * peekW
      } else if (emKind === 'hehe') {
        mouth.scale.x += 0.088 * env
        mouth.scale.y = Math.max(0.024, mouth.scale.y * (1 - 0.28 * env) + 0.006 * chuckle * env)
        mouth.position.set(0.024 * env, -0.24 + 0.008 * env, 0.515 + 0.026 * env)
        mouth.rotation.z = 0.15 * env
        if (env > 0.25) {
          fang.visible = true
          fang.scale.set(0.026 * env, 0.03 * env, 0.02 * env)
          fang.position.set(0.084, -0.228 + 0.004 * chuckle, 0.562)
        }
      }
      eyes.forEach(({ lid, bruise, brow, ear, pupil, glint, cheek, s, shut }, j) => {
        const bruised = life === 0 || (life === 1 && j === 0)
        const fresh = victim && !reduced && (oldLife === 2 || j === 1)
        const bloom = bruised ? (fresh ? ramp(3090, life === 0 ? 3420 : 3510) : 1) : 0
        bruise.visible = bloom > 0
        bruise.scale.set(0.224 * bloom, 0.21 * bloom, 0.079 * bloom)
        const blink = clock > 0 && !call && !emKind && (clock + i * 0.8) % 4 < 0.12
        const squint = victim ? flinch : 0
        let lidY =
          blink || fall || squint > 0.98 || bloom > 0.73
            ? 0.055
            : Math.max(0.05, (1 + 0.16 * tension) * (1 - 0.76 * bloom) * (1 - squint))
        const focus = cinematic
          ? victim
            ? sideHit * (-0.04 + 0.065 * sway)
            : pov ? 0 : 0.04 * sideHit
          : v && v.turn != null && !reduced
            ? Math.sign(Xao.distance(v,me,v.turn) - slot) * 0.025
            : 0
        pupil.position.x = focus - s * 0.02
        glint.position.set(pupil.position.x - 0.024, 0.055, 0.11)
        glint.scale.set(0.024, 0.027, 0.014)
        pupil.scale.x = 0.084 - 0.036 * tension
        pupil.scale.y = 0.119 - 0.025 * tension
        brow.position.y = 0.185 + 0.077 * tension - 0.04 * squint
        brow.rotation.z = s * (0.19 - 0.53 * tension + 0.2 * point)
        ear.rotation.z = -s * 0.39
        let shutRot = -s * 0.17
        if (emKind === 'taunt' && !bruised) {
          if (life >= 2 && j === 1) {
            const winkW = smoother((te - 80) / 150) * (1 - smoother((te - 1760) / 220)) * env
            lidY *= 1 - 0.94 * winkW
            shutRot = 0.24
            brow.position.y -= 0.025 * winkW
            brow.rotation.z += s * 0.18 * winkW
          } else {
            lidY *= 1 + 0.14 * env
            brow.position.y += 0.045 * env
            brow.rotation.z -= s * 0.28 * env
          }
        } else if (emKind === 'scared' && !bruised) {
          lidY = lidY * (1 + 0.26 * trembleW) * (1 - 0.36 * peekW)
          pupil.scale.x *= 1 - 0.44 * trembleW
          pupil.scale.y *= 1 - 0.44 * trembleW
          pupil.position.x += 0.042 * peekW
          glint.position.x = pupil.position.x - 0.024
          brow.position.y += 0.082 * trembleW + (j ? 0.045 : -0.025) * peekW
          brow.rotation.z += -s * 0.52 * trembleW + s * 0.22 * peekW
        } else if (emKind === 'hehe' && !bruised && !fall) {
          lidY = Math.max(0.16, lidY * (1 - 0.58 * env))
          brow.position.y -= 0.052 * env
          brow.rotation.z += s * 0.34 * env
          pupil.scale.x *= 1 - 0.18 * env
          pupil.scale.y *= 1 - 0.15 * env
          glint.position.set(pupil.position.x - 0.01 * (1 - env), 0.055 - 0.032 * env, 0.11 + 0.062 * env)
          glint.scale.set(0.024 * (1 + 0.72 * env), 0.027 * (1 + 1.2 * env), 0.014)
        }
        lid.scale.y = lidY
        shut.visible = lid.scale.y < 0.12
        shut.rotation.z = shutRot
        lid.visible = !shut.visible
        ear.rotation.x =
          0.12 * sin(clock * 1.3 + j) * (reduced || call ? 0 : 1) +
          drift * 0.65 +
          tension * 0.22 +
          (emKind === 'taunt' ? 0.16 * env * swayLag : emKind === 'scared' ? -0.24 * trembleW : 0)
        if (emKind === 'scared') ear.rotation.z = -s * (0.39 + 0.28 * trembleW)
        cheek.scale.x = 0.19 * (1 - (victim && s === -sideHit ? 0.08 * compress : 0))
      })
      arms.forEach(({ arm, elbow, paw, toes, pads }, j) => {
        const active = striker && j === (sideHit > 0 ? 1 : 0)
        const toss = move(i) && j === 1 ? sin(pi * clamp(t / 430)) : 0
        const wave = pass && e.i === i && !reduced && j === 1 ? sin(pi * clamp(t / 180)) : 0
        const freeArm =
          (1 - toss) *
          (1 - wave) *
          (1 - plea) *
          (1 - brush) *
          (1 - guard) *
          (1 - fall) *
          (1 - Math.max(wind, strike)) *
          (1 - Math.max(introPose, point))
        const wTaunt = emKind === 'taunt' && j === 1 ? armEnv * freeArm : 0
        const wScare = emKind === 'scared' ? trembleW * freeArm : 0
        const wHehe = emKind === 'hehe' ? armEnv * freeArm : 0
        arm.rotation.set(
          -(active ? wind * 0.72 + strike * 0.9 : 0) -
            toss * 0.46 -
            wave * 1.4 -
            (j ? point * 0.87 + introPose * 0.82 : 0) -
            0.66 * wTaunt -
            (0.62 + 0.015 * micro) * wScare -
            (0.16 + 0.03 * chuckle) * wHehe,
          (active ? -wind * 0.32 : j ? -point * 0.33 : 0) +
            0.34 * wTaunt +
            (j ? -0.24 : 0.24) * wScare +
            (j ? -0.28 : 0.28) * wHehe,
          0,
        )
        elbow.rotation.set(
          -(active ? wind * 0.91 : 0) -
            wave * 0.65 -
            0.62 * wTaunt -
            (0.68 + 0.025 * shiver) * wScare -
            (0.24 + 0.035 * chuckle) * wHehe,
          0,
          0,
        )
        paw.rotation.set(
          (active ? -0.35 * wind : 0) + 0.44 * wave + 0.3 * wTaunt + 0.26 * wScare,
          0,
          (j ? 1.2 * wave - 0.64 * point : 0) +
            0.38 * sin(te * 0.015) * mot * wTaunt +
            ((j ? -0.2 : 0.2) + 0.05 * shiver) * wScare +
            (j ? -0.26 : 0.26) * wHehe,
        )
        toes.forEach((toe, k) => {
          pads[k].visible = active && (wind > 0 || strike > 0)
          const extend = j && k === 0 ? point : 0
          toe.position.x = (k - 1) * (0.086 + (active ? 0.029 * (wind + strike) : 0))
          toe.scale.z = 0.08 + 0.104 * extend
          toe.position.z = 0.18 + 0.086 * extend - 0.043 * toss
          toe.position.y = 0.035 - 0.058 * toss
          toe.rotation.x = -0.24 * toss
        })
        arm.visible = !seatedSelf
        if (victim && plea)
          reach(arms[j], root.localToWorld(_tPos.set(j ? 0.43 : -0.43, 0.92, 0.59)), plea)
        if (striker && brush) {
          const sweep = sin((t - 4930) / 56) * 0.13
          reach(arms[j], root.localToWorld(_tPos.set((j ? 1 : -1) * (0.118 + sweep), j ? 0.53 : 0.29, 0.64)), brush)
        }
        if (j === 0 && guard) reach(arms[j], head.localToWorld(_tPos.set(-0.49, -0.33, 0.45)), guard)
        if (caller && j === 1)
          reach(
            arms[j],
            root.localToWorld(_tPos.set(0.48, 0.153, 0.69)),
            ramp(180, 350) * (1 - ramp(350, 500)),
          )
        if (fall) reach(arms[j], root.localToWorld(_tPos.set(j ? 0.32 : -0.32, 0.155, 1.13)), fall)
      })
      fans[i].forEach((m, k) => {
        const cards = deal
          ? Math.max(0, 1 + Math.floor((t - 1620 - Xao.distance(v,v.opener,i,v.dir) * 65) / (65 * n)))
          : v?.counts[i] || 0
        // Keep the held fan visible through the entire two-shot. Stagger
        // the release and keep every back facing up, including at the POV cut.
        const release = cinematic && victim && out
        m.visible = !!v && i < n && k < cards && (release || (slot !== 0 && !cinematic && !intro && !insert))
        if (!m.visible) return
        const flight = clamp((t - 3310 - k * 32) / 330)
        const drop = life === 0 ? (release ? flight : 1) : 0
        const offset = k - (Math.min(5, cards) - 1) * 0.5
        const startX = pov ? 0.37 : sideHit * 1.03
        const endX = pov ? 0.32 : sideHit * 1.49
        const spread = offset * (0.075 + 0.096 * drop)
        const y = release ? (pov ? 0.56 : 0.39 + plea * 0.42) : 0.44 * size
        const startZ = pov ? 1.26 : 0.46
        const endZ = pov ? 1.02 : 1.07
        m.position.set(
          release ? startX + (endX - startX) * ease(drop) + spread : x * 0.88 + spread - drop * size * 0.59,
          0.038 + k * 0.005 + y * (1 - drop * drop),
          (release ? startZ + (endZ - startZ) * drop : z * 0.72 + drop * 0.63) + k * 0.012,
        )
        const tilt = -0.33 - (pi / 2 - 0.33) * drop
        m.rotation.set(tilt, 0, offset * (-0.15 + 0.32 * drop))
        m.scale.setScalar(size * (pov ? 0.55 : 0.78))
      })
    })
    if (cinematic && (wind || strike)) {
      const hitter = cats[e.lie ? e.i : e.last]
      const arm = hitter.arms[sideHit > 0 ? 1 : 0]
      const swing = ramp(shot.hit - 195, shot.hit)
      const weight = ramp(2160, shot.hit - 195) * (1 - after(0, 325))
      const path = pov
        ? _pPath.set((compact ? 0.61 : 0.91) * sideHit, 0.91, compact ? 0.59 : 0.42)
        : _pPath.set(-0.84 * sideHit, 0.92, 0.55)
      const contact = pov
        ? _pContact.set((compact ? 0.045 : 0.14) * sideHit, 1.1, 1.29)
        : cats[e.loser].head.localToWorld(_pContact.set(-0.62 * sideHit, -0.23, 0.38))
      path.lerp(contact, swing)
      path.z += (pov ? 0.04 : 0.24) * sin(swing * pi)
      path.y += 0.075 * sin(swing * pi)
      reach(arm, path, weight, -0.42)
      // Counter-rotate the forearm so the pads lead the stroke, not the knuckles.
      const palm = _palmQ.setFromEuler(_palmE.set(-pi / 2, sideHit * (pov ? -0.35 : 1.33), -sideHit * 0.16, 'YXZ'))
      const local = arm.elbow.getWorldQuaternion(_localQ).invert().multiply(palm)
      arm.paw.quaternion.slerp(local, weight)
    }
    grip.visible = false
    camera.updateMatrixWorld()
    const up = _up
    const screenAnchor = (rect) => {
      const center = _sCenter.set(
        ((rect.left + rect.width * 0.5) * 2) / w - 1,
        1 - ((rect.top + rect.height * 0.5) * 2) / h,
        0.5,
      )
      const depth = (0.47 * h) / (2 * rect.width * Math.tan((camera.fov * pi) / 360))
      const eye = center.unproject(camera).applyMatrix4(camera.matrixWorldInverse)
      const scale = Math.min(1, 2.8 / depth)
      return {
        point: eye.multiplyScalar((-depth * scale) / eye.z).applyMatrix4(camera.matrixWorld),
        scale,
      }
    }
    if (pass && e.i === me && !reduced && t < 180) {
      grip.visible = true
      grip.quaternion.copy(camera.quaternion)
      grip.position.set(0.55, 0.32 + 0.42 * sin((pi * t) / 180), 2.68)
      grip.scale.setScalar(0.82)
      grip.rotateZ(sin((pi * t) / 180) * 0.5)
    }
    fly.forEach((m, index) => {
      m.visible = shadows[index].visible = false
      if (reduced || !v) return
      let seat,
        ordinal = -1,
        u,
        fromX = -0.45,
        fromZ = 0,
        toX,
        toZ
      if (deal) {
        const j = Math.floor((t - 1200) / 65) - index
        if (j < 0 || j >= n * 13) return
        seat = Xao.seatAt(v.order,v.opener,v.dir*j,n)
        ordinal = Math.floor(j / n)
        u = (t - 1200 - j * 65) / 420
        ;[toX, toZ] = positions[seat]
      } else if (index === 0 && (play || pass || (call && e.draw))) {
        seat = call ? e.loser : e.i
        u = play ? t / 520 : (t - e.ms + 420) / 420
        if (play) {
          ;[fromX, fromZ] = positions[seat]
          toX = 0.33
          toZ = 0
        } else [toX, toZ] = positions[seat]
      } else return
      if (u < 0 || u > 1) return
      const own = seat === me
      const from = _from.set(fromX, 0.04 + (play ? 0.3 : stock.scale.y), fromZ)
      const to = _to.set(toX, play ? 0.03 : 0.36, toZ)
      const { point: anchor, scale } =
        own && target ? screenAnchor(target) : { point: _defAnchor, scale: 1 }
      const proximity = own ? (play ? 1 - ramp(110, 430) : ease((u - 0.715) / 0.285)) : 0
      const nearScale = 1 + (scale - 1) * proximity
      m.scale.setScalar(nearScale)
      if (own && !play) face.scale.setScalar(nearScale)
      const arc = sin(pi * (u + 0.055 * sin(pi * u)))
      m.visible = true
      m.rotation.set(-pi / 2, 0, 0.14 * arc)
      if (play) {
        if (own) {
          from.copy(anchor)
          from.y += 0.42 * scale * (1 - ramp(180, 335))
        }
        const take = ramp(0, 220),
          release = ramp(220, 430),
          glide = ramp(430, 520)
        const hand = _hand.copy(from).lerp(to, 0.23 * take)
        hand.y += 0.16 * take
        m.position.copy(hand).lerp(to, release)
        m.position.y += 0.235 * sin(release * pi)
        m.position.z += (own ? 0.19 : -0.19) * release * (1 - glide)
        if (own) m.quaternion.slerp(camera.quaternion, 1 - ramp(110, 220))
        else m.rotation.x += 0.72 * (1 - ramp(110, 220))
        m.rotation.z = 0.12 * sin(release * pi)
      } else {
        const p = ease(u)
        m.position.copy(from).lerp(to, p)
        m.position.y += 0.46 * arc
        if (own) {
          const home = ease((u - 0.715) / 0.285)
          m.position.lerp(anchor, home)
          const spin = pi * ease((u - 0.75) / 0.25)
          m.quaternion.slerp(camera.quaternion, home)
          if (spin >= pi / 2 && v.hand.length) {
            m.visible = false
            face.visible = true
            paint(ordinal < 0 ? v.hand.at(-1) : v.hand[ordinal])
            face.position.copy(m.position)
            face.quaternion.copy(m.quaternion)
            face.rotateOnAxis(up, spin - pi)
          } else m.rotateOnAxis(up, spin)
        }
      }
      if (own && ((play && t < 370) || (!play && u > 0.72))) {
        const pinch = play ? ramp(0, 110) * (1 - ramp(220, 300)) : ease((u - 0.72) / 0.24)
        if (play || pinch > 0) {
          const sheet = m.visible ? m : face
          grip.visible = true
          grip.position.copy(sheet.position)
          grip.quaternion.copy(camera.quaternion)
          grip.scale.setScalar(nearScale)
          grip.translateX((0.195 + 0.38 * (1 - pinch)) * nearScale)
          grip.translateY((-0.16 - 0.16 * (1 - pinch)) * nearScale)
          grip.translateZ(0.075 * nearScale)
          grip.rotateZ(play ? -0.45 * ramp(110, 220) : -0.18)
          thumb.position.z = 0.044 * (1 - pinch)
          for (const finger of fingers) finger.rotation.x = -0.45 * pinch
        }
      }
      const shade = shadows[index]
      shade.visible = true
      shade.position.set(m.position.x + 0.045 * m.position.y, 0.014, m.position.z + 0.08 * m.position.y)
      shade.rotation.z = m.rotation.z
      shade.scale.setScalar(1.3 + 0.44 * sin(pi * u))
      shade.material.opacity = 0.6 - 0.38 * sin(pi * u)
    })
    syncBatches()
    for (let i = 0; i < 4; i++) {
      if (i < n && cats[i].root.visible) {
        _tPos.set(0, 0.72, 0)
        cats[i].head.localToWorld(_tPos).project(camera)
        heads[i][0] = (_tPos.x * 0.5 + 0.5) * w
        heads[i][1] = (-_tPos.y * 0.5 + 0.5) * h
        headVisible[i] = _tPos.z < 1
      } else headVisible[i] = false
    }
    renderer.render(scene, camera)
    renders++
  }
  return {
    draw,
    heads,
    headVisible,
    get fps() {
      return quality.fps
    },
    get idle() {
      return quality.idle
    },
    debugState: (seat = -1) => ({
      quality: selector.value,
      renders,
      staticUploads,
      colorUploads,
      dpr: renderer.getPixelRatio(),
      width: canvas.width,
      height: canvas.height,
      ...(seat >= 0 && cats[seat]
        ? (() => {
            const c = cats[seat]
            return {
              pose: {
                bodyY: c.body.position.y,
                bodyRx: c.body.rotation.x,
                bodyRz: c.body.rotation.z,
                neckRx: c.neck.rotation.x,
                neckRy: c.neck.rotation.y,
                headRz: c.head.rotation.z,
                mouthSx: c.mouth.scale.x,
                mouthSy: c.mouth.scale.y,
                mouthRz: c.mouth.rotation.z,
                lidY0: c.eyes[0].lid.scale.y,
                lidY1: c.eyes[1].lid.scale.y,
                arm0Rx: c.arms[0].arm.rotation.x,
                arm1Rx: c.arms[1].arm.rotation.x,
                tongue: c.tongue.visible,
                fang: c.fang.visible,
                gloom: c.gloom.visible,
                gloomAlpha: c.gloom.material.opacity,
              },
            }
          })()
        : null),
    }),
  }
})()

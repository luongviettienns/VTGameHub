// Seat-relative theatre. No hidden card values enter the scene.
const XaoStage = (() => {
  const T = window.EMBER_THREE,
    canvas = document.querySelector('#world')
  const selector = document.querySelector('#quality')
  const profiles = {
    low: { dpr: 1, fps: 30, segments: 12, extra: 0 },
    medium: { dpr: 1.3, fps: 60, segments: 16, extra: 1 },
    high: { dpr: 1.6, fps: 60, segments: 20, extra: 2 },
  }
  let preference
  try {
    preference = localStorage.getItem('vt.xao.quality')
  } catch {}
  selector.value = Object.hasOwn(profiles, preference)
    ? preference
    : matchMedia('(pointer:coarse)').matches
      ? 'medium'
      : 'high'
  let quality = profiles[selector.value]
  let renderer
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    selector.hidden = true
    return { draw() {} }
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.05, 55)
  scene.fog = new T.Fog(0x190f18, 7, 18)
  const pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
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
  const detail = buildSalon(T, { scene, group, mesh, box, shape, brass })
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
      const bruise = oval(eye, 0x592558, 0, -0.035, -0.015, 0.225, 0.21, 0.072)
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
      arms.push({ arm, elbow, paw, toes })
      oval(body, 0xa2242e, s * 0.125, 0.843, 0.45, 0.14, 0.089, 0.063).rotation.z = s * 0.3
    }
    oval(body, brass, 0, 0.84, 0.51, 0.06, 0.06, 0.055)
    oval(head, 0x622f33, 0, -0.055, 0.622, 0.081, 0.053, 0.044)
    const mouth = oval(head, dark, 0, -0.24, 0.515, 0.075, 0.044, 0.043)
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
    return { root, body, neck, head, eyes, arms, hat, tuft, mouth, sweat }
  }
  // Two rigid segments. The elbow bends toward the floor, the wrist keeps its own orientation.
  const V = T.Vector3
  const upperAxis = new V(0, -0.23, 0.34),
    lowerAxis = new V(0, 0, 0.32)
  const handAxis = new V(0, 0, 1)
  const reachA = upperAxis.length(),
    reachB = lowerAxis.length()
  function reach({ arm, elbow, paw }, point, weight, bend = -1) {
    if (weight <= 0) return
    const p = arm.parent.worldToLocal(point).sub(arm.position)
    const d = Math.max(0.1, Math.min(p.length(), reachA + reachB - 0.001))
    const axis = p.normalize()
    const pole = new V(0.22, bend, 0.28)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const along = (reachA ** 2 - reachB ** 2 + d * d) / (2 * d)
    const upper = axis
      .clone()
      .multiplyScalar(along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, reachA ** 2 - along ** 2)))
    const lower = axis.multiplyScalar(d).sub(upper)
    const a = new T.Quaternion().setFromUnitVectors(upperAxis.clone().normalize(), upper.normalize())
    const b = new T.Quaternion().setFromUnitVectors(handAxis, lower.normalize())
    arm.quaternion.slerp(a, weight)
    elbow.quaternion.slerp(a.invert().multiply(b), weight)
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
    last = 0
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
  // Keep the animated hierarchy as the source of transforms. Draw repeated opaque
  // meshes in batches, with a separate instance colour for each original mesh.
  const solids = new T.MeshStandardMaterial({ roughness: 0.68 })
  const batches = new Map()
  scene.traverse((obj) => {
    if (!obj.isMesh || obj.material.transparent || !obj.material.isMeshStandardMaterial) return
    if (obj.material.map && obj.material !== back) return
    const geo = obj.geometry
    const id = geo.type + JSON.stringify(geo.parameters) + (obj.material === back ? 'back' : '')
    if (!batches.has(id))
      batches.set(id, { geo, items: [], material: obj.material === back ? back : solids })
    batches.get(id).items.push(obj)
  })
  const groups = []
  for (const { geo, items, material } of batches.values()) {
    if (items.length < 2) continue
    const batch = new T.InstancedMesh(geo, material, items.length)
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (const item of items) item.layers.set(1)
    scene.add(batch)
    groups.push({ batch, items, geo })
  }
  function syncBatches() {
    scene.updateMatrixWorld()
    for (const { batch, items } of groups) {
      let k = 0
      for (const item of items) {
        let node = item
        while (node && node.visible) node = node.parent
        if (node) continue
        batch.setMatrixAt(k, item.matrixWorld)
        batch.setColorAt(k++, item.material.color)
      }
      batch.count = k
      batch.visible = k > 0
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
  }
  scene.matrixWorldAutoUpdate = false
  const lod = new Map()
  function setQuality() {
    quality = profiles[selector.value]
    detail(quality.extra)
    const seg = quality.segments
    if (!lod.has(seg))
      lod.set(seg, seg === 20 ? sphere : new T.SphereGeometry(1, seg, Math.round(seg * 0.7)))
    for (const { batch, geo } of groups) if (geo === sphere) batch.geometry = lod.get(seg)
    w = 0
  }
  selector.onchange = () => {
    setQuality()
    try {
      localStorage.setItem('vt.xao.quality', selector.value)
    } catch {}
  }
  setQuality()
  function draw(v, e, t, reduced, target) {
    if (w === innerWidth && h === innerHeight && !e && performance.now() - last < (v ? 30 : 70)) return
    last = performance.now()
    if (w !== innerWidth || h !== innerHeight) {
      w = innerWidth
      h = innerHeight
      renderer.setPixelRatio(Math.min(devicePixelRatio, quality.dpr))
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
    const returnAt = out ? 4450 : 3770
    const cinematic = call && !reduced && t >= 1800 && t < returnAt
    const intro = call && !reduced && t < 920
    const insert = call && !reduced && t >= 920 && t < 1800
    const frozen = call ? Math.min(65, Math.max(0, t - 2760)) : 0
    const clock = reduced ? 0 : call ? (t - frozen) * 0.001 : last * 0.001
    const hit = cinematic ? sin(clamp((t - 2825) / 172) * pi * 3) * (1 - clamp((t - 2825) / 172)) : 0
    const baseY = compact ? 0.55 : 0.42
    const shotDistance = Math.max(4.52, 4.64 / ratio)
    const pullback = out ? ramp(3450, 4250) : ramp(3500, returnAt)
    const aim = new T.Vector3(0, baseY, 0)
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
    } else if (cinematic) {
      const close = 1 - ramp(2080, 2550)
      const focus = close * 0.68
      camera.position.set(
        focus + 0.009 * hit,
        1.53 + 0.55 * pullback,
        shotDistance * (1 - 0.3 * close + 0.16 * pullback),
      )
      aim.set(focus + 0.006 * hit, 0.92 + 0.23 * close - 0.18 * pullback + 0.008 * hit, 0)
    } else if (call && !reduced) {
      const settle = 1 - ramp(returnAt, e.ms)
      camera.position.z -= 0.48 * settle
      camera.position.y -= 0.22 * settle
    }
    camera.lookAt(aim)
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
      // Both faces use the same long edge and opposite normals. No face can be seen before 90°.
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
    const recoil = cinematic ? ramp(2825, 2995) * (1 - ramp(3100, 3580)) : 0
    const lag = cinematic ? ramp(2925, 3085) * (1 - ramp(3190, 3750)) : 0
    const flinch = cinematic ? ramp(2690, 2760) * (1 - ramp(3020, 3180)) : 0
    const brace = cinematic ? ramp(1800, 2220) * (1 - ramp(2710, 2760)) : 0
    const compress = cinematic ? ramp(2740, 2760) * (1 - ramp(2825, 2910)) : 0
    const strike = cinematic ? ramp(2500, 2760) * (1 - ramp(2825, 3180)) : 0
    const wind = cinematic ? ramp(2200, 2500) * (1 - ramp(2500, 2740)) : 0
    const bodyLag = cinematic ? ramp(2900, 3070) * (1 - ramp(3210, 3710)) : 0
    cats.forEach(({ root, body, neck, head, eyes, arms, hat, tuft, mouth, sweat }, i) => {
      const slot = (i - me + n) % n
      const side = slot - n / 2
      const width = Math.min(2.18, ratio * 1.98)
      const x = slot ? side * width : 0,
        z = slot ? -2.25 + Math.abs(side) * 0.86 : 2.3
      positions[i] = [x * 0.83, z * 0.73]
      const victim = call && e.loser === i
      const striker = call && i === (e.lie ? e.i : e.last)
      const caller = intro && e.i === i
      root.visible =
        !insert &&
        (v || i !== 2) &&
        i < n &&
        (cinematic ? victim || striker : intro ? caller : slot !== 0)
      const lean = striker && cinematic ? ramp(2430, 2760) * (1 - ramp(2825, 3310)) : 0
      root.position.set(
        cinematic ? (victim ? 0.79 : -0.79 + lean * 0.128) : caller ? 0 : x,
        0,
        cinematic ? -0.16 + lean * 0.23 : caller ? -0.56 : z,
      )
      root.rotation.y = cinematic ? (victim ? -0.44 : 0.61) : caller ? 0.13 : -side * 0.38
      const size = cinematic || caller ? 1 : Math.min(1, ratio * 1.17)
      root.scale.setScalar(size)
      const oldLife = victim ? (e.lifeBefore ?? (e.empty ? 2 : v.life[i] + 1)) : (v?.life[i] ?? 2)
      const life = victim && t < 2825 ? oldLife : (v?.life[i] ?? 2)
      const fall = life === 0 ? (victim && !reduced ? ramp(3500, 4200) : 1) : 0
      const collapse = life === 0 ? (victim && !reduced ? ramp(3600, 4200) : 1) : 0
      const bounce = victim && !reduced && life === 0 ? 0.048 * sin(pi * clamp((t - 4200) / 190)) : 0
      const introPose = caller ? ramp(20, 170) * (1 - ramp(180, 350)) : 0
      const point = caller ? ramp(350, 505) * (1 - ramp(600, 765)) : 0
      const tension = victim ? brace : 0
      const guard = victim && life === 1 && !reduced ? ramp(3130, 3510) * (1 - ramp(3650, 4140)) : 0
      const move = (seat) => !reduced && play && e.i === seat
      const breathing = 0.014 * sin(clock * 1.7 + i) * (cinematic || fall || reduced ? 0 : 1)
      body.position.set(0, -0.18 + breathing + fall * 0.48 + bounce + 0.055 * tension, 0)
      body.rotation.set(
        fall * 1.17 + 0.07 * point,
        victim ? 0.1 * bodyLag : striker ? -wind * 0.46 + strike * 0.1 : 0,
        (victim ? -0.105 * bodyLag : 0) + 0.05 * introPose,
      )
      neck.rotation.set(
        0.3 * collapse - 0.1 * tension,
        cinematic
          ? victim
            ? 0.36 * recoil
            : -0.07 + 0.25 * wind
          : reduced || fall
            ? 0
            : 0.06 * sin(clock * 0.97 + i),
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
      head.rotation.z = victim ? -0.26 * recoil + 0.065 * tension : caller ? -0.07 * point : 0
      head.scale.x = 1 - (victim ? 0.065 * compress : 0)
      const drift = victim ? lag : 0
      hat.rotation.z = (i === 1 ? 0.18 : -0.15) - 0.27 * drift
      hat.position.y = 0.54 + 0.074 * drift
      tuft.rotation.z = -0.33 * drift
      sweat.visible = tension > 0.01
      sweat.position.y = 0.24 - 0.23 * ramp(1930, 2700)
      mouth.scale.y = 0.035 + 0.082 * tension + 0.088 * point + (victim ? 0.05 * recoil : 0)
      mouth.scale.x = 0.078 - 0.036 * tension
      eyes.forEach(({ lid, bruise, brow, ear, pupil, glint, cheek, s, shut }, j) => {
        const bruised = life === 0 || (life === 1 && j === 0)
        const fresh = victim && !reduced && (oldLife === 2 || j === 1)
        const bloom = bruised ? (fresh ? ramp(3150, life === 0 ? 3500 : 3550) : 1) : 0
        bruise.visible = bloom > 0
        bruise.scale.set(0.224 * bloom, 0.21 * bloom, 0.079 * bloom)
        const blink = clock > 0 && !call && (clock + i * 0.8) % 4 < 0.12
        const squint = victim ? flinch : 0
        lid.scale.y =
          blink || fall || squint > 0.98
            ? 0.055
            : Math.max(0.05, (1 + 0.16 * tension) * (1 - 0.76 * bloom) * (1 - squint))
        const focus = cinematic
          ? victim
            ? -0.04
            : 0.04
          : v && v.turn != null && !reduced
            ? Math.sign(((v.turn - me + n) % n) - slot) * 0.025
            : 0
        pupil.position.x = focus - s * 0.02
        glint.position.x = pupil.position.x - 0.024
        pupil.scale.x = 0.084 - 0.036 * tension
        pupil.scale.y = 0.119 - 0.025 * tension
        shut.visible = lid.scale.y < 0.12
        shut.rotation.z = -s * 0.17
        lid.visible = !shut.visible
        brow.position.y = 0.185 + 0.077 * tension - 0.04 * squint
        brow.rotation.z = s * (0.19 - 0.53 * tension + 0.2 * point)
        ear.rotation.x =
          0.12 * sin(clock * 1.3 + j) * (reduced || call ? 0 : 1) + drift * 0.65 + tension * 0.22
        cheek.scale.x = 0.19 * (1 - (victim && j === 0 ? 0.08 * compress : 0))
      })
      arms.forEach(({ arm, elbow, paw, toes }, j) => {
        const active = striker && j === 1
        const toss = move(i) && j === 1 ? sin(pi * clamp(t / 430)) : 0
        const wave = pass && e.i === i && !reduced && j === 1 ? sin(pi * clamp(t / 180)) : 0
        arm.rotation.set(
          -(active ? wind * 0.72 + strike * 0.9 : 0) -
            toss * 0.46 -
            wave * 1.4 -
            (j ? point * 0.87 + introPose * 0.82 : 0),
          active ? -wind * 0.32 : j ? -point * 0.33 : 0,
          0,
        )
        elbow.rotation.set(-(active ? wind * 0.91 : 0) - wave * 0.65, 0, 0)
        paw.rotation.set((active ? -0.35 * wind : 0) + 0.44 * wave, 0, j ? 1.2 * wave - 0.64 * point : 0)
        toes.forEach((toe, k) => {
          const extend = j && k === 0 ? point : 0
          toe.scale.z = 0.08 + 0.104 * extend
          toe.position.z = 0.18 + 0.086 * extend - 0.043 * toss
          toe.position.y = 0.035 - 0.058 * toss
          toe.rotation.x = -0.24 * toss
        })
        if (j === 0 && guard) reach(arms[j], head.localToWorld(new V(-0.49, -0.33, 0.45)), guard)
        if (caller && j === 1)
          reach(
            arms[j],
            root.localToWorld(new V(0.48, 0.153, 0.69)),
            ramp(180, 350) * (1 - ramp(350, 500)),
          )
        if (fall) reach(arms[j], root.localToWorld(new V(j ? 0.32 : -0.32, 0.155, 1.13)), fall)
      })
      fans[i].forEach((m, k) => {
        const cards = deal
          ? Math.max(0, 1 + Math.floor((t - 1620 - (((i - v.opener) * v.dir + n) % n) * 65) / (65 * n)))
          : v?.counts[i] || 0
        const release = cinematic && victim && out && t >= 3080
        m.visible =
          !!v && i < n && k < cards && (release || (slot !== 0 && !cinematic && !intro && !insert))
        if (!m.visible) return
        const drop = life === 0 ? (victim && !reduced ? ramp(3150 + k * 22, 3440 + k * 22) : 1) : 0
        const offset = k - (Math.min(5, cards) - 1) * 0.5
        const scatter = 0.075 * offset
        const origin = release ? 0.97 : x * 0.88
        m.position.set(
          origin + offset * 0.079 + drop * (scatter + (release ? 0.54 : size * -0.59)),
          0.045 + k * 0.005 + (1 - drop) * 0.395 * size + 0.08 * sin(drop * pi),
          (release ? 0.4 : z * 0.72) + k * 0.012 + drop * 0.63,
        )
        m.rotation.set(-0.27 - drop * 1.3, 0, offset * (-0.15 + 0.32 * drop))
        m.scale.setScalar(size * 0.78)
      })
    })
    if (cinematic && (wind || strike)) {
      const hitter = cats[e.lie ? e.i : e.last],
        target = cats[e.loser]
      const arm = hitter.arms[1]
      // Aim below the eye, on the outer cheek. Follow the head through the hold.
      const cheek = target.head.localToWorld(new V(-0.66, -0.2, 0.43))
      const swing = ramp(2500, 2760)
      const start = new V(-0.44, 0.83, 0.52)
      const path = start.lerp(cheek, swing)
      path.z += 0.22 * sin(swing * pi)
      path.y += 0.07 * sin(swing * pi)
      const weight = ramp(2200, 2500) * (1 - ramp(2825, 3180))
      reach(arm, path, weight)
      arm.paw.rotation.z = 1.24 * weight
    }
    grip.visible = false
    camera.updateMatrixWorld()
    const up = new V(0, 1, 0)
    const screenAnchor = (rect) => {
      const center = new V(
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
        seat = (v.opener + v.dir * j + n * 13) % n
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
      const from = new V(fromX, 0.04 + (play ? 0.3 : stock.scale.y), fromZ)
      const to = new V(toX, play ? 0.03 : 0.36, toZ)
      const { point: anchor, scale } =
        own && target ? screenAnchor(target) : { point: new V(0.2, 0.32, 2.9), scale: 1 }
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
        const hand = from.clone().lerp(to, 0.23 * take)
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
    renderer.render(scene, camera)
  }
  return {
    draw,
    get fps() {
      return quality.fps
    },
  }
})()

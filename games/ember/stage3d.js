const Stage3D = (() => {
  const T = window.EMBER_THREE
  let renderer, scene, camera, canvas
  let readyFlag = false, fallback = false
  let quality = 'high'
  const profiles = {
    low:    { dpr: 1,    pixels: 1050000, fps: 30, idle: 0 },
    medium: { dpr: 1.25, pixels: 1700000, fps: 60, idle: 15 },
    high:   { dpr: 1.6,  pixels: 3000000, fps: 60, idle: 24 },
  }
  let nextFrame = 0, lastRate = 0
  let raf = 0
  let lastTs = 0
  let clockAccum = 0
  let currentSeats = 4
  let activeView = null
  let cinema, victory = null

  // Lights & room animated elements
  let hearthLight = null
  let spotLight = null
  let turnLight = null
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let directionPulse = null,
    inlay = null
  const flames = []
  let sleepingCat = null
  let feltMesh = null

  // Character slots: { left, across, right }
  const chars = {}
  let glbClips = []

  // Physical 3D Deck, Discard, Flying Cards, Peek Trio & Bomb Preview
  const deckGroup = T ? new T.Group() : null
  const discardGroup = T ? new T.Group() : null
  const fxGroup = T ? new T.Group() : null
  const deckCards = []
  const maxDeck = 64
  const shuffleMs = 1200
  let deckBatch
  const discardCards = []
  const flights = []
  let deckAnim = null // { type, t, dur }
  const bombPreview = { active: false, slot: 0, cards: [] }

  // Physical 3D Peek / Sort Trio
  let peekState = {
    active: false,
    remoteSlot: null,
    cards: [], // [{ mesh, key, origIdx, curSlot, targetPos, targetQuat }]
    order: [], // permutation of [0,1,2]
    selectedSlot: -1,
    returning: false,
    progress: 0,
  }

  // Camera smooth targets
  const camPos = T ? new T.Vector3(0, 1.285, 1.27) : null
  const camLook = T ? new T.Vector3(0, 0.87, -0.04) : null
  const camTargetPos = T ? new T.Vector3(0, 1.285, 1.27) : null
  const camTargetLook = T ? new T.Vector3(0, 0.87, -0.04) : null

  // Raycaster for 3D deck click + 3D peek card swap
  const raycaster = T ? new T.Raycaster() : null
  const pointer = T ? new T.Vector2(-9, -9) : null
  let deckHovered = false
  let hoverLift = 0
  let needsLowRender = true
  let deckDirty = true
  let shadowsDirty = true
  let hudDirty = true
  let lastHudKey = ''
  let lastRayTs = 0
  let peekMoving = false
  let walnutMesh = null
  let feltBump = null
  let woodBump = null
  const _v1 = T ? new T.Vector3() : null
  const _q1 = T ? new T.Quaternion() : null
  const _flipQ = T ? new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI)) : null
  let facesAtlas = null
  const pendingFaces = []
  const ANISO = { low: 1, medium: 2, high: 4 }
  const faceOrder = T && typeof Ember !== 'undefined'
    ? [...Object.keys(Ember.cards), ...Object.keys(Ember.events).map((k) => 'event:' + k)]
    : []
  function loadFacesAtlas() {
    if (facesAtlas) return facesAtlas
    facesAtlas = new Image()
    facesAtlas.onload = () => {
      while (pendingFaces.length) pendingFaces.shift()()
      needsLowRender = true
    }
    facesAtlas.src = 'hud/faces.webp'
    return facesAtlas
  }

  // Cached 3D card geometries & CanvasTextures
  let cardGeo = null
  let backMat = null
  let edgeMat = null
  const faceMats = new Map()

  const DECK_POS = T ? new T.Vector3(-0.091, 0.7545, 0.065) : null
  const shufflePos = T ? new T.Vector3(-.094, 1.286, .849) : null
  const shuffleAim = T ? new T.Vector3(-.091, .89, .065) : null
  const shuffleLook = T ? new T.Vector3() : null
  const DISCARD_POS = T ? new T.Vector3(0.091, 0.7545, 0.065) : null
  const POV_HAND_POS = T ? new T.Vector3(0, 0.9, 0.88) : null

  const SEAT_CFG = {
    right: {
      pos: [0.976, 0, 0],
      rotY: Math.PI / 2,
      style: 1,
      sweater: 0x1f6a68,
      skin: 0xd49c75,
      hair: 0x35241d,
    },
    across: {
      pos: [0, 0, -0.976],
      rotY: Math.PI,
      style: 2,
      sweater: 0x9e3b2b,
      skin: 0xe5b48d,
      hair: 0x47261f,
    },
    left: {
      pos: [-0.976, 0, 0],
      rotY: -Math.PI / 2,
      style: 3,
      sweater: 0x3b4b6b,
      skin: 0xbd825f,
      hair: 0x241d20,
    },
  }

  const INK_COLORS = {
    fire: '#de4830',
    bolt: '#de4830',
    snow: '#48acc5',
    wind: '#48acc5',
    eye: '#55ae8b',
    spade: '#55ae8b',
    moon: '#9f79c1',
    turn: '#9f79c1',
    shield: '#9f79c1',
    hook: '#e29545',
  }

  function makeNoiseBump(scale, contrast, woodMode = false) {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const g = c.getContext('2d')
    const img = g.createImageData(256, 256)
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        let v
        if (woodMode) {
          v =
            128 +
            Math.sin(x * 0.25 + Math.sin(y * 0.04) * 3) * 36 +
            (Math.random() - 0.5) * 20
        } else {
          v = 128 + (Math.random() - 0.5) * contrast
        }
        const i = (y * 256 + x) * 4
        img.data[i] =
          img.data[i + 1] =
          img.data[i + 2] =
            Math.max(0, Math.min(255, v))
        img.data[i + 3] = 255
      }
    }
    g.putImageData(img, 0, 0)
    const tex = new T.CanvasTexture(c)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.repeat.set(scale, scale)
    return tex
  }

  function makeCardBackMaterial() {
    if (backMat) return backMat
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 360
    const g = c.getContext('2d')
    g.fillStyle = '#fff0cf'
    g.fillRect(0, 0, 256, 360)
    g.fillStyle = '#7a241a'
    g.fillRect(10, 10, 236, 340)
    g.strokeStyle = '#ffd18a'
    g.lineWidth = 4
    g.strokeRect(20, 20, 216, 320)
    g.lineWidth = 1.5
    g.strokeRect(28, 28, 200, 304)
    // 8-point brass starburst emblem
    g.save()
    g.translate(128, 180)
    g.fillStyle = '#ffd18a'
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4)
      g.beginPath()
      g.moveTo(0, -54)
      g.lineTo(10, -14)
      g.lineTo(-10, -14)
      g.closePath()
      g.fill()
    }
    g.fillStyle = '#2d1414'
    g.beginPath()
    g.arc(0, 0, 20, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#ffd18a'
    g.lineWidth = 3
    g.stroke()
    g.restore()
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = ANISO[quality] || 1
    backMat = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.14,
    })
    return backMat
  }

  const CARD_SCALE = { low: 0.5, medium: 0.75, high: 1 }

  function makeCardFaceMaterial(k) {
    if (faceMats.has(k)) return faceMats.get(k)
    const event = k.startsWith('event:') ? k.slice(6) : null
    const [title, , mark] = event
      ? [Ember.events[event][0], '', 'moon']
      : Ember.cards[k]
    const ink = INK_COLORS[mark] || '#de4830'
    // file:// images taint a WebGL canvas. Use the same source as the print sheet.
    const local = location.protocol === 'file:'
    const atlas = local ? new Image() : loadFacesAtlas()
    if (local) {
      const svg = printArt(event || k, !!event).replace('<svg ',
        '<svg width="360" height="292" xmlns="http://www.w3.org/2000/svg" ')
      atlas.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    }
    const idx = local ? 0 : faceOrder.indexOf(k)
    const mat = new T.MeshStandardMaterial({
      roughness: 0.42,
      metalness: 0.04,
    })

    const paint = (g) => {
      g.fillStyle = '#231b1d'
      g.fillRect(0, 0, 360, 512)
      g.fillStyle = '#fff0cf'
      g.fillRect(10, 10, 340, 492)
      // Top title
      g.fillStyle = '#221922'
      g.font = '900 32px "Segoe UI", sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(title, 180, 48)
      // Art panel
      g.fillStyle = ink
      g.fillRect(22, 82, 316, 270)
      g.strokeStyle = '#231b1d'
      g.lineWidth = 6
      g.strokeRect(22, 82, 316, 270)
      if (idx >= 0 && atlas.complete && atlas.naturalWidth) {
        const tw = atlas.naturalWidth / (local ? 1 : 8)
        const th = atlas.naturalHeight / (local ? 1 : 5)
        g.drawImage(atlas, (idx % 8) * tw, Math.floor(idx / 8) * th, tw, th, 24, 90, 312, 253)
      }
      // Footer cue
      g.fillStyle = '#3e2521'
      g.font = 'bold 34px "Segoe UI", sans-serif'
      if (event) g.fillText('SỰ KIỆN', 180, 420)
      else
        Ember.cues[k].forEach((line, i) =>
          g.fillText(line, 180, 396 + i * 53, 321),
        )
    }

    const buildTex = (scale) => {
      const c = document.createElement('canvas')
      c.width = Math.round(360 * scale)
      c.height = Math.round(512 * scale)
      const g = c.getContext('2d')
      g.scale(c.width / 360, c.height / 512)
      paint(g)
      const tex = new T.CanvasTexture(c)
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = ANISO[quality] || 1
      if (mat.map) mat.map.dispose()
      mat.map = tex
      mat.userData.scale = scale
      mat.userData.ctx = g
      mat.needsUpdate = true
    }

    mat.userData.buildTex = buildTex
    mat.userData.redraw = () => {
      paint(mat.userData.ctx)
      mat.map.needsUpdate = true
    }
    buildTex(CARD_SCALE[quality] || 1)
    faceMats.set(k, mat)
    if (idx >= 0 && !(atlas.complete && atlas.naturalWidth)) {
      if (local) atlas.onload = () => {
        mat.userData.redraw()
        needsLowRender = true
      }
      else pendingFaces.push(mat.userData.redraw)
    }
    return mat
  }

  function createCardMesh(cardKey = null) {
    if (!cardGeo) {
      cardGeo = new T.BoxGeometry(0.068, 0.0011, 0.096)
      edgeMat = new T.MeshStandardMaterial({ color: 0xf4dba9, roughness: 0.6 })
    }
    const front = cardKey
      ? makeCardFaceMaterial(cardKey)
      : makeCardBackMaterial()
    const back = makeCardBackMaterial()
    // BoxGeometry faces: +x, -x, +y (front), -y (back), +z, -z
    const mesh = new T.Mesh(cardGeo, [
      edgeMat,
      edgeMat,
      front,
      back,
      edgeMat,
      edgeMat,
    ])
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData.cardKey = cardKey
    return mesh
  }

  function syncDeckCount(count) {
    if (!deckGroup) return
    if (!deckBatch) {
      // All stock cards have the same back. Keep individual poses for
      // riffling and hiding cards in flight, batch only visible cards.
      const model = createCardMesh()
      deckBatch = new T.InstancedMesh(model.geometry, model.material, maxDeck)
      deckBatch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      deckBatch.castShadow = deckBatch.receiveShadow = true
      deckBatch.count = 0
      deckGroup.add(deckBatch)
    }
    const want = Math.max(0, Math.min(count, maxDeck))
    while (deckCards.length < want) deckCards.push(new T.Object3D())
    deckCards.length = want
    deckDirty = shadowsDirty = hudDirty = needsLowRender = true
  }

  function syncDeckBatch() {
    let count = 0
    for (const card of deckCards) {
      if (!card.visible) continue
      card.updateMatrix()
      deckBatch.setMatrixAt(count++, card.matrix)
    }
    deckBatch.count = count
    deckBatch.visible = count > 0
    deckBatch.instanceMatrix.needsUpdate = true
    // Both raycasting and frustum culling need the current fan bounds.
    if (count) deckBatch.computeBoundingSphere()
  }

  function pushDiscardCard(cardKey) {
    if (!discardGroup || !cardKey) return
    const m = createCardMesh(cardKey)
    const i = discardCards.length
    m.position.set(
      (Math.random() - 0.5) * 0.012,
      Math.min(i, 16) * 0.0012 + 0.001,
      (Math.random() - 0.5) * 0.012,
    )
    m.rotation.set(0, (Math.random() - 0.5) * 0.12, 0)
    discardGroup.add(m)
    discardCards.push(m)
    if (discardCards.length > 14) {
      const old = discardCards.shift()
      discardGroup.remove(old)
      discardCards.forEach((c, idx) => (c.position.y = idx * 0.0012 + 0.001))
    }
    shadowsDirty = needsLowRender = true
  }

  // Blender exports frame 1 at 1/30 s. Hit frame 13 is 400 ms into the shot.
  const firstFrame = 1 / 30
  // SootBurst and BlastReact share a 30 fps Blender timeline. One burst
  // is reused across seats. The mask is a second, identically skinned head.
  let burstRoot,
    burstMixer,
    burstClip,
    blastLight,
    blast = null
  // Keep the sculpted smoke silhouettes, feather the rim and let the fire
  // illuminate the underside of each puff only while the fuse flashes.
  const smokeHeat = { value: 0 }
  function shadeBurst() {
    const materials = new Map()
    burstRoot.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = o.receiveShadow = false
      if (!/^(Puff|Wisp)/.test(o.name)) return
      if (!materials.has(o.material)) {
        materials.set(
          o.material,
          new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { ash: { value: o.material.color }, heat: smokeHeat },
            vertexShader: `
            varying vec3 n;
            void main(){
              n=normalMatrix*normal;
              gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
            fragmentShader: `
            varying vec3 n;
            uniform vec3 ash;
            uniform float heat;
            void main(){
              vec3 dir=normalize(n);
              float edge=smoothstep(0.,.88,dir.z);
              vec3 tint=ash*(.85+.36*dir.y)+heat*vec3(1.,.3,.039)*(.68-.42*dir.y);
              gl_FragColor=vec4(tint,.80*edge);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
          }),
        )
      }
      o.material = materials.get(o.material)
    })
  }
  const selfShot = {
    ...SEAT_CFG.across,
    style: 4,
    sweater: 0x644683,
    skin: 0xedb28d,
    hair: 0x752f23,
  }
  const cast = [null, SEAT_CFG.right, SEAT_CFG.across, SEAT_CFG.left, selfShot]
  function dress(ch, id) {
    const outfit = cast[id]
    if (!outfit || ch.style === id) return
    ch.style = id
    ch.root.traverse((node) => {
      if (node.name.startsWith('Style'))
        node.visible = node.name.startsWith('Style' + id + '_')
      if (!node.isMesh) return
      const tint = {
        CharSweaterMat: outfit.sweater,
        CharSkinMat: outfit.skin,
        CharHairMat: outfit.hair,
        AshSkin: outfit.skin,
      }[node.material.name]
      if (tint !== undefined) node.material.color.setHex(tint)
    })
    needsLowRender = true
  }
  function direction(dir) {
    if (!inlay) return
    inlay.visible = !!dir
    if (dir) inlay.scale.x = dir
    needsLowRender = true
  }
  function soot(ch, on) {
    if (!ch.ash || !ch.face) return
    ch.face.visible = !on
    ch.ash.visible = on
  }
  function setEliminated(ch, out) {
    if (ch.eliminated === out) return
    ch.eliminated = out
    ch.recoil = ch.smile = 0
    soot(ch, out)
    ch.mixer.stopAllAction()
    ch.curAct = out ? ch.actions.BlastReact : ch.actions.IdleHold
    ch.curAct.reset().play()
    if (out) {
      ch.curAct.setLoop(T.LoopOnce, 1)
      ch.curAct.clampWhenFinished = true
      ch.mixer.setTime(2.4)
    } else ch.mixer.update(0)
    ch.baseHead.copy(ch.head.quaternion)
    needsLowRender = true
  }
  function endBlast() {
    if (!blast) return
    const { ch } = blast
    blast = null
    ch.mixer.setTime(2.4)
    ch.baseHead.copy(ch.head.quaternion)
    soot(ch, true)
    burstRoot.visible = false
    burstMixer.stopAllAction()
    blastLight.intensity = 0
    cinema.reset()
    document.body.classList.remove('blast-shot')
    setSeats(currentSeats)
    needsLowRender = true
  }
  function seatCamera(slot) {
    const ch = chars[slot]
    const origin = ch.root.position.clone()
    const axis = new T.Vector3(0, 1, 0)
    return (x, y, z) => new T.Vector3(x, y, z)
      .applyAxisAngle(axis, ch.baseRotY).add(origin)
  }

  // An end pose is cosmetic. It must never extend isMoving(), the server
  // lock or the time until the host can start another match.
  function startVictory(slot, restored = false) {
    const ch = chars[slot]
    if (victory || !ch?.actions.VictoryTease) return
    const reduced = reducedMotion.matches || restored
    victory = { ch, slot, world: seatCamera(slot), age: reduced ? 3 : 0, reduced }
    setSeats(currentSeats)
    ch.fanGroup.visible = false
    ch.mixer.stopAllAction()
    ch.curAct = ch.actions.VictoryTease
    ch.curAct.reset().setLoop(T.LoopOnce, 1).play()
    ch.curAct.clampWhenFinished = true
    cinema.attach(ch, true)
    document.body.classList.add('victory-shot')
    needsLowRender = true
  }
  function endVictory() {
    if (!victory) return
    const { ch } = victory
    victory = null
    cinema.reset()
    ch.fanGroup.visible = true
    ch.mixer.stopAllAction()
    ch.curAct = ch.actions.IdleHold
    ch.curAct.reset().play()
    ch.mixer.update(0)
    ch.baseHead.copy(ch.head.quaternion)
    ch.gaze = ch.nod = 0
    facialPose(ch, 0)
    blastLight.intensity = 0
    document.body.classList.remove('victory-shot')
    setSeats(currentSeats)
  }
  function sampleVictory(delta) {
    const b = victory
    const previous = b.age
    b.age = Math.min(3, b.age + delta)
    const t = b.age
    if (previous < .62 && t >= .62 && t < .82) window.emberCue?.('tease')
    if (previous < 2.34 && t >= 2.34 && t < 2.54) window.emberCue?.('crown')
    if (!b.posed || previous !== t) {
      b.posed = true
      b.ch.mixer.setTime(t + firstFrame)
      b.ch.baseHead.copy(b.ch.head.quaternion)
      cinema.tease(b.ch, t, quality === 'low', b.reduced)
    }
    const close = cinema.smooth(t,.24,.86) - cinema.smooth(t,1.89,2.53)
    const sway = b.reduced ? 0 : Math.sin(t*2.3)*.065
    const portrait = camera.aspect < .9
    const distance = Math.max(.76, (portrait ? .55 : .65)/camera.aspect)
    camera.position.copy(b.world(sway, 1.14 - .055*close, -distance + .095*close))
    camera.lookAt(b.world(0, 1.085 + .035*close, -.04))
    blastLight.position.copy(b.world(-.14, 1.26, -.48))
    blastLight.intensity = .19 + .09*close
  }

  function startBlast(slot, winner) {
    const ch = chars[slot]
    if (!burstRoot || !ch || !burstClip) return
    const reduced = reducedMotion.matches
    const world = seatCamera(slot)
    const origin = ch.root.position.clone()
    if (slot === 'self') chars.across.root.visible = false
    ch.root.visible = true
    cinema.attach(ch, false)
    ch.curAct.reset().play()
    ch.mixer.setTime(0)
    ch.baseHead.copy(ch.head.quaternion)
    soot(ch, false)
    burstRoot.position.copy(origin)
    burstRoot.rotation.y = ch.baseRotY
    burstRoot.visible = true
    for (const o of burstRoot.children) {
      const i = Number(o.name.slice(-2))
      const simple = quality === 'low' || reduced
      o.visible = !(
        simple &&
        (o.name.startsWith('Cinder') || (o.name.startsWith('Puff') && i % 2))
      )
      if (reduced && o.name.startsWith('Flash')) o.visible = false
    }
    burstMixer.stopAllAction()
    burstClip.reset().setLoop(T.LoopOnce, 1).play()
    burstClip.clampWhenFinished = true
    blastLight.position.copy(world(0, 1.14, -0.33))
    blast = { ch, slot, winner, world, reduced, age: 0, hit: false }
    window.emberCue?.('fuse')
    document.body.classList.add('blast-shot')
    needsLowRender = true
  }
  function sampleBlast(delta) {
    const b = blast
    b.age += delta
    if (b.age >= 2.65) {
      endBlast()
      if (b.winner) {
        startVictory(b.winner)
        if (victory) sampleVictory(b.age - 2.65)
      }
      return
    }
    const t = b.age,
      age = t - 0.4
    const frame = Math.min(t + firstFrame, 2.4)
    b.ch.mixer.setTime(frame)
    b.ch.baseHead.copy(b.ch.head.quaternion)
    if (!burstClip.paused) burstMixer.setTime(frame)
    cinema.surprise(b.ch, t, quality === 'low', b.reduced)
    if (age >= 0 && !b.hit) {
      b.hit = true
      if (age < .2) window.cardSound?.('boom', 0)
      for (const c of Object.values(chars)) {
        if (c.eliminated) continue
        c.recoil = .55
        c.smile = 1.6
      }
    }
    if (age > .13) soot(b.ch, true)
    if (age >= .81 && !b.ringing) {
      b.ringing = true
      if (age < 1.01) window.emberCue?.('dazed')
    }
    smokeHeat.value = b.reduced || age < 0 ? 0 : 1.65 * Math.exp(-age * 5)
    blastLight.intensity = b.reduced
      ? 0
      : age < 0
        ? 0.16 + 0.05 * Math.sin(74 * t)
        : 3.6 * Math.exp(-age * 10)
    const kick =
      b.reduced || age < 0 ? 0 : Math.sin(age * 43) * Math.exp(-age * 11)
    const push = b.reduced
      ? 0
      : easeOutCubic(Math.min(1, Math.max(0, (t - 0.82) / 1.5)))
    const pull =
      b.reduced || age < 0 ? 0 : 0.16 * Math.sin(Math.min(Math.PI, age * 4.6))
    const brace = b.reduced ? 0 : .08 * cinema.smooth(t, 0, .39) * (1-cinema.smooth(t,.4,.51))
    const distance = Math.max(.86, .52/camera.aspect) - .164 * push + pull - brace
    camera.position.copy(
      b.world(0.105 + 0.012 * kick, 1.155 + 0.018 * kick, -distance),
    )
    camera.lookAt(b.world(0, 1.059 + 0.065 * push, 0))
  }
  function clearTablePiles() {
    endBlast()
    endVictory()
    activeView = null
    direction(null)
    for (const ch of Object.values(chars)) {
      ch.fanCards.forEach((c) => (c.visible = true))
      setEliminated(ch, false)
      ch.smile = ch.recoil = 0
    }
    if (turnLight) turnLight.intensity = 0
    if (hearthLight) hearthLight.color.setHex(0xff7824)
    directionPulse = null
    deckAnim = null
    document.body.classList.remove('shuffling')
    deckGroup?.position.copy(DECK_POS)
    deckGroup?.rotation.set(0,0,0)
    while (discardCards.length) discardGroup.remove(discardCards.pop())
    while (flights.length) {
      const f = flights.pop()
      fxGroup.remove(f.mesh)
    }
    clearPeekCards(true)
    hideBombPreview()
    deckDirty = shadowsDirty = hudDirty = needsLowRender = true
  }

  function updateCharacterFan(slot, count, openNow = false) {
    const ch = chars[slot]
    if (!ch) return
    const targetCount = Math.max(0, Math.min(count, 10))
    while (ch.fanCards.length < targetCount) {
      const m = createCardMesh(null)
      ch.fanGroup.add(m)
      ch.fanCards.push(m)
    }
    while (ch.fanCards.length > targetCount) {
      ch.fanGroup.remove(ch.fanCards.pop())
    }
    if (openNow) {
      ch.fanSpread = 0.2
      ch.fanTarget = 1.0
    }
    layoutCharFan(ch)
    needsLowRender = true
  }

  function layoutCharFan(ch) {
    const n = ch.fanCards.length
    if (!n) return
    const mid = (n - 1) / 2
    const sp = ch.fanSpread
    for (let k = 0; k < n; k++) {
      const dk = k - mid
      const c = ch.fanCards[k]
      // Fan spread snugly seated inside the curved left palm & fingers
      c.position.set(
        dk * 0.0125 * sp,
        0.026 - Math.abs(dk) * 0.0018 * sp,
        0.011 - k * 0.0011,
      )
      c.rotation.set(Math.PI / 2, 0, -dk * 0.2 * sp)
    }
  }

  // Only IdleHold drives the arms. Gameplay moves the cards between anchors.
  function hand(slot) {
    const ch = chars[slot]
    const mesh = ch?.fanCards.at(-1) || ch?.fanGroup
    if (!mesh) return pose(POV_HAND_POS.clone(), 1)
    return {
      pos: mesh.getWorldPosition(new T.Vector3()),
      q: mesh.getWorldQuaternion(new T.Quaternion()),
      sx: 1,
      sz: 1,
    }
  }
  function pose(pos, scale = 1.6, down = false) {
    return {
      pos,
      q: new T.Quaternion().setFromEuler(new T.Euler(0, 0, down ? Math.PI : 0)),
      sx: scale,
      sz: scale,
    }
  }
  // Project the actual HUD card onto a camera-parallel plane. CSS rotation
  // uses a downward Y axis, so its angle changes sign here.
  function hud(rect, down = false) {
    const depth = 0.36,
      units = (2 * depth * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight
    const r = rect || {
      x: innerWidth / 2,
      y: innerHeight * 0.9,
      w: 98,
      h: 135,
      angle: 0,
    }
    const pos = new T.Vector3(
      (r.x - innerWidth / 2) * units,
      (innerHeight / 2 - r.y) * units,
      -depth,
    )
    pos.applyQuaternion(camera.quaternion).add(camera.position)
    const q = camera.quaternion
      .clone()
      .multiply(
        new T.Quaternion().setFromEuler(
          new T.Euler(Math.PI / 2, 0, -r.angle, 'ZXY'),
        ),
      )
    if (down)
      q.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI)))
    return { pos, q, sx: (r.w * units) / 0.068, sz: (r.h * units) / 0.096 }
  }
  function deckTop(deep = false) {
    return pose(
      DECK_POS.clone().add(
        new T.Vector3(0, deep ? 0.002 : deckCards.length * 0.00115 + 0.003, 0),
      ),
      1.6,
      true,
    )
  }
  function discardTop() {
    return pose(
      DISCARD_POS.clone().add(
        new T.Vector3(0, discardCards.length * 0.0012 + 0.003, 0),
      ),
    )
  }
  function travel(
    from,
    to,
    key,
    duration,
    {
      arc = 0.14,
      delay = 0,
      bend = 0,
      flip = false,
      land,
      shake = false,
      scale = 1,
    } = {},
  ) {
    const mesh = createCardMesh(key)
    mesh.visible = false
    fxGroup.add(mesh)
    flights.push({
      mesh,
      from,
      to,
      key,
      duration,
      age: -delay,
      arc,
      bend,
      flip,
      land,
      shake,
      scale,
      started: false,
    })
    needsLowRender = true
  }
  function sampleFlight(f, elapsed) {
    const m = f.mesh
    f.age += elapsed
    if (f.age < 0) return false
    if (!f.started) {
      f.started = m.visible = true
      window.cardSound?.('lift', _v1.copy(f.from.pos).project(camera).x)
    }
    const end = typeof f.to === 'function' ? f.to() : f.to
    const u = Math.min(1, f.age / f.duration)
    const t = quality === 'low' ? u : u * u * (3 - 2 * u),
      s = 1 - t,
      arch = quality === 'low' ? 0 : 4 * t * s
    const start = f.from
    // Cubic Bézier with an early upward impulse and a shallower approach.
    const a = start.pos,
      b = end.pos
    m.position.lerpVectors(
      a,
      b,
      3 * s * s * t * 0.22 + 3 * s * t * t * 0.78 + t * t * t,
    )
    if (quality !== 'low')
      m.position.y += 3 * s * t * f.arc * (1.64 * s + 0.98 * t)
    m.position.x += arch * f.bend
    m.position.z += 0.03 * arch
    const bounce =
      u > 0.84 ? Math.sin(((u - 0.84) * Math.PI) / 0.16) * 0.006 : 0
    m.position.y += bounce
    _q1.copy(start.q)
    if (f.flip) _q1.multiply(_flipQ)
    m.quaternion.slerpQuaternions(_q1, end.q, t)
    if (f.flip) m.rotateZ(Math.PI * (1 - t))
    m.rotateY((0.16 + f.bend) * arch)
    if (quality === 'high') m.rotateX(0.18 * Math.sin(2 * Math.PI * t))
    if (quality === 'high' && f.shake) m.rotateY(0.075 * Math.sin(65 * u) * u)
    const size = (1 + 0.21 * arch) * f.scale
    m.scale.set(
      (start.sx * s + end.sx * t) * size,
      1,
      (start.sz * s + end.sz * t) * size,
    )
    if (u < 1 && quality === 'high' && f.age - (f.lastTrail || 0) > 0.023) {
      const p = _v1.copy(m.position).project(camera)
      window.EmberTrail?.(
        ((p.x + 1) * innerWidth) / 2,
        ((1 - p.y) * innerHeight) / 2,
        f.key,
      )
      f.lastTrail = f.age
    }
    if (u < 1) return false
    window.cardSound?.('land', _v1.copy(b).project(camera).x)
    return true
  }
  function stepFlights(dt) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i]
      if (sampleFlight(f, dt)) {
        flights.splice(i, 1)
        fxGroup.remove(f.mesh)
        f.land?.()
      }
    }
  }
  function isMoving() {
    return !!blast || flights.length > 0 || !!deckAnim || peekState.returning
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3)
  }

  function setPeekTrio(keys, remoteSlot = null) {
    clearPeekCards(true)
    if (!keys?.length && !remoteSlot) return
    peekState.active = true
    peekState.returning = false
    peekState.remoteSlot = remoteSlot
    peekState.selectedSlot = -1
    peekState.progress = 0
    const count = remoteSlot ? Math.min(deckCards.length, 3) : keys.length
    peekState.order = Array.from({ length: count }, (_, i) => i)

    const deckTopY = DECK_POS.y + Math.max(1, deckCards.length) * 0.00115
    for (let i = 0; i < count; i++) {
      const key = remoteSlot ? null : keys[i]
      const m = createCardMesh(key)
      m.position.set(
        DECK_POS.x,
        deckTopY + (count - 1 - i) * 0.0014,
        DECK_POS.z,
      )
      m.rotation.set(0, 0, Math.PI) // starts face-down on top of deck
      m.userData.peekOrigIdx = i
      fxGroup.add(m)
      peekState.cards.push({
        mesh: m,
        key,
        origIdx: i,
        curSlot: i,
        startPos: m.position.clone(),
        targetPos: new T.Vector3(),
        targetQuat: new T.Quaternion(),
      })
    }
    // Temporarily hide top `count` cards on Deck3D so those exact cards lifted off the stack!
    for (let i = 0; i < Math.min(count, deckCards.length); i++) {
      deckCards[deckCards.length - 1 - i].visible = false
    }
    computePeekTargets()
    if (!remoteSlot) {
      camTargetPos.set(0, 1.16, 0.82)
      camTargetLook.set(0, 0.85, 0.05)
    } else {
      if (chars[remoteSlot]) chars[remoteSlot].fanSpread = 0.78
    }
    peekMoving = deckDirty = shadowsDirty = hudDirty = needsLowRender = true
  }

  function computePeekTargets() {
    const n = peekState.cards.length
    if (!n) return
    const dummy = new T.Object3D()
    if (peekState.remoteSlot) {
      // Opponent looks at the 3 lifted cards tilted toward THEIR face (camera only sees crimson backs!)
      const ch = chars[peekState.remoteSlot]
      const facePos = ch
        ? ch.root.position.clone().add(new T.Vector3(0, 1.14, 0))
        : new T.Vector3(0, 1.14, -0.9)
      const hoverCenter = DECK_POS.clone().lerp(
        new T.Vector3(facePos.x, 0.9, facePos.z),
        0.38,
      )
      hoverCenter.y = 0.9
      for (const item of peekState.cards) {
        const s = item.curSlot - (n - 1) / 2
        item.targetPos.copy(hoverCenter).add(new T.Vector3(s * 0.045, 0, 0))
        dummy.position.copy(item.targetPos)
        dummy.lookAt(facePos)
        // Rotate card so its front (+Y) faces opponent's eyes and crimson back (-Y) faces camera!
        dummy.rotateX(Math.PI / 2)
        item.targetQuat.copy(dummy.quaternion)
      }
      return
    }
    // Local POV: 3 physical 3D cards float cleanly in the upper-center spotlight window above controls!
    const zoom = Math.min(1.48, Math.max(0.8, camera.aspect * 2.1))
    const spread = 0.084 * zoom
    const eyeTarget = new T.Vector3(0, 1.16, 0.82)
    for (const item of peekState.cards) {
      const s = item.curSlot - (n - 1) / 2
      const selectedLift = item.curSlot === peekState.selectedSlot ? 0.024 : 0
      item.mesh.scale.setScalar(zoom)
      item.targetPos.set(
        s * spread,
        1.012 + selectedLift,
        0.3 - Math.abs(s) * 0.014,
      )
      dummy.position.copy(item.targetPos)
      dummy.lookAt(eyeTarget)
      // BoxGeometry +Y is front face; after lookAt(+Z -> eye), rotating +PI/2 around X makes +Y face the eye!
      dummy.rotateX(Math.PI / 2)
      item.targetQuat.copy(dummy.quaternion)
    }
  }

  function applySortOrder(orderStr) {
    if (!peekState.active || peekState.remoteSlot) return
    const digits = [...String(orderStr)].map(Number)
    if (digits.length !== peekState.cards.length) return
    peekState.order = digits
    digits.forEach((origIdx, slotIdx) => {
      const item = peekState.cards.find((c) => c.origIdx === origIdx)
      if (item) item.curSlot = slotIdx
    })
    peekState.selectedSlot = -1
    computePeekTargets()
    peekMoving = hudDirty = needsLowRender = true
  }

  function clearPeekCards(immediate = false) {
    if (!peekState.cards.length) {
      peekState.active = false
      resetCameraTarget()
      return
    }
    if (immediate) {
      for (const item of peekState.cards) fxGroup.remove(item.mesh)
      peekState.cards = []
      peekState.active = false
      peekState.returning = false
      peekState.remoteSlot = null
      deckCards.forEach((c) => (c.visible = true))
      resetCameraTarget()
      peekMoving = false
      deckDirty = shadowsDirty = hudDirty = needsLowRender = true
      return
    }
    // Animate flipping face-down and stacking back onto top of Deck3D
    peekState.returning = true
    peekState.selectedSlot = -1
    const deckTopY = DECK_POS.y + Math.max(1, deckCards.length) * 0.00115
    const downQ = new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI))
    for (const item of peekState.cards) {
      item.targetPos.set(
        DECK_POS.x,
        deckTopY + (peekState.cards.length - 1 - item.curSlot) * 0.0014,
        DECK_POS.z,
      )
      item.targetQuat.copy(downQ)
    }
    resetCameraTarget()
    setTimeout(() => {
      if (peekState.returning) clearPeekCards(true)
    }, 460)
    peekMoving = shadowsDirty = hudDirty = needsLowRender = true
  }

  function bombStart(j, count) {
    const dx = j - (count - 1) / 2
    const p = pose(
      DECK_POS.clone().add(
        new T.Vector3(
          dx * 0.078,
          deckCards.length * 0.00115 + 0.085,
          0.05 + Math.abs(dx) * 0.012,
        ),
      ),
      1,
    )
    p.q.setFromEuler(new T.Euler(0.65, -dx * 0.11, 0))
    return p
  }
  function previewBombSlot(slotIdx) {
    if (!fxGroup) return
    bombPreview.active = true
    bombPreview.slot = Math.max(0, Math.min(slotIdx, deckCards.length))
    const count = activeView.phase === 'plant' ? 3 : 1
    while (bombPreview.cards.length < count) {
      const card = createCardMesh('coal')
      fxGroup.add(card)
      bombPreview.cards.push(card)
    }
    bombPreview.cards.forEach((card, j) => {
      const start = bombStart(j, count)
      card.visible = j < count
      card.position.copy(start.pos)
      card.quaternion.copy(start.q)
    })
    deckDirty = shadowsDirty = needsLowRender = true
  }

  function hideBombPreview() {
    bombPreview.active = false
    for (const card of bombPreview.cards) card.visible = false
    deckDirty = shadowsDirty = needsLowRender = true
  }

  function resetCameraTarget() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight)
    if (aspect < 0.9) {
      camTargetPos.set(0, 1.38, 1.56)
      camTargetLook.set(0, 0.82, -0.02)
      if (camera) {
        camera.fov = 66
        camera.updateProjectionMatrix()
      }
    } else {
      camTargetPos.set(0, 1.285, 1.27)
      camTargetLook.set(0, 0.87, -0.04)
      if (camera) {
        camera.fov = 55
        camera.updateProjectionMatrix()
      }
    }
  }

  // Eye and lip meshes are skinned in bind coordinates. Each guest needs an
  // independent geometry for blinking and smiling without moving the skull.
  function expressionMesh(node) {
    node.geometry = node.geometry.clone()
    const pos = node.geometry.attributes.position
    const rest = Float32Array.from({ length: pos.count }, (_, i) => pos.getY(i))
    return { node, pos, rest, white: node.name.startsWith('EyeW'), weight: null }
  }
  function facialPose(ch, dt) {
    const cycle = (clockAccum + ch.blinkPhase) % 4.1
    const closed = victory?.ch === ch ? 0 :
      blast?.ch === ch && blast.age > 0.35 && blast.age < 0.86
        ? 1
        : Math.max(0, 1 - Math.abs(cycle - 0.105) / 0.105)
    const dazed = ch.eliminated && ch.ash?.visible
    for (const eye of ch.eyes) {
      const time = victory?.ch === ch ? victory.age : 0
      const wink = eye.pos.getX(0) > 0 && time ? cinema.smooth(time,2.27,2.47) : 0
      const squint = time && !victory.reduced ? .49 * Math.sin(Math.PI * cinema.smooth(time,.47,2.1)) : 0
      const wide = blast?.ch === ch && blast.age < .35 ? 1 + blast.age * 1.7 : 1
      const height = (1 - Math.max(closed, wink, squint) * .96) *
        (dazed && eye.white ? 2.1 : wide)
      if (eye.weight === height) continue
      eye.weight = height
      for (let j = 0; j < eye.rest.length; j++)
        eye.pos.setY(j, 1.186 + (eye.rest[j] - 1.186) * height)
      eye.pos.needsUpdate = true
    }
    for (const brow of ch.brows) {
      const amount = victory?.ch === ch ? (brow.pos.getX(0)>0 ? -.003 : .008) :
        blast?.ch === ch && blast.age < .40 ? .008 : dazed ? .004 : 0
      if (amount === brow.weight) continue
      for (let j = 0; j < brow.rest.length; j++) brow.pos.setY(j, brow.rest[j] + amount)
      brow.pos.needsUpdate = true
      brow.weight = amount
    }
    const mouth = ch.mouth
    ch.smile = Math.max(0, ch.smile - dt)
    const emotion = dazed ? -1.75 : ch.smile
    if (!mouth || mouth.weight === emotion) return
    mouth.weight = emotion
    const smile = dazed ? emotion : Math.sin((emotion * Math.PI) / 1.6)
    for (let j = 0; j < mouth.rest.length; j++) {
      mouth.pos.setY(
        j,
        mouth.rest[j] + 0.006 * smile * (mouth.pos.getX(j) / 0.023) ** 2,
      )
    }
    mouth.pos.needsUpdate = true
  }
  // Blender batches all four chairs with the room by material. Keep those two
  // draw calls and rotate only the chair vertices, always from the baked pose.
  const chairParts = []
  function rememberChairs(mesh) {
    const { position, normal } = mesh.geometry.attributes
    const rows = []
    const point = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).add(mesh.position)
      const { x, y, z } = point
      // Chair bounds in build_ember_glb.py. Exclude the front (POV) chair.
      const radius = Math.max(Math.abs(x), Math.abs(z))
      if (radius <= .75 || radius >= 1.24 || Math.min(Math.abs(x), Math.abs(z)) >= .24 ||
          y > 1.07 || z > .75) continue
      rows.push([i, x, z, normal.getX(i), normal.getZ(i)])
    }
    chairParts.push({ mesh, position, normal, rows })
  }

  let seatAngle = 0
  function layoutSeats() {
    if (!chars.right || blast || victory) return
    // A triangle on wide screens. On a phone, bring the pair around the far
    // rim just enough to keep both faces and hands inside the frustum.
    const aspect = camera.aspect
    const span = Math.min(Math.sqrt(3) / 2, aspect * (aspect < .9 ? .96 : .62))
    const angle = currentSeats === 3 ? Math.acos(span) : 0
    if (angle === seatAngle) return
    seatAngle = angle
    const c = Math.cos(angle), s = Math.sin(angle)
    for (const { mesh, position, normal, rows } of chairParts) {
      for (const [i, x, z, nx, nz] of rows) {
        // Fold the unused rear chair into a line behind the felt.
        const rear = z < -.75
        const cos = rear ? (angle ? 0 : 1) : c
        const sin = rear ? 0 : Math.sign(x) * s
        position.setX(i, x * cos + z * sin - mesh.position.x)
        position.setZ(i, z * cos - x * sin - mesh.position.z)
        normal.setX(i, nx * cos + nz * sin)
        normal.setZ(i, nz * cos - nx * sin)
      }
      position.needsUpdate = normal.needsUpdate = true
    }
    for (const slot of ['left', 'right']) {
      const ch = chars[slot]
      const { pos, rotY } = SEAT_CFG[slot]
      ch.root.position.x = pos[0] * c
      ch.root.position.z = -Math.abs(pos[0]) * s
      ch.baseRotY = rotY + Math.sign(pos[0]) * angle
      ch.root.rotation.y = ch.baseRotY + ch.yawCur
      ch.root.updateMatrixWorld(true)
      if (ch.active) aimTurnLight(slot)
    }
    shadowsDirty = hudDirty = needsLowRender = true
  }

  function aimTurnLight(slot) {
    // The local double sits across the table only for its cinematic.
    if (slot === 'self') return turnLight.position.set(0, 1.34, 0)
    const pos = chars[slot].root.position
    turnLight.position.set(pos.x * .69, 1.34, pos.z * .69)
  }

  function setSeats(n) {
    currentSeats = n === 2 || n === 3 ? n : 4
    layoutSeats()
    const vis = {
      2: { left: false, across: true, right: false },
      3: { left: true, across: false, right: true },
      4: { left: true, across: true, right: true },
    }[currentSeats]
    for (const [slot, ch] of Object.entries(chars)) {
      ch.root.visible =
        (blast || victory)?.slot === 'self' && (slot === 'self' || slot === 'across')
          ? slot === 'self'
          : !!vis[slot]
    }
    shadowsDirty = hudDirty = needsLowRender = true
  }

  function syncState(v, slotFn) {
    if (
      activeView &&
      v &&
      v.dir !== activeView.dir &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      directionPulse = { age: 0, dir: v.dir }
    }
    const fresh = activeView && v?.rev === activeView.rev + 1
    const out = fresh ? v.move?.out : null
    activeView = v
    if (!readyFlag || !v) return
    setSeats(v.players.length)
    direction(v.dir)
    syncDeckCount(v.left)
    for (let i = 0; i < v.players.length; i++) {
      const slot = slotFn(i, v.me, v.players.length)
      dress(chars[slot], v.cast?.[i])
      if (slot === 'self') {
        setEliminated(chars.self, !v.players[i].alive)
        continue
      }
      const p = v.players[i]
      updateCharacterFan(slot, p.alive ? p.count : 0)
      const ch = chars[slot]
      if (ch) {
        if (!ch.active && v.actor === i && p.alive && v.phase === 'play')
          ch.fanSpread = 0.78
        ch.active = v.actor === i && p.alive && v.phase !== 'end'
        setEliminated(ch, !p.alive)
      }
    }
    const winner = v.phase === 'end' ? slotFn(v.actor, v.me, v.players.length) : null
    if (out != null) startBlast(slotFn(out, v.me, v.players.length), winner)
    if (winner && !blast) startVictory(winner, !fresh)
    const duel =
      v.players.filter((p) => p.alive).length === 2 && v.players.length > 2
    turnLight.color.setHex(duel ? 0xff7248 : 0xffce88)
    hearthLight.color.setHex(duel ? 0xff4924 : 0xff7824)
    const focus = slotFn(v.actor, v.me, v.players.length)
    aimTurnLight(focus)
    turnLight.intensity = focus === 'self' || v.phase === 'end' ? 0 : 0.53
    // Sync Peek / Sort 3D physical top-3 flip
    if (v.phase === 'peek' || v.phase === 'sort') {
      const isMine = v.me === v.turn && v.peek.length > 0
      const turnSlot = slotFn(v.turn, v.me, v.players.length)
      if (
        isMine &&
        (peekState.returning || !peekState.active || peekState.remoteSlot)
      ) {
        setPeekTrio(v.peek, null)
      } else if (
        !isMine &&
        turnSlot !== 'self' &&
        (peekState.returning ||
          !peekState.active ||
          peekState.remoteSlot !== turnSlot)
      ) {
        setPeekTrio([], turnSlot)
      }
    } else if (peekState.active && !peekState.returning) {
      clearPeekCards(false)
    }

    if (['hide', 'plant'].includes(v.phase) && v.me === v.turn) {
      if (!bombPreview.active)
        previewBombSlot(v.phase === 'plant' ? Math.min(v.due, v.left) : 0)
    } else if (bombPreview.active) {
      hideBombPreview()
    }
  }

  function onAction({
    type,
    actorSlot,
    targetSlot,
    cardKey,
    isDeep,
    source,
    recipient,
    shown,
    mixed = false,
    swapPairs = [],
    delay = 0,
  }) {
    if (!readyFlag) return
    const mine = actorSlot === 'self'
    const origin = () =>
      shown ? hud(shown) : mine ? hud(source) : hand(actorSlot)
    const destination = () => (mine ? hud(recipient?.()) : hand(actorSlot))
    const discard = () => pushDiscardCard(cardKey)
    if (type === 'contribute') {
      travel(origin(), deckTop(), null, 0.48, {
        arc: 0.13,
        flip: false,
        land: () => {
          if (mixed) deckAnim = { type: 'shuffle', t: 0, dur: 0.8 }
        },
      })
    }
    if (type === 'play') {
      const attack =
        targetSlot && ['aim', 'push', 'hook', 'trade', 'plus', 'blind'].includes(cardKey)
      if (attack) {
        const impact =
          targetSlot === 'self'
            ? hud({
                x: innerWidth * 0.5,
                y: innerHeight * 0.65,
                w: 100,
                h: 139,
                angle: 0,
              })
            : hand(targetSlot)
        impact.pos.lerp(
          new T.Vector3(0, 0.98, 0),
          targetSlot === 'self' ? 0 : 0.32,
        )
        impact.q.copy(hud().q)
        impact.sx = impact.sz = targetSlot === 'self' ? 1 : 1.7
        travel(origin(), impact, cardKey, 0.48, {
          arc: 0.14,
          land: () => {
            if (chars[targetSlot]) chars[targetSlot].recoil = 0.55
            travel(impact, discardTop, cardKey, 0.32, {
              arc: 0.05,
              land: discard,
            })
          },
        })
      } else {
        travel(origin(), discardTop, cardKey, 0.45, {
          bend: -0.035,
          land: discard,
        })
      }
      if (['wind', 'shuffle'].includes(cardKey))
        deckAnim = { type: 'shuffle', t: 0, dur: shuffleMs / 1000 }
      if (cardKey === 'swap' || cardKey === 'back')
        deckAnim = { type: cardKey, t: 0, dur: 0.58 }
    }
    if (type === 'draw' || type === 'steal' || type === 'bonus') {
      const incoming = chars[actorSlot]?.fanCards.at(-1)
      if (incoming) incoming.visible = false
      const from =
        type === 'steal'
          ? targetSlot === 'self' || (mine && source)
            ? hud(source)
            : hand(targetSlot)
          : shown && type === 'draw'
            ? hud(shown, !mine)
            : deckTop(isDeep)
      if (type === 'bonus') from.pos.x += 0.15
      if (isDeep) from.pos.x -= 0.08
      travel(
        from,
        destination,
        mine ? cardKey : null,
        type === 'steal' ? 0.65 : 0.5,
        {
          delay,
          flip: mine && !(shown && type === 'draw'),
          arc: shown ? 0.05 : 0.16,
          bend: isDeep ? -0.12 : 0.035,
          land: () => {
            if (incoming) incoming.visible = true
            if (chars[actorSlot]) chars[actorSlot].fanSpread = 0.65
            recipient?.(true)
          },
        },
      )
    }
    if (type === 'hazard') {
      const safe = cardKey === 'ice'
      const size = Math.min(innerWidth * 0.28, innerHeight * 0.21)
      const center = hud({
        x: innerWidth * 0.5,
        y: innerHeight * 0.43,
        w: size,
        h: size * 1.41,
        angle: 0,
      })
      if (shown) {
        if (safe) {
          travel(origin(), discardTop, 'ice', 0.65, {
            arc: 0.045,
            land: () => pushDiscardCard('ice'),
          })
        } else {
          const hit = hud(shown)
          travel(hit, hit, 'coal', 0.26, {
            arc: 0,
            shake: true,
            land: () => {
              if (chars[actorSlot]) chars[actorSlot].recoil = 0.55
              for (const [slot, ch] of Object.entries(chars))
                if (slot !== actorSlot && !ch.eliminated) ch.smile = 1.6
              window.cardSound?.('boom', 0)
            },
          })
        }
        return
      }
      if (bombPreview.cards[0]) bombPreview.cards[0].visible = false
      travel(deckTop(isDeep), center, 'coal', 0.57, {
        flip: true,
        arc: 0.09,
        delay,
        land: () => {
          if (safe) {
            travel(center, center, 'coal', 0.38, {
              arc: 0,
              shake: true,
              land: () => {
                const slot = pose(
                  DECK_POS.clone().add(new T.Vector3(0, 0.12, 0.05)),
                  1,
                )
                slot.q.setFromEuler(new T.Euler(0.65, 0, 0))
                travel(center, slot, 'coal', 0.25, {
                  arc: 0.025,
                  land: () => {
                    if (bombPreview.active) bombPreview.cards[0].visible = true
                  },
                })
              },
            })
          } else {
            travel(center, center, 'coal', 0.52, {
              arc: 0,
              shake: true,
              land: () => {
                if (chars[actorSlot]) chars[actorSlot].recoil = 0.55
                for (const [slot, ch] of Object.entries(chars))
                  if (slot !== actorSlot && !ch.eliminated) ch.smile = 1.6
                window.cardSound?.('boom', 0)
              },
            })
          }
        },
      })
      if (safe)
        travel(origin(), discardTop, 'ice', 0.66, {
          delay: delay + 0.52,
          arc: 0.18,
          bend: 0.1,
          land: () => pushDiscardCard('ice'),
        })
    }
    if (type === 'event') {
      const eventSize = Math.min(204, Math.max(135, innerHeight * 0.22))
      travel(
        shown
          ? hud(shown)
          : hud({
              x: innerWidth * 0.5,
              y: innerHeight * (quality === 'high' ? 0.43 : 0.36),
              w: eventSize,
              h: eventSize * 1.24,
              angle: 0,
            }),
        discardTop,
        'event:' + cardKey,
        0.4,
        {
          delay: 0,
          arc: 0.04,
          land: () => pushDiscardCard('event:' + cardKey),
        },
      )
      if (['storm', 'bounty'].includes(cardKey))
        deckAnim = { type: 'shuffle', t: 0, dur: shuffleMs / 1000 }
      if (['swap', 'thief'].includes(cardKey))
        deckAnim = { type: 'swap', t: 0, dur: 0.58 }
      if (cardKey === 'bottom') deckAnim = { type: 'flip', t: 0, dur: 0.64 }
      for (const [i, [from, to, count]] of swapPairs.entries()) {
        const received = chars[to]?.fanCards || []
        const covered = cardKey === 'pass' ? received.slice(-1) : received
        covered.forEach((c) => (c.visible = false))
        for (let j = 0; j < Math.min(5, count); j++) {
          const f = from === 'self' ? hud() : hand(from)
          const dest = () => (to === 'self' ? hud() : hand(to))
          f.pos.x += 0.012 * j
          travel(f, dest, null, 0.8, {
            arc: 0.105 + 0.054 * i,
            bend: i % 2 ? -0.14 : 0.14,
            delay: 0.63 + j * 0.044,
            land: () => {
              if (j === Math.min(5, count) - 1)
                covered.forEach((c) => (c.visible = true))
            },
          })
        }
      }
    }
    if (type === 'hide_done' || type === 'place') {
      // Everyone sees the same neutral landing. Never show the private slot.
      const count = type === 'place' ? 3 : 1
      deckCards.slice(-count).forEach((card, j) => {
        card.visible = false
        deckDirty = true
        travel(
          bombStart(j, count),
          deckTop(),
          'coal',
          count === 3 ? 0.59 : 0.4,
          {
            delay: j * 0.16,
            flip: true,
            arc: 0.08,
            bend: (j - (count - 1) / 2) * 0.04,
            land: () => {
              card.visible = true
              deckDirty = true
            },
          },
        )
      })
    }
  }

  // Project interactive anchors using the same camera as the rendered frame.
  function anchors() {
    if (!readyFlag || !activeView) return null
    const project = (pos) => {
      const p = pos.clone().project(camera)
      return {
        x: ((p.x + 1) * innerWidth) / 2,
        y: ((1 - p.y) * innerHeight) / 2,
      }
    }
    const deck = project(
      DECK_POS.clone().add(new T.Vector3(0, deckCards.length * 0.0006, 0)),
    )
    const seats = {}
    for (const slot of Object.keys(SEAT_CFG)) {
      const { x, z } = chars[slot].root.position
      seats[slot] = project(new T.Vector3(x, 1.36, z))
    }
    const peek = []
    if (peekState.active && !peekState.remoteSlot && !peekState.returning) {
      for (const c of peekState.cards)
        peek[c.curSlot] = project(c.mesh.position)
    }
    return { deck, seats, peek }
  }

  function playerAt(x, y) {
    if (!readyFlag || !camera) return null
    pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    raycaster.setFromCamera(pointer, camera)
    const slots = Object.entries(chars).filter(([, ch]) => ch.root.visible)
    const hit = raycaster.intersectObjects(
      slots.map(([, ch]) => ch.root),
      true,
    )[0]
    if (!hit) return null
    return slots.find(([, ch]) => ch.root.getObjectById(hit.object.id))?.[0]
  }

  function selectPeek(slot) {
    peekState.selectedSlot = slot
    if (readyFlag && peekState.active && !peekState.remoteSlot) {
      computePeekTargets()
      peekMoving = true
    }
    hudDirty = needsLowRender = true
  }

  function handlePointer(e, isClick) {
    if (
      !readyFlag ||
      !camera ||
      !raycaster ||
      !activeView ||
      blast || victory || deckAnim ||
      e.defaultPrevented ||
      document.body.dataset.target
    )
      return
    // Ignore clicks on buttons, dialogs, or hand strip HUD
    if (
      isClick &&
      e.target.closest('button, select, input, dialog, .hand, aside, header')
    )
      return
    const canSort =
      peekState.active &&
      !peekState.remoteSlot &&
      activeView?.phase === 'sort' &&
      activeView.me === activeView.turn
    const canDraw =
      activeView?.actions?.includes('draw') &&
      !document.querySelector('dialog[open]')
    if (!canSort && !canDraw) {
      if (deckHovered) {
        deckHovered = false
        document.body.style.cursor = ''
        needsLowRender = true
      }
      return
    }
    if (!isClick) {
      const now = performance.now()
      if (now - lastRayTs < 33) return
      lastRayTs = now
    }
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1
    raycaster.setFromCamera(pointer, camera)

    // 1. Interactive 3D Sort Card Swap during Xếp bẫy (sort)
    if (canSort) {
      const meshes = peekState.cards.map((c) => c.mesh)
      const hits = raycaster.intersectObjects(meshes, false)
      if (hits.length) {
        document.body.style.cursor = 'pointer'
        if (isClick) {
          const item = peekState.cards.find((c) => c.mesh === hits[0].object)
          if (item)
            document
              .querySelector('.peek-anchor[data-pos="' + item.curSlot + '"]')
              ?.click()
        }
        return
      }
    }

    // 2. Interactive 3D Draw Deck click/hover on the table!
    if (canDraw && deckBatch?.count) {
      const hits = raycaster.intersectObject(deckBatch, false)
      const nextHover = hits.length > 0
      if (nextHover !== deckHovered) {
        deckHovered = nextHover
        needsLowRender = true
      }
      document.body.style.cursor = deckHovered ? 'pointer' : ''
      if (
        isClick &&
        deckHovered &&
        typeof window.onDeckClick3D === 'function'
      ) {
        window.onDeckClick3D()
      }
    } else if (deckHovered) {
      deckHovered = false
      document.body.style.cursor = ''
      needsLowRender = true
    }
  }

  function applyMaterialQuality() {
    const aniso = ANISO[quality] || 1
    if (backMat?.map && backMat.map.anisotropy !== aniso) {
      backMat.map.anisotropy = aniso
      backMat.map.needsUpdate = true
    }
    const scale = CARD_SCALE[quality] || 1
    for (const mat of faceMats.values()) {
      if (mat.userData.scale < scale) {
        mat.userData.buildTex(scale)
      } else if (mat.map && mat.map.anisotropy !== aniso) {
        mat.map.anisotropy = aniso
        mat.map.needsUpdate = true
      }
    }
    if (feltMesh?.material) {
      const wantFelt = quality !== 'low'
      if (wantFelt && !feltBump) feltBump = makeNoiseBump(9, 42, false)
      const next = wantFelt ? feltBump : null
      if (feltMesh.material.bumpMap !== next) {
        feltMesh.material.bumpMap = next
        feltMesh.material.bumpScale = 0.0024
        feltMesh.material.needsUpdate = true
      }
    }
    if (walnutMesh?.material) {
      const wantWood = quality === 'high'
      if (wantWood && !woodBump) woodBump = makeNoiseBump(4, 32, true)
      const next = wantWood ? woodBump : null
      if (walnutMesh.material.bumpMap !== next) {
        walnutMesh.material.bumpMap = next
        walnutMesh.material.bumpScale = 0.0018
        walnutMesh.material.needsUpdate = true
      }
    }
  }

  function resizeBuffer() {
    const profile = profiles[quality]
    const ratio = Math.min(devicePixelRatio || 1, profile.dpr,
      Math.sqrt(profile.pixels / Math.max(1, innerWidth * innerHeight)))
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
  }
  function setQuality(q) {
    quality = Object.hasOwn(profiles, q) ? q : 'medium'
    if (!renderer) return
    resizeBuffer()
    renderer.shadowMap.enabled = quality === 'high'
    if (spotLight) spotLight.castShadow = quality === 'high'
    applyMaterialQuality()
    lastRate = 0
    shadowsDirty = hudDirty = needsLowRender = true
  }

  function onResize() {
    if (!renderer || !camera) return
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight)
    layoutSeats()
    resetCameraTarget()
    if (peekState.active && !peekState.returning && !peekState.remoteSlot) {
      camTargetPos.set(0, 1.16, 0.82)
      camTargetLook.set(0, 0.85, 0.05)
      computePeekTargets()
      peekMoving = true
    }
    camera.updateProjectionMatrix()
    resizeBuffer()
    hudDirty = needsLowRender = true
  }

  // The first draw links the hidden ash and blast programs. A one-pixel
  // scissor exercises the same pipeline as play, without showing the blast.
  function prepareBlast() {
    const ch = Object.values(chars).find(c => c.root.visible && c.ash)
    if (!ch || !burstRoot) return
    // A side seat can be outside a portrait camera during warm-up.
    const cullAsh = ch.ash.frustumCulled
    ch.ash.frustumCulled = false
    cinema.attach(ch, false)
    cinema.surprise(ch, .55, quality === 'low', reducedMotion.matches)
    ch.ash.visible = burstRoot.visible = true
    renderer.setScissorTest(true)
    renderer.setScissor(0, 0, 1, 1)
    try {
      renderer.render(scene, camera)
    } finally {
      renderer.setScissorTest(false)
      ch.ash.frustumCulled = cullAsh
      cinema.reset()
      ch.ash.visible = burstRoot.visible = false
    }
  }

  function init() {
    if (!T || !window.EMBER_GLB_B64 || typeof createEmberCinema !== 'function') {
      fallback = true
      return
    }
    canvas = document.getElementById('stage3d')
    if (!canvas) return
    quality = Object.hasOwn(profiles, document.body.dataset.gfx)
      ? document.body.dataset.gfx
      : 'high'
    try {
      renderer = new T.WebGLRenderer({
        canvas,
        antialias: quality !== 'low',
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      fallback = true
      return
    }
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true

    scene = new T.Scene()
    cinema = createEmberCinema(T, scene)
    scene.background = new T.Color(0x0b1218)
    scene.fog = new T.FogExp2(0x0d151a, 0.08)

    camera = new T.PerspectiveCamera(
      55,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.05,
      25,
    )
    resetCameraTarget()
    camPos.copy(camTargetPos)
    camLook.copy(camTargetLook)
    camera.position.copy(camPos)
    camera.lookAt(camLook)

    // Lighting matching Room A ("Bên lò sưởi") with clean shadow bias & rich emerald depth
    scene.add(new T.HemisphereLight(0xffe6c2, 0x11241f, 0.78))
    spotLight = new T.SpotLight(0xffe6bd, 2.75, 8.5, Math.PI * 0.48, 0.65, 1.35)
    spotLight.position.set(0, 1.98, 0.08)
    spotLight.target.position.set(0, 0.74, 0)
    spotLight.shadow.mapSize.set(1024, 1024)
    spotLight.shadow.bias = -0.00018
    spotLight.shadow.normalBias = 0.024
    spotLight.shadow.radius = 2.4
    scene.add(spotLight)
    scene.add(spotLight.target)
    turnLight = new T.PointLight(0xffce88, 0, 1.15, 1.5)
    scene.add(turnLight)

    hearthLight = new T.PointLight(0xff7824, 3.6, 5.8, 1.55)
    hearthLight.position.set(-1.36, 0.62, -1.96)
    scene.add(hearthLight)

    const winLight = new T.DirectionalLight(0x7cb2ff, 1.2)
    winLight.position.set(1.65, 1.85, -1.7)
    scene.add(winLight)

    const rimFill = new T.PointLight(0xffe2b8, 0.62, 4.8, 1.5)
    rimFill.position.set(0, 1.55, 1.25)
    scene.add(rimFill)

    deckGroup.scale.set(1.6, 1, 1.6)
    discardGroup.scale.copy(deckGroup.scale)
    deckGroup.position.copy(DECK_POS)
    discardGroup.position.copy(DISCARD_POS)
    scene.add(deckGroup)
    scene.add(discardGroup)
    scene.add(fxGroup)

    // Parse embedded base64 GLB synchronously (works on file:// AND http:// with zero CORS!)
    let buf
    if (Uint8Array.fromBase64) buf = Uint8Array.fromBase64(window.EMBER_GLB_B64)
    else {
      const bin = atob(window.EMBER_GLB_B64)
      buf = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
    }

    new T.GLTFLoader().parse(
      buf.buffer,
      '',
      (gltf) => {
        glbClips = gltf.animations || []
        burstRoot = gltf.scene.getObjectByName('SootBurst')
        if (burstRoot) {
          burstRoot.visible = false
          burstMixer = new T.AnimationMixer(burstRoot)
          burstClip = burstMixer.clipAction(
            glbClips.find((c) => c.name === 'PowderBurst'),
          )
          blastLight = new T.PointLight(0xff913d, 0, 1.4, 1.6)
          scene.add(blastLight)
        }
        const root = gltf.scene
        let charRigTemplate = null

        root.traverse((o) => {
          if (o.name === 'CharRig') charRigTemplate = o
          if (o.name.startsWith('Flame_')) {
            const idx = flames.length
            flames.push({
              obj: o,
              baseScale: o.scale.clone(),
              baseX: o.position.x,
              phase: idx * 1.1,
            })
            if (o.isMesh) {
              const inner = idx % 3 === 0
              o.material = new T.MeshStandardMaterial({
                color: inner ? 0xffc13b : 0xff5a18,
                emissive: inner ? 0xff9e1f : 0xe83b0c,
                emissiveIntensity: inner ? 1.85 : 1.35,
                roughness: 0.45,
                metalness: 0,
              })
              o.castShadow = false
              o.receiveShadow = false
            }
          }
          if (o.name === 'SleepingCat') sleepingCat = o
          if (o.name === 'Room_RoomWalnut' || o.name === 'Room_ChairLeather') rememberChairs(o)
          if (o.isMesh && !o.name.startsWith('Flame_')) {
            const noCast = /^(Room_|TableFelt|Book|Window|Stone|Turn)/.test(o.name)
            o.castShadow = !noCast
            o.receiveShadow = true
            if (o.name === 'TableFelt' && o.material) {
              feltMesh = o
              o.material.color.setHex(0x14453a)
              o.material.roughness = 0.96
              o.material.metalness = 0.0
            } else if (o.name === 'Room_RoomWalnut' && o.material) {
              walnutMesh = o
              o.material.roughness = 0.28
            }
          }
        })

        inlay = root.getObjectByName('TurnInlay')
        if (inlay) {
          inlay.visible = false
          inlay.traverse((o) => {
            o.castShadow = o.receiveShadow = false
          })
        }
        if (burstRoot) shadeBurst()
        // Detach master CharRig template before adding room to scene
        if (charRigTemplate && charRigTemplate.parent) {
          charRigTemplate.parent.remove(charRigTemplate)
        }
        scene.add(root)

        // Clone the remote players and a local double for the elimination shot
        if (charRigTemplate) {
          for (const [slot, cfg] of Object.entries({
            ...SEAT_CFG,
            self: selfShot,
          })) {
            const clone = T.SkeletonUtils.clone(charRigTemplate)
            clone.position.set(...cfg.pos)
            clone.rotation.set(0, cfg.rotY, 0)
            clone.scale.set(1, 1, 1)

            let fanSocketL = null
            const eyes = [], brows = []
            let ash, face
            let head, mouth
            let cardSocketR = null
            clone.traverse((node) => {
              // The raised wrist can move entirely outside its cached resting bounds.
              if (node.name.startsWith('CharHand')) node.frustumCulled = false
              if (node.name === 'CharHead') face = node
              if (node.name === 'AshMask') {
                ash = node
                ash.visible = false
                ash.material = ash.material.clone()
                ash.material.color.setHex(cfg.skin)
              }
              if (node.name === 'Head') head = node
              if (node.name === 'Mouth' && node.isMesh)
                mouth = expressionMesh(node)
              if (node.name.startsWith('Eye') && node.isMesh)
                eyes.push(expressionMesh(node))
              if (node.name.startsWith('Brow') && node.isMesh)
                brows.push(expressionMesh(node))
              if (node.name === 'FanSocket_L') fanSocketL = node
              if (node.name === 'CardSocket_R') cardSocketR = node
              if (node.name.startsWith('Style'))
                node.visible = node.name.startsWith('Style' + cfg.style + '_')
              if (node.isMesh && node.material) {
                node.castShadow = !/^(Eye|Brow|Mouth)/.test(node.name)
                node.receiveShadow = true
                if (node.material.name === 'CharSweaterMat') {
                  node.material = node.material.clone()
                  node.material.color.setHex(cfg.sweater)
                } else if (node.material.name === 'CharSkinMat') {
                  node.material = node.material.clone()
                  node.material.color.setHex(cfg.skin)
                } else if (node.material.name === 'CharHairMat') {
                  node.material = node.material.clone()
                  node.material.color.setHex(cfg.hair)
                } else return
              }
            })

            // Attach dynamic 3D card fan group directly to FanSocket_L
            const fanGroup = new T.Group()
            if (fanSocketL) fanSocketL.add(fanGroup)
            else clone.add(fanGroup)

            const mixer = new T.AnimationMixer(clone)
            const actions = {}
            for (const clip of glbClips) {
              if (clip.name !== 'PowderBurst')
                actions[clip.name] = mixer.clipAction(clip)
            }
            if (actions.IdleHold) {
              actions.IdleHold.time = cfg.style * 0.95
              actions.IdleHold.play()
              mixer.update(0)
            }

            scene.add(clone)
            chars[slot] = {
              root: clone,
              ash,
              face,
              head,
              eyes,
              brows,
              mouth,
              baseHead: head?.quaternion.clone(),
              smile: 0,
              recoil: 0,
              gaze: 0,
              nod: 0,
              blinkPhase: cfg.style * 1.37,
              baseRotY: cfg.rotY,
              yawCur: 0,
              yawTarget: 0,
              mixer,
              actions,
              curAct: actions.IdleHold || null,
              idleTimer: 0,
              fanSocketL,
              cardSocketR,
              fanGroup,
              fanCards: [],
              fanSpread: 1.0,
              fanTarget: 1.0,
              eliminated: false,
            }
            dress(chars[slot], cfg.style)
            if (slot !== 'self') updateCharacterFan(slot, 4)
          }
        }

        syncDeckCount(35)
        setSeats(currentSeats)
        setQuality(document.body.dataset.gfx || 'high')
        prepareBlast()
        readyFlag = true
        if (activeView) syncState(activeView, slotOf)
        lastTs = performance.now()
        raf = requestAnimationFrame(tick)
      },
      (err) => { fallback = true; console.error('Stage3D GLB parse error:', err) },
    )

    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', (e) => handlePointer(e, false))
    window.addEventListener('click', (e) => handlePointer(e, true))
  }

  function tick(ts) {
    raf = requestAnimationFrame(tick)
    if (document.hidden || !readyFlag) return
    const busyMotion =
      !!blast ||
      (victory && victory.age < 3) ||
      flights.length > 0 ||
      deckAnim !== null ||
      directionPulse !== null ||
      peekMoving ||
      (bombPreview.active && quality === 'high') ||
      Math.abs((deckHovered ? 0.005 : 0) - hoverLift) > 0.0001 ||
      camPos.distanceTo(camTargetPos) > 0.003

    const profile = profiles[quality]
    const rate = busyMotion ? profile.fps : profile.idle
    if (!needsLowRender && !rate) {
      lastTs = ts
      lastRate = 0
      return
    }
    if (!needsLowRender && rate === lastRate && ts < nextFrame - .5) return
    const interval = 1000 / (rate || profile.fps)
    nextFrame = (lastRate !== rate || ts - nextFrame >= interval || needsLowRender
      ? ts : nextFrame) + interval
    lastRate = rate
    const motionDt = Math.max(0.001, (ts - lastTs) / 1000)
    const dt = Math.min(0.075, motionDt)
    lastTs = ts
    clockAccum += dt
    needsLowRender = false
    if (busyMotion && typeof EmberFX !== 'undefined') EmberFX.reportFrame(ts)

    // Smooth camera glide (focus zoom on Mắt cú / Xếp bẫy & return to seat POV)
    const camLerp = 1 - Math.exp(-7.5 * dt)
    camPos.lerp(camTargetPos, camLerp)
    camLook.lerp(camTargetLook, camLerp)
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    if (deckAnim?.type === 'shuffle' && !reducedMotion.matches) {
      const u = (deckAnim.t + motionDt) / deckAnim.dur
      const focus = cinema.smooth(u, 0, .29) - cinema.smooth(u, .67, 1)
      // Fit both packets even on tall 20:9 phones.
      shufflePos.z = Math.max(.849, .47 / camera.aspect)
      camera.position.lerp(shufflePos, focus)
      camera.lookAt(shuffleLook.copy(camLook).lerp(shuffleAim, focus))
    }
    if (blast) sampleBlast(motionDt)
    else if (victory) sampleVictory(motionDt)

    // Update characters' AnimationMixers, subtle turn yaw & dynamic card fan spring
    for (const ch of Object.values(chars)) {
      if (!ch.root.visible) continue
      if (ch.head) ch.head.quaternion.copy(ch.baseHead)
      if (
        quality !== 'low' ||
        busyMotion ||
        ch.curAct !== ch.actions.IdleHold
      ) {
        if (!ch.eliminated && victory?.ch !== ch) ch.mixer.update(dt)
        if (ch.head) ch.baseHead.copy(ch.head.quaternion)
        facialPose(ch, dt)
      }
      // Follow the leading card with the neck, keeping the arm rig in IdleHold.
      const focus = flights.find((f) => f.mesh.visible)?.mesh.position
      const at = focus || turnLight.position
      const side = at.x * Math.cos(ch.baseRotY) - at.z * Math.sin(ch.baseRotY)
      ch.gaze +=
        (-Math.atan2(side, 0.87) * 0.42 - ch.gaze) * Math.min(1, dt * 6)
      ch.nod +=
        ((focus
          ? Math.max(-0.28, Math.min(0.035, (at.y - 1.15) * 0.65))
          : -0.06) -
          ch.nod) *
        Math.min(1, dt * 8)
      ch.recoil = Math.max(0, ch.recoil - dt)
      const kick = Math.sin(Math.min(1, ch.recoil / 0.55) * Math.PI)
      if (ch.head && !ch.eliminated && victory?.ch !== ch) {
        ch.head.rotateY(ch.gaze)
        ch.head.rotateX(ch.nod + kick * 0.2)
      }
      ch.yawCur += (ch.yawTarget - ch.yawCur) * Math.min(1, dt * 6)
      ch.root.rotation.y = ch.baseRotY + ch.yawCur
      const slump = ch.eliminated ? 0 : kick * 0.04
      ch.root.position.y += (slump - ch.root.position.y) * Math.min(1, dt * 4)
      if (Math.abs(ch.fanSpread - ch.fanTarget) > 0.005) {
        ch.fanSpread += (ch.fanTarget - ch.fanSpread) * Math.min(1, dt * 7)
        layoutCharFan(ch)
      }
    }

    // Living fireplace flames, warm hearth light & sleeping cat breath (High graphics)
    if (quality === 'high') {
      if (hearthLight) {
        hearthLight.intensity =
          3.2 +
          0.55 * Math.sin(clockAccum * 7.3) +
          0.25 * Math.sin(clockAccum * 13.7)
      }
      for (const fl of flames) {
        const w = clockAccum * 6.5 + fl.phase
        fl.obj.scale.set(
          fl.baseScale.x * (1 + 0.08 * Math.sin(w)),
          fl.baseScale.y * (1 + 0.16 * Math.sin(w * 1.4)),
          fl.baseScale.z * (1 + 0.08 * Math.cos(w)),
        )
      }
      if (sleepingCat) {
        sleepingCat.scale.y = 1 + 0.04 * Math.sin(clockAccum * 2.1)
      }
    }

    if (deckAnim) deckAnim.t += motionDt
    const deckU = deckAnim ? Math.min(1, deckAnim.t / deckAnim.dur) : 0
    const shuffling = deckAnim?.type === 'shuffle'
    if (shuffling && !deckAnim.started) {
      deckAnim.started = true
      document.body.classList.add('shuffling')
    }
    if (shuffling && deckU >= .31 && !deckAnim.riffled) {
      deckAnim.riffled = true
      if (deckU < .76) window.emberCue?.('shuffle')
    }
    if (shuffling && deckU >= .91 && !deckAnim.landed) {
      deckAnim.landed = true
      if (deckU < 1 || motionDt < .2) window.cardSound?.('land', -.14)
    }
    // Hover top card lift on Deck3D + Bomb reinsertion deck parting
    const hoverTarget = deckHovered ? 0.005 : 0
    const hoverMoving = Math.abs(hoverTarget - hoverLift) > 0.0001
    if (hoverMoving) {
      hoverLift += (hoverTarget - hoverLift) * Math.min(1, dt * 12)
      if (Math.abs(hoverTarget - hoverLift) <= 0.0001) hoverLift = hoverTarget
      deckDirty = true
    }
    if (deckDirty || deckAnim) {
      for (let i = 0; i < deckCards.length; i++) {
        const c = deckCards[i]
        let baseY = i * 0.00115
        let offX = (((i * 7) % 5) - 2) * 0.0005
        let offZ = (((i * 11) % 5) - 2) * 0.0005
        let rotY = (((i * 13) % 7) - 3) * 0.012
        if (bombPreview.active) {
          // slot 0 = top, slot deckCards.length = bottom
          const splitIdx = deckCards.length - bombPreview.slot
          if (i >= splitIdx) {
            baseY += 0.024
            offZ += 0.016
          }
        }
        if (i === deckCards.length - 1) baseY += hoverLift
        if (deckAnim && !shuffling) {
          const u = deckU
          const env = Math.sin(Math.PI * u)
          if (
            deckAnim.type === 'swap' &&
            (i === 0 || i === deckCards.length - 1)
          ) {
            const dir = i === 0 ? -1 : 1
            offX += dir * 0.085 * env
            baseY += 0.04 * env
          } else if (deckAnim.type === 'back' && i === deckCards.length - 1) {
            offX -= 0.075 * env
            baseY = (1 - u) * baseY + 0.03 * env
          }
        }
        c.position.set(offX, baseY, offZ)
        c.rotation.set(0, rotY, Math.PI)
        if (shuffling) cinema.riffle(c, i, deckCards.length, deckU, reducedMotion.matches)
      }
      syncDeckBatch()
      deckDirty = false
      shadowsDirty = true
    }
    if (deckAnim) {
      if (deckAnim.type === 'flip') {
        const u = Math.min(1, deckAnim.t / deckAnim.dur)
        deckGroup.position.y = DECK_POS.y + 0.085 * Math.sin(Math.PI * u)
        deckGroup.rotation.z = Math.PI * 2 * easeOutCubic(u)
      }
      if (deckAnim.t >= deckAnim.dur) {
        deckGroup.position.copy(DECK_POS)
        deckGroup.rotation.set(0, 0, 0)
        deckAnim = null
        deckDirty = true
        document.body.classList.remove('shuffling')
      }
    }

    if (bombPreview.active && quality === 'high') {
      bombPreview.cards.forEach((card, j) => {
        if (card.visible)
          card.position.y =
            DECK_POS.y +
            deckCards.length * 0.00115 +
            0.085 +
            0.008 * Math.sin(clockAccum * 4.5 + j * 0.65)
      })
    }

    // Smoothly interpolate Physical 3D Peek / Sort Trio cards
    if (peekState.active && peekMoving) {
      const k = 1 - Math.exp(-10 * dt)
      let still = false
      for (const item of peekState.cards) {
        item.mesh.position.lerp(item.targetPos, k)
        item.mesh.quaternion.slerp(item.targetQuat, k)
        if (
          item.mesh.position.distanceTo(item.targetPos) > 0.0006 ||
          item.mesh.quaternion.angleTo(item.targetQuat) > 0.004
        )
          still = true
        else {
          item.mesh.position.copy(item.targetPos)
          item.mesh.quaternion.copy(item.targetQuat)
        }
      }
      peekMoving = still
      hudDirty = true
    }

    const hadFlights = flights.length > 0
    stepFlights(motionDt)
    if (!isMoving() && activeView) window.finishCardMotion?.()
    if (inlay?.visible) {
      const pulse = directionPulse
        ? Math.sin((Math.PI * directionPulse.age) / 1.25)
        : 0
      if (!reducedMotion.matches && (quality === 'high' || directionPulse))
        inlay.rotation.y += dt * inlay.scale.x * (0.19 + 1.18 * pulse)
      inlay.children[0].material.emissiveIntensity = 0.46 + 1.35 * pulse
    }
    if (directionPulse && (directionPulse.age += dt) > 1.25)
      directionPulse = null
    if (
      quality === 'high' &&
      (shadowsDirty ||
        !!blast ||
        !!victory ||
        hadFlights ||
        !!deckAnim ||
        peekMoving ||
        (bombPreview.active && quality === 'high'))
    ) {
      renderer.shadowMap.needsUpdate = true
      shadowsDirty = false
    }
    renderer.render(scene, camera)
    if (activeView && window.alignTableHUD) {
      const e = camera.matrixWorld.elements
      const hudKey = `${innerWidth}x${innerHeight}|${currentSeats}|${deckCards.length}|${peekMoving ? 1 : 0}|${e[0].toFixed(3)},${e[4].toFixed(3)},${e[8].toFixed(3)},${e[12].toFixed(3)},${e[13].toFixed(3)},${e[14].toFixed(3)}`
      if (hudDirty || hudKey !== lastHudKey) {
        lastHudKey = hudKey
        hudDirty = false
        window.alignTableHUD()
      }
    }
  }

  return {
    init,
    anchors,
    playerAt,
    selectPeek,
    setQuality,
    setSeats,
    syncState,
    onAction,
    clearTablePiles,
    applySortOrder,
    previewBombSlot,
    ready: () => readyFlag,
    fallback: () => fallback,
    shuffleMs,
    isMoving,
    debugState: () => ({
      ready: readyFlag,
      quality,
      frameLimit: lastRate,
      shadows: !!renderer?.shadowMap.enabled,
      flying: flights.map((f) => ({
        face: f.key || null,
        visible: f.mesh.visible,
        progress: f.age / f.duration,
      })),
      playingClips: [
        ...new Set(
          Object.values(chars).flatMap((c) =>
            Object.keys(c.actions).filter((k) => c.actions[k].isRunning()),
          ),
        ),
      ],
      blast: blast && { slot: blast.slot, age: blast.age },
      victory: victory && { slot: victory.slot, age: victory.age, reduced: victory.reduced },
      deckMotion: deckAnim && { ...deckAnim },
      soot: Object.keys(chars).filter((k) => chars[k].ash?.visible),
      clips: glbClips.map((c) => c.name),
      deckCount: deckCards.length,
      visibleStock: deckBatch?.count ?? 0,
      previewBombs: bombPreview.cards.filter((c) => c.visible).length,
      discardCount: discardCards.length,
      peekCards: peekState.active ? peekState.cards.length : 0,
      peekRemote: !!peekState.remoteSlot,
      direction: inlay?.visible ? inlay.scale.x : null,
      styles: Object.fromEntries(
        Object.entries(chars).map(([k, ch]) => [k, ch.style]),
      ),
      seatsVisible: Object.fromEntries(
        Object.entries(chars).map(([k, v]) => [k, v.root.visible]),
      ),
    }),
  }
})()

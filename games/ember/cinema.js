// Props in the Blender character's local coordinates. One set is reparented
// between shots, so four seats never allocate four copies of the same rig.
function createEmberCinema(T, scene) {
  const pi = Math.PI
  function smooth(t, a, b) {
    const x = Math.max(0, Math.min(1, (t-a)/(b-a)))
    return x*x*(3-2*x)
  }
  function arc(t, a, b) {
    return Math.sin(pi * Math.max(0, Math.min(1, (t-a)/(b-a))))
  }

  // Peel two packets away from the deck, lift their inside edges and
  // release alternating backs bottom-first, then bridge and square the pile.
  function riffle(c, i, n, u, reduced) {
    const side = i%2 ? 1 : -1
    const layer = i / Math.max(1,n-1)
    const lift = smooth(u,.025,.24)
    const drop = .31 + .33 * layer
    const feed = smooth(u,drop,drop+.18)
    const split = lift * (1-feed)
    const arch = arc(u,drop,drop+.18)
    const bridge = arc(u,.74,.93)
    const align = arc(u,.91,1)
    if (reduced) {
      c.position.x += .018*side*split
      return
    }
    c.position.x += side * (split*(.077+.048*layer) + .006*align)
    c.position.z += split * (.061*(layer-.48) - .017*side) + .005*bridge
    c.position.y += split*(.075 + .048*layer) + .075*arch +
      .027*bridge*(.55+layer) + .003*align
    c.rotation.y += side * ((.37*layer-.21)*split + .11*arch)
    c.rotation.z += side * (-.56*split + .18*arch)
    c.rotation.x = .15*split + .09*bridge
  }

  const expression = new T.Group()
  const make = (parent, geometry, material) => {
    const obj = new T.Mesh(geometry, material)
    parent.add(obj)
    return obj
  }
  const enamel = (color, shine=.5) => new T.MeshStandardMaterial({color,roughness:shine})
  const berry = enamel(0xef4265,.29)
  const gold = new T.MeshStandardMaterial({
    color:0xffc34a, metalness:.47, roughness:.28, emissive:0x6d3306,
  })
  const ball = new T.SphereGeometry(1,20,14)
  function bead(parent, mat, x,y,z, rx,ry,rz) {
    const m = make(parent,ball,mat)
    m.position.set(x,y,z)
    m.scale.set(rx,ry,rz)
    return m
  }

  // Curved ribbons follow the cheeks in three dimensions, rather than
  // drawing a decal that slides when the head turns.
  function lip(teeth) {
    const positions = [], faces = []
    for (let j=0;j<=24;j++) {
      const u = (j/12-1) * (teeth ? .91 : 1)
      const curve = 1-u*u
      const top = .011 - .006*curve
      const bottom = top - (teeth ? .0065 : .026)*curve
      const z = -.089 - .012*curve - (teeth ? .0016 : 0)
      positions.push(.035*u,top,z, .035*u,bottom,z+.001)
      const i = j*2
      if (j) faces.push(i-2,i,i+1, i-2,i+1,i-1)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const mat = enamel(teeth ? 0xfff7d9 : 0x3d0d20)
    mat.side = T.DoubleSide
    return make(expression,geo,mat)
  }
  const grin = lip(false), teeth = lip(true)
  const tongue = new T.Group()
  expression.add(tongue)
  tongue.position.set(0,-.009,-.098)
  bead(tongue,berry,0,0,-.022,.017,.008,.033)
  bead(tongue,enamel(0xb3214d),0,.0075,-.021,.00085,.00084,.017)
  bead(tongue,enamel(0xff8996),.007,.0065,-.035,.004,.0009,.005)
  const gasp = bead(expression,enamel(0x37121a),0,-.003,-.097,.010,.013,.004)
  const crown = new T.Group()
  const points = [], triangles = []
  for (let j=0;j<16;j++) {
    const a = j*pi/8
    const r = j%2 ? .072 : .082
    points.push(.062*Math.sin(a),0,-.062*Math.cos(a),
      r*Math.sin(a),j%2 ? .032 : .067,-r*Math.cos(a))
    const i=j*2, k=(i+2)%32
    triangles.push(i,i+1,k, k,i+1,k+1)
    if (!(j%2)) bead(crown,gold,r*Math.sin(a),.067,-r*Math.cos(a),.006,.006,.006)
  }
  const band = new T.BufferGeometry()
  band.setAttribute('position',new T.Float32BufferAttribute(points,3))
  band.setIndex(triangles)
  band.computeVertexNormals()
  gold.side = T.DoubleSide
  make(crown,band,gold)
  const rim = make(crown,new T.TorusGeometry(.063,.006,8,36),gold)
  rim.rotation.x = pi/2
  const ruby = make(crown,new T.OctahedronGeometry(.013),berry)
  ruby.position.set(0,.022,-.071)
  ruby.scale.y = 1.32

  // The three dazed stars follow the head as it rocks back into its seat.
  const orbit = new T.Group()
  const shock = new T.Mesh(new T.RingGeometry(.96,1,64),
    new T.MeshBasicMaterial({color:0xffda7d, side:T.DoubleSide,
      transparent:true, depthWrite:false, toneMapped:false}))
  shock.position.set(-.053,1.022,-.296)
  shock.rotation.set(.3,.09,.05)
  const star = new T.Shape()
  for (let j=0;j<10;j++) {
    const r = j%2 ? .011 : .023
    star[j ? 'lineTo' : 'moveTo'](Math.sin(j*pi/5)*r,Math.cos(j*pi/5)*r)
  }
  const starGeo = new T.ExtrudeGeometry(star,{depth:.004,bevelSize:.001,bevelThickness:.001,bevelSegments:1})
  for (let j=0;j<3;j++) make(orbit,starGeo,gold)

  // A single instanced draw for all tumbling paper and glowing fragments.
  const pieces = new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({side:T.DoubleSide, toneMapped:false}), 60)
  pieces.frustumCulled = false
  pieces.visible = false
  scene.add(pieces)
  const transform = new T.Object3D()
  const ink = new T.Color()
  function spray(t, win, low, reduced) {
    pieces.visible = !reduced && t > 0 && t < (win ? 2.1 : .86)
    if (!pieces.visible) return
    const colors = win ? [0xffbf41,0x26e1bc,0xff6856,0xffee9b,0xe080f2] :
      [0xff6024,0xffdf77,0xff8a25,0x342840]
    let n = 0
    for (let j=0;j<(low ? 16 : 60);j++) {
      const age = t - (win ? (j%3)*.38 : .011*(j%7))
      if (age<=0) continue
      const f = (j*.618034)%1, side=j%2 ? 1 : -1
      const vx = Math.cos(j*2.4)
      const y = win ? .93 + (.92 + f*.88)*age - 1.43*age*age :
        1.02 + (.46+Math.sin(j*2.4)*1.57)*age - 2.9*age*age
      if (y<.77) continue
      const x = win ? side*(.28+age*(.34*vx-.12)) : -.053+vx*(.85+f)*age
      const z = win ? -.05 - .35*f + .022*Math.sin(j+10*age) : -.237 - (.65*f-.15)*age
      transform.position.set(x,y,z)
      transform.rotation.set(j+age*11,age*7+j*.7,age*8+j)
      const s = win ? .012 : .014*Math.max(0,1-age/.86)
      transform.scale.set(s,s*(1.5+f),1)
      transform.updateMatrix()
      pieces.setMatrixAt(n,transform.matrix)
      pieces.setColorAt(n++,ink.setHex(colors[j%colors.length]))
    }
    pieces.count=n
    pieces.instanceMatrix.needsUpdate=true
    if (pieces.instanceColor) pieces.instanceColor.needsUpdate=true
  }

  let owner
  function reset() {
    if (owner?.mouth) owner.mouth.node.visible = true
    for (const item of [expression,orbit,crown,pieces,shock]) item.visible = false
    owner = null
  }
  function attach(ch, win) {
    reset()
    owner = ch
    ch.head.add(expression,orbit,crown)
    ch.root.add(pieces,shock)
    pieces.visible = false
    expression.position.set(0,.052,ch.style === 3 ? -.006 : 0)
    crown.visible = false
    grin.visible = teeth.visible = win
    gasp.visible = !win
    tongue.visible = false
  }
  function surprise(ch,t,low,reduced) {
    expression.visible = t<.42 || (t>1.03 && t<2.38)
    ch.mouth.node.visible = !expression.visible
    gasp.scale.y = .012*(.57+.73*arc(t,0,.4)+.52*arc(t,1,2.38))
    spray(t-.40,false,low,reduced)
    shock.visible = !reduced && t>.4 && t<.72
    if (shock.visible) {
      const progress = (t-.4)/.32
      const radius = .05+.50*(1-(1-progress)**2)
      shock.scale.set(radius, radius*.78, 1)
      shock.material.opacity = .92 * (1-progress)**2
    }
    orbit.visible = !reduced && t>1.04 && t<2.52
    if (orbit.visible) {
      const s = smooth(t,1.04,1.26)*(1-smooth(t,2.17,2.52))
      orbit.children.forEach((star,i)=>{
        const a = 2*pi*i/3 + t*5.7
        star.position.set(.137*Math.sin(a),.289+.026*Math.sin(a*2+t),.093*Math.cos(a))
        star.rotation.set(.13*Math.cos(a),.32*Math.sin(a),.4*Math.sin(a*2))
        star.scale.setScalar(s)
      })
    }
  }
  function tease(ch,t,low,reduced) {
    expression.visible = true
    ch.mouth.node.visible = false
    const wag = smooth(t,.56,.78)*(1-smooth(t,1.91,2.18))
    const laugh = .5+.5*Math.cos(19*(t-.86))
    tongue.visible = wag>.01
    tongue.scale.set(1,.86+.14*wag,Math.max(.001,wag*(.91+.09*laugh)))
    tongue.rotation.set(-.83+.15*Math.sin(t*18),.25*Math.sin(t*10),0)
    grin.scale.y = .54+.42*wag+.14*laugh*wag
    crown.visible = t>=1.95
    if (crown.visible) {
      const lift = reduced ? 0 : .26*(1-smooth(t,1.95,2.34))+.023*arc(t,2.34,2.56)
      crown.position.set(.013,(ch.style === 2 ? .237 : .222) + lift,-.011)
      crown.rotation.set(.11,.08,-.21+lift*.66)
    }
    spray(t-.5,true,low,reduced)
  }
  return {smooth, riffle, attach, reset, surprise, tease}
}

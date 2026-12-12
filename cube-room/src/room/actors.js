export function makeWorkshop(THREE) {
  const geometry = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(1, 12, 9),
    pipe: new THREE.CylinderGeometry(1, 1, 1, 12),
    peg: new THREE.CylinderGeometry(1, 1, 1, 6),
    panel: new THREE.PlaneGeometry(1, 1),
  }
  const palette = new Map()
  function material(color, glow = false, metal = false) {
    const key = [color, glow, metal].join('/')
    if (!palette.has(key)) {
      palette.set(
        key,
        new THREE.MeshStandardMaterial({
          color,
          roughness: metal ? 0.49 : 0.8,
          metalness: metal ? 0.37 : 0,
          emissive: glow ? color : 0,
          emissiveIntensity: glow ? 1.25 : 0,
          flatShading: true,
        })
      )
    }
    return palette.get(key)
  }
  function piece(parent, type, xyz, scale, color, glow = false, metal = false) {
    const mesh = new THREE.Mesh(geometry[type], material(color, glow, metal))
    mesh.position.set(...xyz)
    mesh.scale.set(...scale)
    parent.add(mesh)
    return mesh
  }
  function group(parent, xyz = [0, 0, 0]) {
    const object = new THREE.Group()
    object.position.set(...xyz)
    parent.add(object)
    return object
  }
  return {
    piece,
    group,
    material,
    geometry,
    dispose() {
      for (const item of Object.values(geometry)) item.dispose()
      for (const item of palette.values()) item.dispose()
    },
  }
}

export function buildRabbit(w, parent) {
  const g = w.group(parent)
  const blue = 0x168aff
  const ice = 0x71dfff
  const ell = (p, s, c = blue, glow = false) => w.piece(g, 'sphere', p, s, c, glow)
  ell([0, 0.33, -0.04], [0.285, 0.32, 0.33])
  ell([0, 0.66, 0.13], [0.25, 0.23, 0.22])
  ell([0, 0.55, 0.3], [0.145, 0.105, 0.1], 0x65c5fc)
  ell([0, 0.58, 0.395], [0.044, 0.032, 0.025], 0x112f53)
  for (const side of [-1, 1]) {
    const ear = ell([side * 0.13, 1.0, 0.04], [0.082, 0.34, 0.065])
    ear.rotation.z = -side * 0.21
    const inner = ell([side * 0.14, 1.02, 0.095], [0.041, 0.245, 0.021], ice, true)
    inner.rotation.z = ear.rotation.z
    ell([side * 0.146, 0.7, 0.296], [0.039, 0.046, 0.023], 0x071222)
    ell([side * 0.152, 0.714, 0.317], [0.012, 0.012, 0.009], 0xe3fcff, true)
    ell([side * 0.205, 0.2, -0.13], [0.14, 0.2, 0.2])
    ell([side * 0.175, 0.079, 0.165], [0.112, 0.078, 0.22], 0x53b3fc)
  }
  ell([0, 0.32, -0.355], [0.116, 0.115, 0.11], ice, true)
  return g
}

export function buildTortoise(w, parent) {
  const g = w.group(parent)
  w.piece(g, 'sphere', [0, 0.25, 0], [0.48, 0.295, 0.57], 0x597762)
  w.piece(g, 'sphere', [0, 0.3, -0.03], [0.43, 0.27, 0.49], 0x365248)
  for (const [x, z] of [
    [0, 0],
    [-0.21, 0.12],
    [0.21, 0.12],
    [-0.18, -0.22],
    [0.18, -0.22],
  ]) {
    const tile = w.piece(
      g,
      'peg',
      [x, Math.abs(x) ? 0.47 : 0.54, z],
      [0.124, 0.034, 0.146],
      0x728b65
    )
    tile.rotation.y = 0.2
  }
  w.piece(g, 'sphere', [0, 0.2, 0.54], [0.16, 0.14, 0.22], 0x849d73)
  for (const side of [-1, 1]) {
    w.piece(g, 'sphere', [side * 0.11, 0.25, 0.64], [0.027, 0.031, 0.035], 0x0c151a)
    for (const z of [-0.28, 0.27])
      w.piece(g, 'sphere', [side * 0.38, 0.095, z], [0.14, 0.09, 0.15], 0x748773)
  }
  return g
}

export function buildHuman(w, parent) {
  const g = w.group(parent)
  for (const side of [-1, 1]) {
    w.piece(g, 'box', [side * 0.109, 0.18, -0.01], [0.15, 0.34, 0.17], 0x273440)
    w.piece(g, 'box', [side * 0.11, 0.056, 0.045], [0.165, 0.1, 0.23], 0x131d26)
    const arm = w.piece(g, 'box', [side * 0.253, 0.56, 0.01], [0.12, 0.3, 0.15], 0xc5a26d)
    arm.rotation.z = side * 0.1
    w.piece(g, 'sphere', [side * 0.27, 0.39, 0.025], [0.065, 0.075, 0.065], 0xbc987a)
  }
  w.piece(g, 'box', [0, 0.56, 0], [0.39, 0.41, 0.21], 0xa68a61)
  w.piece(g, 'box', [0, 0.6, -0.15], [0.27, 0.29, 0.12], 0x42535b)
  w.piece(g, 'sphere', [0, 0.9, 0], [0.166, 0.18, 0.15], 0xb99f85)
  w.piece(g, 'sphere', [0, 1.005, -0.022], [0.17, 0.104, 0.15], 0x293538)
  return g
}

export function buildParcel(w, parent) {
  const g = w.group(parent)
  w.piece(g, 'peg', [0, 0.32, 0], [0.36, 0.62, 0.36], 0x294456, false, true)
  w.piece(g, 'peg', [0, 0.44, 0], [0.37, 0.07, 0.37], 0x55d9ff, true)
  w.piece(g, 'peg', [0, 0.63, 0], [0.28, 0.06, 0.28], 0x87919b, false, true)
  return g
}

export function buildDesk(w, parent) {
  const g = w.group(parent)
  const b = (pos, size, c, glow = false) => w.piece(g, 'box', pos, size, c, glow)
  b([0, 1.0, 0], [2.13, 0.14, 0.96], 0x806046)
  b([0, 0.91, 0], [2.05, 0.075, 0.9], 0x302d2c)
  for (const x of [-0.9, 0.9])
    for (const z of [-0.33, 0.33]) b([x, 0.45, z], [0.09, 0.9, 0.09], 0x484a46)
  b([-0.62, 0.65, 0.05], [0.58, 0.48, 0.71], 0x53605c)
  for (const y of [0.52, 0.74]) {
    b([-0.62, y, 0.415], [0.52, 0.195, 0.024], 0x697168)
    b([-0.62, y + 0.035, 0.445], [0.13, 0.032, 0.032], 0x282f2b)
  }
  b([-0.15, 1.15, -0.15], [0.38, 0.105, 0.23], 0x344343)
  b([-0.15, 1.34, -0.18], [0.095, 0.33, 0.07], 0x394543)
  b([-0.15, 1.56, -0.2], [0.82, 0.49, 0.13], 0x303d3e)
  b([-0.15, 1.56, -0.126], [0.7, 0.371, 0.025], 0x598c84, true)
  for (let i = 0; i < 4; i++)
    b([-0.33, 1.63 - i * 0.048, -0.109], [0.23 + i * 0.025, 0.012, 0.008], 0x9cd7ad, true)
  b([-0.08, 1.084, 0.2], [0.67, 0.026, 0.22], 0x354946)
  // Bent brass task lamp and its warm enamel shade.
  w.piece(g, 'pipe', [-0.79, 1.094, -0.03], [0.14, 0.046, 0.14], 0x424b47, false, true)
  const lower = w.piece(
    g,
    'pipe',
    [-0.83, 1.28, -0.03],
    [0.027, 0.42, 0.027],
    0x9d9271,
    false,
    true
  )
  lower.rotation.z = 0.23
  const upper = w.piece(
    g,
    'pipe',
    [-0.77, 1.56, -0.03],
    [0.024, 0.34, 0.024],
    0x9d9271,
    false,
    true
  )
  upper.rotation.z = -0.7
  const shade = w.piece(g, 'sphere', [-0.65, 1.66, -0.02], [0.18, 0.107, 0.13], 0x697a6d)
  shade.rotation.z = 0.18
  w.piece(g, 'sphere', [-0.65, 1.61, 0.009], [0.153, 0.037, 0.112], 0xffd896, true)
  const books = [0x7c5141, 0x465b63, 0xaa9c75]
  books.forEach((c, i) => {
    const book = b([0.68, 1.1 + i * 0.062, 0.03], [0.34, 0.06, 0.38], c)
    book.rotation.y = 0.1 * i
  })
  return g
}

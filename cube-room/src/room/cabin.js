import { makeWorkshop, buildDesk, buildRabbit, buildTortoise } from './actors.js'
import { buildSpeedGate, buttonApproach } from './speed-gate.js'
import { buildFloodRoom, floodHatch } from './flood-room.js'

import { createRedJet } from './red-jet.js'
import { dock, approach } from '../player/jet-flight.js'

const anchors = {
  jet: approach,
  desk: [-1.8, 0, -0.45],
  rabbit: [0.6, 0, -0.75],
  tortoise: [-1.25, 0, 1.45],
  panel: [2.65, 0, -2.65],
  'gravity-digit': [-1.9, 0, -0.45],
  prop: [0.6, 0, 0.15],
  scan: [0, 0, -0.8],
}
// Companion placement drives both the rendered flock and its interaction volumes.
const companions = {
  rabbit: [
    [-3.8, -0.19, 0.5],
    [3.7, -2.2, -0.9],
    [1.6, -2.65, 0.35],
  ],
  tortoise: [
    [-2.8, -1.45, -0.6],
    [3.7, -1.5, 0.1],
    [2.65, 2.35, -0.8],
  ],
}
export const bounds = { x: 4.43, z: 3.35 }

export function createCabinState() {
  let id = 'staff-only',
    deskMoved = false,
    flipped = false,
    printed = false,
    gravityEaten = false
  function enter(next) {
    id = next
    deskMoved = next === 'ending' || next === 'home'
    flipped = false
    printed = false
    gravityEaten = false
  }
  function getTarget(target) {
    const point = anchors[target]
    if (!point) return null
    if (target === 'desk' && (id !== 'staff-only' || deskMoved)) return null
    if (
      target === 'rabbit' &&
      ((id !== 'staff-only' && id !== 'ending' && id !== 'home') || !deskMoved)
    )
      return null
    if (target === 'tortoise' && id !== 'speed-limit') return null
    if (target === 'gravity-digit' && (id !== 'flood' || gravityEaten)) return null
    if (target === 'prop' && (id !== 'overweight' || !printed)) return null
    if ((target === 'scan' || target === 'jet') && id !== 'where-am-i') return null
    if (target === 'panel' && id === 'flood')
      return flipped ? { id: target, x: -floodHatch.x, y: 0, z: floodHatch.z } : null
    if (target === 'rabbit' && (id === 'ending' || id === 'home'))
      return { id: target, x: -3.12, y: 1.08, z: -1.4 }
    if (target === 'panel' && id === 'speed-limit') return { id: target, ...buttonApproach }
    return {
      id: target,
      x: target === 'panel' && flipped ? -point[0] : point[0],
      y: point[1],
      z: point[2],
    }
  }
  function getTargets(target) {
    const primary = getTarget(target)
    if (!primary) return []
    const others = companions[target] || []
    return [primary, ...others.map(([x, z]) => ({ id: target, x, y: 0, z }))]
  }
  return {
    enter,
    getTarget,
    getTargets,
    get id() {
      return id
    },
    get deskMoved() {
      return deskMoved
    },
    get flipped() {
      return flipped
    },
    setDeskMoved() {
      deskMoved = true
    },
    eatGravity() {
      gravityEaten = true
    },
    completeFlip() {
      flipped = true
    },
    setPrinted() {
      printed = true
    },
  }
}

function batchMeshes(THREE, group) {
  group.updateWorldMatrix(true, true)
  const inverse = group.matrixWorld.clone().invert()
  const batches = new Map()
  group.traverse((mesh) => {
    if (!mesh.isMesh) return
    const key = mesh.geometry.uuid + mesh.material.uuid
    if (!batches.has(key))
      batches.set(key, { geometry: mesh.geometry, material: mesh.material, matrices: [] })
    batches.get(key).matrices.push(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld))
  })
  group.clear()
  for (const { geometry, material, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length)
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
}

function createSigns(THREE, w, ownedTextures) {
  return (parent, xyz, size, text, { bg = '#111d20', fg = '#c1d1c8', align = 'center' } = {}) => {
    const board = w.piece(parent, 'box', xyz, [size[0], size[1], 0.045], 0x192427)
    if (typeof document === 'undefined') return board
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = Math.min(320, Math.max(60, Math.round((canvas.width * size[1]) / size[0])))
    const ctx = canvas.getContext('2d')
    if (!ctx) return board
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = fg
    ctx.textBaseline = 'middle'
    ctx.textAlign = align
    const lines = text.split('\n')
    const lineHeight = (canvas.height * 0.79) / lines.length
    ctx.font = '600 ' + Math.round(lineHeight * 0.86) + 'px monospace'
    lines.forEach((line, i) =>
      ctx.fillText(
        line,
        align === 'left' ? 12 : 320,
        canvas.height / 2 + (i - (lines.length - 1) / 2) * lineHeight,
        604
      )
    )
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false })
    const face = new THREE.Mesh(w.geometry.panel, mat)
    face.scale.set(size[0] * 0.98, size[1] * 0.94, 1)
    face.position.set(xyz[0], xyz[1], xyz[2] + 0.029)
    parent.add(face)
    ownedTextures.push(map, mat)
    return face
  }
}

export function createCabin({ THREE, scene }) {
  const w = makeWorkshop(THREE)
  const local = createCabinState()
  const owned = []
  const root = w.group(scene),
    rotating = w.group(root, [0, 2.2, 0])
  const room = w.group(rotating, [0, -2.2, 0]),
    fixed = w.group(room)
  const floorPlate = w.group(room)
  const props = w.group(room)
  const signs = w.group(room)
  const sign = createSigns(THREE, w, owned)
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const box = (parent, xyz, size, color, glow = false, metal = false) =>
    w.piece(parent, 'box', xyz, size, color, glow, metal)
  const f = (xyz, size, color, metal = false) => box(fixed, xyz, size, color, false, metal)

  scene.background = new THREE.Color(0x121d23)
  const sky = new THREE.HemisphereLight(0xc3e6ef, 0x526260, 2.05)
  root.add(sky)
  const key = new THREE.DirectionalLight(0xffe1b3, 2.95)
  key.position.set(-5, 9, 6)
  root.add(key)
  const edge = new THREE.DirectionalLight(0x78c4d4, 1.15)
  edge.position.set(5, 4, -2)
  root.add(edge)

  // Floor and layered elevator sill.
  const slab = (xyz, size, color, metal = false) => box(floorPlate, xyz, size, color, false, metal)
  slab([0, -0.3, 0], [10.65, 0.49, 8.65], 0x23353b, true)
  slab([0, -0.56, 0], [10.33, 0.14, 8.37], 0x121d23)
  const gritSize = 64
  const metalTexels = new Uint8Array(gritSize * gritSize * 4)
  let noiseSeed = 137
  for (let row = 0; row < gritSize; row++) {
    noiseSeed = (noiseSeed * 16807) % 2147483647
    const brush = noiseSeed % 13
    for (let col = 0; col < gritSize; col++) {
      noiseSeed = (noiseSeed * 16807) % 2147483647
      const shade = 231 + brush + (noiseSeed % 12)
      const offset = (row * gritSize + col) * 4
      metalTexels.set([shade, shade, shade, 255], offset)
    }
  }
  const brushed = new THREE.DataTexture(metalTexels, gritSize, gritSize)
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping
  brushed.magFilter = THREE.LinearFilter
  brushed.needsUpdate = true
  owned.push(brushed)
  const floorColors = [0x58666a, 0x657071, 0x526063, 0x606b69, 0x657174]
  for (const tone of floorColors) w.material(tone, false, true).map = brushed
  for (const tone of [0x66746f, 0x6b7772, 0x5b6b68, 0x788782, 0x6e7e7b])
    w.material(tone, false, true).map = brushed
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 8; z++) {
      slab(
        [x - 4.5, -0.04, z - 3.5],
        [0.987, 0.075, 0.987],
        floorColors[(x * 13 + z * 7 + x * z) % floorColors.length],
        true
      )
      // Recessed service-fastener heads have the same scale on every tile.
      if ((x + z) % 2 === 0) slab([x - 4.9, 0.002, z - 3.91], [0.048, 0.012, 0.048], 0x33484a)
    }
  for (const x of [-4.55, 4.55]) slab([x, 0.016, 0.03], [0.065, 0.016, 7.63], 0xcbad70)
  slab([0, 0.017, 3.62], [9.13, 0.016, 0.055], 0xcbad70)
  slab([0, -0.16, 4.27], [10.44, 0.055, 0.03], 0x839399, true)
  for (let i = 0; i < 20; i++)
    slab([-4.83 + i * 0.506, -0.26, 4.3], [0.16, 0.09, 0.03], i % 2 ? 0x3d4c50 : 0x879292)

  // Twin maintenance strips flank the desk and make the empty foreground legible.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 22; j++) {
      const x = side * 4.06,
        z = -3.48 + j * 0.325
      slab([x, 0.017, z], [0.32, 0.013, 0.05], 0x344344)
      slab([x, 0.018, z + 0.045], [0.27, 0.014, 0.012], 0x82918c)
    }
    for (let j = 0; j < 8; j++) {
      const stripe = slab([side * (3.38 + j * 0.14), 0.027, 3.32], [0.061, 0.014, 0.27], 0xc6a765)
      stripe.rotation.y = -side * 0.46
    }
  }
  // Direction marks on the walking lane point toward the bank of doors.
  for (const x of [-2.82, 2.82])
    for (const side of [-1, 1]) {
      const chevron = slab([x + side * 0.1, 0.027, 2.53], [0.045, 0.011, 0.31], 0xa6aaa0)
      chevron.rotation.y = -side * 0.68
    }
  batchMeshes(THREE, floorPlate)

  // Full-height interior bulkheads surround the shoulder camera.
  f([0, 2.12, -4.14], [10.47, 4.25, 0.24], 0x27383a)
  f([0, 4.35, -4.1], [10.6, 0.25, 0.42], 0x23363a, true)
  for (let i = 0; i < 12; i++) {
    const x = -4.8 + i * 0.87
    f([x, 2.2, -3.96], [0.84, 3.91, 0.12], [0x66746f, 0x6b7772, 0x5b6b68][i % 3], true)
    f([x, 0.8, -3.87], [0.77, 1.23, 0.08], 0x465a57, true)
    f([x, 3.93, -3.86], [0.59, 0.035, 0.04], 0x89968b, true)
    for (const y of [1.58, 3.66]) f([x - 0.31, y, -3.875], [0.042, 0.046, 0.028], 0x354744)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z = -3.5 + i,
        h = 4.38
      f([s * 5.04, h / 2, z], [0.16, h, 0.995], 0x2c4143, true)
      f([s * 4.94, h / 2 + 0.04, z], [0.09, h - 0.13, 0.94], i % 2 ? 0x5d6e6b : 0x677670, true)
      f([s * 4.84, Math.min(h - 0.15, 1.05), z], [0.12, 0.091, 0.99], 0x96a29b, true)
      f([s * 4.98, h + 0.01, z], [0.32, 0.14, 1.01], 0x35494a, true)
    }
    for (const y of [0.18, 0.29]) f([s * 4.87, y, 0], [0.14, 0.06, 7.99], 0x344649)
  }
  // Front service wall can be inspected by turning around inside the cabin.
  f([0, 2.19, 4.19], [10.33, 4.38, 0.22], 0x273e43, true)
  for (let i = 0; i < 10; i++) {
    const x = i - 4.5
    f([x, 2.11, 4.04], [0.955, 4.06, 0.10], i % 2 ? 0x536662 : 0x60716b, true)
    f([x, 0.64, 3.96], [0.91, 1.14, 0.08], 0x405453, true)
  }
  for (const x of [-3.45, 0, 3.45]) {
    f([x, 2.74, 3.94], [1.56, 0.85, 0.10], 0x34474a, true)
    for (let i = 0; i < 6; i++) f([x, 2.42 + i * 0.124, 3.87], [1.32, 0.048, 0.09], 0x74847a, true)
  }
  for (const side of [-1, 1]) {
    f([side * 4.43, 3.97, 0], [0.19, 0.16, 7.91], 0x35494a, true)
    for (const z of [-1.67, 2.46]) {
      f([side * 4.78, 3.02, z], [0.21, 0.19, 1.62], 0x324346, true)
      box(fixed, [side * 4.66, 3.02, z], [0.05, 0.083, 1.43], 0xd6eadb, true)
    }
  }
  const normalRoof = w.group(room)
  box(normalRoof, [0, 4.52, 0], [10.23, 0.18, 8.33], 0x515f5d, false, true)
  for (const z of [-2.54, 0.88, 3.54]) box(normalRoof, [0, 4.37, z], [10.0, 0.16, 0.16], 0x35494a, false, true)
  batchMeshes(THREE, normalRoof)
  // Crown-mounted fluorescent pairs and cable conduits.
  for (const x of [-3.1, 2.95]) {
    f([x, 4.07, -3.82], [3.15, 0.24, 0.31], 0x1e2e30, true)
    for (const off of [-0.064, 0.064])
      box(fixed, [x, 4.07 + off, -3.64], [2.85, 0.053, 0.045], 0xd5f2d1, true)
  }
  for (const y of [3.32, 3.46]) f([-3.1, y, -3.75], [3.66, 0.048, 0.07], 0x45534c, true)
  for (const x of [-4.81, -4.66]) f([x, 1.76, -3.69], [0.084, 3.2, 0.082], 0x9c8971, true)

  const doorHousing = w.group(room)
  const doorPart = (xyz, size, color, metal = false) => box(doorHousing, xyz, size, color, false, metal)
  // Recessed double doors with a dark central seam, gaskets and bevelled jambs.
  doorPart([0, 1.85, -3.76], [3.8, 3.7, 0.31], 0x202e31, true)
  const leaves = []
  for (const s of [-1, 1]) {
    const leaf = w.group(room)
    const leafPart = (pos, size, color, metal = false) => box(leaf, pos, size, color, false, metal)
    leaves.push({ sign: s, mesh: leaf })
    doorPart([s * 1.78, 1.9, -3.53], [0.18, 3.79, 0.48], 0x91a09a, true)
    doorPart([s * 1.61, 1.76, -3.55], [0.092, 3.51, 0.28], 0x344746, true)
    leafPart([s * 0.784, 1.67, -3.55], [1.54, 3.27, 0.19], s < 0 ? 0x788782 : 0x6e7e7b, true)
    leafPart([s * 0.094, 1.71, -3.43], [0.073, 3.17, 0.04], 0x435550, true)
    leafPart([s * 0.86, 2.52, -3.42], [0.3, 0.67, 0.055], 0x304344, true)
    leafPart([s * 0.86, 2.52, -3.375], [0.208, 0.53, 0.033], 0x425d61, true)
    for (const y of [0.66, 0.72, 2.08])
      leafPart([s * 0.79, y, -3.415], [1.35, 0.014, 0.018], 0xadb3a3, true)
    batchMeshes(THREE, leaf)
    for (let i = 0; i < 5; i++)
      doorPart([s * 1.61, 0.38 + i * 0.6, -3.39], [0.041, 0.053, 0.018], 0xc7b88f)
  }
  doorPart([0, 3.6, -3.48], [3.62, 0.22, 0.47], 0x87948a, true)
  doorPart([0, 0.025, -3.3], [3.59, 0.048, 0.42], 0x9b9f91, true)
  for (let i = 0; i < 4; i++) doorPart([0, 0.053, -3.48 + i * 0.1], [3.38, 0.014, 0.033], 0x34403e, true)
  batchMeshes(THREE, doorHousing)
  // Back-wall instructions and the bank of 27 physical destination buttons.
  const officeSigns = w.group(signs)
  sign(officeSigns, [-3.25, 2.57, -3.76], [1.8, 0.43], 'SERVICE  /  01', { bg: '#d6cbb0', fg: '#252d2c' })
  sign(officeSigns, [-3.25, 2.17, -3.76], [1.8, 0.26], 'AUTHORIZED ACCESS', {
    bg: '#334747',
    fg: '#aebbb0',
  })
  const keypad = w.group(room)
  const keypadSigns = w.group(room)
  const panelPart = (xyz, size, color, metal) => box(keypad, xyz, size, color, false, metal)
  panelPart([2.66, 1.65, -3.67], [0.99, 1.76, 0.19], 0x28393d, true)
  panelPart([2.66, 1.65, -3.53], [0.83, 1.6, 0.092], 0x92a49f, true)
  for (let i = 0; i < 27; i++) {
    const x = 2.49 + (i % 3) * 0.171,
      y = 1.11 + Math.floor(i / 3) * 0.126
    panelPart([x, y, -3.455], [0.116, 0.074, 0.044], 0x293f43, true)
    box(
      keypad,
      [x, y + 0.005, -3.427],
      [0.066, 0.027, 0.015],
      i % 4 === 0 ? 0x7acddb : 0xa5bab1,
      i % 4 === 0
    )
  }
  sign(keypadSigns, [2.66, 2.24, -3.43], [0.62, 0.12], 'FLOOR  /  XYZ', { bg: '#263c40', fg: '#9bdce5' })
  batchMeshes(THREE, keypad)
  f([3.96, 1.86, -3.75], [0.57, 0.65, 0.16], 0x3b4a47, true)
  for (let i = 0; i < 7; i++) f([3.96, 1.64 + i * 0.073, -3.65], [0.43, 0.027, 0.027], 0x1d2d2b)
  for (const x of [-4.6, 4.57])
    for (let i = 0; i < 4; i++) f([x, 0.4 + i * 0.1, -3.73], [0.42, 0.04, 0.09], 0xb59e66)
  batchMeshes(THREE, fixed)
  // A book-lined partition conceals the first door until the desk releases it.
  const bookScreens = []
  for (const side of [-1, 1]) {
    const screen = w.group(room)
    screen.position.set(side * 0.83, 0, -3.22)
    box(screen, [0, 1.73, 0], [1.65, 3.47, 0.13], 0x584e42)
    for (const y of [0.13, 1.06, 1.97, 2.91, 3.44])
      box(screen, [0, y, 0.1], [1.63, 0.075, 0.3], 0x88785b)
    for (const x of [-0.77, 0.77]) box(screen, [x, 1.77, 0.08], [0.067, 3.35, 0.25], 0x776750)
    for (let shelfIndex = 0; shelfIndex < 3; shelfIndex++) {
      for (let i = 0; i < 6; i++) {
        const x = -0.62 + i * 0.215
        const base = 0.19 + shelfIndex * 0.925
        const h = 0.39 + ((i * 7 + shelfIndex * 3 + (side + 1) * 2) % 8) * 0.047
        const tone = [0x61706d, 0x545f63, 0x967c64, 0x7c6154, 0x66705b, 0x9c906f][
          (i + shelfIndex + (side + 1)) % 6
        ]
        box(screen, [x, base + h / 2, 0.176], [0.17, h, 0.21], tone)
        if (i % 3 !== 2) box(screen, [x, base + h * 0.74, 0.287], [0.119, 0.022, 0.012], 0xb1a48a)
      }
    }
    batchMeshes(THREE, screen)
    bookScreens.push({ side, screen })
  }

  const panelShutter = w.group(room, [2.66, 1.63, -3.36])
  box(panelShutter, [0, 0, 0], [1.12, 1.85, 0.085], 0x645844)
  box(panelShutter, [0, 0, 0.055], [0.94, 1.64, 0.052], 0x908774)
  for (const x of [-0.24, 0.19]) {
    const notice = box(
      panelShutter,
      [x, 0.36, 0.094],
      [0.33, 0.41, 0.012],
      x < 0 ? 0xc6bda4 : 0xa5ab96
    )
    notice.rotation.z = x * 0.31
    box(panelShutter, [x, 0.53, 0.111], [0.043, 0.041, 0.013], 0x5c6862)
  }
  for (let i = 0; i < 3; i++)
    box(panelShutter, [-0.1, -0.1 - i * 0.095, 0.09], [0.43, 0.026, 0.012], 0x6c7366)
  batchMeshes(THREE, panelShutter)

  // Four service hatches and the upper hatch surround the rear elevator door.
  const hatches = w.group(room)
  for (const side of [-1, 1]) {
    const plate = w.group(hatches, [side * 4.77, 0.8, -0.7])
    plate.rotation.y = (-side * Math.PI) / 2
    box(plate, [0, 0, 0], [1.25, 0.95, 0.07], 0x35484b, false, true)
    box(plate, [0, 0, 0.047], [1.08, 0.77, 0.035], 0x74847e, false, true)
    box(plate, [side * 0.36, -0.05, 0.081], [0.14, 0.19, 0.037], 0x323f40)
    for (const x of [-0.43, 0.43])
      for (const y of [-0.3, 0.3]) box(plate, [x, y, 0.075], [0.045, 0.045, 0.015], 0x43544f)
  }
  for (const [x, z] of [
    [0.15, 0.75],
    [0, 3.75],
  ]) {
    box(hatches, [x, 0.026, z], [1.55, 0.045, 0.63], 0x34464a, false, true)
    box(hatches, [x, 0.052, z], [1.43, 0.032, 0.53], 0x78827b, false, true)
    for (let i = 0; i < 7; i++)
      box(hatches, [x - 0.53 + 0.175 * i, 0.072, z], [0.075, 0.014, 0.33], 0x475657)
  }
  const roofLatch = w.group(hatches, [2.65, 4.14, -2.65])
  box(roofLatch, [0, 0, 0], [0.84, 0.075, 0.75], 0x45595b, false, true)
  box(roofLatch, [0, -0.054, 0], [0.65, 0.037, 0.56], 0x87958d, false, true)
  batchMeshes(THREE, hatches)
  const light = new THREE.PointLight(0x9fe4ff, 8.5, 7, 2)
  light.position.set(0.9, 1.6, -0.6)
  root.add(light)

  const taskLight = new THREE.PointLight(0xffce83, 14, 4.6, 2)
  root.add(taskLight)
  const desk = buildDesk(w, props)
  desk.position.set(-1.8, 0, -1.42)
  const shelf = w.group(props, [-3.97, 0, -3.07])
  for (const x of [-0.59, 0.59])
    for (const z of [-0.23, 0.23])
      box(shelf, [x, 1.13, z], [0.065, 2.25, 0.065], 0x526360, false, true)
  for (const y of [0.25, 1.02, 1.81]) box(shelf, [0, y, 0], [1.26, 0.085, 0.57], 0x6e6655)
  for (let i = 0; i < 7; i++)
    box(
      shelf,
      [-0.48 + i * 0.142, 1.27, -0.045],
      [0.112, 0.44 - (i % 3) * 0.046, 0.32],
      [0x526263, 0x857357, 0x8a6655, 0x8a9183][i % 4]
    )
  box(shelf, [0.02, 0.51, -0.01], [0.64, 0.43, 0.44], 0x89816a)
  box(shelf, [0.02, 0.54, 0.217], [0.27, 0.1, 0.015], 0xc0b79c)
  batchMeshes(THREE, shelf)
  // Reserve the legroom as well as the tabletop so the camera cannot orbit under it.
  const deskCameraBoxes = [new THREE.Box3(new THREE.Vector3(-1.065, 0, -0.48),
    new THREE.Vector3(1.065, 1.07, 0.48))]
  for (const part of desk.children) {
    if (!part.isMesh || part.position.y < 1.07) continue
    part.updateMatrix()
    part.geometry.computeBoundingBox()
    deskCameraBoxes.push(part.geometry.boundingBox.clone().applyMatrix4(part.matrix))
  }
  const cameraBlockers = [
    { object: desk, boxes: deskCameraBoxes },
    { object: shelf, boxes: [new THREE.Box3(new THREE.Vector3(-0.65, 0, -0.29),
      new THREE.Vector3(0.65, 2.27, 0.29))] },
  ]
  const cameraRay = new THREE.Ray()
  const cameraDelta = new THREE.Vector3()
  const localEye = new THREE.Vector3()
  const cameraHit = new THREE.Vector3()
  const localInverse = new THREE.Matrix4()
  const paddedBox = new THREE.Box3()
  function clipCamera(anchor, eye) {
    cameraDelta.subVectors(eye, anchor)
    const distance = cameraDelta.length()
    if (!desk.visible || distance < 0.001) return
    let allowed = distance
    for (const { object, boxes } of cameraBlockers) {
      object.updateWorldMatrix(true, false)
      localInverse.copy(object.matrixWorld).invert()
      cameraRay.origin.copy(anchor).applyMatrix4(localInverse)
      localEye.copy(eye).applyMatrix4(localInverse)
      cameraRay.direction.subVectors(localEye, cameraRay.origin).normalize()
      for (const box of boxes) {
        paddedBox.copy(box).expandByScalar(0.075)
        if (paddedBox.containsPoint(cameraRay.origin)) {
          // Starting against a surface still permits a view out into the room.
          if (!cameraRay.intersectBox(box, cameraHit)) continue
        } else if (!cameraRay.intersectBox(paddedBox, cameraHit)) continue
        allowed = Math.min(allowed, cameraRay.origin.distanceTo(cameraHit) - 0.055)
      }
    }
    if (allowed < distance) eye.copy(anchor).addScaledVector(cameraDelta, Math.max(0.32, allowed) / distance)
  }
  const rabbit = buildRabbit(w, props)
  rabbit.position.set(0.6, 0, -0.75)
  rabbit.rotation.y = -0.48
  const tortoise = buildTortoise(w, props)
  tortoise.position.set(-1.25, 0, 1.45)
  tortoise.rotation.y = 0.45
  const rabbitFriends = w.group(props)
  for (const [x, z, facing] of companions.rabbit) {
    const friend = buildRabbit(w, rabbitFriends)
    friend.position.set(x, 0, z)
    friend.scale.setScalar(0.62)
    friend.rotation.y = facing
  }
  batchMeshes(THREE, rabbitFriends)
  const tortoiseFriends = w.group(props)
  for (const [x, z, facing] of companions.tortoise) {
    const friend = buildTortoise(w, tortoiseFriends)
    friend.position.set(x, 0, z)
    friend.scale.setScalar(0.78)
    friend.rotation.y = facing
  }
  batchMeshes(THREE, tortoiseFriends)

  const jet = createRedJet(THREE)
  const mount = w.group(props,[dock.x,0,dock.z])
  for (const piece of Object.values(jet)) {
    mount.add(piece)
    batchMeshes(THREE,piece)
    piece.traverse(mesh => {
      if (mesh.isMesh) owned.push(mesh.geometry,mesh.material)
    })
  }
  jet.hull.position.y = dock.y
  jet.lights.visible = false
  const scan = w.group(props, [0, 0.045, -0.8])
  box(scan, [0, 0, 0], [1.37, 0.045, 1.37], 0x42605e, false, true)
  for (const side of [-1, 1]) {
    box(scan, [side * 0.66, 0.035, 0], [0.044, 0.018, 1.32], 0x71e0e3, true)
    box(scan, [0, 0.035, side * 0.66], [1.32, 0.018, 0.044], 0x71e0e3, true)
  }
  for (let i = 0; i < 5; i++)
    box(scan, [0, 0.026, -0.47 + i * 0.232], [1.13, 0.012, 0.012], 0x87938c)
  batchMeshes(THREE, scan)

  const { group: speedGate, button: jumpButton, signal, setSpeedLight, setHighButtonLit } =
    buildSpeedGate(THREE, w, props, sign, batchMeshes)

  const digit = w.group(props, [-1.9, 0.85, -0.45])
  sign(digit, [0, 0, 0], [1.14, 0.39], 'G = 9.81', { bg: '#103541', fg: '#8defff' })
  const weightBoard = w.group(props, [0.6, 1.08, 0.15])
  const scanLine = w.group(props, [0, 1.12, -0.8])
  sign(scanLine, [0, 0, 0], [0.81, 0.2], 'SCAN / XYZ', { bg: '#153d43', fg: '#97ece6' })
  const propSlot = w.group(props, [0.6, 0, 0.15])
  propSlot.name = 'printed-prop'

  const floodRoom = buildFloodRoom({
    THREE, w, root, room, scene, sign, batch: batchMeshes, owned, reduced,
  })

  // An inexpensive soft contact patch grounds furniture and actors on the floor.
  const shadowData = new Uint8Array(48 * 48 * 4)
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const d = Math.hypot((x - 23.5) / 24, (y - 23.5) / 24)
      shadowData.set(
        [10, 21, 23, Math.round(118 * Math.pow(Math.max(0, 1 - d * d), 1.8))],
        (y * 48 + x) * 4
      )
    }
  const shadowMap = new THREE.DataTexture(shadowData, 48, 48)
  shadowMap.magFilter = THREE.LinearFilter
  shadowMap.needsUpdate = true
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  owned.push(shadowMap, shadowMat)
  const shadeUnder = (actor, width, depth) => {
    const shade = new THREE.Mesh(w.geometry.panel, shadowMat)
    shade.rotation.x = -Math.PI / 2
    shade.position.y = 0.014
    shade.scale.set(width, depth, 1)
    actor.add(shade)
  }
  shadeUnder(desk, 3.25, 1.8)
  shadeUnder(shelf, 1.76, 0.88)
  shadeUnder(rabbit, 1.07, 0.77)
  shadeUnder(tortoise, 1.3, 1.53)

  const activeHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.375, 32),
    new THREE.MeshBasicMaterial({
      color: 0x81e9ff,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  )
  activeHalo.rotation.x = -Math.PI / 2
  root.add(activeHalo)
  owned.push(activeHalo.geometry, activeHalo.material)
  const markers = new Map()
  for (const id of Object.keys(anchors)) {
    const g = new THREE.RingGeometry(0.45, 0.474, 32)
    const mat = new THREE.MeshBasicMaterial({
      color: id === 'desk' ? 0xe7c57f : 0x76cad2,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const ring = new THREE.Mesh(g, mat)
    ring.rotation.x = -Math.PI / 2
    root.add(ring)
    markers.set(id, ring)
    owned.push(g, mat)
  }

  let signBoard = null,
    signAssets = [],
    elapsed = 0,
    flip = 0,
    flipStarted = false,
    deskOffset = 0
  function addBoard(coord) {
    if (signBoard) {
      signs.remove(signBoard)
      for (const r of signAssets) r.dispose()
    }
    signAssets = []
    signBoard = w.group(signs, [0, 3.85, -3.51])
    const format = Array.isArray(coord)
      ? coord.join(' · ')
      : coord && typeof coord === 'object'
        ? [coord.x, coord.y, coord.z].join(' · ')
        : '0 · 0 · 0'
    createSigns(THREE, w, signAssets)(signBoard, [0, 0, 0.01], [2.05, 0.29], format, {
      bg: '#18282c',
      fg: '#a1e6de',
    })
  }
  let propOwned = null,
    propRevision = 0
  function clearProp() {
    propRevision++
    propSlot.clear()
    weightBoard.clear()
    if (propOwned) {
      for (const resource of propOwned) resource.dispose()
      propOwned = null
    }
  }
  let doorTarget = 0,
    doorProgress = 0
  function setDoors(open) {
    if (local.id !== 'flood') doorTarget = open ? 1 : 0
  }
  function enter(id, coord) {
    local.enter(id)
    clearProp()
    elapsed = 0
    flip = 0
    deskOffset = local.deskMoved ? 1 : 0
    flipStarted = false
    rotating.rotation.z = 0
    floorPlate.visible = true
    doorTarget = doorProgress = 0
    const flood = id === 'flood'
    for (const leaf of leaves) {
      leaf.mesh.position.x = 0
      leaf.mesh.visible = !flood
    }
    normalRoof.visible = doorHousing.visible = officeSigns.visible = !flood
    floodRoom.setActive(flood)
    setSpeedLight(true)
    setHighButtonLit(false)
    keypad.visible = keypadSigns.visible = id !== 'speed-limit' && !flood
    desk.visible = id === 'staff-only' || id === 'ending' || id === 'home'
    shelf.visible = taskLight.visible = desk.visible
    for (const { screen, side } of bookScreens) {
      screen.visible = id === 'staff-only'
      screen.position.x = side * 0.83
    }
    hatches.visible = !flood && (id !== 'staff-only' || local.deskMoved)
    panelShutter.visible = id === 'staff-only'
    panelShutter.position.x = 2.66
    const ending = id === 'ending' || id === 'home'
    rabbit.position.set(ending ? -3.12 : 0.6, ending ? 1.08 : 0, ending ? -1.4 : -0.75)
    rabbit.visible = local.deskMoved
    rabbitFriends.visible = rabbit.visible
    tortoise.visible = tortoiseFriends.visible = speedGate.visible = id === 'speed-limit'
    mount.visible = id === 'where-am-i'
    jet.hull.position.set(0,dock.y,0)
    jet.hull.rotation.x = 0
    jet.lights.visible = false
    scan.visible = scanLine.visible = id === 'where-am-i'
    digit.visible = flood
    activeHalo.visible = false
    for (const marker of markers.values()) marker.visible = false
    addBoard(coord)
    const hue =
      id === 'flood'
        ? 0x55c9fb
        : id === 'speed-limit'
          ? 0xf4bc83
          : id === 'overweight'
            ? 0x67d8ea
            : 0x9de5fe
    light.color.setHex(hue)
  }
  function setProp(asset, weight) {
    clearProp()
    propOwned = []
    if (asset?.isObject3D) {
      const copy = asset.clone(true)
      propSlot.add(copy)
      const extent = new THREE.Box3().setFromObject(copy).getSize(new THREE.Vector3())
      const scale = 1 / Math.max(extent.x, extent.y, extent.z, 0.1)
      copy.scale.multiplyScalar(scale)
      const box3 = new THREE.Box3().setFromObject(copy)
      copy.position.y -= box3.min.y
    } else {
      const type = asset?.kind === 'sphere' ? 'sphere' : asset?.kind === 'cylinder' ? 'pipe' : 'box'
      w.piece(
        propSlot,
        type,
        [0, 0.35, 0],
        type === 'box' ? [0.68, 0.68, 0.68] : [0.36, type === 'pipe' ? 0.68 : 0.36, 0.36],
        asset?.color ?? 0x799da9
      )
      box(propSlot, [0, 0.55, 0], [0.57, 0.04, 0.56], 0x7aeafd, true)
    }
    createSigns(THREE, w, propOwned)(
      weightBoard,
      [0, 0, 0],
      [0.78, 0.21],
      Number.isFinite(weight) ? weight + ' kg' : 'MASS',
      { bg: '#183b45', fg: '#a4f7ff' }
    )
    local.setPrinted()
  }
  function update(dt, state = {}, cameraY = (state.position?.y ?? 0) + 0.9) {
    if (mount.visible) {
      const flying = ['launching','flying','returning','landing'].includes(state.flight)
      const p = state.position
      if (flying) jet.hull.position.set(p.x-dock.x,p.y,p.z-dock.z)
      else jet.hull.position.set(0,dock.y,0)
      jet.hull.rotation.x = state.jetPitch || 0
      jet.lights.visible = flying
      jet.lights.position.copy(jet.hull.position)
      jet.lights.rotation.copy(jet.hull.rotation)
    }
    elapsed += dt
    doorProgress = reduced?.matches
      ? doorTarget
      : THREE.MathUtils.damp(doorProgress, doorTarget, 7, dt)
    for (const leaf of leaves) leaf.mesh.position.x = leaf.sign * doorProgress * 1.43
    if (flipStarted && !local.flipped) {
      flip = reduced?.matches ? 1 : Math.min(1, flip + dt / 1.06)
      const ease = flip * flip * (3 - 2 * flip)
      rotating.rotation.z = Math.PI * ease
      if (flip >= 1) local.completeFlip()
    }
    deskOffset = reduced?.matches
      ? Number(local.deskMoved)
      : THREE.MathUtils.damp(deskOffset, local.deskMoved ? 1 : 0, 8, dt)
    if (local.id === 'staff-only') {
      hatches.visible = local.deskMoved
      panelShutter.visible = deskOffset < 0.995
      panelShutter.position.x = 2.66 + deskOffset * 1.1
      panelShutter.position.z = -3.36 - deskOffset * 0.6
      for (const { screen, side } of bookScreens) {
        screen.position.x = side * (0.83 + deskOffset * 1.64)
        screen.position.z = -3.22 - deskOffset * 0.69
        screen.visible = deskOffset < 0.995
      }
    }
    desk.position.x = -1.8 - deskOffset * 1.32
    desk.rotation.y = deskOffset * 0.095
    taskLight.position.set(desk.position.x - 0.64, 1.62, -1.27)
    rabbit.visible = rabbitFriends.visible =
      (local.id === 'staff-only' && local.deskMoved) || local.id === 'ending' || local.id === 'home'
    floodRoom.update(elapsed, dt, local.flipped, cameraY)
    if (!reduced?.matches) {
      if (digit.visible) digit.position.y = 0.91 + Math.sin(elapsed * 1.8) * 0.075
      if (rabbit.visible) rabbit.rotation.y = -0.48 + Math.sin(elapsed * 0.86) * 0.095
    }
    activeHalo.visible = false
    for (const [id, marker] of markers) {
      const a = local.getTarget(id)
      marker.visible = !!a
      if (!a) continue
      marker.position.set(a.x, 0.04, a.z)
      if (state.target === id) {
        activeHalo.visible = true
        const here = state.targetPoint || a
        activeHalo.position.set(here.x, 0.047, here.z)
      }
    }
  }
  const markerNodes = {
    desk: [desk, 1.7],
    rabbit: [rabbit, 1.32],
    tortoise: [tortoise, 0.57],
    'gravity-digit': [digit, 0],
    prop: [propSlot, 0.9],
    jet: [mount, 1.3],
    scan: [scanLine, 0],
  }
  function getMarkerPosition(id, out = new THREE.Vector3()) {
    out.set(0, 0, 0)
    if (id === 'flood-hatch') return local.id === 'flood' ? floodRoom.marker.localToWorld(out) : null
    if (id === 'speed-light') return speedGate.visible ? signal.localToWorld(out) : null
    if (!local.getTarget(id)) return null
    if (id === 'panel') {
      if (local.id === 'speed-limit') return jumpButton.localToWorld(out)
      if (local.id === 'flood') return floodRoom.marker.localToWorld(out)
      return room.localToWorld(out.set(2.66, 1.92, -3.40))
    }
    const [object, height] = markerNodes[id]
    return object.localToWorld(out.set(0, height, 0))
  }
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  function pick(raycaster) {
    const point = new THREE.Vector3()
    const direction = new THREE.Vector3()
    let nearest = null,
      depth = Infinity
    for (const [id] of markers) {
      for (const [index, a] of local.getTargets(id).entries()) {
        if (index === 0) {
          // Pick the five stations' actual props, including switches above eye level.
          getMarkerPosition(id, point)
          if (id === 'desk') point.y -= 0.62
          if (id === 'rabbit') point.y -= 0.75
          if (id === 'tortoise') point.y -= 0.22
        } else {
          point.set(a.x, a.y + (id === 'rabbit' ? 0.45 : 0.29), a.z)
        }
        if (raycaster.ray.distanceToPoint(point) > 0.78) continue
        const distance = direction
          .subVectors(point, raycaster.ray.origin)
          .dot(raycaster.ray.direction)
        if (distance < depth && distance >= 0) {
          depth = distance
          nearest = a
        }
      }
    }
    if (nearest) return nearest
    const hit = raycaster.ray.intersectPlane(floorPlane, point)
    if (!hit) return null
    return {
      x: THREE.MathUtils.clamp(hit.x, -bounds.x, bounds.x),
      z: THREE.MathUtils.clamp(hit.z, -bounds.z, bounds.z),
    }
  }
  function constrain(x, z) {
    let nx = THREE.MathUtils.clamp(x, -bounds.x, bounds.x)
    let nz = THREE.MathUtils.clamp(z, -bounds.z, bounds.z)
    if (desk.visible) {
      const dx = nx - desk.position.x,
        dz = nz - desk.position.z
      const padX = 1.13,
        padZ = 0.58
      if (Math.abs(dx) < padX && Math.abs(dz) < padZ) {
        if (padX - Math.abs(dx) < padZ - Math.abs(dz))
          nx = desk.position.x + (dx < 0 ? -padX : padX)
        else nz = desk.position.z + (dz < 0 ? -padZ : padZ)
      }
    }
    if (shelf.visible) {
      // The shelf backs into the corner. Only its front and right sides have standing room.
      const right = shelf.position.x + 0.76, front = shelf.position.z + 0.44
      if (nx < right && nz < front) {
        if (right - nx < front - nz) nx = right
        else nz = front
      }
    }
    return { x: nx, z: nz }
  }
  function dispose() {
    floodRoom.setActive(false)
    root.removeFromParent()
    clearProp()
    for (const r of signAssets) r.dispose()
    root.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose()
    })
    for (const r of owned) r.dispose()
    w.dispose()
  }
  enter('staff-only', [0, 0, 0])
  return {
    enter,
    update,
    pick,
    constrain,
    clipCamera,
    dispose,
    setProp,
    setDoors,
    setSpeedLight,
    setHighButtonLit,
    getMarkerPosition,
    getTarget: local.getTarget,
    getTargets: local.getTargets,
    get propRevision() {
      return propRevision
    },
    createPropAvatar() {
      if (!propSlot.children.length) return null
      const model = propSlot.clone(true)
      model.position.set(0, 0, 0)
      return model
    },
    eatGravity() {
      local.eatGravity()
      digit.visible = false
    },
    setDeskMoved: local.setDeskMoved,
    startFlip() {
      if (local.id === 'flood') flipStarted = true
    },
    get waterDepth() { return floodRoom.depth },
    sampleWater: floodRoom.sampleWater,
    get hatchOpen() { return floodRoom.open },
    overOpenHatch(x, z) { return floodRoom.overOpenHatch(x, z) },
    get flipAngle() { return rotating.rotation.z },
    get flipInProgress() { return flipStarted && !local.flipped },
    get flipComplete() {
      return local.flipped
    },
    get deskMoved() {
      return local.deskMoved
    },
    get id() {
      return local.id
    },
  }
}

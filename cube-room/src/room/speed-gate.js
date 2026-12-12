export const speedZone = { near: 0.7, far: -0.7 }

// The contact surface is the front of the circular button, in cabin coordinates.
export const highButton = { x: 2.65, y: 2.78, z: -3.32, radius: 0.46 }
const pressTravel = 0.08
export const buttonApproach = {
  x: highButton.x, y: 0, z: highButton.z + 0.045,
  focusHeight: highButton.y + highButton.radius,
}

export function reachesHighButton(bodyBox) {
  // The contact pad is vertical. Check depth first, then circle vs avatar bounds.
  if (bodyBox.min.z > highButton.z || bodyBox.max.z < highButton.z)
    return false
  const dx = Math.max(bodyBox.min.x - highButton.x, highButton.x - bodyBox.max.x, 0)
  const dy = Math.max(bodyBox.min.y - highButton.y, highButton.y - bodyBox.max.y, 0)
  return dx * dx + dy * dy <= highButton.radius * highButton.radius
}

export function buildSpeedGate(THREE, w, parent, sign, batchMeshes) {
  const group = w.group(parent)
  group.name = 'speed-checkpoint'
  const structure = w.group(group)
  const box = (p, s, color, metal = false) => w.piece(structure, 'box', p, s, color, false, metal)
  const dark = 0x293c42, steel = 0x53666a, yellow = 0xe9ac48
  const lamps = []

  for (const z of [speedZone.near, speedZone.far]) {
    box([0, 0.025, z], [9.4, 0.028, 0.066], yellow)
    for (let i = 0; i < 26; i++) {
      const stripe = box([-4.55 + i * 0.36, 0.023, z + 0.095], [0.13, 0.025, 0.1], 0x293335)
      stripe.rotation.y = -0.45
    }
  }
  for (const side of [-1, 1]) {
    const x = 4.65 * side
    box([x, 0.10, 0], [0.50, 0.19, 0.67], dark, true)
    box([x, 1.76, 0], [0.25, 3.42, 0.38], steel, true)
    box([x, 1.83, 0.21], [0.14, 2.97, 0.05], yellow)
    box([x, 3.52, 0], [0.52, 0.30, 0.57], dark, true)
    const brace = box([x - side * 0.38, 3.12, 0], [0.12, 0.99, 0.15], yellow, true)
    brace.rotation.z = -side * Math.PI / 4
  }
  // Open lattice leaves the rear wall visible through the overhead span.
  for (const z of [-0.17, 0.17]) {
    for (const y of [3.43, 3.75]) box([0, y, z], [9.28, 0.09, 0.10], dark, true)
    for (let i = 0; i < 14; i++) {
      const rung = box([-4.31 + i * 0.66, 3.59, z], [0.053, 0.73, 0.054], steel, true)
      rung.rotation.z = (i % 2 ? -1 : 1) * 1.11
    }
  }
  // A double-faced signal can be read when approaching from either side.
  const signalX = 0.23
  box([signalX, 3.23, 0], [2.08, 0.80, 0.43], yellow, true)
  for (const side of [-1, 1]) {
    box([signalX, 3.23, side * 0.237], [1.93, 0.65, 0.095], dark, true)
    box([signalX, 3.59, side * 0.22], [2.14, 0.07, 0.47], steel, true)
    for (const offset of [-0.56, 0, 0.56]) {
      const x = signalX + offset
      const rim = w.piece(structure, 'pipe', [x, 3.22, side * 0.292], [0.245, 0.12, 0.245], 0x111f23, false, true)
      rim.rotation.x = Math.PI / 2
      const lens = w.piece(group, 'sphere', [x, 3.22, side * 0.35], [0.197, 0.197, 0.084], 0x401e22)
      lens.name = 'overhead-speed-lens'
      lamps.push(lens)
    }
  }
  const entryBeam = w.piece(group, 'box', [0, 0.028, 0], [9.0, 0.024, 0.065], 0xf74d3a, true)

  // Separate jump actuator on a cast wall mount, with a wired repeater lamp.
  const { x, y, z, radius } = highButton
  box([x, y / 2, -3.74], [0.11, y, 0.10], steel, true)
  for (const h of [0.49, 1.13, 1.88]) box([x, h, -3.65], [0.21, 0.08, 0.12], yellow, true)
  box([x, y, -3.72], [1.42, 1.40, 0.22], dark, true)
  box([x, y, -3.57], [1.33, 1.31, 0.15], yellow, true)
  for (const sx of [-0.57, 0.57])
    for (const sy of [-0.54, 0.54]) {
      const bolt = w.piece(structure, 'peg', [x + sx, y + sy, -3.48], [0.047, 0.034, 0.047], steel, false, true)
      bolt.rotation.x = Math.PI / 2
    }
  // Both stable positions of the contact face must remain in front of the bezel.
  const bezelDepth = 0.13
  const bezelFront = z - pressTravel - 0.023
  const bezel = w.piece(structure, 'pipe', [x, y, bezelFront - bezelDepth / 2],
    [radius + 0.105, bezelDepth, radius + 0.105], dark, false, true)
  bezel.rotation.x = Math.PI / 2
  const button = w.group(group, [x, y, z])
  button.name = 'high-jump-button'
  const face = w.piece(button, 'pipe', [0, 0, -0.10], [radius, 0.20, radius], 0xffc35c, true)
  face.rotation.x = Math.PI / 2
  face.name = 'high-jump-contact'
  for (const side of [-1, 1]) {
    const bar = w.piece(button, 'box', [side * 0.092, 0.038, 0.012], [0.072, 0.32, 0.025], 0x344043)
    bar.rotation.z = side * 0.72
  }
  box([x + 0.81, y + 0.42, -3.54], [0.31, 0.43, 0.25], dark, true)
  const repeat = w.piece(group, 'sphere', [x + 0.81, y + 0.44, -3.39], [0.107, 0.107, 0.06], 0x401e22)
  lamps.push(repeat)
  batchMeshes(THREE, structure)

  sign(group, [x, y - 0.85, -3.59], [1.3, 0.27], '跳跃开关', { bg: '#25383b', fg: '#ffd17c' })
  sign(group, [signalX, 2.72, 0.18], [1.46, 0.27], '限速检测', { bg: '#e4ae57', fg: '#263236' })
  const warningLight = new THREE.PointLight(0xff4127, 7, 5, 2)
  warningLight.position.set(signalX, 2.84, 0.25)
  group.add(warningLight)
  function setSpeedLight(on) {
    const glass = w.material(on ? 0xff402b : 0x442829, !!on)
    for (const lamp of lamps) lamp.material = glass
    warningLight.visible = entryBeam.visible = !!on
  }
  function setHighButtonLit(on = true) {
    face.material = w.material(on ? 0x78f6dc : 0xffc35c, true)
    button.position.z = z - (on ? pressTravel : 0)
  }
  return { group, button, signal: lamps[4], setSpeedLight, setHighButtonLit }
}

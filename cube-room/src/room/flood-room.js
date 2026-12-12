import { createFloodLight } from './flood-light.js'
import { floodDepthAt, sampleFloodSurface, swellGLSL } from './flood-waterline.js'

// Cabin-local coordinates before inversion. The clear opening rotates into the floor.
export const floodHatch = { x: 1.55, y: 4.4, z: -2.20, width: 2.24, depth: 1.86 }
export const floodSeconds = 70

export function buildFloodRoom({ THREE, w, root, room, scene, sign, batch, owned, reduced }) {
  const hardware = w.group(room)
  hardware.name = 'flood-bulkhead'
  const fixtures = w.group(hardware)
  const box = (parent, xyz, size, color, glow = false, metal = false) =>
    w.piece(parent, 'box', xyz, size, color, glow, metal)
  const fixture = (xyz, size, color, glow = false) => box(fixtures, xyz, size, color, glow, !glow)
  const steel = 0x51676b, dark = 0x24393f, ochre = 0xf2b34e, pale = 0x9aeedc
  const { x, y, z, width, depth } = floodHatch
  const halfW = width / 2, halfD = depth / 2
  // Four plates form a roof around an empty rectangular shaft. No full-cabin cap is present.
  const roof = (left, right, rear, front) =>
    fixture([(left + right) / 2, 4.50, (rear + front) / 2], [right - left, 0.20, front - rear], steel)
  roof(-5.12, x - halfW, -4.17, 4.17)
  roof(x + halfW, 5.12, -4.17, 4.17)
  roof(x - halfW, x + halfW, -4.17, z - halfD)
  roof(x - halfW, x + halfW, z + halfD, 4.17)
  for (const side of [-1, 1]) {
    fixture([x + side * (halfW + 0.095), y - 0.055, z], [0.19, 0.11, depth + 0.38], ochre)
    fixture([x, y - 0.055, z + side * (halfD + 0.095)], [width, 0.11, 0.19], ochre)
    fixture([x + side * (halfW + 0.10), y - 0.119, z], [0.055, 0.018, depth - 0.18], pale, true)
    fixture([x + side * (halfW + 0.085), y + 1.5, z], [0.17, 3, depth + 0.33], dark)
    fixture([x, y + 1.5, z + side * (halfD + 0.085)], [width, 3, 0.17], dark)
    for (let i = 0; i < 6; i++) {
      fixture([x + side * (halfW - 0.012), y + 0.29 + i * 0.47, z], [0.03, 0.045, depth - 0.10], i % 2 ? steel : pale, i % 2 === 0)
    }
    fixture([x + side * 0.31, y + 1.48, z - halfD + 0.075], [0.061, 2.95, 0.06], steel)
    const railX = x + side * (halfW + 0.13)
    for (const end of [-1, 1]) {
      fixture([railX, y - 0.32, z + end * 0.58], [0.070, 0.61, 0.070], ochre)
    }
    fixture([railX, y - 0.62, z], [0.078, 0.078, 1.23], ochre)
    fixture([railX, y - 0.666, z], [0.069, 0.03, 0.51], pale, true)
  }
  for (let i = 0; i < 9; i++)
    fixture([x, y + 0.18 + 0.32 * i, z - halfD + 0.083], [0.65, 0.053, 0.064], ochre)
  const hatchLeaves = [-1, 1].map((side) => {
    const leaf = w.group(hardware)
    leaf.name = 'escape-hatch-leaf'
    box(leaf, [0, 0, 0], [halfW, 0.095, depth - 0.018], 0x536c70, false, true)
    for (const edge of [-1, 1]) {
      box(leaf, [edge * 0.40, -0.055, 0], [0.048, 0.022, depth - 0.17], 0x2c4249)
      box(leaf, [0, -0.070, edge * 0.4], [0.60, 0.05, 0.067], ochre)
    }
    batch(THREE, leaf)
    return { side, leaf }
  })
  const fascia = w.group(hardware, [x, y - 0.24, z + halfD + 0.14])
  box(fascia, [0, 0, 0], [2.50, 0.38, 0.16], dark, false, true)
  sign(fascia, [0, 0, 0.09], [2.22, 0.30], '↑  顶部逃生舱口', { bg: '#26423f', fg: '#b2fff0' })
  const marker = w.group(hardware, [x, y - 0.08, z])
  marker.name = 'flood-hatch-center'

  // A burst feed pipe and a fixed gauge replace the destination doors on this stop.
  const feed = w.group(hardware, [0.07, 2.03, -3.53])
  const collar = (radius, thick, localZ, color) => {
    const rim = w.piece(feed, 'pipe', [0, 0, localZ], [radius, thick, radius], color, false, true)
    rim.rotation.x = Math.PI / 2
  }
  collar(0.69, 0.36, -0.04, dark)
  collar(0.61, 0.19, 0.18, ochre)
  collar(0.48, 0.12, 0.27, 0x182f36)
  for (let i = 0; i < 8; i++) {
    const rad = i * Math.PI / 4
    const bolt = w.piece(feed, 'peg', [Math.cos(rad) * 0.55, Math.sin(rad) * 0.55, 0.29], [0.043, 0.037, 0.043], steel, false, true)
    bolt.rotation.x = Math.PI / 2
  }
  const nozzle = w.group(feed, [0, -0.10, 0.32])
  const rulerX = 3.17
  fixture([rulerX, 2.10, -3.81], [0.66, 4.15, 0.12], dark)
  for (let i = 0; i <= 20; i++) {
    const major = i % 5 === 0
    fixture([rulerX - (major ? 0.09 : 0.16), 0.015 + i * 0.20, -3.73],
      [major ? 0.41 : 0.23, major ? 0.045 : 0.023, 0.055], major ? ochre : 0xb7c7bd)
    if (major && i) sign(hardware, [rulerX + 0.11, i * 0.20 - 0.10, -3.70],
      [0.33, 0.22], String(i / 5) + ' m', { bg: '#233a3d', fg: '#f8cf85' })
  }
  for (const side of [-1, 1]) {
    const pipe = w.piece(fixtures, 'pipe', [side * 2.34, 1.91, -3.71], [0.105, 3.82, 0.105], steel, false, true)
    for (const level of [0.51, 1.57, 2.86, 3.62])
      fixture([pipe.position.x, level, -3.69], [0.31, 0.092, 0.30], ochre)
  }
  batch(THREE, fixtures)
  const water = w.group(root)
  water.name = 'flood-water'
  const surfaceGeometry = new THREE.PlaneGeometry(10, 8.12, 80, 66)
  surfaceGeometry.rotateX(-Math.PI / 2)
  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }, open: { value: 0 }, head: { value: 0 },
      outlet: { value: new THREE.Vector2(-x, z) },
      halfMouth: { value: new THREE.Vector2(halfW, halfD) },
    },
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: `
      uniform float time, open, head;
      uniform vec2 outlet, halfMouth;
      varying vec3 world;
      void main() {
        vec3 p = position;
        vec2 horizontal = p.xz;
        float t = time;
        p.y += ${swellGLSL.replaceAll('p.', 'horizontal.')};
        vec2 d = abs(p.xz - outlet) - halfMouth;
        p.y -= (head + .55) * open * (1. - smoothstep(-.36, .24, max(d.x,d.y)));
        vec4 wp = modelMatrix * vec4(p, 1.);
        world = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float time, open;
      uniform vec2 outlet, halfMouth;
      varying vec3 world;
      void main() {
        vec2 p = world.xz;
        vec2 d = abs(p - outlet) - halfMouth;
        float lip = max(d.x, d.y);
        if (open > .93 && lip < -.32) discard;
        float a = sin(p.x * 4.1 + 1.9 * sin(p.y * 1.55 + time) + p.y * 2.4 + time * 1.6);
        float b = sin(p.y * 7.6 - p.x * 1.2 + 1.4 * sin(p.x * 2.3 - time));
        float crest = sin(p.y * 20. + 2.8 * a - time * 2.5);
        float glint = smoothstep(.86, .99, crest) * smoothstep(.39, .90, a * .65 + b * .35);
        float grazing = pow(1. - abs(normalize(cameraPosition - world).y), 2.);
        vec3 ink = mix(vec3(.018,.29,.34), vec3(.08,.57,.62), .40 + .48 * a);
        float foam = (1. - smoothstep(.02,.22,abs(lip))) * open * (.45 + .20 * b);
        ink = mix(ink, vec3(.58,.92,.89), max(glint * .74, foam));
        float opacity = .37 + grazing * .22 + glint * .19;
        if (cameraPosition.y < world.y) {
          ink *= vec3(.66,.78,.82);
          opacity *= .66;
        }
        gl_FragColor = vec4(ink, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const surface = new THREE.Mesh(surfaceGeometry, waterMat)
  const shafts = createFloodLight({ THREE, w, hardware, scene, surfaceMaterial: waterMat })
  surface.name = 'rising-water-surface'
  surface.renderOrder = 2
  water.add(surface)
  owned.push(surfaceGeometry, waterMat)
  const flow = w.group(water)
  // A single open tube follows a ballistic arc. Its longitudinal streaks stay continuous.
  const rings = 14, sectors = 12
  const channel = new THREE.BufferGeometry()
  const vertices = new THREE.BufferAttribute(new Float32Array((rings + 1) * (sectors + 1) * 3), 3)
  const coordinates = [], indices = []
  for (let row = 0; row <= rings; row++) {
    for (let col = 0; col <= sectors; col++) {
      coordinates.push(col / sectors, row / rings)
      if (row === rings || col === sectors) continue
      const i = row * (sectors + 1) + col
      indices.push(i, i + 1, i + sectors + 1, i + 1, i + sectors + 2, i + sectors + 1)
    }
  }
  channel.setAttribute('position', vertices.setUsage(THREE.DynamicDrawUsage))
  channel.setAttribute('uv', new THREE.Float32BufferAttribute(coordinates, 2))
  channel.setIndex(indices)
  const sprayMaterial = new THREE.ShaderMaterial({
    uniforms: { time: waterMat.uniforms.time },
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: `varying vec2 flowUV;
      void main() { flowUV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 flowUV; uniform float time;
      void main() {
        float ribbon = sin(flowUV.x * 31.416 + .52*sin(flowUV.y * 10. - time * 5.));
        float light = .5 + .5*cos(flowUV.x * 6.2832);
        float foam = smoothstep(.82,.99,ribbon) * (.40+.60*flowUV.y);
        vec3 color = mix(vec3(.025,.24,.28), vec3(.35,.74,.75), light);
        gl_FragColor = vec4(mix(color, vec3(.75,.94,.91), foam), .64+.24*light);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const torrent = new THREE.Mesh(channel, sprayMaterial)
  torrent.frustumCulled = false
  torrent.renderOrder = 1
  flow.add(torrent)
  owned.push(channel, sprayMaterial)
  const spray = w.group(water)
  const bubbles = []
  for (let i = 0; i < 24; i++) {
    const radius = 0.026 + (i % 5) * 0.013
    bubbles.push(w.piece(spray, 'sphere', [0,0,0], [radius, radius * 0.7, radius], 0xb6eff0, true))
  }
  const debris = []
  for (const [px,pz,len] of [[-2.9,0.45,0.65],[2.15,0.22,0.64],[-0.56,-2.34,0.62],[2.99,2.05,0.53],[-3.6,2.65,0.42]]) {
    const plank = w.group(water, [px, 0, pz])
    plank.name = 'floating-debris'
    box(plank, [0, 0, 0], [len, 0.096, 0.22], 0x957a52)
    box(plank, [-len*0.23, 0.055, 0], [0.079, 0.01, 0.21], 0xd1bc92)
    debris.push({ plank, px, pz })
  }
  const oldFog = scene.fog
  const fog = new THREE.FogExp2(0x326e7d, 0.035)
  const source = new THREE.Vector3(), next = new THREE.Vector3()
  let waterDepth = 0, opening = 0
  function sampleWater(px, pz) {
    if (!hardware.visible) return 0
    return sampleFloodSurface(px, pz, waterDepth, waterMat.uniforms.time.value, opening, floodHatch)
  }
  function setActive(on) {
    hardware.visible = water.visible = on
    scene.fog = on ? fog : oldFog
    opening = waterDepth = 0
    shafts.setActive(on)
    if (on) update(0, 0, false, 0.9)
  }
  function update(elapsed, dt, flipped, cameraY) {
    if (!hardware.visible) return
    waterDepth = floodDepthAt(elapsed, floodSeconds, y)
    shafts.update()
    surface.position.y = waterDepth
    const time = reduced?.matches ? 0 : elapsed
    waterMat.uniforms.time.value = time
    if (flipped) opening = reduced?.matches ? 1 : Math.min(1, opening + dt / 0.44)
    waterMat.uniforms.open.value = opening
    waterMat.uniforms.head.value = waterDepth
    for (const { side, leaf } of hatchLeaves)
      leaf.position.set(x + side * halfW * (0.5 + opening * 1.05), y, z)
    fascia.visible = !flipped
    nozzle.getWorldPosition(source)
    // The source rotates with the hull. The waterfall always descends along world gravity.
    const above = Math.max(0, source.y - waterDepth)
    flow.visible = above > 0.06
    const reach = Math.min(1.45, Math.sqrt(above) * 0.94)
    if (flow.visible) {
      for (let row = 0; row <= rings; row++) {
        const f = row / rings
        next.set(source.x + 0.032 * f * Math.sin(f * 5 + time), source.y - above * f * f,
          source.z + reach * f)
        const length = Math.hypot(reach, 2 * above * f)
        const ny = reach / length, nz = 2 * above * f / length
        for (let col = 0; col <= sectors; col++) {
          const angle = col * 2 * Math.PI / sectors
          const radius = (0.29 - 0.085 * f) * (1 + 0.043 * Math.sin(angle * 3 + f * 5 - time * 3))
          const lateral = Math.sin(angle) * radius
          vertices.setXYZ(row * (sectors + 1) + col, next.x + Math.cos(angle) * radius,
            next.y + ny * lateral, next.z + nz * lateral)
        }
      }
      vertices.needsUpdate = true
    } else {
      next.set(source.x, waterDepth, source.z)
    }
    bubbles.forEach((bubble, i) => {
      const phase = ((time * 0.76 + i * 0.618) % 1)
      const angle = i * 2.399
      const radius = 0.13 + phase * (0.56 + (i % 3) * 0.11)
      bubble.position.set(next.x + Math.cos(angle) * radius,
        waterDepth + 0.042 + Math.sin(phase * Math.PI) * 0.21, next.z + Math.sin(angle) * radius)
    })
    debris.forEach(({ plank, px, pz }, i) => {
      plank.position.set(px + Math.sin(time * 0.42 + i) * 0.115,
        waterDepth + 0.013 + 0.036 * Math.sin(time * 1.3 + i), pz + 0.09 * Math.sin(time * 0.55 + i))
      plank.rotation.set(Math.sin(time * 1.2 + i) * 0.085, i * 0.94 + 0.16 * Math.sin(time * 0.32 + i),
        0.08 * Math.sin(time + i))
    })
    const belowSurface = typeof cameraY === 'number' ? cameraY < waterDepth :
      cameraY.y < sampleWater(cameraY.x, cameraY.z)
    fog.density = belowSurface ? 0.125 : 0.027
  }
  return {
    marker, setActive, update, sampleWater,
    get depth() { return waterDepth },
    get open() { return hardware.visible && opening > 0.95 },
    overOpenHatch(px, pz) {
      const margin = 0.22
      return this.open && Math.abs(px + x) < halfW - margin && Math.abs(pz - z) < halfD - margin
    },
  }
}

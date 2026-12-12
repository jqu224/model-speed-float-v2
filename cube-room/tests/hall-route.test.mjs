import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createEarly } from '../src/stops/early.js'
import { createLate } from '../src/stops/late.js'
import { followCamera, movePlayer } from '../src/player/hall-player.js'
import { collectObstacles } from '../src/venue/index.js'

// Use the actual hall meshes for collision. Node only needs bitmap dimensions.
async function readHall() {
  const model = await readFile(new URL('../../room-review/room.glb', import.meta.url))
  const { self, createImageBitmap } = globalThis
  try {
    globalThis.self = globalThis
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })
    const data = model.buffer.slice(model.byteOffset, model.byteOffset + model.length)
    const { scene } = await new GLTFLoader().parseAsync(data, '')
    const anchors = new Map()
    scene.traverse(item => {
      if (item.userData.itemId) anchors.set(item.userData.itemId, item)
    })
    scene.updateMatrixWorld(true)
    return {
      sign: anchors.get('entrance-sign'),
      obstacles: collectObstacles(scene, anchors),
      bounds: { minX: -11.85, maxX: 11.85, minZ: -9.85, maxZ: 9.85 },
      height: 4.6,
    }
  } finally {
    Object.assign(globalThis, { self, createImageBitmap })
  }
}

const hall = await readHall()

function start(index) {
  const stage = index < 4 ? createEarly(index) : createLate(index)
  const state = {
    stage,
    p: { ...stage.spawn, form: 'rabbit', vy: 0, grounded: true },
    world: { ...hall, water: 0 },
    items: Object.fromEntries(stage.items.map(item => [item.id, item])),
    clone: null, elapsed: 0, open: false, resets: 0,
    notice() {},
    resetPosition() {
      state.resets++
      Object.assign(state.p, stage.spawn, { vx: 0, vy: 0, vz: 0 })
    },
    leaveClone() {
      state.clone = { ...state.p }
      state.p.form = 'rabbit'
    },
    use(id) {
      stage.interact(state, state.items[id])
      if (state.cleared) state.world.obstacles = hall.obstacles.filter(o => o.itemId !== 'stools')
      stage.update(state, 0)
    },
    tick(input = {}, frames = 1) {
      for (let frame = 0; frame < frames; frame++) {
        movePlayer(state.p, input, state.world, 1 / 60)
        state.elapsed += 1 / 60
        stage.update(state, 1 / 60)
      }
    },
    approach(x, z, tolerance = .15) {
      const { p } = state
      for (let i = 0; i < 840; i++) {
        const distance = Math.hypot(p.x - x, p.z - z)
        if (distance <= tolerance) return
        state.tick({ forward: Math.min(1, distance * 2), yaw: Math.atan2(p.x - x, p.z - z) })
      }
      assert.fail('Path blocked at ' + [p.x, p.z] + ' en route to ' + [x, z])
    },
  }
  stage.update(state, 0)
  return state
}

test('the chase view clears furniture at the speed gate, valve and sample table', () => {
  for (const index of [1, 3, 5]) {
    const { p, world } = start(index)
    const camera = new PerspectiveCamera(62, 16 / 9, .035, 95)
    followCamera(camera, p, { yaw: p.yaw, pitch: .22, distance: 3.2 }, world, 1 / 60)
    camera.updateMatrixWorld()
    const feet = new Vector3(p.x, p.y, p.z).project(camera)
    const ears = new Vector3(p.x, p.y + 1.04, p.z).project(camera)
    assert.ok(feet.y > -1 && ears.y < 1, 'Avatar cropped in stage ' + (index + 1))
    assert.ok(ears.y - feet.y < .9, 'Camera zoomed into the avatar in stage ' + (index + 1))
  }
})

test('the opening starts outside closed doors and hands off between both banners', () => {
  const {pose, duration, landing} = globalThis.houseEntryPath
  const end = landing(hall.sign.position)
  const banners = hall.sign.children.filter(child => Math.abs(child.position.x)>1)
    .map(child => child.getWorldPosition(new Vector3()))
  assert.equal(banners.length,2)
  const {p} = start(0)
  assert.ok(Math.abs(p.x-(banners[0].x+banners[1].x)/2)<.02)
  assert.ok(banners.every(pos=>Math.abs(pos.z-p.z)<.02))
  for(const aspect of [16/9,390/844]){
    const camera = new PerspectiveCamera(52,aspect,.035,90)
    let open
    const sample = time=>pose(camera,time,end,amount=>{open=amount})
    sample(0)
    assert.ok(camera.position.z>10 && open===0)
    sample(1.2)
    assert.ok(camera.position.z>10 && open===1)
    sample(duration)
    assert.ok(Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<.01)
    assert.equal(camera.rotation.y,p.yaw)
  }
})

test('stage 1 clears the seated area before reaching the concealed hatch', () => {
  const s = start(0)
  assert.ok(s.items.hatch.hidden && !s.open)
  for (let i = 0; i < 8; i++) {
    const target = s.stage.guide(s)
    if (!target) break
    s.approach(target.x, target.z, .08)
  }
  assert.equal(s.stage.guide(s), undefined)
  s.approach(s.items.stools.x, s.items.stools.z, 1)
  s.use('stools')
  assert.ok(s.open && !s.items.hatch.hidden)
  s.approach(s.items.hatch.x, s.items.hatch.z)
})

test('stage 2 resets the rabbit, accepts a complete turtle crossing and requires a jump', () => {
  const s = start(1)
  s.tick({ forward: 1, yaw: s.stage.spawn.yaw }, 30)
  assert.ok(s.resets > 0 && !s.open)
  s.p.form = 'turtle'
  s.approach(s.items.hatch.x, s.items.hatch.z - .4)
  assert.equal(s.stage.goal, 'hatch')
  assert.ok(!s.open)
  s.p.form = 'rabbit'
  s.tick({ jump: true }, 16)
  assert.ok(s.open)
})

for (const form of ['rabbit', 'fish']) {
  test('stage 3 lets the ' + form + ' reach the submerged valve and trigger inversion', () => {
    const s = start(2)
    s.p.form = form
    s.tick({}, 100)
    if (form === 'rabbit') {
      assert.equal(s.p.y, 0)
      s.tick({ jump: true }, 15)
      assert.ok(s.p.y > .1 && s.p.y < .6)
      s.tick({ jump: true }, 120)
      assert.equal(s.p.y, 0)
    } else {
      s.tick({ dive: true }, 25)
      assert.ok(s.p.y > .4 && s.p.y < 1.25)
    }
    s.approach(-7.75, 4.2)
    assert.ok(!s.open && s.items.hatch.y > s.world.water)
    s.use('valve')
    assert.ok(s.flip && s.open && s.items.hatch.y < .2)
    assert.ok(Math.hypot(s.p.x - s.items.hatch.x, s.p.z - s.items.hatch.z) > 1.55)
  })
}

for (const copyFirst of [false, true]) {
  test('stage 4 supports copying the duck ' + (copyFirst ? 'before' : 'after') + ' filling', () => {
    const s = start(3)
    if (copyFirst) s.p.form = 'duck'
    s.use('valve')
    s.tick({}, 420)
    if (!copyFirst) {
      assert.ok(!s.open && s.p.grounded)
      assert.ok(s.items.duck.y < .8 && s.world.water > 2.5)
      s.p.form = 'duck'
      s.tick({}, 150)
    }
    s.approach(s.items.hatch.x, s.items.hatch.z)
    assert.ok(s.open && Math.abs(s.p.y - s.items.hatch.y) < .15)
  })
}

test('stage 5 rejects out-of-order rings and requires closing the loop', () => {
  const s = start(4)
  s.p.form = 'gull'
  s.tick({ jump: true }, 43)
  s.approach(-6.13, 1.1)
  assert.equal(s.stage.goal, 'neon')
  s.approach(-6.13, 1.9)
  assert.equal(s.stage.goal, 'neon')
  s.tick({ jump: true }, 12)
  s.approach(-5.6, -8.22)
  s.approach(-2, -8.22)
  assert.equal(s.stage.goal, 'booth')
  s.approach(6.23, -.65)
  s.approach(6.23, 1.8)
  assert.ok(!s.open && s.stage.goal === 'bike')
  s.approach(5.75, 4.5)
  s.approach(-6.13, 4.5)
  s.approach(-6.13, 1)
  assert.ok(s.open)
})

test('stage 6 rejects a rabbit clone and keeps the mech on the plate after moving away', () => {
  const s = start(5)
  s.approach(s.items.pad.x, s.items.pad.z)
  s.use('pad')
  assert.ok(!s.open && !s.clone)
  s.p.form = 'mech'
  s.use('pad')
  s.approach(s.items.gull.x, s.items.gull.z)
  assert.ok(s.open && s.clone.form === 'mech')
  s.clone.x += 2
  s.tick()
  assert.ok(!s.open)
})

test('stage 7 links the plate, water, submerged lever, duck ascent and final flight', () => {
  const s = start(6)
  s.use('fill')
  s.tick({}, 30)
  assert.equal(s.world.water, 0)
  s.approach(6.8, -1.9)
  s.use('stools')
  s.p.form = 'turtle'
  s.approach(s.items.pad.x, s.items.pad.z)
  s.use('pad')
  s.approach(s.items.fill.x, s.items.fill.z)
  s.use('fill')
  s.tick({}, 360)
  assert.ok(s.world.water > 2.5 && s.p.grounded)
  for (const [x, z] of [[2.3, -2.4], [-.8, -2.2], [-2.21, -2.04], [-2.09, -.97], [-1.49, -.55], [-1.4, -.04], [-1.35, 3.8], [-7.8, 4.5]]) {
    s.approach(x, z)
  }
  s.use('drain')
  assert.equal(s.stage.goal, 'duck')
  s.p.form = 'duck'
  s.tick({}, 175)
  s.approach(s.items.gull.x, s.items.gull.z)
  assert.ok(!s.open && s.p.y > 2.3)
  s.p.form = 'gull'
  s.tick({jump:true}, 20)
  s.approach(s.items.exit.x, s.items.exit.z)
  assert.ok(s.open && Math.abs(s.p.y - s.items.exit.y) < .5)
})

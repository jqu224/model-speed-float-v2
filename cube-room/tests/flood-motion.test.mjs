import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { createCabin } from '../src/room/cabin.js'
import { floodHatch } from '../src/room/flood-room.js'
import { createPlayer } from '../src/player/controller.js'
import { createChaseCamera } from '../src/player/chase-camera.js'

function floodGame(t, reduce = false) {
  const original = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: reduce })
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const player = createPlayer({ THREE, scene, cabin })
  const camera = new THREE.PerspectiveCamera(78, 0.85, 0.055, 100)
  const chase = createChaseCamera(THREE, camera, { reducedMotion: reduce })
  if (original) globalThis.matchMedia = original
  else delete globalThis.matchMedia
  t.after(() => { player.dispose(); cabin.dispose() })
  function enter() {
    cabin.enter('flood', [1, 1, 1])
    player.enter('flood')
    chase.reset(player.update(0))
  }
  function tick(input = {}) {
    const state = player.update(1 / 60, input)
    cabin.update(1 / 60, state)
    chase.update(1 / 60, state)
    scene.updateMatrixWorld(true)
    return state
  }
  function walk(x, z) {
    player.moveTo(x, z)
    for (let i = 0; i < 240; i++) {
      const state = tick()
      if (Math.hypot(x - state.position.x, z - state.position.z) < 0.06 || state.floodEscaped) return state
    }
    assert.fail('character did not reach the requested point')
  }
  enter()
  return { scene, cabin, player, camera, chase, tick, walk, enter }
}

test('an ordinary flood jump cannot reach the original ceiling hatch or trigger an escape', (t) => {
  const { scene, cabin, tick, walk } = floodGame(t)
  walk(floodHatch.x, floodHatch.z)
  const rabbit = scene.getObjectByName('player-form-rabbit')
  let highest = 0
  for (let frame = 0; frame < 130; frame++) {
    const state = tick({ jump: true, jumpPressed: frame === 0 })
    highest = Math.max(highest, new THREE.Box3().setFromObject(rabbit, true).max.y)
    assert.equal(state.floodEscaped, false)
    assert.equal(cabin.hatchOpen, false)
  }
  assert.ok(highest > 2.6 && highest < floodHatch.y)
})

for (const reduce of [false, true]) {
  test(`the rendered body drops onto the original ceiling, then below its opening (reduced motion: ${reduce})`, (t) => {
    const { scene, cabin, camera, player, tick, walk, enter } = floodGame(t, reduce)
    const digit = cabin.getTarget('gravity-digit')
    walk(digit.x, digit.z)
    cabin.eatGravity()
    cabin.startFlip()
    let peak = 0
    const fall = []
    for (let i = 0; i < 220; i++) {
      const state = tick({ jump: true, jumpPressed: true })
      if (state.floodPhase === 'falling') {
        fall.push(state.position.y)
        peak = Math.max(peak, state.position.y)
        const actor = scene.getObjectByName('player')
        assert.equal(actor.position.y, state.position.y)
        const body = new THREE.Box3().setFromObject(scene.getObjectByName('player-form-rabbit'), true)
        const center = body.getCenter(new THREE.Vector3()).project(camera)
        assert.ok(Math.abs(center.y) < 1 && center.z < 1)
      }
      assert.equal(state.floodEscaped, false)
      if (state.floodLanded) break
    }
    assert.ok(peak > 2.8 && fall.length > 27)
    assert.ok(fall[4] - fall[5] < fall[19] - fall[20], 'downward velocity increases during the fall')
    assert.equal(player.state.floodLanded, true)
    const { x, y, z } = player.state.position
    assert.equal(y, 0)
    assert.ok(x > 1.7)
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 0.18, z), new THREE.Vector3(0, -1, 0), 0, 0.2)
    const hits = ray.intersectObject(scene.getObjectByName('flood-bulkhead'), true)
    assert.ok(hits.some(hit => Math.abs(hit.point.y) < 0.01), 'feet rest on the rendered upside-down roof')
    const hatch = cabin.getTarget('panel')
    for (let frame = 0; frame < 80; frame++) tick()
    const opening = new THREE.Vector3(hatch.x, 0.02, hatch.z).project(camera)
    assert.ok(Math.abs(opening.x) < 0.55 && Math.abs(opening.y) < 0.8 && opening.z < 1,
      `the inverted exit must be visible after landing, projected to ${opening.toArray()}`)
    player.moveTo(hatch.x, hatch.z)
    const below = []
    for (let i = 0; i < 220; i++) {
      const state = tick()
      if (state.position.y < 0) {
        assert.ok(cabin.overOpenHatch(state.position.x, state.position.z))
        below.push(state.position.y)
      }
      if (state.floodEscaped) break
    }
    assert.ok(below.length >= 20 && below.at(-1) < -1.4)
    assert.equal(player.state.floodEscaped, true)
    enter()
    assert.equal(player.state.floodLanded, false)
    assert.equal(player.state.floodEscaped, false)
    assert.equal(player.state.position.y, 0)
  })
}

test('wading slows walking and leaves the water during a jump', (t) => {
  const { player, cabin, tick } = floodGame(t)
  const wet = tick({ x: 1 })
  assert.equal(wet.wading, true)
  let leftWater = false, splashedDown = false
  for (let i = 0; i < 110; i++) {
    const state = tick({ jumpPressed: i === 0 })
    if (!state.wading) leftWater = true
    else if (leftWater) splashedDown = true
  }
  assert.ok(leftWater && splashedDown)
  cabin.enter('speed-limit', [1, 0, 0])
  player.enter('speed-limit')
  assert.ok(tick({ x: 1 }).speed > wet.speed)
})

test('looking during the flip retains manual control until the player explicitly recenters on the hatch', (t) => {
  const { player, cabin, camera, chase, tick, walk } = floodGame(t)
  const digit = cabin.getTarget('gravity-digit')
  walk(digit.x, digit.z)
  chase.recenter(player.state)
  const ceiling = new THREE.Vector3().copy(player.state.floodExit).project(camera)
  assert.ok(Math.abs(ceiling.x) < 0.63 && Math.abs(ceiling.y) < 0.86)
  cabin.eatGravity()
  cabin.startFlip()
  tick()
  chase.rotate(-0.68, 0.1)
  const before = chase.movement(0, -1)
  for (let i = 0; i < 200; i++) tick()
  assert.equal(player.state.floodLanded, true)
  const after = chase.movement(0, -1)
  assert.ok(Math.hypot(before.x - after.x, before.z - after.z) < 0.01)
  chase.recenter(player.state)
  const floor = new THREE.Vector3().copy(player.state.floodExit).project(camera)
  assert.ok(Math.abs(floor.x) < 0.55 && Math.abs(floor.y) < 0.8)
})

test('each rendered form floats at its own draft in the sampled moving water', (t) => {
  const { player, cabin, scene, tick } = floodGame(t)
  player.enter('flood', { unlockedForms: ['human', 'rabbit', 'tortoise', 'prop'] })
  cabin.update(14)
  for (const [form, draft] of [['rabbit', 0.56], ['human', 0.67], ['tortoise', 0.17], ['prop', 0.37]]) {
    player.setForm(form)
    for (let i = 0; i < 120; i++) tick()
    const displacements = []
    let error = 0
    for (let i = 0; i < 250; i++) {
      const state = tick()
      const { x, y, z } = state.position
      assert.equal(state.swimming, true)
      assert.equal(state.wading, false)
      assert.equal(state.airborne, false)
      assert.equal(scene.getObjectByName('player').position.y, y)
      assert.ok(y > 0.7)
      displacements.push(y - cabin.waterDepth)
      error += Math.abs(cabin.sampleWater(x, z) - y - draft)
    }
    assert.ok(error / 250 < 0.08, form + ' misses its local waterline')
    assert.ok(Math.max(...displacements) - Math.min(...displacements) > 0.08,
      form + ' rises with the mean level but misses the waves')
  }
})

for (const reduce of [false, true]) {
  test(`swim up, dive and passive resurfacing cross the real waterline (reduced motion: ${reduce})`, (t) => {
    const { player, cabin, tick, camera } = floodGame(t, reduce)
    cabin.update(18)
    function advance(frames, input) {
      for (let i = 0; i < frames; i++) tick(input)
      const { x, y, z } = player.state.position
      return cabin.sampleWater(x, z) - y
    }
    const idle = advance(120)
    assert.equal(player.state.submerged, false)
    const up = advance(90, { jump: true, jumpPressed: true })
    assert.ok(up < idle - 0.16)
    assert.equal(player.state.justJumped, false)
    const down = advance(100, { dive: true })
    assert.ok(down > 1.25)
    assert.equal(player.state.submerged, true)
    assert.ok(camera.position.y < cabin.sampleWater(camera.position.x, camera.position.z))
    const settled = advance(140)
    assert.ok(Math.abs(settled - 0.56) < 0.13)
    assert.equal(player.state.submerged, false)
    assert.ok(camera.position.y > cabin.sampleWater(camera.position.x, camera.position.z))
  })
}

test('a swimmer must dive to the digit; inverting keeps them afloat until the open shaft drains them out', (t) => {
  const { player, cabin, tick, walk } = floodGame(t)
  cabin.update(29)
  const digit = cabin.getTarget('gravity-digit')
  walk(digit.x, digit.z)
  for (let i = 0; i < 100; i++) tick()
  assert.ok(player.state.swimming && player.state.position.y > 1.5)
  assert.equal(player.state.target, null)
  let reached = false
  for (let i = 0; i < 120; i++) {
    const state = tick({ dive: true })
    if (state.target === 'gravity-digit') {
      assert.equal(state.submerged, true)
      reached = true
      break
    }
  }
  assert.ok(reached)
  cabin.eatGravity()
  for (let i = 0; i < 120; i++) tick({ jump: true })
  assert.equal(player.state.floodCanExit, false)
  assert.equal(player.state.floodEscaped, false)
  cabin.startFlip()
  for (let i = 0; i < 180; i++) {
    const state = tick()
    assert.ok(state.position.y > 1.2, 'the hull rotation pulled a swimmer to the floor')
    assert.equal(state.swimming, true)
    assert.equal(state.floodLanded, false)
    assert.equal(state.floodEscaped, false)
  }
  assert.equal(player.state.floodPhase, 'afloat')
  assert.equal(player.state.floodCanExit, true)
  const opening = cabin.getTarget('panel')
  player.moveTo(opening.x, opening.z)
  for (let i = 0; i < 230 && !player.state.floodEscaped; i++) tick({ jump: true })
  assert.equal(player.state.floodEscaped, true)
  assert.equal(player.state.swimming, false)
  assert.ok(player.state.position.y < -1.5)
})

test('rising directly below the sealed hatch in deep water cannot bypass the inversion', (t) => {
  const { player, cabin, scene, tick, walk } = floodGame(t)
  cabin.update(53)
  walk(floodHatch.x, floodHatch.z)
  const rabbit = scene.getObjectByName('player-form-rabbit')
  for (let i = 0; i < 120; i++) {
    const state = tick({ jump: true })
    assert.ok(state.swimming && !state.justJumped)
    assert.equal(state.floodCanExit, false)
    assert.equal(state.floodEscaped, false)
  }
  assert.ok(player.state.position.y > 2.8)
  assert.ok(new THREE.Box3().setFromObject(rabbit, true).max.y < floodHatch.y)
  assert.equal(cabin.hatchOpen, false)
  assert.equal(cabin.getTarget('panel'), null)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { createChaseCamera } from '../src/player/chase-camera.js'
import { createCabin } from '../src/room/cabin.js'
import { createPlayer } from '../src/player/controller.js'

const rabbitAt = (x, y, z) => ({ form: 'rabbit', position: { x, y, z } })

function setup(aspect = 1.6, reducedMotion = false) {
  const camera = new THREE.PerspectiveCamera(39, aspect, 0.1, 100)
  const rig = createChaseCamera(THREE, camera, { reducedMotion })
  return { camera, rig }
}

function assertVisible(camera, x, y, z) {
  const point = new THREE.Vector3(x, y, z).project(camera)
  assert.ok(Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1,
    `(${x}, ${y}, ${z}) projects outside the view at ${point.toArray()}`)
  return point
}

test('the arrival shot frames the rabbit, overhead signal and high button at walking height', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const player = createPlayer({ THREE, scene, cabin })
  cabin.enter('speed-limit', [1, 0, 0])
  player.enter('speed-limit')
  const spawn = player.update(0).position
  scene.updateMatrixWorld(true)
  const lenses = scene.getObjectsByProperty('name', 'overhead-speed-lens')
    .filter((lens) => lens.position.z > 0)
  const buttonFace = scene.getObjectByName('high-jump-contact')
  assert.equal(lenses.length, 3)
  for (const aspect of [1.65, 0.72]) {
    const { camera, rig } = setup(aspect)
    for (const z of [1.75, spawn.z]) {
      rig.reset(rabbitAt(spawn.x, 0, z))
      const feet = assertVisible(camera, spawn.x, 0, z)
      const ears = assertVisible(camera, spawn.x, 1.34, z)
      assert.ok(ears.y - feet.y > 0.72, 'the rabbit fills at least 36% of the view')
      assert.ok(camera.position.z > z && camera.position.y < 1.6)
      for (const prop of [...lenses, buttonFace]) {
        const box = new THREE.Box3().setFromObject(prop)
        assertVisible(camera, ...box.min.toArray())
        const top = assertVisible(camera, ...box.max.toArray())
        if (prop === buttonFace) assert.ok(top.x > ears.x)
        else assert.ok(top.y > ears.y)
      }
    }
  }
  player.dispose()
  cabin.dispose()
})

test('the camera follows the player, orbits in both axes and maps input into the view', () => {
  const { camera, rig } = setup()
  rig.reset(rabbitAt(0, 0, 0))
  const origin = camera.position.clone()
  rig.update(1 / 60, rabbitAt(1.1, 0, -0.7))
  assert.ok(camera.position.clone().sub(origin).distanceTo(new THREE.Vector3(1.1, 0, -0.7)) < 1e-6)
  rig.rotate(Math.PI / 2, -0.22)
  const direction = camera.getWorldDirection(new THREE.Vector3())
  assert.ok(direction.x < -0.96 && direction.y > 0)
  const forward = rig.movement(0, -1), right = rig.movement(1, 0)
  assert.ok(forward.x < -0.99 && right.z < -0.99)
  assert.ok(Math.abs(forward.x * right.x + forward.z * right.z) < 1e-6)
  const analog = rig.movement(0.3, -0.4)
  assert.ok(Math.abs(Math.hypot(analog.x, analog.z) - 0.5) < 1e-6)
})

test('a rabbit at the foot of the jump button sees its entire contact surface before takeoff', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  cabin.enter('speed-limit', [1, 0, 0])
  scene.updateMatrixWorld(true)
  const fixture = cabin.getTarget('panel')
  const { camera, rig } = setup(0.72)
  const state = { ...rabbitAt(fixture.x, 0, fixture.z), targetPoint: fixture }
  rig.reset(state)
  const box = new THREE.Box3().setFromObject(scene.getObjectByName('high-jump-contact'))
  assertVisible(camera, ...box.min.toArray())
  assertVisible(camera, ...box.max.toArray())
  cabin.dispose()
})

test('the desk, monitor and bookshelf cannot hide a stationary character during an orbit', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  cabin.enter('staff-only', [0, 0, 0])
  const camera = new THREE.PerspectiveCamera(39, 1.5, 0.1, 100)
  const rig = createChaseCamera(THREE, camera, { clipCamera: cabin.clipCamera })
  for (const [x, z, yaw, pitch, pushed] of [
    [-1.8, -0.45, 135, 0, false],
    [-1.8, -0.45, 130, -12, false],
    [-1.65, 0.65, 180, 14, false],
    [-3.55, -2.2, 180, 14, true],
  ]) {
    if (pushed) cabin.setDeskMoved()
    for (let frame = 0; frame < 60; frame++) cabin.update(1 / 60)
    scene.updateMatrixWorld(true)
    const props = []
    scene.traverseVisible((obj) => { if (obj.isMesh) props.push(obj) })
    rig.reset({ position: { x, y: 0, z }, form: 'human' })
    rig.rotate(THREE.MathUtils.degToRad(yaw), THREE.MathUtils.degToRad(pitch))
    if (!pushed) {
      const eye = camera.position
      const underDesk = Math.abs(eye.x + 1.8) < 1.065 && Math.abs(eye.z + 1.42) < 0.48 && eye.y < 1.07
      assert.equal(underDesk, false, 'camera has entered the space below the tabletop')
    }
    let visible = 0
    for (const dx of [-0.12, 0.12]) {
      for (const y of [0.43, 0.62, 0.84, 0.96]) {
        const point = new THREE.Vector3(x + dx, y, z)
        const direction = point.clone().sub(camera.position)
        const ray = new THREE.Raycaster(camera.position, direction.clone().normalize(), 0, direction.length() - 0.04)
        if (!ray.intersectObjects(props, false).length) visible++
      }
    }
    assert.ok(visible >= 4, `At (${x}, ${z}), only ${visible}/8 body samples were visible`)
  }
  cabin.dispose()
})

test('close walls retract the camera and keep the character in view through an orbit', () => {
  const { camera, rig } = setup(0.72)
  for (const x of [-4.43, 0, 4.43]) {
    for (const z of [-3.35, 3.35]) {
      const state = rabbitAt(x, 0, z)
      rig.reset(state)
      for (let step = 0; step < 24; step++) {
        rig.rotate(Math.PI / 12, 0)
        assert.ok(Math.abs(camera.position.x) < 4.8)
        assert.ok(camera.position.z > -3.35 && camera.position.z < 4)
        assertVisible(camera, x, 0.8, z)
      }
    }
  }
})

test('zoom changes subject size and station reset restores the default shoulder shot', () => {
  const { camera, rig } = setup()
  const state = rabbitAt(0, 0, -0.3)
  rig.reset(state)
  const origin = camera.position.clone()
  const height = () => assertVisible(camera, 0, 1.34, -0.3).y - assertVisible(camera, 0, 0, -0.3).y
  const defaultHeight = height()
  rig.zoom(0.8)
  assert.ok(height() < defaultHeight)
  rig.rotate(1.3, -0.35)
  rig.reset(state)
  assert.ok(camera.position.distanceTo(origin) < 1e-6)
  assert.deepEqual(rig.movement(0, -1), { x: 0, z: -1 })
})

test('reduced motion keeps the horizon stationary on short jumps and still follows sustained ascent', () => {
  const { camera, rig } = setup(1.6, { matches: true })
  rig.reset(rabbitAt(0, 0, 0))
  const ground = camera.position.y
  rig.update(1 / 60, rabbitAt(0, 0.4, 0))
  assert.equal(camera.position.y, ground)
  rig.update(1 / 60, rabbitAt(0, 3, 0))
  assert.ok(camera.position.y > ground + 2 && camera.position.y < 4)
})

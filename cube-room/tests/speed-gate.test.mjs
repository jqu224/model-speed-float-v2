import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createCabin } from '../src/room/cabin.js'
import { createPlayer } from '../src/player/controller.js'

test('the speed signal hangs over the lane and its actual lenses go dark', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  cabin.enter('speed-limit')
  const signal = cabin.getMarkerPosition('speed-light')
  assert.ok(signal.y > 2.5 && Math.abs(signal.x) < 1.5 && Math.abs(signal.z) < 0.7)
  const lens = scene.getObjectByName('overhead-speed-lens')
  assert.ok(lens.getWorldPosition(new THREE.Vector3()).y > 2.5)
  cabin.setSpeedLight(true)
  assert.ok(lens.material.emissive.r > 0.7)
  cabin.setSpeedLight(false)
  assert.equal(lens.material.emissive.getHex(), 0)
  cabin.enter('flood')
  assert.equal(cabin.getMarkerPosition('speed-light'), null)
  assert.equal(scene.getObjectByName('speed-checkpoint').visible, false)
  cabin.dispose()
})

test('aiming up at the high actuator selects a ground approach and successful contact depresses its face', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  cabin.enter('speed-limit')
  const face = scene.getObjectByName('high-jump-contact')
  const bounds = () => {
    face.updateWorldMatrix(true, false)
    return new THREE.Box3().setFromObject(face, true)
  }
  const raised = bounds()
  const marker = cabin.getMarkerPosition('panel')
  const destination = cabin.getTarget('panel')
  assert.ok(raised.min.y > 2.1)
  assert.ok(Math.abs(raised.max.z - marker.z) < 1e-6)
  const origin = new THREE.Vector3(marker.x, 1.1, -1.25)
  const ray = new THREE.Raycaster(origin, marker.clone().sub(origin).normalize())
  assert.deepEqual(cabin.pick(ray), destination)
  assert.equal(destination.y, 0)
  const readyMaterial = face.material
  cabin.setHighButtonLit()
  cabin.setSpeedLight(false)
  assert.ok(bounds().max.z < raised.max.z - 0.05)
  assert.notEqual(face.material, readyMaterial)
  assert.ok(face.material.emissive.g > 0.8)
  scene.updateMatrixWorld(true)
  const aboveIcon = new THREE.Vector3(marker.x, marker.y + 0.25, marker.z + 1)
  const visibleRay = new THREE.Raycaster(aboveIcon, new THREE.Vector3(0, 0, -1))
  const gate = scene.getObjectByName('speed-checkpoint')
  assert.equal(visibleRay.intersectObject(gate, true)[0].object, face)
  cabin.enter('speed-limit')
  assert.equal(face.material, readyMaterial)
  assert.ok(Math.abs(bounds().max.z - raised.max.z) < 1e-6)
  cabin.dispose()
})

test('the rabbit must actually intersect the raised button during its jump', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const player = createPlayer({ THREE, scene, cabin })
  function jumpAt(offsetX, offsetZ) {
    cabin.enter('speed-limit')
    player.enter('speed-limit', { unlockedForms: ['human', 'rabbit'] })
    const target = cabin.getTarget('panel')
    player.moveTo(target.x + offsetX, target.z + offsetZ)
    for (let i = 0; i < 240; i++) player.update(1 / 60)
    assert.equal(player.state.target, 'panel')
    assert.equal(player.state.panelReachable, false)
    let touched = false
    for (let i = 0; i < 100; i++) {
      const state = player.update(1 / 60, { jumpPressed: i === 0 })
      if (state.panelReachable) {
        assert.ok(state.position.y > 0.85)
        touched = true
      }
    }
    return touched
  }
  assert.equal(jumpAt(0, 0.95), false)
  assert.equal(jumpAt(-1.03, 0), false)
  assert.equal(jumpAt(0, 0), true)
  player.dispose()
  cabin.dispose()
})

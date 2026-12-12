import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createCabin } from '../src/room/cabin.js'

function intersectsSolid(scene, x, y, z, dy, reach) {
  scene.updateMatrixWorld(true)
  const opaque = []
  scene.traverseVisible((node) => {
    if (node.isMesh && !node.material.transparent) opaque.push(node)
  })
  const ray = new THREE.Raycaster(new THREE.Vector3(x,y,z), new THREE.Vector3(0,dy,0), 0, reach)
  return ray.intersectObjects(opaque, false).length > 0
}

test('the sealed hatch becomes an actual hole in the former ceiling, and closes on restart', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  cabin.enter('flood')
  const above = cabin.getMarkerPosition('flood-hatch')
  assert.ok(above.y > 4)
  cabin.setDoors(true)
  for (let i = 0; i < 80; i++) cabin.update(1 / 60)
  assert.equal(cabin.hatchOpen, false)
  assert.ok(intersectsSolid(scene, above.x + 0.17, 3.75, above.z, 1, 1.20))
  cabin.startFlip()
  for (let i = 0; i < 100; i++) cabin.update(1 / 60)
  const target = cabin.getTarget('panel')
  assert.equal(cabin.flipAngle, Math.PI)
  assert.equal(cabin.hatchOpen, true)
  assert.equal(cabin.overOpenHatch(target.x, target.z), true)
  assert.equal(intersectsSolid(scene, target.x + 0.17, 0.70, target.z, -1, 2.3), false)
  assert.equal(cabin.overOpenHatch(target.x - 1.5, target.z), false)
  assert.equal(intersectsSolid(scene, target.x - 1.5, 0.70, target.z, -1, 1.8), true)
  cabin.enter('flood')
  assert.equal(cabin.hatchOpen, false)
  assert.equal(cabin.getTarget('panel'), null)
  cabin.dispose()
})

test('world water rises to the ceiling, floats move with it and fog follows the camera', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  cabin.enter('flood')
  const water = scene.getObjectByName('rising-water-surface')
  const debris = scene.getObjectByName('floating-debris')
  const position = new THREE.Vector3()
  cabin.update(1, {}, 3)
  const initial = cabin.waterDepth, aboveFog = scene.fog.density
  assert.ok(initial > 0.3 && initial < 0.5)
  cabin.update(15, {}, 0.24)
  assert.ok(scene.fog.density > aboveFog)
  assert.ok(Math.abs(water.getWorldPosition(position).y - cabin.waterDepth) < 1e-6)
  assert.ok(Math.abs(debris.getWorldPosition(position).y - cabin.waterDepth) < 0.055)
  assert.ok(cabin.waterDepth > 1)
  cabin.startFlip()
  for (let i = 0; i < 80; i++) cabin.update(1 / 60, {}, 3.4)
  const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(water.getWorldQuaternion(new THREE.Quaternion()))
  assert.ok(normal.y > 0.999)
  cabin.update(60, {}, 3)
  assert.equal(cabin.waterDepth, 4.4)
  cabin.enter('overweight')
  assert.equal(cabin.waterDepth, 0)
  assert.equal(cabin.getMarkerPosition('flood-hatch'), null)
  assert.equal(scene.fog, null)
  cabin.dispose()
})

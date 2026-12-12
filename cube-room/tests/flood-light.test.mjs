import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createCabin } from '../src/room/cabin.js'

test('light comes from the physical glass, points inward, and rotates with the cabin', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const actorPart = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())
  scene.add(actorPart)
  const normalMaterial = actorPart.material
  cabin.enter('flood')
  const surface = scene.getObjectByName('rising-water-surface')
  const fixture = scene.getObjectByName('flood-inspection-light')
  const fields = surface.material.uniforms
  const glassPosition = () => fixture.localToWorld(new THREE.Vector3(0, 0, 0.14))
  assert.ok(fields.flSource.value.distanceTo(glassPosition()) < 1e-6)
  const direction = fields.flAxis.value.clone()
  assert.ok(direction.y < -0.4 && direction.z > 0.2)
  assert.notEqual(actorPart.material, normalMaterial)
  const actorShader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
  actorPart.material.onBeforeCompile(actorShader)
  assert.equal(actorShader.uniforms.flHead, fields.flHead)
  assert.equal(actorShader.uniforms.flSource, fields.flSource)
  cabin.startFlip()
  for (let i = 0; i < 100; i++) cabin.update(1/60)
  assert.ok(fields.flSource.value.distanceTo(glassPosition()) < 1e-6)
  const inverted = direction.applyAxisAngle(new THREE.Vector3(0,0,1), Math.PI)
  assert.ok(fields.flAxis.value.distanceTo(inverted) < 1e-6)
  const dryHole = cabin.getTarget('panel')
  assert.ok(cabin.sampleWater(dryHole.x, dryHole.z) < 0)
  cabin.enter('overweight')
  assert.equal(actorPart.material, normalMaterial)
  assert.equal(cabin.sampleWater(0,0), 0)
  actorPart.geometry.dispose()
  normalMaterial.dispose()
  cabin.dispose()
})

test('the incoming surge lifts the local surface above one metre within six seconds', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  cabin.enter('flood')
  const spawnAtRest = cabin.sampleWater(0, 1.8)
  cabin.update(6)
  assert.ok(cabin.sampleWater(0, 1.8) > 1)
  assert.ok(cabin.waterDepth - spawnAtRest > 0.7)
  assert.notEqual(cabin.sampleWater(0, 1.8), cabin.sampleWater(1, 1.8))
  const optical = scene.getObjectByName('rising-water-surface').material.uniforms
  assert.equal(optical.flHead.value, cabin.waterDepth)
  cabin.dispose()
})

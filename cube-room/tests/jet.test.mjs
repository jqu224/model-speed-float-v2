import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createCabin } from '../src/room/cabin.js'
import { createPlayer } from '../src/player/controller.js'
import { dock } from '../src/player/jet-flight.js'

test('the rabbit can board in a jump, lift vertically, steer and return to the scanner', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({THREE,scene})
  const player = createPlayer({THREE,scene,cabin})
  function step(input = {}, frames = 1) {
    let state
    for (let i=0;i<frames;i++) {
      state = player.update(1/60,input)
      cabin.update(1/60,state)
    }
    return state
  }
  const world = name => scene.getObjectByName(name).getWorldPosition(new THREE.Vector3())
  assert.equal(cabin.getTarget('jet'),null)
  cabin.enter('where-am-i',[2,2,2])
  player.enter('where-am-i')
  assert.equal(step({interact:true}).flight,null)
  const point = cabin.getTarget('jet')
  player.moveTo(point.x,point.z)
  assert.equal(step({},70).target,'jet')
  const base = world('Display stand')
  assert.ok(step({jumpPressed:true}).justJumped)
  assert.equal(step({interact:true}).flight,'boarding')
  let state = step({},25)
  assert.equal(state.flight,'launching')
  const low = world('Red shuttle')
  state = step({x:1,cycle:true},32)
  assert.ok(state.jetPitch < 0)
  assert.equal(state.position.x,dock.x)
  assert.equal(state.position.z,dock.z)
  assert.ok(world('Red shuttle').y > low.y)
  assert.deepEqual(world('Display stand'),base)
  assert.equal(step({},36).flight,'flying')
  assert.ok(step({x:1},25).position.x>dock.x)
  assert.equal(step({interact:true}).flight,'returning')
  state = step({},160)
  assert.equal(state.flight,null)
  assert.equal(state.position.y,0)
  assert.equal(state.form,'rabbit')
  assert.equal(world('Red shuttle').y,dock.y)
  player.moveTo(0,-.8)
  assert.ok(step({},65).scanning)
  player.dispose()
  cabin.dispose()
})

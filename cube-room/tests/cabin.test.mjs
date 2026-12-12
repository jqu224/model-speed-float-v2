import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createCabin, createCabinState } from '../src/room/cabin.js'
import { createPlayer } from '../src/player/controller.js'

test('pushing the desk reveals a rabbit; resetting the first stop closes it again', () => {
  const room=createCabinState()
  room.enter('staff-only')
  assert.equal(room.getTarget('rabbit'),null)
  assert.equal(room.getTarget('desk').id,'desk')
  room.setDeskMoved()
  assert.equal(room.getTarget('rabbit').id,'rabbit')
  assert.equal(room.getTarget('desk'),null)
  room.enter('staff-only')
  assert.equal(room.getTarget('rabbit'),null)
})

test('a finished flip moves the panel from the ceiling to the reachable mirrored side', () => {
  const scene=new THREE.Scene()
  const room=createCabin({THREE,scene,camera:new THREE.PerspectiveCamera(42,1.6)})
  room.enter('flood',[1,1,1])
  assert.equal(room.getTarget('panel'),null)
  room.startFlip()
  for(let i=0;i<90;i++)room.update(1/60)
  assert.equal(room.flipComplete,true)
  assert.ok(room.getTarget('panel').x<0)
  room.enter('flood',[1,1,1])
  assert.equal(room.flipComplete,false)
  assert.equal(room.getTarget('panel'),null)
  room.dispose()
  assert.equal(scene.children.length,0)
})

test('physical contact unlocks forms and a stationary prop permits switching back to rabbit', () => {
  const scene=new THREE.Scene()
  const room=createCabin({THREE,scene})
  const player=createPlayer({THREE,scene,cabin:room})
  function walkTo(id){
    const target=room.getTarget(id)
    player.moveTo(target.x,target.z)
    let state
    for(let i=0;i<190;i++){ state=player.update(1/60,{});room.update(1/60,state) }
    return state
  }
  assert.equal(player.update(0,{}).form,'human')
  room.setDeskMoved()
  assert.equal(walkTo('rabbit').form,'rabbit')
  room.enter('speed-limit',[1,0,0])
  player.enter('speed-limit',{unlockedForms:['human','rabbit']})
  assert.equal(walkTo('tortoise').form,'tortoise')
  assert.equal(walkTo('panel').passedSpeedZone,true)
  assert.equal(player.update(1/60,{cycle:true}).form,'rabbit')
  room.enter('overweight',[2,2,1])
  player.enter('overweight',{unlockedForms:['human','rabbit','tortoise']})
  room.setProp({kind:'sphere',color:'#67addd'},40)
  assert.equal(walkTo('prop').form,'prop')
  assert.equal(player.update(1/60,{cycle:true}).form,'rabbit')
  assert.equal(player.update(1/60,{}).form,'rabbit')
  player.dispose();room.dispose()
})

test('the player morphs into the exact printed sphere, barrel or box, and closing the stop clears its slot', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const player = createPlayer({ THREE, scene, cabin })
  for (const [kind, type] of [['sphere','SphereGeometry'], ['cylinder','CylinderGeometry'], ['box','BoxGeometry']]) {
    cabin.enter('overweight', [2,2,1])
    player.enter('overweight', { unlockedForms: ['human','rabbit'] })
    const slot = scene.getObjectByName('printed-prop')
    assert.equal(slot.children.length, 0)
    assert.equal(cabin.getTarget('prop'), null)
    cabin.setProp({ kind, color: '#59cfff' }, 40)
    const target = cabin.getTarget('prop')
    player.moveTo(target.x,target.z)
    for(let frame=0;frame<100;frame++) player.update(1/60,{})
    assert.equal(player.state.form,'prop')
    const avatar = scene.getObjectByName('player-form-prop')
    assert.equal(avatar.visible,true)
    assert.equal(avatar.children[0].geometry.type,type)
    assert.equal(avatar.children[0].geometry,slot.children[0].geometry)
    assert.equal(avatar.children[0].material,slot.children[0].material)
  }
  cabin.enter('where-am-i',[2,2,2])
  assert.equal(scene.getObjectByName('printed-prop').children.length,0)
  player.dispose()
  cabin.dispose()
})

test('moon jump acceleration is one sixth of standard gravity and the cabin limits jump height', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({THREE,scene})
  const player = createPlayer({THREE,scene,cabin})
  function acceleration(id) {
    cabin.enter(id,[0,0,0])
    player.enter(id,{unlockedForms:['human','rabbit']})
    const dt=1/60
    const one=player.update(dt,{jumpPressed:true}).position.y
    const two=player.update(dt,{}).position.y
    const three=player.update(dt,{}).position.y
    return (two*2-one-three)/(dt*dt)
  }
  const earth=acceleration('flood')
  const moon=acceleration('speed-limit')
  assert.ok(Math.abs(earth/moon-6)<1e-8)
  let highest=0
  for(let frame=0;frame<120;frame++)highest=Math.max(highest,player.update(1/60,{}).position.y)
  assert.ok(highest >=2.5 && highest<=3)
  player.dispose()
  cabin.dispose()
})

test('clicking a secondary rabbit or tortoise walks to that animal and transforms on contact', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const player = createPlayer({ THREE, scene, cabin })
  for (const [stop,form,x,z] of [['staff-only','rabbit',-3.8,-.19],['speed-limit','tortoise',2.65,2.35]]) {
    cabin.enter(stop,[0,0,0])
    player.enter(stop,{unlockedForms:['human','rabbit']})
    if(stop==='staff-only')cabin.setDeskMoved()
    const ray = new THREE.Raycaster(new THREE.Vector3(x,8,z),new THREE.Vector3(0,-1,0))
    const destination = cabin.pick(ray)
    assert.equal(destination.id,form)
    assert.equal(destination.x,x)
    assert.equal(destination.z,z)
    player.moveTo(destination.x,destination.z)
    for(let frame=0;frame<220;frame++){
      const sample=player.update(1/60,{})
      cabin.update(1/60,sample)
    }
    assert.equal(player.state.touching,form)
    assert.deepEqual(player.state.targetPoint,destination)
    assert.equal(player.state.form,form)
  }
  player.dispose()
  cabin.dispose()
})

test('the raised lunar panel requires a physical jump at the panel and rejects repeated midair jumps', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const player = createPlayer({ THREE, scene, cabin })
  cabin.enter('speed-limit',[1,0,0])
  player.enter('speed-limit',{unlockedForms:['human','rabbit']})
  const panel=cabin.getTarget('panel')
  player.moveTo(panel.x,panel.z)
  for(let frame=0;frame<200;frame++)player.update(1/60,{})
  assert.equal(player.state.target,'panel')
  assert.equal(player.state.panelReachable,false)
  const takeoff=player.update(1/60,{jumpPressed:true})
  assert.equal(takeoff.justJumped,true)
  assert.equal(takeoff.panelReachable,false)
  for(let frame=0;frame<12;frame++)assert.equal(player.update(1/60,{jumpPressed:true}).justJumped,false)
  assert.equal(player.state.panelReachable,true)
  player.dispose()
  cabin.dispose()
})

test('the movement bounds keep the avatar out of the corner bookshelf on both open sides', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  for (const slide of [false, true]) {
    cabin.enter('staff-only')
    if (slide) cabin.setDeskMoved()
    for (let frame = 0; frame < 90; frame++) cabin.update(1 / 60)
    for (const [x, z] of [[-3.97, -3.05], [-3.7, -3.31]]) {
      const position = cabin.constrain(x, z)
      assert.ok(position.x > -3.32 || position.z > -2.78)
    }
  }
  cabin.enter('speed-limit')
  assert.deepEqual(cabin.constrain(-3.97, -3.05), { x: -3.97, z: -3.05 })
  cabin.dispose()
})

test('cycling all unlocked forms visits each form once and returns to the starting form', () => {
  const scene = new THREE.Scene()
  const cabin = createCabin({ THREE, scene })
  const player = createPlayer({ THREE, scene, cabin })
  cabin.enter('where-am-i', [2,2,2])
  player.enter('where-am-i', { unlockedForms: ['prop','tortoise','human','rabbit'] })
  const initial = player.update(0, {}).form
  const visited = []
  for (let index = 0; index < 4; index++) {
    visited.push(player.update(1/60, {cycle: true}).form)
  }
  assert.deepEqual(new Set(visited),new Set(['human','tortoise','prop','rabbit']))
  assert.equal(visited.at(-1),initial)
  assert.equal(visited[visited.indexOf('prop')+1],'rabbit')
  player.dispose()
  cabin.dispose()
})

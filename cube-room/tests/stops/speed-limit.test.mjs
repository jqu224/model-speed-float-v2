import assert from 'node:assert/strict'
import test from 'node:test'
import stop from '../../src/stops/speed-limit/index.js'

test('exceeding the limit under the red light causes one power cut', () => {
  let outages = 0
  const ctx = { elapsed: 0, player: { form: 'rabbit', inSpeedZone: true, speed: 8 },
    action() {}, hint() {}, fail() { outages++ } }
  const instance = stop.mount(ctx, stop.variants[0])
  instance.update(0.016, {})
  instance.update(0.016, {})
  assert.equal(outages, 1)
  assert.equal(instance.solved(), false)
})

function reachFarSide() {
  const lamps = []
  const activations = []
  const ctx = { elapsed: 0, player: { form: 'rabbit', target: 'panel', speed: 0 },
    action(name, value) {
      if (name === 'speed-light') lamps.push(value)
      if (name === 'high-button-lit') activations.push(value)
    },
    hint() {}, fail: assert.fail }
  const instance = stop.mount(ctx, stop.variants[0])
  ctx.player = { form: 'tortoise', speed: 1, inSpeedZone: true }
  for (let frame = 0; frame < 30; frame++) instance.update(1 / 60, {})
  ctx.player.inSpeedZone = false
  ctx.player.passedSpeedZone = true
  instance.update(0.016, {})
  ctx.player = { form: 'rabbit', target: 'panel', speed: 0 }
  ctx.elapsed = 3.2
  return { ctx, instance, lamps, activations }
}

test('the far button latches once a rabbit jumps beside it and reaches its height', () => {
  const { ctx, instance, lamps, activations } = reachFarSide()
  Object.assign(ctx.player, { justJumped: true, airborne: true, panelReachable: false })
  instance.update(0.016, { jumpPressed: true, interact: true })
  assert.equal(instance.solved(), false)
  assert.deepEqual(activations, [])
  Object.assign(ctx.player, { justJumped: false, panelReachable: true })
  instance.update(0.016, {})
  Object.assign(ctx.player, { airborne: false, panelReachable: false })
  instance.update(0.016, { interact: true })
  assert.equal(instance.solved(), true)
  assert.deepEqual(lamps, [true, false])
  assert.deepEqual(activations, [true])
})

test('an exhausted rabbit pressing jump cannot arm the panel', () => {
  const { ctx, instance } = reachFarSide()
  Object.assign(ctx.player, { exhausted: true, justJumped: false, panelReachable: false })
  instance.update(0.016, { jumpPressed: true })
  instance.update(0.016, { interact: true })
  assert.equal(instance.solved(), false)
})

test('jumping elsewhere then reaching the panel in midair cannot arm it', () => {
  const { ctx, instance } = reachFarSide()
  Object.assign(ctx.player, { target: null, justJumped: true, airborne: true })
  instance.update(0.016, { jumpPressed: true })
  Object.assign(ctx.player, { target: 'panel', justJumped: false, panelReachable: true })
  instance.update(0.016, { interact: true })
  assert.equal(instance.solved(), false)
})

test('a jump started while the speed lamp is lit cannot arm the high button', () => {
  const { ctx, instance } = reachFarSide()
  ctx.elapsed = 2.5
  Object.assign(ctx.player, { justJumped: true, airborne: true, panelReachable: false })
  instance.update(0.016, { jumpPressed: true })
  ctx.elapsed = 2.8
  Object.assign(ctx.player, { justJumped: false, panelReachable: true })
  instance.update(0.016, { interact: true })
  assert.equal(instance.solved(), false)
})

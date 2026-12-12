import assert from 'node:assert/strict'
import test from 'node:test'
import stop from '../../src/stops/flood/index.js'

test('release cancels the hold and only falling through the open hatch finishes the flood', () => {
  const commands = []
  const ctx = { elapsed: 0, player: { form: 'rabbit', target: 'gravity-digit', flipComplete: false },
    action: name => commands.push(name), fail: assert.fail, hint() {} }
  const instance = stop.mount(ctx, stop.variants[0])
  instance.update(1, { flip: true })
  assert.equal(commands.includes('start-flip'), false)
  instance.update(0.016, { eat: true })
  instance.update(0.45, { flip: true })
  instance.update(0.016, {})
  instance.update(0.45, { flip: true })
  assert.equal(commands.includes('start-flip'), false)
  instance.update(0.4, { flip: true })
  instance.update(0.8, { flip: true })
  assert.equal(commands.filter(name => name === 'start-flip').length, 1)
  ctx.player.target = 'panel'
  instance.update(0.016, { interact: true })
  assert.equal(instance.solved(), false)
  ctx.player.flipComplete = true
  ctx.player.floodLanded = true
  instance.update(0.016, { interact: true })
  assert.equal(instance.solved(), false)
  ctx.player.floodEscaped = true
  instance.update(0.016, {})
  assert.equal(instance.solved(), true)
})

test('flood timeout issues a single failure, and remounting clears the puzzle', () => {
  let outages = 0
  const ctx = { elapsed: stop.timeLimit, player: { form: 'rabbit', target: 'panel', flipComplete: true },
    action() {}, hint() {}, fail() { outages++ } }
  const instance = stop.mount(ctx, stop.variants[0])
  instance.update(0.016, {})
  instance.update(0.016, {})
  assert.equal(outages, 1)
  instance.dispose()
  ctx.elapsed = 0
  const next = stop.mount(ctx, stop.variants[0])
  next.update(0.016, { interact: true })
  assert.equal(next.solved(), false)
})

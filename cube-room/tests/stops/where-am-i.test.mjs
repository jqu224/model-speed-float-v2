import assert from 'node:assert/strict'
import test from 'node:test'
import stop from '../../src/stops/where-am-i/index.js'

test('the player must confirm the selected coordinate from the scanner', () => {
  let outages = 0
  const ctx = { player: { target: 'panel' }, selectedCoord: '2,2,2',
    hint() {}, action() {}, fail() { outages++ } }
  const instance = stop.mount(ctx, stop.variants[0])
  instance.update(0.016, { interact: true })
  assert.equal(instance.solved(), false)
  ctx.player.target = 'scan'
  instance.update(0.016, {})
  assert.equal(instance.solved(), false)
  ctx.selectedCoord = '1,1,1'
  instance.update(0.016, { interact: true })
  instance.update(0.016, { interact: true })
  assert.equal(outages, 1)
  instance.dispose()
  const retry = stop.mount(ctx, stop.variants[0])
  ctx.selectedCoord = '2,2,2'
  retry.update(0.016, { interact: true })
  assert.equal(retry.solved(), true)
})

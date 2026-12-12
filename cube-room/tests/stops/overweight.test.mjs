import assert from 'node:assert/strict'
import test from 'node:test'
import stop from '../../src/stops/overweight/index.js'

test('a printed prop can be touched and then eaten after switching back to a rabbit', () => {
  const commands = []
  const ctx = { printed: null, player: { form: 'rabbit', target: 'prop' },
    hint() {}, action: (...args) => commands.push(args) }
  const instance = stop.mount(ctx, stop.variants[0])
  const eat = () => instance.update(0.016, { eat: true })
  eat()
  assert.equal(instance.solved(), false)
  ctx.printed = { asset: { id: 'local-anchor' }, weight: 4, source: 'preview', taskId: null }
  ctx.player.form = 'prop'
  eat()
  assert.equal(instance.solved(), false)
  ctx.player.form = 'rabbit'
  ctx.player.target = 'panel'
  eat()
  assert.equal(instance.solved(), false)
  ctx.player.target = 'prop'
  eat()
  assert.equal(instance.solved(), true)
  eat()
  assert.deepEqual(commands, [['weight-entered', 4]])
})

import assert from 'node:assert/strict'
import test from 'node:test'
import stop from '../../src/stops/staff-only/index.js'

test('only a rabbit can start the elevator after moving the desk', () => {
  const commands = []
  const ctx = { player: { form: 'human', target: 'panel' }, hint() {},
    action: name => commands.push(name) }
  const instance = stop.mount(ctx, stop.variants[0])
  const interact = () => instance.update(0.016, { interact: true })
  interact()
  ctx.player.form = 'rabbit'
  interact()
  assert.equal(instance.solved(), false)
  ctx.player = { form: 'human', target: 'desk' }
  interact()
  interact()
  assert.deepEqual(commands, ['move-desk'])
  ctx.player.target = 'panel'
  interact()
  assert.equal(instance.solved(), false)
  ctx.player.form = 'rabbit'
  interact()
  assert.equal(instance.solved(), true)
})

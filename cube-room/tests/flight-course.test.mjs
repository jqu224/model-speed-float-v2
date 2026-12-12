import test from 'node:test'
import assert from 'node:assert/strict'
import { newCourse, turn, checkpoints } from '../src/flight/course.js'

test('a gate scores once, and two laps alone cannot open the window', () => {
  const fly = newCourse()
  assert.equal(fly(turn / 12, 0, 0).score, 100)
  assert.equal(fly(turn / 12 + 0.01, 0, 0).score, 100)
  for (let i = 2; i <= 12; i++) assert.equal(fly((i * turn) / 6, 5, 4).exitAngle, null)
})

test('require two laps and 800 points; a missed exit remains available', () => {
  const fly = newCourse()
  for (let i = 1; i <= 12; i++) assert.equal(fly(((i - 0.49) * turn) / 6, 1, 0).exitAngle, null)
  const open = fly(2 * turn, 1, 0)
  assert.equal(open.score, 800)
  assert.equal(open.event, 'open')
  const retry = fly(open.exitAngle, -4, 0)
  assert.equal(retry.event, 'retry')
  assert.equal(fly(retry.exitAngle, 3, 1).event, 'finish')
})

test('missed rings can be recovered later', () => {
  const fly = newCourse()
  for (let i = 1; i <= 12; i++) fly((i * turn) / 6, 0, 0)
  assert.equal(fly(2 * turn, 0, 0).score, 600)
  fly(2 * turn + 0.6, ...checkpoints[0])
  assert.equal(fly(2 * turn + 1.6, ...checkpoints[1]).event, 'open')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { arrivalForms, entryFor, route, routeCells } from '../src/maze/grid.js'

test('five puzzle stops trace face-adjacent travel inside the 27-cell shaft', () => {
  assert.equal(new Set(route.map(stop => stop.id)).size, 5)
  assert.deepEqual(routeCells.at(0), [0, 0, 0])
  assert.deepEqual(routeCells.at(-1), [2, 2, 2])
  for (const [index, cell] of routeCells.entries()) {
    assert.ok(cell.every(v => v >= 0 && v <= 2 && Number.isInteger(v)))
    if (index) assert.equal(cell.reduce((sum, v, axis) => sum + Math.abs(v - routeCells[index - 1][axis]), 0), 1)
  }
})

test('default / demo start as human, debug starts with prior forms', () => {
  for (const query of ['', '?demo=1', '?stop=unknown']) {
    assert.equal(entryFor(query).index, 0)
    assert.deepEqual(arrivalForms(entryFor(query).index), ['human'])
  }
  assert.deepEqual(arrivalForms(entryFor('?stop=flood').index), ['human', 'rabbit', 'tortoise'])
  assert.deepEqual(arrivalForms(entryFor('?stop=where-am-i').index), ['human', 'rabbit', 'tortoise', 'prop'])
})

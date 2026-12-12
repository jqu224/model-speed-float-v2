import assert from 'node:assert/strict'
import test from 'node:test'
import { bindViewInput } from '../src/player/view-input.js'

class Surface extends EventTarget {
  clientWidth = 400
  clientHeight = 300
  captured = new Set()
  classList = { add() {}, remove() {} }
  style = { setProperty() {}, removeProperty() {} }
  focus() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 80, height: 80 } }
  hasPointerCapture(id) { return this.captured.has(id) }
  setPointerCapture(id) { this.captured.add(id) }
  releasePointerCapture(id) {
    this.captured.delete(id)
    this.pointer('lostpointercapture', id)
  }
  pointer(type, pointerId, clientX = 0, clientY = 0, button = 0) {
    const event = Object.assign(new Event(type), { pointerId, clientX, clientY, button })
    this.dispatchEvent(event)
  }
}

function setup() {
  const canvas = new Surface(), stick = new Surface()
  const turns = [], steps = []
  const input = bindViewInput({ canvas, stick, active: () => true,
    chase: { rotate: (...angles) => turns.push(angles) }, tap: () => steps.push(true) })
  return { canvas, stick, turns, steps, input }
}

test('a click walks while a mouse drag rotates without setting a walking destination', () => {
  const { canvas, turns, steps } = setup()
  canvas.pointer('pointerdown', 1, 100, 90)
  canvas.pointer('pointermove', 1, 101, 90)
  canvas.pointer('pointerup', 1, 101, 90)
  assert.equal(steps.length, 1)
  assert.equal(turns.length, 0)
  for (const button of [0, 2]) {
    canvas.pointer('pointerdown', 1, 100, 90, button)
    canvas.pointer('pointermove', 1, 140, 60, button)
    canvas.pointer('pointerup', 1, 140, 60, button)
  }
  assert.equal(steps.length, 1)
  assert.ok(turns.length === 2 && turns.every(([yaw, pitch]) => yaw < 0 && pitch < 0))
})

test('one thumb can walk while the other rotates, and interrupted input stops movement', () => {
  const { canvas, stick, turns, steps, input } = setup()
  stick.pointer('pointerdown', 7, 40, 0)
  canvas.pointer('pointerdown', 8, 200, 70)
  canvas.pointer('pointermove', 8, 230, 85)
  assert.equal(input.move.z, -1)
  assert.equal(turns.length, 1)
  input.reset()
  canvas.pointer('pointerup', 8, 230, 85)
  assert.deepEqual(input.move, { x: 0, z: 0 })
  assert.equal(steps.length, 0)
})

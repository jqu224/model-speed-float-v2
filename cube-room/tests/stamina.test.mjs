import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceStamina, initialStamina } from '../src/player/stamina.js'

test('restoration starts half a second after spending and uses a constant rate',()=>{
  let state=advanceStamina(initialStamina(),.5,1)
  assert.equal(state.value,.5)
  state=advanceStamina(state,.4)
  assert.equal(state.value,.5)
  state=advanceStamina(state,.3)
  assert.ok(Math.abs(state.value-.566)<1e-9)
  const next=advanceStamina(state,.2)
  assert.ok(Math.abs(next.value-state.value-.066)<1e-9)
})

test('exhaustion locks spending until the full capacity is recovered',()=>{
  const depleted=advanceStamina(initialStamina(),2,1)
  assert.equal(depleted.value,0)
  assert.equal(depleted.exhausted,true)
  const resting=advanceStamina(depleted,1,1)
  assert.ok(resting.value>0 && resting.exhausted)
  const topped=advanceStamina(resting,4,1)
  assert.equal(topped.value,1)
  assert.equal(topped.exhausted,false)
})

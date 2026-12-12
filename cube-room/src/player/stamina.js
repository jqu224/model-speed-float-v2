export function initialStamina() {
  return { value: 1, exhausted: false, rest: 0 }
}

export function advanceStamina(previous, dt, spend = 0, capacity = 1) {
  const elapsed = Math.max(0, dt)
  if (spend > 0 && !previous.exhausted) {
    const value = Math.max(0, previous.value - (spend * elapsed) / capacity)
    return { value, exhausted: value === 0, rest: 0 }
  }
  const rest = previous.rest + elapsed
  const regenTime = Math.max(0, rest - 0.5) - Math.max(0, previous.rest - 0.5)
  const value = Math.min(1, previous.value + (0.33 * regenTime) / capacity)
  return { value, exhausted: previous.exhausted && value < 1, rest }
}

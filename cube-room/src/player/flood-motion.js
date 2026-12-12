const gravity = 9.81
const pivotY = 2.2
const releaseAngle = Math.PI * 0.86
const clearShaftY = -1.55

export function createFloodMotion() {
  let phase, landed, roll, startX, startY, verticalSpeed, horizontalSpeed, swimming, afloatAtFlip

  function reset() {
    phase = 'standing'
    landed = swimming = afloatAtFlip = false
    roll = startX = startY = verticalSpeed = horizontalSpeed = 0
  }
  reset()

  function capture(cabin, foot) {
    if (phase !== 'standing' || !(cabin.flipInProgress || cabin.flipComplete)) return
    startX = foot.x
    startY = foot.y
    afloatAtFlip = swimming
    phase = 'turning'
  }

  function sampleImmersion(surface, footY, draft, eligible) {
    if (phase === 'turning' && afloatAtFlip) return true
    // Enter and leave at different depths so a crest does not alternate walking and swimming.
    swimming = eligible && surface > draft + (swimming ? 0.06 : 0.20) && (swimming || footY < surface - draft * 0.44)
    return swimming
  }

  function swimVelocity(dt, footY, speedY, surface, draft, rise, dive) {
    // The neutral waterline intersects the active body's displaced volume.
    const target = dive ? 0 : Math.max(0, surface - draft * (rise ? 0.40 : 1))
    const desired = Math.max(-1.85, Math.min(rise ? 2.5 : 1.65, (target - footY) * 3.6))
    return speedY + (desired - speedY) * (1 - Math.exp(-8 * dt))
  }

  function stepThrough(cabin, foot, nextY, speedY) {
    if ((phase !== 'landed' && phase !== 'afloat') || speedY > 0 || !cabin.overOpenHatch(foot.x, foot.z)) return false
    if (nextY > 0 && cabin.sampleWater(foot.x, foot.z) >= 0) return false
    phase = 'dropping'
    swimming = false
    foot.y = nextY
    verticalSpeed = speedY
    return true
  }

  function advance(dt, cabin, foot, reducedMotion, surface, draft, input) {
    if (phase === 'turning') {
      if (afloatAtFlip) {
        // Water stays level during a hull roll. A swimmer has no attachment to the turning floor.
        verticalSpeed = swimVelocity(dt, foot.y, verticalSpeed, surface, draft, input.jump, input.dive)
        foot.y = Math.max(0, Math.min(3, foot.y + verticalSpeed * dt))
        if (cabin.flipComplete) phase = 'afloat'
        return
      }
      const release = reducedMotion ? Math.PI : releaseAngle
      const angle = Math.min(cabin.flipAngle, release)
      const cos = Math.cos(angle), sin = Math.sin(angle)
      foot.x = startX * cos - (startY - pivotY) * sin
      foot.y = pivotY + startX * sin + (startY - pivotY) * cos
      roll = reducedMotion ? 0 : angle
      if (angle < release) return
      phase = 'falling'
      verticalSpeed = 0
      const fallTime = Math.sqrt(2 * Math.max(foot.y, 0.01) / gravity)
      horizontalSpeed = (-startX - foot.x) / fallTime
      return
    }
    if (phase !== 'falling' && phase !== 'dropping') return
    foot.y += verticalSpeed * dt - 0.5 * gravity * dt * dt
    verticalSpeed -= gravity * dt
    if (phase === 'falling') {
      foot.x += horizontalSpeed * dt
      if (!reducedMotion) roll += (Math.PI * 2 - roll) * (1 - Math.exp(-7 * dt))
      if (foot.y > 0 || !cabin.flipComplete) return
      foot.x = -startX
      roll = 0
      if (cabin.overOpenHatch(foot.x, foot.z)) {
        phase = 'dropping'
      } else {
        foot.y = 0
        verticalSpeed = 0
        phase = 'landed'
        landed = true
      }
    }
    if (phase === 'dropping' && foot.y <= clearShaftY) phase = 'escaped'
  }

  return {
    reset, capture, stepThrough, advance, sampleImmersion, swimVelocity,
    get phase() { return phase },
    get landed() { return landed },
    get swimming() { return swimming },
    get roll() { return roll },
    get canExit() { return landed || phase === 'afloat' || phase === 'dropping' || phase === 'escaped' },
    get canWalk() { return phase === 'standing' || phase === 'landed' || phase === 'afloat' },
  }
}

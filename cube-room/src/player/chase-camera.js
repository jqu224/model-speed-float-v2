// The near plane stays inside the door frames, side rails, ceiling beams and rear wall.
const walls = { left: -4.69, right: 4.69, front: -3.19, back: 3.86, floor: 0.23, ceiling: 3.99 }
const defaultPitch = 0
const defaultDistance = 2.35
const alternateAngles = [0, 0.78, -0.78, 1.56, -1.56]

export function createChaseCamera(THREE, camera, { reducedMotion = false, clipCamera } = {}) {
  const { clamp, smoothstep } = THREE.MathUtils
  const anchor = new THREE.Vector3()
  const target = new THREE.Vector3()
  const direction = new THREE.Vector3()
  const shoulderPoint = new THREE.Vector3()
  const alternate = new THREE.Vector3()
  let yaw = 0
  let pitch = defaultPitch
  let distance = defaultDistance
  let lastState
  let landingView = null
  let adjustedDuringFlip = false
  const clipX = (value) => clamp(value, walls.left, walls.right)
  const clipZ = (value) => clamp(value, walls.front, walls.back)

  camera.fov = 78
  camera.near = 0.055
  camera.updateProjectionMatrix()

  function frame(state) {
    const backX = Math.sin(yaw), backZ = Math.cos(yaw)
    const rightX = backZ, rightZ = -backX
    const shoulder = clamp(camera.aspect * 0.32, 0.18, 0.42)
    const x = anchor.x, z = anchor.z
    // Let the boom slide along a wall when only one axis is obstructed.
    let eyeX = clipX(x + backX * distance + rightX * shoulder)
    let eyeZ = clipZ(z + backZ * distance + rightZ * shoulder)
    const clearance = Math.hypot(eyeX - x, eyeZ - z)
    let tight = 1 - smoothstep(clearance, 0.62, 1.25)
    if (tight > 0) {
      // At a corner, use the shoulder with space and look back toward the avatar.
      const sideSpace = (clipX(x + rightX) - x) * rightX + (clipZ(z + rightZ) - z) * rightZ
      const side = sideSpace >= 0.58 ? 1 : -1
      eyeX = clipX(eyeX + rightX * side * tight * 0.86)
      eyeZ = clipZ(eyeZ + rightZ * side * tight * 0.86)
    }

    const reach = Math.hypot(eyeX - x, eyeZ - z)
    const shortForm = state.form === 'tortoise' || state.form === 'prop'
    const eyeLevel = anchor.y + (shortForm ? 0.71 : 0.88)
    const downShaft = state.floodPhase === 'dropping' || state.floodPhase === 'escaped'
    // Keep the lens above the opening as the character falls out of the cabin.
    const eyeFloor = downShaft ? 1.0 : walls.floor
    const eyeY = clamp(eyeLevel + Math.tan(pitch) * reach + tight * 0.32, eyeFloor, walls.ceiling)
    camera.position.set(eyeX, eyeY, eyeZ)
    if (clipCamera) {
      shoulderPoint.set(x, clamp(eyeLevel, walls.floor, walls.ceiling), z)
      const length = camera.position.distanceTo(shoulderPoint)
      clipCamera(shoulderPoint, camera.position)
      let free = camera.position.distanceTo(shoulderPoint)
      if (free < length - 0.01 && free < 1.2) {
        // A shelf or monitor close behind the actor can consume the entire boom.
        // Try looking over it first, then around either side while keeping sight of the shoulder.
        for (const angle of alternateAngles) {
          alternate.set(
            clipX(x + Math.sin(yaw + angle) * distance),
            clamp(eyeY + (angle === 0 ? 1.25 : 0.40), walls.floor, walls.ceiling),
            clipZ(z + Math.cos(yaw + angle) * distance)
          )
          clipCamera(shoulderPoint, alternate)
          const available = alternate.distanceTo(shoulderPoint)
          if (available > free + 0.1) {
            camera.position.copy(alternate)
            free = available
          }
          if (free > 1.45) break
        }
        tight = Math.max(tight, 1 - smoothstep(free, 0.55, 1.35))
      }
    }

    const lead = 0.63 * (1 - tight)
    const offset = shoulder * (1 - tight)
    target.set(
      x - backX * lead + rightX * offset,
      eyeLevel - Math.tan(pitch) * lead,
      z - backZ * lead + rightZ * offset
    )
    const fixture = state.targetPoint
    if (pitch === defaultPitch && Number.isFinite(fixture?.focusHeight)) {
      const dx = fixture.x - camera.position.x, dz = fixture.z - camera.position.z
      const range = Math.hypot(dx, dz)
      if (-(dx * backX + dz * backZ) > range * 0.8) {
        // At the foot of a high control, leave space above its rim even before jumping.
        const approach = 1 - smoothstep(Math.hypot(fixture.x - x, fixture.z - z), 0.28, 1.25)
        const angle = Math.atan2(fixture.focusHeight - camera.position.y, range)
        const tilt = clamp(angle - THREE.MathUtils.degToRad(camera.fov / 2 - 5), 0, 0.26)
        const aimRange = Math.hypot(target.x - camera.position.x, target.z - camera.position.z)
        target.y += aimRange * Math.tan(tilt) * approach
      }
    }
    camera.lookAt(target)
    camera.updateMatrixWorld()
    camera.getWorldDirection(direction)
  }

  function reset(state) {
    yaw = 0
    pitch = defaultPitch
    distance = defaultDistance
    landingView = null
    adjustedDuringFlip = false
    lastState = state
    anchor.copy(state.cameraSubject ?? state.position)
    frame(state)
  }

  function viewOfHatch(state) {
    const dx = state.position.x - state.floodExit.x
    const dz = state.position.z - state.floodExit.z
    const range = Math.hypot(dx, dz)
    const toHatch = Math.atan2(state.position.y + 0.88 - state.floodExit.y, range + distance)
    return {
      yaw: range > 0.05 ? Math.atan2(dx, dz) : yaw,
      pitch: clamp(toHatch + (state.flipComplete ? 0.18 : -0.10), -0.52, 0.55),
    }
  }

  function recenter(state) {
    if (!state.floodExit) return reset(state)
    const view = viewOfHatch(state)
    reset(state)
    yaw = view.yaw
    pitch = view.pitch
    if (state.floodPhase === 'turning' || state.floodPhase === 'falling') adjustedDuringFlip = true
    frame(state)
  }

  function update(dt, state) {
    if (!lastState) return reset(state)
    if (state.floodCanExit && !lastState.floodCanExit && state.floodExit && !adjustedDuringFlip)
      landingView = viewOfHatch(state)
    lastState = state
    // Track horizontal input directly. Only soften the vertical acceleration of jumps.
    const subject = state.cameraSubject ?? state.position
    anchor.x = subject.x
    anchor.z = subject.z
    const reduce = typeof reducedMotion === 'boolean' ? reducedMotion : reducedMotion.matches
    const blend = 1 - Math.exp(-12 * Math.max(dt, 0))
    if (landingView) {
      const turn = Math.atan2(Math.sin(landingView.yaw - yaw), Math.cos(landingView.yaw - yaw))
      const step = reduce ? 1 : 1 - Math.exp(-5 * Math.max(dt, 0))
      yaw += turn * step
      pitch += (landingView.pitch - pitch) * step
      if ((Math.abs(turn) < 0.003 && Math.abs(landingView.pitch - pitch) < 0.003) || reduce)
        landingView = null
    }
    if (reduce) {
      // Keep the horizon steady on short hops and follow only a sustained ascent.
      anchor.y = state.swimming || subject.y < 0 ? subject.y : Math.max(0, subject.y - 0.64)
    } else {
      anchor.y += (subject.y - anchor.y) * blend
    }
    frame(state)
  }

  function rotate(deltaYaw, deltaPitch) {
    landingView = null
    if (lastState?.floodPhase === 'turning' || lastState?.floodPhase === 'falling') adjustedDuringFlip = true
    yaw = (yaw + deltaYaw) % (2 * Math.PI)
    pitch = clamp(pitch + deltaPitch, -0.52, 0.68)
    if (lastState) frame(lastState)
  }

  function zoom(delta) {
    distance = clamp(distance + delta, 1.35, 3.5)
    if (lastState) frame(lastState)
  }

  function movement(x, z) {
    const length = Math.hypot(direction.x, direction.z)
    if (!length) return { x, z }
    const rightX = -direction.z / length, rightZ = direction.x / length
    return { x: rightX * x - rightZ * z, z: rightZ * x + rightX * z }
  }

  return { reset, recenter, update, rotate, zoom, movement }
}

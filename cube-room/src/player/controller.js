import {
  buildHuman,
  buildParcel,
  buildRabbit,
  buildTortoise,
  makeWorkshop,
} from '../room/actors.js'
import { advanceStamina, initialStamina } from './stamina.js'
import { reachesHighButton, speedZone } from '../room/speed-gate.js'
import { createFloodMotion } from './flood-motion.js'

import { createFlight, dock } from './jet-flight.js'

const forms = {
  human: { speed: 2.3, capacity: 1, jump: 3.8, draft: 0.67, headY: 1.03, headZ: 0 },
  rabbit: { speed: 3.4, capacity: 0.85, jump: 5.4, draft: 0.56, headY: 0.87, headZ: 0.13 },
  tortoise: { speed: 1.6, capacity: 1.8, jump: 2.4, draft: 0.17, headY: 0.31, headZ: 0.55 },
  prop: { speed: 1.85, capacity: 1.1, jump: 2.8, draft: 0.37, headY: 0.62, headZ: 0 },
}
const targetIds = ['desk', 'rabbit', 'tortoise', 'panel', 'gravity-digit', 'prop', 'scan', 'jet']
const formCycle = ['human', 'tortoise', 'prop', 'rabbit']

export function createPlayer({ THREE, scene, cabin }) {
  const w = makeWorkshop(THREE)
  const root = w.group(scene)
  root.name = 'player'
  const figure = w.group(root)
  figure.rotation.order = 'ZXY'
  const flight = createFlight()
  const flood = createFloodMotion()
  const models = {
    human: buildHuman(w, figure),
    rabbit: buildRabbit(w, figure),
    tortoise: buildTortoise(w, figure),
    prop: buildParcel(w, figure),
  }
  models.prop.name = 'player-form-prop'
  models.rabbit.name = 'player-form-rabbit'
  const shadowGeometry = new THREE.CircleGeometry(0.35, 24)
  const shadowMaterial = new THREE.MeshBasicMaterial({
    color: 0x08191b,
    transparent: true,
    opacity: 0.43,
    depthWrite: false,
  })
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.016
  shadow.scale.y = 0.76
  root.add(shadow)
  const rippleGeometry = new THREE.RingGeometry(0.23, 0.255, 32)
  const rippleMaterial = new THREE.MeshBasicMaterial({ color: 0xb5faff, transparent: true, depthWrite: false })
  const ripple = new THREE.Mesh(rippleGeometry, rippleMaterial)
  ripple.rotation.x = -Math.PI / 2
  scene.add(ripple)
  let rippleAge = 1
  const particles = w.group(root)
  for (let i = 0; i < 12; i++) {
    w.piece(particles, 'box', [0, 0.4, 0], [0.041, 0.061, 0.041], i % 2 ? 0x82e9ff : 0x1d95ff, true)
  }
  const contactBounds = new THREE.Box3()
  const hatchMarker = new THREE.Vector3()
  const digitPosition = new THREE.Vector3()
  const head = new THREE.Vector3()
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let form = 'human',
    unlocked = new Set(['human'])
  let stamina = initialStamina(),
    y = 0,
    velocityY = 0,
    gait = 0
  let touch = null,
    destination = null,
    sparks = 0,
    lastPropRevision = -1
  let activeId = 'staff-only',
    lastState = null
  function setForm(next) {
    if (!forms[next] || !unlocked.has(next)) return false
    if (next !== form) {
      sparks = reduced?.matches ? 0 : 0.45
      models[form].rotation.x = 0
    }
    form = next
    for (const [id, model] of Object.entries(models)) model.visible = id === form
    return true
  }
  function cycle() {
    const available = formCycle.filter((id) => unlocked.has(id))
    const nextIndex = (available.indexOf(form) + 1) % available.length
    setForm(available[nextIndex])
  }
  function enter(id, options = {}) {
    activeId = id
    if (options.unlockedForms) {
      unlocked = new Set([
        'human',
        ...Array.from(options.unlockedForms).filter((key) => Object.hasOwn(forms, key)),
      ])
    }
    if (id !== 'staff-only' && id !== 'home' && id !== 'ending') unlocked.add('rabbit')
    if (['flood', 'overweight', 'where-am-i'].includes(id)) unlocked.add('tortoise')
    const initialForm = id === 'staff-only' || id === 'ending' || id === 'home' ? 'human' : 'rabbit'
    setForm(initialForm)
    root.position.set(id === 'staff-only' ? -1.65 : 0, 0, id === 'staff-only' ? 0.65 : 1.8)
    figure.rotation.y = Math.PI
    figure.rotation.z = 0
    models.rabbit.rotation.x = 0
    figure.position.y = y = velocityY = 0
    flight.reset()
    figure.scale.setScalar(1)
    flood.reset()
    ripple.visible = false
    rippleAge = 1
    shadow.visible = true
    stamina = initialStamina()
    destination = null
    touch = null
    sparks = 0
    lastState = null
  }
  function moveTo(x, z) {
    if (flight.active || !Number.isFinite(x) || !Number.isFinite(z) || !flood.canWalk) return
    destination = cabin.constrain(x, z)
  }
  function nearby() {
    if (!flood.canWalk) return { target: null, targetPoint: null }
    let targetPoint = null,
      distance = Infinity
    for (const id of targetIds) {
      if (id === 'jet') {
        if (activeId !== 'where-am-i' || targetPoint?.id === 'scan') continue
        const a = cabin.getTarget('jet')
        if (a && Math.hypot(root.position.x-dock.x,root.position.z-dock.z) <= 1.32) {
          targetPoint = a
          distance = 0
        }
        continue
      }
      const isTouchTarget = id === 'rabbit' || id === 'tortoise' || id === 'prop'
      const radius = isTouchTarget ? 0.81 : id === 'scan' ? 0.96 : 1.28
      for (const a of cabin.getTargets(id)) {
        if (isTouchTarget && Math.abs(y - a.y) > 0.85) continue
        if (id === 'gravity-digit') {
          cabin.getMarkerPosition(id, digitPosition)
          if (Math.abs(y + 0.55 - digitPosition.y) > 0.68) continue
        }
        const d = Math.hypot(root.position.x - a.x, root.position.z - a.z)
        if (d <= radius && d < distance) {
          targetPoint = a
          distance = d
        }
      }
    }
    return { target: targetPoint?.id ?? null, targetPoint }
  }
  function update(dt, input = {}) {
    dt = Math.max(0, Math.min(dt, 0.09))
    if (!flight.active && activeId === 'where-am-i' && input.interact && form === 'rabbit' && nearby().target === 'jet') {
      destination = null
      velocityY = 0
      flight.board(root.position)
    }
    if (flight.active) {
      const ride = flight.update(dt,input,reduced?.matches)
      root.position.set(ride.x,ride.y,ride.z)
      y = ride.y
      figure.rotation.y = Math.PI
      figure.scale.setScalar(1-.44*ride.seated)
      figure.position.y = .119*ride.seated
      shadow.position.y = .016-y
      shadowMaterial.opacity = .43/(1+y)
      particles.visible = false
      lastState = {...lastState, form, flight:ride.phase, jetPitch:ride.pitch,
        target:ride.phase ? null : 'jet', targetPoint:null, scanning:false,
        position:{x:ride.x,y,z:ride.z}, airborne:y>.02, jumping:false, justJumped:false,
        speed:0, cameraSubject:{x:ride.x,y:y-.45*ride.seated,z:ride.z}}
      return lastState
    }
    const inFlood = activeId === 'flood'
    if (inFlood) flood.capture(cabin, root.position)
    const canWalk = flood.canWalk
    let waterLevel = inFlood ? cabin.sampleWater(root.position.x, root.position.z) : 0
    const wasWading = canWalk && waterLevel > y
    if (!canWalk) destination = null
    let dx = input.x || 0,
      dz = input.z || 0
    const manuallyMoving = Math.hypot(dx, dz) > 0.06
    if (manuallyMoving) destination = null
    if (destination) {
      dx = destination.x - root.position.x
      dz = destination.z - root.position.z
      if (Math.hypot(dx, dz) < 0.07) {
        destination = null
        dx = dz = 0
      }
    }
    if (canWalk && input.cycle) cycle()
    const stats = forms[form]
    const sprint = !!input.sprint && form !== 'tortoise' && !stamina.exhausted
    const drag = flood.swimming ? 0.65 : wasWading ? 1 - Math.min((waterLevel - y) * 0.40, 0.38) : 1
    const intendedSpeed = stats.speed * (sprint ? 1.78 : 1) * drag
    const dist = Math.hypot(dx, dz)
    let speed = 0
    if (canWalk && dist > 0.001 && dt > 0) {
      const step = destination
        ? Math.min(dist, intendedSpeed * dt)
        : intendedSpeed * dt * Math.min(1, dist)
      const oldX = root.position.x,
        oldZ = root.position.z
      const next = cabin.constrain(oldX + (dx / dist) * step, oldZ + (dz / dist) * step)
      root.position.set(next.x, y, next.z)
      speed = Math.hypot(next.x - oldX, next.z - oldZ) / dt
      if (speed < 0.025 && destination) destination = null
      figure.rotation.y = Math.atan2(dx, dz)
    }
    if (inFlood && speed) waterLevel = cabin.sampleWater(root.position.x, root.position.z)
    const swimming = flood.sampleImmersion(waterLevel, y, stats.draft, inFlood && canWalk)
    const justJumped =
      canWalk && !swimming && !!input.jumpPressed && dt > 0 && y <= 0.002 && velocityY <= 0 && !stamina.exhausted
    if (justJumped) velocityY = stats.jump
    const baseGravity = 9.81
    if (!canWalk) {
      flood.advance(dt, cabin, root.position, reduced?.matches, waterLevel, stats.draft, input)
      y = root.position.y
      velocityY = 0
    } else {
      if (swimming) {
        velocityY = flood.swimVelocity(dt, y, velocityY, waterLevel, stats.draft, input.jump, input.dive)
      } else if (activeId === 'overweight') {
        const thrust = input.jump && !stamina.exhausted ? 1.5 : -0.65
        velocityY = THREE.MathUtils.damp(velocityY, thrust, 3, dt)
      } else {
        const gravity = activeId === 'speed-limit' ? baseGravity / 6 : baseGravity
        velocityY -= gravity * dt
      }
      const nextY = y + velocityY * dt
      if (inFlood && flood.stepThrough(cabin, root.position, nextY, velocityY)) {
        y = root.position.y
      } else {
        y = THREE.MathUtils.clamp(nextY, 0, 3)
        if (!y || y >= 3) velocityY = 0
        root.position.y = y
      }
    }
    const verticalEffort = y > 0.01 && (input.jump || (swimming && input.dive))
    const spend = (speed > 0.08 && sprint ? 0.45 : 0) + (verticalEffort ? 0.16 : 0)
    stamina = advanceStamina(stamina, dt, spend, stats.capacity)
    const { target, targetPoint } = nearby()
    const contact = ['rabbit', 'tortoise', 'prop'].includes(target) ? target : null
    if (contact === 'prop' && cabin.propRevision !== lastPropRevision) {
      const generated = cabin.createPropAvatar()
      if (generated) {
        figure.remove(models.prop)
        models.prop = generated
        generated.name = 'player-form-prop'
        generated.visible = form === 'prop'
        figure.add(generated)
      }
      lastPropRevision = cabin.propRevision
    }
    if (contact && contact !== touch && (contact === 'rabbit' || unlocked.has('rabbit'))) {
      unlocked.add(contact)
      setForm(contact)
    }
    touch = contact
    gait += speed * dt * 4.7
    const bob = reduced?.matches || swimming ? 0 : Math.min(speed, 1) * Math.abs(Math.sin(gait)) * 0.07
    figure.rotation.z = flood.roll
    figure.position.y = bob
    let swimPitch = 0
    if (swimming) {
      const fx = Math.sin(figure.rotation.y) * 0.28, fz = Math.cos(figure.rotation.y) * 0.28
      const fore = cabin.sampleWater(root.position.x + fx, root.position.z + fz)
      const aft = cabin.sampleWater(root.position.x - fx, root.position.z - fz)
      const wavePitch = reduced?.matches ? 0 : THREE.MathUtils.clamp(Math.atan2(aft - fore, 0.56), -0.15, 0.15)
      const stroke = input.dive ? 0.49 : input.jump ? -0.15 : 0.19 + Math.min(speed, 1) * 0.13
      swimPitch = wavePitch + (form === 'rabbit' || form === 'human' ? stroke : stroke * 0.18)
    }
    models[form].rotation.x = THREE.MathUtils.damp(models[form].rotation.x, swimPitch, 7, dt)
    shadow.visible = y >= 0 && (flood.canWalk || flood.phase === 'falling') && !wasWading
    shadow.position.y = 0.016 - y
    shadow.scale.set(1 + y * 0.075, 0.76 + y * 0.055, 1)
    shadowMaterial.opacity = 0.43 / (1 + Math.max(0, y))
    const wet = inFlood && (flood.canWalk || flood.swimming) && y < waterLevel
    const wading = wet && !flood.swimming
    let submerged = false
    if (wet) {
      models[form].localToWorld(head.set(0, forms[form].headY, forms[form].headZ))
      submerged = head.y < cabin.sampleWater(head.x, head.z)
    }
    rippleAge += dt
    if (wet && !submerged && !reduced?.matches && ((!wasWading && velocityY < 0) || (speed > 0.1 && rippleAge >= 0.52))) {
      ripple.position.set(root.position.x, waterLevel + 0.018, root.position.z)
      rippleAge = 0
    }
    ripple.visible = inFlood && flood.canWalk && rippleAge < 0.52
    if (ripple.visible) {
      ripple.position.y = cabin.sampleWater(ripple.position.x, ripple.position.z) + 0.018
      ripple.scale.setScalar(1 + rippleAge * 2.35)
      rippleMaterial.opacity = 0.60 * (1 - rippleAge / 0.52)
    }
    sparks = Math.max(0, sparks - dt)
    particles.visible = sparks > 0
    if (sparks > 0) {
      const progress = 1 - sparks / 0.45
      for (let i = 0; i < particles.children.length; i++) {
        const angle = (i * Math.PI) / 6,
          rad = 0.14 + progress * 0.54
        particles.children[i].position.set(
          Math.cos(angle) * rad,
          0.3 + progress * (0.35 + (i % 3) * 0.16),
          Math.sin(angle) * rad
        )
      }
    }
    const x = root.position.x,
      z = root.position.z
    const exit = inFlood ? cabin.getMarkerPosition('flood-hatch', hatchMarker) : null
    let panelReachable = false
    if (activeId === 'speed-limit' && target === 'panel' && form === 'rabbit' && y > 0.02) {
      models.rabbit.updateWorldMatrix(true, true)
      panelReachable = models.rabbit.children.some((part) =>
        reachesHighButton(contactBounds.setFromObject(part, true))
      )
    }
    lastState = {
      form,
      unlockedForms: [...unlocked],
      speed,
      stamina: stamina.value,
      exhausted: stamina.exhausted,
      target,
      targetPoint,
      touching: touch,
      position: { x, y, z },
      cameraSubject: flood.roll ? { x: x - 0.72 * Math.sin(flood.roll), y: y + 0.72 * (Math.cos(flood.roll) - 1), z } : undefined,
      airborne: !flood.swimming && (y > 0.02 || flood.phase === 'dropping'),
      jumping: !flood.swimming && y > 0.02,
      justJumped,
      panelReachable,
      inSpeedZone: activeId === 'speed-limit' && z >= speedZone.far && z <= speedZone.near,
      passedSpeedZone: activeId === 'speed-limit' && z < speedZone.far,
      flight: null,
      scanning: activeId === 'where-am-i' && target === 'scan',
      flipComplete: cabin.flipComplete,
      floodPhase: inFlood ? flood.phase : null,
      floodLanded: inFlood && flood.landed,
      floodCanExit: inFlood && flood.canExit,
      floodEscaped: inFlood && flood.phase === 'escaped',
      floodExit: exit ? { x: exit.x, y: exit.y, z: exit.z } : null,
      wading,
      swimming: flood.swimming,
      submerged,
      deskMoved: cabin.deskMoved,
    }
    return lastState
  }
  function dispose() {
    root.removeFromParent()
    ripple.removeFromParent()
    rippleGeometry.dispose()
    rippleMaterial.dispose()
    shadowGeometry.dispose()
    shadowMaterial.dispose()
    w.dispose()
  }
  enter('staff-only')
  return {
    enter,
    update,
    setForm,
    moveTo,
    dispose,
    get state() {
      return lastState
    },
  }
}

import * as T from 'three'
import { celebrate } from './game/celebration.jsx'
import { createArrival } from './venue/arrival.js'
import { lightHall } from './venue/lighting.js'
import { loadVenue } from './venue/index.js'
import {
  createAvatar,
  animateAvatar,
  registerMech,
  movePlayer,
  followCamera,
} from './player/hall-player.js'
import { bindViewInput } from './player/view-input.js'
import { createWater } from './environment/water.js'
import { createOverlay } from './ui/hall.js'
import { route, forms } from './game/contracts.js'
import { addExhibits, exploreAction } from './game/explore.js'
import { placeProps } from './game/props.js'
import { createEarly } from './stops/early.js'
import { createLate } from './stops/late.js'

const canvas = document.querySelector('#game')
const params = new URLSearchParams(location.search)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = T.MathUtils.clamp
const keys = new Set()
const input = { yaw: 0, pitch: 0.22, distance: 3.2 }
const scene = new T.Scene()
const shadow = new T.Mesh(
  new T.PlaneGeometry(1.12, 0.84),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v; void main(){float a=1.-smoothstep(.05,.5,length(v-.5)); gl_FragColor=vec4(.025,.035,.055,.33*a);}',
  }),
)
shadow.rotation.x = -Math.PI / 2
scene.add(shadow)
const camera = new T.PerspectiveCamera(62, 1, 0.035, 95)
const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const saveKey = 'mosu.complete.v1'
let unlocked = false
try {
  unlocked = localStorage.getItem(saveKey) === '1'
} catch {}
let venue, water, renderer, view, state, avatar, clone, props, audio
let index = 0,
  finished = false,
  message = '',
  until = 0,
  progress = 0
let celebrating = false
let selected,
  lastGoal,
  idle = 0,
  exitTime = 0,
  flipTime = 0
const explore = document.getElementById('explore')
explore.addEventListener('click', (event) => {
  const action = event.target.dataset.action
  if (!unlocked || !action) return
  exploreAction(state, action)
  canvas.focus()
})
const overlay = createOverlay({
  press,
  release,
  restart: () => start(index),
  select: (i) => {
    if (unlocked || i === 0) start(i)
  },
  sound(enabled) {
    if (enabled) {
      audio ??= new AudioContext()
      audio.resume()
      tone(550)
    } else audio?.suspend()
  },
})

function tone(hz, delay = 0) {
  if (audio?.state !== 'running') return
  const when = audio.currentTime + delay
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.06, when)
  gain.gain.exponentialRampToValueAtTime(0.001, when + 0.42)
  osc.frequency.value = hz
  osc.connect(gain).connect(audio.destination)
  osc.start(when)
  osc.stop(when + 0.45)
}

function notice(text) {
  message = text
  until = performance.now() + 3000
}

function change(form) {
  if (avatar) scene.remove(avatar)
  avatar = createAvatar(form)
  // Static shadows belong to the venue. The player has a moving contact shadow.
  avatar.traverse((node) => {
    node.castShadow = false
  })
  scene.add(avatar)
  Object.assign(state.p, { form, vx: 0, vy: 0, vz: 0, jumpHeld: false })
  tone(form === 'rabbit' ? 360 : 720)
  idle = 0
}

function leaveClone() {
  if (clone) scene.remove(clone)
  const p = state.p
  state.clone = { ...p }
  clone = createAvatar(p.form)
  clone.position.set(p.x, p.y, p.z)
  clone.rotation.y = p.yaw
  scene.add(clone)
  change('rabbit')
}

function resetPosition() {
  const spawn = state.stage.spawn
  Object.assign(state.p, { y: 0, yaw: 0, vx: 0, vy: 0, vz: 0, grounded: true, ...spawn })
  Object.assign(input, {
    yaw: state.p.yaw,
    pitch: index === 3 ? 0.16 : 0.22,
    distance: index === 3 ? 2.55 : 3.2,
  })
  camera.userData.hallReach = 0
}

function resetInput() {
  keys.clear()
  selected = null
  progress = 0
  view?.reset()
}

function start(i) {
  if (!venue || !route[i]) return
  resetInput()
  if (props) {
    scene.remove(props.root)
    props.dispose()
  }
  if (clone) scene.remove(clone)
  clone = null
  index = i
  finished = false
  idle = exitTime = flipTime = until = 0
  lastGoal = null
  const stage = i < 4 ? createEarly(i,venue.anchors.get('entrance-sign').position) : createLate(i)
  explore.hidden = !unlocked
  explore.open = false
  if (unlocked) addExhibits(stage)
  renderer.shadowMap.needsUpdate = true
  venue.root.rotation.z = 0
  venue.root.position.y = 0
  venue.anchors.get('stools').visible = true
  const world = { bounds: venue.bounds, height: venue.height, water: 0, obstacles: venue.obstacles }
  state = {
    stage,
    world,
    p: {},
    items: Object.fromEntries(stage.items.map((item) => [item.id, item])),
    elapsed: 0,
    clone: null,
    flip: false,
    open: false,
    notice,
    change,
    leaveClone,
    resetPosition,
  }
  resetPosition()
  change('rabbit')
  props = placeProps(scene, stage.items)
  stage.update(state, 0)
  if (i === 3) notice('获得注水能力 · 在水阀旁按 F')
  if (i === 4) notice('获得飞翔能力 · 找到海鸥')
  if (i === 5) notice('获得实体分身 · 在踏板上按 F')
  if (params.has('debug')) window.hall = { state, venue, input, camera, scene, start, renderer }
}

function lookAtGoal() {
  const goal = state.stage.guide?.(state) ?? state.items[state.stage.goal]
  if (!goal) return
  const p = state.p
  input.yaw = Math.atan2(p.x - goal.x, p.z - goal.z)
  input.pitch = clamp(Math.atan2(p.y + 0.75 - (goal.y || 0), horizontal(p, goal)) + 0.08, -0.9, 0.55)
}

const sight = new T.Ray()
const box = new T.Box3()
const end = new T.Vector3()
const hit = new T.Vector3()
function visibleTarget(item) {
  const p = state.p
  sight.origin.set(p.x, p.y + 0.68, p.z)
  end.set(item.x, (item.y || 0) + 0.32, item.z)
  const length = end.distanceTo(sight.origin)
  sight.direction.subVectors(end, sight.origin).normalize()
  return !state.world.obstacles.some((o) => {
    box.min.set(o.minX, 0, o.minZ)
    box.max.set(o.maxX, o.height, o.maxZ)
    return (
      !box.containsPoint(sight.origin) &&
      !box.containsPoint(end) &&
      sight.intersectBox(box, hit) &&
      hit.distanceTo(sight.origin) < length - 0.08
    )
  })
}

function nearest(model) {
  const { p, stage } = state
  let best,
    score = Infinity
  for (const item of stage.items) {
    if (item.hidden || (model ? item.kind !== 'model' : !['valve', 'pad', 'point'].includes(item.kind)))
      continue
    const distance = horizontal(item, p)
    const dy = Math.abs((item.y || 0) - p.y)
    if (dy > 1.55 || distance > (model ? 2.25 : 1.55)) continue
    const facing =
      ((p.x - item.x) * Math.sin(input.yaw) + (p.z - item.z) * Math.cos(input.yaw)) /
      Math.max(distance, 0.01)
    if (item.anchor === 'print-jet' && state.stage.goal === 'mech') continue
    if (model && ((distance > 0.48 && facing < 0.45) || !visibleTarget(item))) continue
    const weight = distance + dy * 0.25 - (model ? facing * 3 : 0.1)
    if (weight < score) {
      best = item
      score = weight
    }
  }
  return best
}

function press(code) {
  if (!state || overlay.paused() || finished || exitTime || keys.has(code)) return
  keys.add(code)
  if (code === 'KeyB') {
    selected = nearest(true)
    progress = 0
  }
  if (code === 'KeyF') {
    const target = nearest(false)
    if (target) {
      state.stage.interact(state, target)
      tone(480)
    } else idle = 30
  }
  if (code === 'KeyH') {
    idle = 40
    until = 0
  }
  if (code === 'KeyQ') lookAtGoal()
  if (code === 'KeyR') start(index)
}

function release(code) {
  if (code === 'KeyB' && keys.has(code)) {
    if (progress < 0.35 && state.p.form !== 'rabbit' && !exitTime) change('rabbit')
    progress = 0
    selected = null
  }
  keys.delete(code)
}

function bindControls() {
  view = bindViewInput({
    canvas,
    stick: document.querySelector('#stick'),
    active: () => !finished && !overlay.paused(),
    chase: {
      rotate(dx, dy) {
        input.yaw += dx
        input.pitch = clamp(input.pitch + dy, -1.12, 1.3)
      },
      zoom(amount) {
        input.distance = clamp(input.distance + amount * 2, 1.3, 6)
      },
    },
    tap: () => {},
  })
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || overlay.paused()) return
    if (event.code === 'Space') event.preventDefault()
    if (!event.repeat) press(event.code)
  })
  window.addEventListener('keyup', (event) => release(event.code))
  window.addEventListener('blur', resetInput)
  document.addEventListener('visibilitychange', resetInput)
  document.addEventListener(
    'beforetoggle',
    (e) => {
      if (e.target instanceof HTMLDialogElement) resetInput()
    },
    true,
  )
}

function invert(dt) {
  const { world, p } = state
  const duration = reduced.matches ? 0.01 : 1.65
  flipTime = Math.min(duration, flipTime + dt)
  const t = flipTime / duration
  const angle = Math.PI * t * t * (3 - 2 * t)
  venue.root.rotation.z = angle
  venue.root.position.y = (world.height * (1 - Math.cos(angle))) / 2
  if (t === 1 && !state.inverted) {
    state.inverted = true
    renderer.shadowMap.needsUpdate = true
    world.obstacles = venue.obstacles
      .filter((o) => o.height > 4)
      .map((o) => ({
        ...o,
        minX: -o.maxX,
        maxX: -o.minX,
      }))
    p.y = world.height - 1.2
    p.vy = 0
    lookAtGoal()
  }
}

function advance(dt) {
  const { p, world, stage } = state
  state.elapsed += dt
  idle += dt
  input.forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS')) - view.move.z
  input.right = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + view.move.x
  input.jump = keys.has('Space')
  input.dive = keys.has('KeyX')
  if (keys.has('ArrowLeft')) input.yaw += dt * 2
  if (keys.has('ArrowRight')) input.yaw -= dt * 2
  if (keys.has('KeyB') && progress < 1) {
    progress = Math.min(1, progress + dt / 0.6)
    if (selected && nearest(true) !== selected) selected = null
    if (progress === 1) {
      if (selected) change(selected.form)
      else notice('靠近模型，对准后按住 B')
    }
  }
  movePlayer(p, input, world, dt)
  const previousWater = world.water
  stage.update(state, dt)
  if (state.fillTarget !== undefined) {
    world.water = previousWater + clamp(state.fillTarget - previousWater, -dt * 0.65, dt * 0.65)
  }
  if (state.cleared && venue.anchors.get('stools').visible) {
    venue.anchors.get('stools').visible = false
    renderer.shadowMap.needsUpdate = true
    world.obstacles = world.obstacles.filter((o) => o.itemId !== 'stools')
  }
  if (state.flip && !state.inverted) invert(dt)
  if (lastGoal !== stage.goal) {
    if (lastGoal && index === 4) tone(520 + stage.items.filter((item) => item.passed).length * 110)
    idle = 0
    lastGoal = stage.goal
  }
  if (!state.open || (state.flip && !state.inverted)) return
  const exit = stage.items.find((i) => !i.hidden && ['hatch', 'vortex'].includes(i.kind))
  if (!exit) return
  const vortex = exit.kind === 'vortex'
  if (
    horizontal(p, exit) < (vortex ? 1.55 : 0.84) &&
    Math.abs(p.y - (exit.y || 0)) < (vortex ? 1.5 : 0.96)
  ) {
    exitTime = 0.01
    state.exit = exit
    resetInput()
    tone(880)
  }
}

function transition(dt) {
  exitTime += dt
  const { p, exit } = state
  p.x = T.MathUtils.damp(p.x, exit.x, 6, dt)
  p.z = T.MathUtils.damp(p.z, exit.z, 6, dt)
  if (exit.kind === 'vortex') {
    p.y -= dt * 1.5
    p.yaw += dt * 6
  }
  avatar.scale.setScalar(Math.max(0.01, 1 - exitTime * 1.25))
  if (exitTime < 0.42) return
  celebrating = true
  const notes = index === 6 ? [392, 494, 587, 784, 988, 1175, 1568] : [440, 554, 659, 880]
  notes.forEach((hz, i) => tone(hz, i * (index === 6 ? 0.18 : 0.105)))
  celebrate(index, reduced.matches, finishStage)
}

function finishStage() {
  celebrating = false
  if (index < 6) start(index + 1)
  else {
    finished = unlocked = true
    try {
      localStorage.setItem(saveKey, '1')
    } catch {}
    draw(0)
  }
}

function draw(dt) {
  const { stage, p, world, elapsed, items } = state
  shadow.visible = p.y < 1.35
  shadow.position.set(p.x, 0.022, p.z)
  avatar.position.set(p.x, p.y, p.z)
  avatar.rotation.y = p.yaw
  animateAvatar(avatar, p, elapsed, Math.hypot(p.vx, p.vz) > 0.1)
  followCamera(camera, p, input, world, dt)
  const model = nearest(true)
  props.update(state, reduced.matches ? 0 : elapsed, model, idle)
  const duck = items.duck
  const anchor = items.drain || stage.items.find((i) => i.kind === 'valve')
  const whirlpool = stage.items.find((i) => i.kind === 'vortex' && !i.hidden)
  water.update({
    time: elapsed,
    level: world.water,
    duck,
    anchor,
    whirlpool: state.inverted ? whirlpool : null,
  })
  water.render()
  const action = nearest(false)
  let prompt = action && stage.prompt ? 'F ' + stage.prompt : ''
  if (model && model.form !== p.form)
    prompt = (prompt ? prompt + ' · ' : '') + '按住 B 复制' + forms[model.form]
  const hint = idle > 22 ? stage.hint : idle > 12 ? '点「看目标」转向下一处线索' : ''
  overlay.update({
    index,
    title: route[index][1],
    form: forms[p.form],
    prompt,
    hint: hint || '',
    notice: performance.now() < until ? message : '',
    progress: selected ? progress : 0,
    finished,
    unlocked,
  })
}

async function run() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  scene.background = new T.Color(0xe6f1f8)
  scene.add(new T.HemisphereLight(0xfff8ef, 0xdad8d4, 1.95))
  const sun = new T.DirectionalLight(0xfff4e4, 1.38)
  sun.position.set(5, 9, 4)
  scene.add(sun)
  const resize = () => {
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 1 ? 79 : 62
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  window.addEventListener('resize', resize)
  resize()
  venue = await loadVenue()
  scene.add(venue.root)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.1, far: 48 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.026
  sun.position.set(9, 24, 7)
  venue.root.traverse((mesh) => {
    if (!mesh.isMesh) return
    mesh.receiveShadow = true
    mesh.castShadow = !mesh.material.transparent && mesh.parent.name !== '建筑外壳'
  })
  lightHall(venue)
  registerMech(venue.anchors.get('print-mech'))
  water = createWater(scene, renderer, camera)
  const requested = route.findIndex(([id]) => id === params.get('stop'))
  let arrival
  function begin(){
    arrival = null
    resize()
    bindControls()
    start(Math.max(0,requested))
  }
  if(requested>0) begin()
  else arrival=createArrival(venue,camera,reduced,begin)
  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const dt = clamp((now - last) / 1000, 0, 0.1)
    last = now
    if (arrival) {
      arrival(now)
      if (arrival) {
        renderer.render(scene,camera)
        return
      }
    }
    if (celebrating) return
    if (overlay.paused() || finished) {
      if (keys.size) resetInput()
      return
    }
    if (exitTime) transition(dt)
    else advance(dt)
    draw(dt)
  })
}
run().catch((error) => {
  console.error(error)
  overlay.error('大厅加载失败，请刷新重试')
})

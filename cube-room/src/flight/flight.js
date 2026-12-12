import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import plane from './red-plane.glb'
import figure from './mecha.glb'
import { buildRabbit, makeWorkshop } from '../room/actors.js'
import { newCourse, checkpoints, turn, goal } from './course.js'
import './flight.css'

function controls(canvas) {
  const home = canvas.parentElement
  const dialog = document.createElement('dialog')
  dialog.className = 'flight'
  dialog.setAttribute('aria-label', '蓝兔飞行挑战')
  dialog.innerHTML = `<div class="instruments"><div><strong>模型停机坪</strong><p role="status">用方向键或 WASD 靠近红色飞机</p></div><output></output></div>
 <footer><button class="board" hidden>按 J 登机</button><nav aria-label="操纵方向"><button class="hop" type="button">跳</button></nav></footer>`
  document.body.append(dialog)
  const board = dialog.querySelector('.board'),
    hop = dialog.querySelector('.hop'),
    keys = new Set()
  const arrows = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']
  const message = dialog.querySelector('p'),
    title = dialog.querySelector('strong'),
    score = dialog.querySelector('output')
  const names = ['左', '上', '下', '右']
  arrows.forEach((code, i) => {
    const button = document.createElement('button')
    button.textContent = '←↑↓→'[i]
    button.setAttribute('aria-label', names[i])
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId)
      keys.add(code)
    }
    button.onlostpointercapture = () => keys.delete(code)
    dialog.querySelector('nav').append(button)
  })
  function key(e) {
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
    const code = arrows[['KeyA', 'KeyW', 'KeyS', 'KeyD'].indexOf(e.code)] || e.code
    if (code === 'Space' && !hop.hidden) {
      e.preventDefault()
      if (e.type === 'keydown' && !e.repeat) hop.click()
      return
    }
    if ((code === 'KeyJ' || code === 'KeyF') && e.type === 'keydown' && !e.repeat && !board.hidden) board.click()
    if (!arrows.includes(code)) return
    e.preventDefault()
    if (e.type === 'keydown') keys.add(code)
    else keys.delete(code)
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  dialog.oncancel = (e) => e.preventDefault()
  const clear = () => keys.clear()
  window.addEventListener('blur', clear)
  const label = canvas.getAttribute('aria-label')
  canvas.setAttribute('aria-label', '方向键移动，靠近红色飞机按 J 登机，穿过光环得分')
  dialog.prepend(canvas)
  dialog.showModal()
  return {
    board,
    hop,
    keys,
    title,
    message,
    score,
    close() {
      window.removeEventListener('blur', clear)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      home.prepend(canvas)
      canvas.setAttribute('aria-label', label)
      dialog.close()
      dialog.remove()
    },
  }
}

export function launchFlight(renderer, tone, reduced) {
  const canvas = renderer.domElement,
    ui = controls(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.05, 230)
  scene.background = new T.Color(0x78bddd)
  scene.fog = new T.FogExp2(0xb5deef, 0.016)
  const sun = new T.DirectionalLight(0xffeed7, 2.25)
  sun.position.set(-6, 12, 6)
  scene.add(sun, new T.HemisphereLight(0xf5fbff, 0xa8b4ce, 1.7))
  const w = makeWorkshop(T),
    pad = w.group(scene),
    pilot = buildRabbit(w, pad),
    rig = w.group(scene)
  const box = (p, x, y, z, a, b, c, color, lit = false) => w.piece(p, 'box', [x, y, z], [a, b, c], color, lit)
  const steel = 0x34475b,
    light = 0x60f5ff
  box(pad, 0, -0.32, 0, 13, 0.62, 11, steel)
  for (let i = -6; i <= 6; i++) box(pad, i, 0, 0, 0.985, 0.03, 10.9, 0x516178)
  for (const s of [-1, 1]) {
    box(pad, -1 + 2.55 * s, 0.026, 0, 0.07, 0.02, 10, light, true)
    for (let j = -4; j <= 4; j++) box(pad, -1 + 2.33 * s, 0.03, j, 0.18, 0.02, 0.44, 0xffbf41)
  }
  box(pad, -1, 0.12, 0, 2.9, 0.22, 2.2, 0x253247)
  box(pad, -1, 0.48, 0, 0.22, 0.7, 0.23, steel)
  box(pad, 2.55, 0.12, 0, 3.9, 0.22, 2.5, 0x253247)
  pilot.position.set(-1, 0.03, 3.5)
  rig.position.set(-1, 1.18, 0)
  const loader = new GLTFLoader()
  let ready = false,
    mode = 'walk',
    seconds = 0,
    a = 0,
    x = 0,
    y = 0
  const advance = newCourse()
  Promise.all([plane, figure].map((data) => loader.parseAsync(data.slice().buffer, '')))
    .then(([jet, mech]) => {
      rig.add(jet.scene)
      mech.scene.position.set(2.55, 0.23, 0)
      mech.scene.rotation.y = -0.3
      mech.scene.scale.setScalar(1.2)
      pad.add(mech.scene)
      ready = true
    })
    .catch((error) => {
      ui.message.textContent = '载具加载失败，请刷新重试'
      console.error(error)
    })
  const radius = 30
  function place(obj, angle, dx, dy) {
    obj.position.set((radius + dx) * Math.cos(angle) - radius - 1, 10 + dy, -(radius + dx) * Math.sin(angle))
    obj.rotation.y = angle
  }
  const skyline = w.group(scene)
  for (let i = 0; i < 96; i++) {
    const r = 51 + 16 * Math.sin(i * 83) ** 2,
      h = 7 + 15 * Math.sin(13 * i) ** 2
    const tower = w.group(skyline, [r * Math.cos((i * turn) / 96) - 31, -15, r * Math.sin((i * turn) / 96)])
    box(tower, 0, h / 2, 0, 3.3, h, 3.3, i % 2 ? 0x617e96 : 0x486782)
    box(tower, 0, h - 0.5, 0, 3.4, 0.18, 3.4, light, true)
  }
  box(scene, -31, -15, 0, 220, 0.2, 220, 0x447e9c)
  for (let i = 0; i < 13; i++) {
    const h = 8 + 12 * Math.abs(Math.sin(i * 54))
    box(scene, -31 + 9 * Math.cos(i * 3), h / 2 - 14, 9 * Math.sin(i * 3), 4, h, 4, steel)
  }
  const hoops = checkpoints.map(([dx, dy], i) => {
    const ring = new T.Mesh(
      new T.TorusGeometry(2.55, 0.14, 10, 56),
      new T.MeshBasicMaterial({ color: 0xffcb41 }),
    )
    place(ring, ((i + 0.5) * turn) / checkpoints.length, dx, dy)
    scene.add(ring)
    return ring
  })
  const exit = w.group(scene)
  exit.visible = false
  for (const s of [-1, 1]) {
    box(exit, s * 2.8, 0, 0, 0.32, 5.6, 0.42, light, true)
    box(exit, 0, s * 2.64, 0, 5.9, 0.32, 0.42, light, true)
    box(exit, s * 3.63, 0, -0.65, 1.8, 5.6, 0.18, steel).rotation.y = s * 0.7
  }
  const pane = box(exit, 0, 0, 0, 5.4, 5.1, 0.05, light, true)
  pane.material = new T.MeshBasicMaterial({ color: light, transparent: true, opacity: 0.24 })
  let jumpSpeed = 0
  const boardingStart = new T.Vector3()
  const seat = new T.Vector3(0, 0.33, -0.4)
  pilot.rotation.y = Math.PI
  ui.hop.onclick = () => {
    if (mode === 'walk' && pilot.position.y <= 0.03) jumpSpeed = 4.9
  }
  ui.board.onclick = () => {
    if (mode !== 'walk' || ui.board.hidden) return
    mode = 'board'
    ui.board.hidden = ui.hop.hidden = true
    ui.keys.clear()
    rig.attach(pilot)
    boardingStart.copy(pilot.position)
    pilot.rotation.y = Math.PI
    rig.traverse((o) => {
      if (o.name.startsWith('Thruster')) o.material.emissive.setHex(light)
    })
    ui.title.textContent = '蓝兔登机'
    ui.message.textContent = '准备穿过金色光环'
    tone(420, 0.4)
  }
  const clamp = T.MathUtils.clamp
  function fly(dt, dx, dy) {
    a += dt * 0.48
    x = clamp(x + dx * dt * 5, -5, 5)
    y = clamp(y + dy * dt * 5, -4, 4)
    place(rig, a, x, y)
    rig.rotation.z = T.MathUtils.damp(rig.rotation.z, reduced ? 0 : 0.1 - dx * 0.32, 6, dt)
    rig.rotation.x = T.MathUtils.damp(rig.rotation.x, dy * 0.17, 6, dt)
    const result = advance(a, x, y)
    ui.score.textContent = result.laps + ' 圈 · ' + result.score + ' 分'
    if (result.event === 'finish') return true
    if (result.event === 'hit' || result.event === 'miss') {
      const hit = result.event === 'hit'
      ui.message.textContent = hit ? '穿环 +100 · 飞满 2 圈并得 800 分' : '错过光环，下一圈可补分'
      if (hit) tone(820, 0.12)
    }
    if (result.event === 'open' || result.event === 'retry') {
      hoops.forEach((o) => (o.visible = false))
      exit.visible = true
      place(exit, result.exitAngle, 3, 1)
      ui.message.textContent = '向右上方调整，穿过蓝色窗口'
      tone(990, 0.35)
    }
    if (exit.visible) {
      const hint = (x < 0.4 ? '向右' : x > 5.6 ? '向左' : '') + (y < -1.45 ? '上升' : y > 3.45 ? '下降' : '')
      ui.message.textContent = hint ? hint + ' · 对准蓝色窗口' : '保持航向，飞出窗口'
    }
    return false
  }
  return (dt) => {
    const dx = Number(ui.keys.has('ArrowRight')) - Number(ui.keys.has('ArrowLeft'))
    const dy = Number(ui.keys.has('ArrowUp')) - Number(ui.keys.has('ArrowDown'))
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    camera.fov = camera.aspect < 0.72 ? 66 : 54
    camera.updateProjectionMatrix()
    const distance = Math.max(8.7, (camera.aspect < 0.72 ? 6.3 : 7) / camera.aspect)
    const chaseDistance = Math.max(Math.min(distance, 12), 5.6 / camera.aspect)
    const lead = Math.min(1.4, camera.aspect * 1.1)
    if (mode === 'walk') {
      jumpSpeed -= dt * 11
      pilot.position.y = Math.max(0.03, pilot.position.y + dt * jumpSpeed)
      if (pilot.position.y === 0.03) jumpSpeed = 0
      pilot.position.x = clamp(pilot.position.x + dx * dt * 3.6, -4.5, 4.5)
      pilot.position.z = clamp(pilot.position.z - dy * dt * 3.6, 1.35, 4.6)
      if (dx || dy) pilot.rotation.y = Math.atan2(dx, -dy)
      ui.board.hidden = !ready || Math.hypot(pilot.position.x + 1, pilot.position.z) > 2.45
      ui.message.textContent = ui.board.hidden
        ? '方向键或 WASD 靠近飞机，空格跳跃'
        : '按 J、F 或点击登机'
      camera.position.set(-2, 5.3, distance + 1)
      camera.lookAt(0.2, 1.5, 0.7)
    } else if (mode === 'board') {
      seconds += dt
      const t = Math.min(1, seconds / (reduced ? 0.12 : 0.55))
      const f = t * t * (3 - 2 * t)
      pilot.position.lerpVectors(boardingStart, seat, f)
      if (!reduced) pilot.position.y += 4 * t * (1-t) * 1.08
      pilot.scale.setScalar(1 - 0.49 * f)
      camera.position.set(-2 + f, 5.3 - 1.77 * f, distance + 1 + (chaseDistance - distance - 1) * f)
      camera.lookAt(0.2 - (1.2 + lead) * f, 1.5 - .02 * f, .7 - 6.7 * f)
      if (t === 1) {
        mode = 'rise'
        seconds = 0
        ui.title.textContent = '原地起飞'
      }
    } else {
      if (mode === 'rise') {
        seconds += dt
        const t = Math.min(1, seconds / (reduced ? 0.7 : 2))
        rig.rotation.x = reduced ? 0 : -0.21 * Math.sin(Math.PI * t)
        rig.position.y = 1.18 + 8.82 * t * t * (3 - 2 * t)
        if (t === 1) {
          mode = 'air'
          ui.title.textContent = '第五关 · 环城飞行'
          ui.message.textContent = '方向键调整位置 · 2 圈 800 分开窗'
        }
      } else if (fly(dt, dx, dy)) {
        tone(1100, 0.3)
        ui.close()
        scene.traverse((o) => {
          o.geometry?.dispose()
          o.material?.dispose()
        })
        w.dispose()
        return true
      }
      camera.position
        .set(0, 2.35, chaseDistance)
        .applyAxisAngle(new T.Vector3(0, 1, 0), a)
        .add(rig.position)
      camera.lookAt(
        rig.position.x - lead * Math.cos(a) - 6 * Math.sin(a),
        rig.position.y + 0.3,
        rig.position.z + lead * Math.sin(a) - 6 * Math.cos(a),
      )
    }
    renderer.render(scene, camera)
    return false
  }
}

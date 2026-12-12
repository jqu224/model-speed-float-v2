const model = (form, x, y, z) => ({ id: form, kind: 'model', form, x, y, z })
const exit = (x, y, z) => ({ id: 'exit', kind: 'hatch', x, y, z, label: '高处出口' })

function guide(stage, goal, hint, prompt = '') {
  stage.goal = goal
  stage.hint = hint
  stage.prompt = prompt
}

// Test the swept body centre against the disc, not the ring's bounding sphere.
function crossesRing(from, to, ring) {
  const nx = Math.sin(ring.rotation)
  const nz = Math.cos(ring.rotation)
  const a = (from.x - ring.x) * nx + (from.z - ring.z) * nz
  const b = (to.x - ring.x) * nx + (to.z - ring.z) * nz
  if (a * b > 0 || a === b || a === 0) return false
  const t = a / (a - b)
  const x = from.x + (to.x - from.x) * t - ring.x
  const y = from.y + (to.y - from.y) * t + .22 - ring.y
  const z = from.z + (to.z - from.z) * t - ring.z
  return Math.hypot(x, y, z) < 1.1
}

function flight() {
  const rings = [
    { id: 'bike', kind: 'ring', x: -6.13, y: 2.05, z: 1.55, rotation: 0, label: '骑行区' },
    { id: 'neon', kind: 'ring', x: -2.9, y: 2.82, z: -8.22, rotation: Math.PI / 2, label: '霓虹柱' },
    { id: 'booth', kind: 'ring', x: 6.23, y: 2.4, z: .58, rotation: .35, label: '展位柱' },
  ]
  const route = [...rings, rings[0]]
  let next = 0
  let previous = null
  return {
    spawn: { x: -6.13, y: 0, z: 5.65, yaw: 0 },
    items: [model('gull', -6.13, .08, 4.24), ...rings, exit(-4.25, 3.13, 4.39)],
    goal: 'gull',
    hint: '对准白色海鸥，长按 B 复制',
    interact() {},
    update(state) {
      const { p } = state
      if (state.open) return guide(this, 'exit', '光环已连成一圈，飞入高处出口')
      const flying = p.form === 'gull' || p.form === 'plane'
      if (!flying) {
        previous = null
        return guide(this, 'gull', '对准白色海鸥，长按 B 复制')
      }
      const target = route[next]
      if (previous && crossesRing(previous, p, target)) {
        target.passed = true
        next++
        if (next === route.length) {
          state.open = true
          state.notice('航线闭合，出口已打开')
        } else {
          state.notice(next === 3 ? '三环已点亮，飞回第一环' : '已穿过 ' + next + ' / 3 道光环')
        }
      }
      previous = { x: p.x, y: p.y, z: p.z }
      for (const ring of rings) ring.active = ring === route[next]
      if (state.open) return guide(this, 'exit', '飞入高处出口')
      const hint = next === 3 ? '再次穿过骑行区的第一环，完成一圈' : '升降调整高度，穿过' + route[next].label + '光环'
      guide(this, route[next].id, hint)
    },
  }
}

function onPlate(actor, plate) {
  return actor && actor.y < .28 && Math.hypot(actor.x - plate.x, actor.z - plate.z) <= 1
}

function leaveWeight(state, plate, form) {
  if (state.p.form !== form) return state.notice(form === 'mech' ? '先复制样品台上的白色机甲' : '先复制舞台边的乌龟')
  if (!onPlate(state.p, plate)) return state.notice('站到踏板中央再留下分身')
  state.leaveClone()
}

function cloneRoom() {
  const pad = { id: 'pad', kind: 'pad', x: -1.03, y: .04, z: -3.63, label: '配重踏板' }
  const mech = { ...model('mech', -3.15, .95, -5.94), anchor: 'print-mech' }
  return {
    spawn: { x: -1.65, y: 0, z: -5.1, yaw: 1.06 },
    items: [mech, pad, model('gull', .44, .1, -2.59), exit(1.93, 3.05, -4.64)],
    goal: 'mech',
    hint: '对准样品台上的白色机甲，长按 B 复制',
    prompt: '留下分身',
    interact(state, item) {
      if (item === pad && !state.open) leaveWeight(state, pad, 'mech')
    },
    update(state) {
      state.open = state.clone?.form === 'mech' && onPlate(state.clone, pad)
      if (!state.open) {
        if (state.p.form !== 'mech') return guide(this, 'mech', '复制样品台上的白色机甲', '留下分身')
        return guide(this, 'pad', '站在踏板上，留下机甲分身', '留下分身')
      }
      if (state.p.form !== 'gull') return guide(this, 'gull', '机甲已压住踏板，去复制海鸥')
      guide(this, 'exit', '飞入打印区上方的出口')
    },
  }
}

function home() {
  const stools = { id: 'stools', kind: 'point', x: 6.8, y: .38, z: -2.84, label: '圆凳' }
  const pad = { id: 'pad', kind: 'pad', x: 6.8, y: .04, z: -4.43, label: '排水踏板', hidden: true }
  const fill = { id: 'fill', kind: 'valve', x: 4.39, y: 0, z: -3.28, label: '注水阀' }
  const drain = { id: 'drain', kind: 'valve', x: -7.96, y: 0, z: 4.5, label: '水下闸柄' }
  const duck = model('duck', -6.93, .03, 4.5)
  const gull = model('gull', 1.25, 2.77, 1.97)
  let filling = false
  let unlocked = false
  return {
    spawn: { x: 6.8, y: 0, z: -.85, yaw: 0 },
    items: [stools, pad, model('turtle', 5.3, 0, -2.31), fill, drain, duck, gull, exit(6.8, 3.45, -7.01)],
    goal: 'stools',
    hint: '回到舞台前，消除圆凳',
    prompt: '消除圆凳',
    interact(state, item) {
      if (item === stools && !state.cleared) {
        state.cleared = stools.hidden = true
        pad.hidden = false
        state.notice('圆凳下露出了排水踏板')
      } else if (item === pad && state.cleared && !state.clone) {
        leaveWeight(state, pad, 'turtle')
      } else if (item === fill && !filling) {
        if (state.clone?.form !== 'turtle' || !onPlate(state.clone, pad)) return state.notice('先用乌龟分身压住排水踏板')
        filling = true
        state.notice('大厅开始注水')
      } else if (item === drain && !unlocked) {
        if (!filling || state.world.water < 1.6) return state.notice('水位还没有达到闸柄刻度')
        unlocked = true
        state.notice('舞台出口解锁，复制小黄鸭上浮')
      }
    },
    update(state, dt) {
      if (filling) {
        state.world.water = Math.min(2.61, state.world.water + dt * .48)
        duck.y = Math.max(.03, Math.min(.62, state.world.water - .15))
      }
      if (!state.cleared) return
      if (!state.clone) {
        if (state.p.form !== 'turtle') return guide(this, 'turtle', '复制舞台旁的乌龟', '留下分身')
        return guide(this, 'pad', '走到排水踏板上，留下乌龟分身', '留下分身')
      }
      if (!filling) return guide(this, 'fill', '踏板已压住，打开舞台边的注水阀', '注水')
      if (!unlocked) return guide(this, 'drain', '沿水底走到咖啡吧，拉动水下闸柄', '拉闸')
      if (state.p.form === 'gull') {
        state.open = true
        return guide(this, 'exit', '飞回舞台上方，穿过最后的出口')
      }
      if (state.p.form === 'duck') return guide(this, 'gull', '漂到三角灯旁，复制海鸥')
      guide(this, 'duck', '复制水闸旁的小黄鸭，浮到水面')
    },
  }
}

export function createLate(index) {
  return [flight, cloneRoom, home][index - 4]()
}

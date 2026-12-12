import '../../../room-review/entry-path.js'

function entrance(sign) {
  return {
    spawn: globalThis.houseEntryPath.landing(sign),
    items: [
      { id: 'stools', kind: 'point', label: '舞台前的圆凳', x: 6.8, y: .25, z: -2.9 },
      { id: 'hatch', kind: 'hatch', x: 6.8, y: .62, z: -5.3, hidden: true },
    ],
    prompt: '消除圆凳',
    goal: 'stools',
    hint: '从入口左侧绕过三角岛柜，到舞台前看看圆凳挡住了什么。',
    guide({ p, cleared }) {
      if (cleared || p.x > 6.5) return
      if (p.z < -1.8 || p.x > 1.4) return { x: 6.8, y: .75, z: -1.9 }
      // Route Q around the entrance display and the far end of the island.
      if (p.z > 4.8) return { x: -1.5, y: .75, z: 4.53 }
      if (p.z > -.3) return { x: -1.49, y: .75, z: -.55 }
      if (p.x > -1.9) return { x: -2.09, y: .75, z: -.97 }
      return { x: -2.21, y: .75, z: -2.04 }
    },
    interact(state, item) {
      if (item.id !== 'stools' || state.cleared) return
      state.cleared = true
      state.items.stools.hidden = true
      state.items.hatch.hidden = false
      state.open = true
      state.stage.goal = 'hatch'
      state.stage.prompt = ''
      state.stage.hint = '圆凳消失了，穿过舞台前亮起的出口。'
    },
    update() {},
  }
}

function speedLimit() {
  const gate = { id: 'gate', kind: 'gate', x: 7.6, y: 0, z: -.22 }
  let entered = false
  let crossed = false
  return {
    spawn: { x: gate.x, y: 0, z: -2.19, yaw: Math.PI },
    items: [
      { id: 'turtle', kind: 'model', form: 'turtle', x: 7.35, y: 0, z: -1.24 },
      gate,
      { id: 'returnTurtle', kind: 'model', form: 'turtle', x: 8.72, y: 0, z: 1.04 },
      { id: 'hatch', kind: 'hatch', x: gate.x, y: 1.42, z: 1.73, rotation: Math.PI },
    ],
    goal: 'turtle',
    hint: '对准地上的乌龟，长按 B 复制它的步速。',
    interact() {},
    update(state) {
      const { stage, p } = state
      const z = gate.z - p.z
      const aligned = Math.abs(p.x - gate.x) < 1.5
      if (!crossed) {
        if (z > .48 || !aligned) entered = false
        if (aligned && Math.abs(z) <= .48) {
          if (p.form !== 'turtle') {
            entered = false
            state.resetPosition()
            state.notice('超速了，试试乌龟的步速')
            return
          }
          if (z > 0) entered = true
        }
        if (entered && z < -.48 && p.form === 'turtle') {
          crossed = true
          state.notice('通过测速带！恢复蓝兔，跳进出口')
        }
      }
      if (crossed) {
        stage.goal = 'hatch'
        stage.hint = p.form === 'rabbit' ? '朝高处的出口跳。' : '短按 B 恢复蓝兔，再跳进出口。'
        state.open = p.form === 'rabbit' && p.y > .5
      } else if (p.form === 'turtle') {
        stage.goal = 'gate'
        stage.hint = '背对舞台，从两盏红灯中间慢慢走过测速带。'
      } else {
        stage.goal = z < 0 ? 'returnTurtle' : 'turtle'
        stage.hint = '对准地上的乌龟，长按 B 复制它的步速。'
      }
    },
  }
}

function caribbean() {
  return {
    spawn: { x: -4.8, y: 1.6, z: 5.64, yaw: Math.PI / 2 },
    items: [
      { id: 'fish', kind: 'model', form: 'fish', x: -6, y: .61, z: 5.4 },
      { id: 'valve', kind: 'valve', label: '翻转水闸', x: -8.05, y: 0, z: 4.02, rotation: 1.05 },
      { id: 'hatch', kind: 'vortex', x: -3.6, y: 4.52, z: 4.95 },
    ],
    goal: 'valve',
    prompt: '拉下水闸',
    hint: '吧台角落有个红色水闸。沿水底走过去，或复制热带鱼游过去。',
    interact(state, item) {
      if (item.id !== 'valve' || state.flip) return
      state.flip = true
      state.items.valve.hidden = true
      state.items.hatch.y = .04
      state.open = true
      state.stage.goal = 'hatch'
      state.stage.prompt = ''
      state.stage.hint = '找到新地面上的旋涡，靠近后让水流带你离开。'
      state.notice('重力翻转，出口正在排水')
    },
    update(state) {
      state.world.water = 2.25
      const fish = state.items.fish
      fish.y = .63 + .09 * Math.sin(state.elapsed * 1.2)
      fish.z = 5.4 + .16 * Math.sin(state.elapsed * .92)
    },
  }
}

function risingWater() {
  let filling = false
  return {
    spawn: { x: 2.1, y: 0, z: -5.25, yaw: Math.PI },
    items: [
      { id: 'valve', kind: 'valve', label: '注水阀', x: 2.05, y: 0, z: -4.15, rotation: Math.PI },
      { id: 'duck', kind: 'model', form: 'duck', x: 2.71, y: .01, z: -4.17 },
      { id: 'hatch', kind: 'hatch', x: 1.8, y: 2.55, z: -2.16, rotation: Math.PI },
    ],
    goal: 'valve',
    prompt: '开启注水阀',
    hint: '转动红色阀门，看看旁边的小黄鸭会怎样。',
    interact(state, item) {
      if (item.id !== 'valve' || filling) return
      filling = true
      state.stage.prompt = ''
      state.notice('注水已启动')
    },
    update(state, dt) {
      if (!filling) return
      const { stage, world, p, items } = state
      world.water = Math.min(2.7, world.water + dt * .43)
      // As the tether tightens, the toy swings in toward the valve.
      const rise = Math.max(0, Math.min(.68, world.water - .14))
      items.duck.y = rise + .01
      items.duck.x = items.valve.x + Math.sqrt(.76 ** 2 - rise ** 2)
      items.duck.z = -4.17 - .09 * Math.sin(state.elapsed * 2) * rise
      if (p.form === 'duck') {
        stage.goal = 'hatch'
        stage.hint = '顺着水面漂向中央三角灯背后的出口。'
      } else {
        stage.goal = 'duck'
        stage.hint = '阀旁有什么在往上浮？对准它，长按 B 复制。'
      }
      state.open = p.form === 'duck' && world.water >= 2.38 && p.y >= 1.96
    },
  }
}

const stages = [entrance, speedLimit, caribbean, risingWater]

export function createEarly(index, sign = {x:.05,z:5.9}) {
  return stages[index](sign)
}

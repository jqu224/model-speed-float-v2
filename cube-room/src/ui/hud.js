const byId = (id) => document.getElementById(id)
export const formNames = { human: '人类', rabbit: '电光蓝兔', tortoise: '乌龟', prop: '打印物件' }
export const targetNames = {
  desk: '书桌',
  rabbit: '蓝兔',
  tortoise: '乌龟',
  panel: '舱门面板',
  'gravity-digit': '重力数字',
  prop: '打印物件',
  jet: '红色飞机',
  scan: '扫描位',
}
export const environments = [
  '书房 · 常规重力',
  '跑道 · 月球低重力',
  '水舱 · 重力倒置',
  '打印舱 · 失重',
  '核心层 · 坐标扫描',
]

function localizeControlHint(text) {
  if (!matchMedia('(pointer: coarse)').matches) return text
  return text
    .replaceAll('按 F 确认发车', '点「确认发车」')
    .replaceAll('按交互键', '点互动按钮')
    .replaceAll('按 Tab', '点「切形态」')
    .replaceAll('按住 X 下潜', '长按「下潜」')
    .replaceAll('按 E', '点「吃掉数字」')
    .replaceAll('长按 R', '长按「翻转」')
    .replaceAll('按 F', '点互动按钮')
}

export function drawRadar(canvas, coord, explored, unknown = false) {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const point = ([x, y, z]) => [72 + (x - z) * 17, 52 + (x + z - 2) * 7 - (y - 1) * 15]
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 3; x++)
      for (let z = 0; z < 3; z++) {
        const p = [x, y, z],
          [a, b] = point(p)
        for (let axis = 0; axis < 3; axis++) {
          if (p[axis] === 2) continue
          const next = [...p]
          next[axis]++
          ctx.strokeStyle = '#4f6970'
          ctx.lineWidth = 1.3
          ctx.beginPath()
          ctx.moveTo(a, b)
          ctx.lineTo(...point(next))
          ctx.stroke()
        }
      }
  for (const key of explored) {
    const [a, b] = point(key.split(',').map(Number))
    ctx.fillStyle = '#94bac1'
    ctx.fillRect(a - 2, b - 2, 4, 4)
  }
  if (!unknown) {
    const [a, b] = point(coord)
    ctx.fillStyle = '#75dfff'
    ctx.beginPath()
    ctx.arc(a, b, 5, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function createHud(stops) {
  const rows = stops.map((stop, index) => {
    const li = document.createElement('li')
    const n = document.createElement('span'),
      title = document.createElement('span'),
      dot = document.createElement('i')
    n.className = 'route-number'
    n.textContent = String(index + 1).padStart(2, '0')
    title.textContent = stop.title
    dot.className = 'route-dot'
    li.append(n, title, dot)
    byId('route-list').append(li)
    return li
  })
  let lastForm, lastEnergy, lastTarget, stationIndex
  const setText = (id, value) => {
    const el = byId(id)
    if (el.textContent !== value) el.textContent = value
  }
  return {
    station(index, coord, explored) {
      stationIndex = index
      lastTarget = undefined
      const count = String(index + 1).padStart(2, '0') + ' / 05'
      rows.forEach((li, i) => {
        li.setAttribute('aria-current', i === index ? 'step' : 'false')
        li.classList.toggle('passed', i < index)
      })
      setText('progress', count)
      setText('count', '站点 ' + count)
      setText('station-name', stops[index].title)
      setText('environment', environments[index])
      setText('coordinates', index === 4 ? '? · ? · ?' : coord.join(' · '))
      drawRadar(byId('radar'), coord, explored, index === 4)
      byId('speed-lamp').hidden = index !== 1
    },
    hint(text) {
      setText('hint', localizeControlHint(text))
    },
    countdown(seconds) {
      const clock = byId('stop-clock')
      setText('stop-clock', '剩余 ' + seconds + ' 秒')
      clock.dataset.urgent = String(seconds <= 10)
    },
    lamp(on) {
      const lamp = byId('speed-lamp')
      lamp.dataset.on = String(on)
      setText('speed-lamp', on ? '测速灯亮' : '测速灯灭')
    },
    state(state) {
      if (lastForm !== state.form) {
        lastForm = state.form
        setText('form', formNames[state.form] || state.form)
      }
      const energy = Math.round(Math.max(0, Math.min(1, state.stamina)) * 100)
      if (energy !== lastEnergy) {
        lastEnergy = energy
        setText('energy', energy + '%')
        byId('stamina-ring').style.setProperty('--fill', energy + '%')
      }
      byId('stamina-ring').parentElement.dataset.exhausted = String(state.exhausted)
      if (lastTarget !== state.target) {
        lastTarget = state.target
        setText('target', state.target === 'panel' && stationIndex === 1 ? '高处按钮' : state.target === 'panel' && stationIndex === 2 ? '逃生舱口' : targetNames[state.target] || '—')
      }
    },
    status(text, phase = 'playing') {
      const status = byId('scene-status')
      status.textContent = text
      status.hidden = !text
      byId('frame').dataset.state = phase
    },
  }
}

export function attachCoordinatePanel(onSelect, finalStation, onOpen) {
  const dialog = byId('coordinates-dialog')
  let layer = 0,
    selected = [0, 0, 0]
  const select = (el, on) => el.setAttribute('aria-pressed', String(on))
  function render() {
    for (const button of byId('layer-buttons').children)
      select(button, Number(button.dataset.layer) === layer)
    const grid = byId('coord-grid')
    grid.replaceChildren()
    for (let z = 0; z < 3; z++)
      for (let x = 0; x < 3; x++) {
        const coords = [x, layer, z],
          button = document.createElement('button')
        button.type = 'button'
        button.dataset.coord = coords.join(',')
        button.textContent = coords.join(' · ')
        select(button, button.dataset.coord === selected.join(','))
        button.addEventListener('click', () => {
          selected = coords
          for (const el of grid.children) select(el, el === button)
        })
        grid.append(button)
      }
  }
  for (let y = 0; y < 3; y++) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.layer = String(y)
    button.textContent = 'Y = ' + y
    button.addEventListener('click', () => {
      layer = y
      selected = [selected[0], y, selected[2]]
      render()
    })
    byId('layer-buttons').append(button)
  }
  const open = () => {
    onOpen()
    byId('map-instruction').textContent = finalStation()
      ? '上一站在 (2,2,1)。最后一段沿 Z 轴正向移动一格。选定位置后去扫描位确认。'
      : '面板显示 3 层，每层 9 格。选择 Y 层，再选择一个坐标。'
    render()
    dialog.showModal()
  }
  byId('map').addEventListener('click', open)
  byId('coord-confirm').addEventListener('click', () => onSelect(selected.join(',')))
  return {
    open,
    reset() {
      layer = 0
      selected = [0, 0, 0]
    },
  }
}

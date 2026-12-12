import './hall.css'
import { route } from '../game/contracts.js'

const byId = id => document.getElementById(id)
const number = value => String(value).padStart(2, '0')

function bindAction(button, press, release) {
  const code = button.dataset.code
  let pointer = null
  function stop(event) {
    if (pointer === null || (event.pointerId !== undefined && pointer !== event.pointerId)) return
    pointer = null
    button.classList.remove('held')
    release(code)
  }
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointer !== null) return
    event.preventDefault()
    pointer = event.pointerId
    button.setPointerCapture(pointer)
    button.classList.add('held')
    press(code)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, stop)
  }
  window.addEventListener('blur', stop)
  button.addEventListener('click', event => {
    if (event.detail !== 0 || event.pointerType) return
    press(code)
    release(code)
  })
}

export function createOverlay({ press, release, restart, select, sound }) {
  const instructions = byId('instructions')
  const levels = byId('levels')
  const loading = byId('loading')
  const touch = matchMedia('(any-pointer: coarse), (max-width: 880px)')
  let finished = false
  let failed = false
  let index = -1
  let currentForm = ''
  const routeButtons = route.map(([, title], i) => {
    const button = document.createElement('button')
    button.textContent = number(i + 1) + '　' + title
    button.onclick = () => choose(i)
    byId('routes').append(button)
    return button
  })
  if (location.pathname.includes('/cube-room/dist/')) {
    byId('gallery').href = '../../room-review/index.html'
  }
  function choose(i) {
    levels.close()
    select(i)
    byId('game').focus()
  }
  function openLevels() {
    byId('levels-title').textContent = finished ? '你回到了起点' : '自由探索'
    byId('ending').hidden = !finished
    byId('resume').hidden = finished
    if (!levels.open) levels.showModal()
  }
  levels.addEventListener('cancel', event => {
    if (finished) event.preventDefault()
  })
  byId('replay').onclick = () => choose(0)
  byId('choose').onclick = openLevels
  byId('retry').onclick = () => {
    restart()
    byId('game').focus()
  }
  byId('sound').onclick = event => {
    const button = event.currentTarget
    const enabled = button.getAttribute('aria-pressed') !== 'true'
    sound?.(enabled)
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? '关闭音效' : '开启音效'
    byId('game').focus()
  }
  byId('help').onclick = () => instructions.showModal()
  byId('reload').onclick = () => location.reload()
  document.querySelectorAll('[data-close]').forEach(button => {
    button.onclick = () => button.closest('dialog').close()
  })
  document.querySelectorAll('[data-code]').forEach(button => bindAction(button, press, release))
  document.addEventListener('contextmenu', event => {
    if (event.target.closest('[data-code], #stick')) event.preventDefault()
  })
  const write = (id, value) => {
    const node = byId(id)
    if (node.textContent !== value) node.textContent = value
  }
  function instructionsForInput(text) {
    if (!text || !touch.matches) return text || ''
    return text
      .replace(/按 Q 看向目标/g, '轻点「看目标」转向目标')
      .replace(/按[住下]? B 复制/g, '长按「复制」变成')
      .replace(/按 F/g, '点「互动」')
      .replace(/^F /, '互动 · ')
  }
  function update(state) {
    if (failed) return
    if (!loading.hidden) loading.hidden = true
    if (index !== state.index) {
      index = state.index
      write('count', number(index + 1) + ' / ' + number(route.length))
      write('title', state.title)
      routeButtons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)))
    }
    if (state.form !== currentForm) {
      currentForm = state.form
      write('form', currentForm)
      const canDive = /鱼|海鸥|飞机/.test(currentForm)
      write('up', canDive ? '上升' : '跳跃')
      write('up-label', byId('up').textContent)
      byId('down').hidden = byId('down-key').hidden = !canDive
    }
    const copy = currentForm.includes('兔') || state.prompt?.includes('复制')
    write('copy', copy ? '复制' : '复原')
    write('notice', instructionsForInput(state.notice))
    write('hint', state.notice ? '' : instructionsForInput(state.hint))
    write('prompt', instructionsForInput(state.prompt))
    const progress = state.progress || 0
    const meter = byId('hold')
    if (meter.value !== progress) meter.value = progress
    meter.hidden = !progress
    byId('target').hidden = !state.prompt && !progress
    byId('choose').hidden = !state.unlocked
    if (finished !== state.finished) {
      finished = state.finished
      if (finished) openLevels()
    }
  }
  function error(message) {
    failed = true
    loading.hidden = false
    write('load-message', String(message))
    byId('reload').hidden = false
  }
  return { update, error, paused: () => failed || instructions.open || levels.open }
}

import * as T from 'three'
import '../../../room-review/frontage.js'
import '../../../room-review/entry-path.js'

export function createArrival(venue, camera, reduced, finish) {
  const path = globalThis.houseEntryPath
  const landing = path.landing(venue.anchors.get('entrance-sign').position)
  const left = venue.root.getObjectByName('入口左门轴')
  const right = venue.root.getObjectByName('入口右门轴')
  const street = window.buildFrontage(T, null, (parent, x, y, z, w, h, d, material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), material)
    part.position.set(x, y, z)
    parent.add(part)
    return part
  })
  venue.root.add(street)
  const main = document.querySelector('main')
  const canvas = document.getElementById('game')
  const button = document.getElementById('enter')
  const events = new AbortController()
  const options = {signal: events.signal}
  let startTime = null
  let active = true

  function pose(time) {
    path.pose(camera, time, landing, amount => {
      left.rotation.y = amount * 1.52
      right.rotation.y = -amount * 1.52
    })
  }

  function complete() {
    if (!active) return
    active = false
    events.abort()
    pose(path.duration)
    main.removeAttribute('data-arrival')
    button.hidden = true
    canvas.focus({preventScroll:true})
    finish()
  }

  function enter() {
    if (startTime !== null || reduced.matches) return complete()
    startTime = performance.now()
    main.dataset.arrival = 'opening'
    button.textContent = '跳过入场'
  }

  button.addEventListener('click', enter, options)
  canvas.addEventListener('click', () => {
    if (startTime === null) enter()
  }, options)
  window.addEventListener('keydown', event => {
    if (event.repeat || !['Enter','Space','Escape','KeyW','ArrowUp'].includes(event.code)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (event.code === 'Escape' && startTime === null) return
    enter()
  }, {...options,capture:true})

  main.dataset.arrival = 'street'
  button.hidden = false
  document.getElementById('loading').hidden = true
  pose(0)
  return now => {
    if (startTime === null) pose(0)
    else {
      const seconds = (now - startTime) / 1000
      if (seconds >= path.duration || reduced.matches) return complete()
      pose(seconds)
    }
  }
}

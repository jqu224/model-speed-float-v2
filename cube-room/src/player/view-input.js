export function bindViewInput({ canvas, stick, chase, tap, active }) {
  let drag = null
  let stickId = null
  const move = { x: 0, z: 0 }

  canvas.addEventListener('pointerdown', (event) => {
    if (!active() || drag || ![0, 2].includes(event.button)) return
    canvas.focus({ preventScroll: true })
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, button: event.button }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    drag.moved = true
    drag.x = event.clientX
    drag.y = event.clientY
    canvas.classList.add('looking')
    // Scale the displacement to the viewport so a thumb sweep can turn in a small room.
    chase.rotate(-dx * Math.PI * 1.35 / canvas.clientWidth, dy * 2 / canvas.clientHeight)
  })
  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerId !== drag?.id) return
    if (active() && !drag.moved && drag.button === 0) tap(event)
    canvas.releasePointerCapture(event.pointerId)
  })
  canvas.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId !== drag?.id) return
    drag = null
    canvas.classList.remove('looking')
  })
  canvas.addEventListener('contextmenu', (event) => event.preventDefault())
  canvas.addEventListener('wheel', (event) => {
    if (!active() || event.ctrlKey) return
    event.preventDefault()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1
    chase.zoom(Math.max(-0.5, Math.min(0.5, event.deltaY * unit * 0.003)))
  }, { passive: false })

  function steer(event) {
    if (event.pointerId !== stickId) return
    const rect = stick.getBoundingClientRect()
    const radius = rect.width * 0.33
    const x = event.clientX - rect.left - rect.width / 2
    const z = event.clientY - rect.top - rect.height / 2
    const scale = Math.max(radius, Math.hypot(x, z))
    move.x = x / scale
    move.z = z / scale
    stick.style.setProperty('--stick-x', move.x * radius + 'px')
    stick.style.setProperty('--stick-y', move.z * radius + 'px')
  }
  stick.addEventListener('pointerdown', (event) => {
    if (!active() || stickId !== null || event.button !== 0) return
    stickId = event.pointerId
    stick.setPointerCapture(stickId)
    steer(event)
  })
  stick.addEventListener('pointermove', steer)
  function centerStick() {
    stickId = null
    move.x = move.z = 0
    stick.style.removeProperty('--stick-x')
    stick.style.removeProperty('--stick-y')
  }
  function reset() {
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
    if (stickId !== null && stick.hasPointerCapture(stickId)) stick.releasePointerCapture(stickId)
    drag = null
    canvas.classList.remove('looking')
    centerStick()
  }
  stick.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === stickId) centerStick()
  })
  return { move, reset }
}

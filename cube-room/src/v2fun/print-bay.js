import { createPreviewPrinter, describePreview, PRINT_WEIGHT } from './preview-print.js'
import { drawPrintDiagram } from './print-drawing.js'
import './print-bay.css'

let nextDialogId = 0

export function createPrintBay({ container, onReady, onClose = () => {} }) {
  const dialog = document.createElement('dialog')
  const id = 'cube-print-' + ++nextDialogId
  dialog.className = 'cube-print'
  dialog.setAttribute('aria-labelledby', id + '-title')
  dialog.innerHTML = `
    <div class="cube-print__body">
      <header class="cube-print__head">
        <h1 id="${id}-title">载重打印舱</h1>
        <form method="dialog"><button class="cube-print__close" aria-label="关闭打印舱">×</button></form>
      </header>
      <div class="cube-print__screen">
        <canvas aria-hidden="true" width="440" height="170"></canvas>
        <span class="cube-print__source">本地预览</span>
        <span class="cube-print__mass">${PRINT_WEIGHT} <small>kg</small></span>
        <div class="cube-print__scan" aria-hidden="true"></div>
      </div>
      <form class="cube-print__form">
        <label for="${id}-prompt">物件描述</label>
        <input id="${id}-prompt" autocomplete="off" required maxlength="80" autofocus value="金属配重箱" aria-describedby="${id}-hint">
        <p id="${id}-hint">输入箱、球或圆柱形物件。打印后靠近它，吃掉重量读数。</p>
        <div class="cube-print__actions">
          <span class="cube-print__status" role="status">准备就绪</span>
          <button type="submit" class="cube-print__submit">打印道具</button>
        </div>
      </form>
    </div>`
  container.append(dialog)
  const form = dialog.querySelector('.cube-print__form')
  const input = form.querySelector('input')
  const submit = form.querySelector('button')
  const canvas = dialog.querySelector('canvas')
  const status = form.querySelector('[role="status"]')
  let active = false
  let disposed = false
  const printer = createPreviewPrinter({
    onReady(result) {
      if (!active || !dialog.open) return
      close()
      onReady(result)
    },
  })

  function idle() {
    printer.cancel()
    dialog.classList.remove('cube-print--busy')
    input.readOnly = false
    submit.disabled = false
    submit.textContent = '打印道具'
    status.textContent = '准备就绪'
  }
  function closed() {
    if (!active || dialog.open) return
    active = false
    idle()
    onClose()
  }
  function close() {
    if (dialog.open) dialog.close()
    closed()
  }
  function draw() {
    const kind = input.value.trim() ? describePreview(input.value).asset.kind : 'box'
    drawPrintDiagram(canvas, kind)
  }
  function reset() {
    close()
    idle()
    input.value = '金属配重箱'
    input.setCustomValidity('')
    draw()
  }
  dialog.addEventListener('close', closed)
  input.addEventListener('input', () => {
    input.setCustomValidity('')
    draw()
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (!active || !dialog.open) return
    try {
      if (!printer.start(input.value)) return
    } catch (error) {
      input.setCustomValidity(error.message)
      input.reportValidity()
      return
    }
    dialog.classList.add('cube-print--busy')
    submit.disabled = true
    input.readOnly = true
    submit.textContent = '打印中'
    status.textContent = '正在逐层扫描，约需 3 秒'
  })
  return {
    open() {
      if (disposed || dialog.open) return
      idle()
      draw()
      active = true
      dialog.showModal()
      input.select()
    },
    close,
    reset,
    dispose() {
      if (disposed) return
      disposed = true
      close()
      printer.cancel()
      dialog.remove()
    },
  }
}

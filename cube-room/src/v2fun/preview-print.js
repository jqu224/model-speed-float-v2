export const PRINT_DURATION = 3000
export const PRINT_WEIGHT = 40

export function describePreview(text) {
  const label = text.trim()
  if (!label || [...label].length > 80) throw new Error('请输入 1 至 80 个字符的物件描述')
  let kind = 'box'
  if (/球|珠|圆石|sphere|orb|ball/i.test(label)) kind = 'sphere'
  else if (/柱|桶|罐|瓶|棒|圆筒|cylinder|drum|barrel/i.test(label)) kind = 'cylinder'
  let fingerprint = 0
  for (const char of label) fingerprint = (Math.imul(fingerprint, 31) + char.codePointAt(0)) >>> 0
  return {
    asset: { id: 'preview-' + fingerprint.toString(36), label, kind, color: '#59cfff' },
    weight: PRINT_WEIGHT,
    source: 'preview',
    taskId: null,
  }
}

export function createPreviewPrinter({
  onReady,
  schedule = setTimeout,
  unschedule = clearTimeout,
}) {
  let current = null
  return {
    start(prompt) {
      if (current) return false
      const result = describePreview(prompt)
      const job = {}
      current = job
      job.timer = schedule(() => {
        if (current !== job) return
        current = null
        onReady(result)
      }, PRINT_DURATION)
      return true
    },
    cancel() {
      if (!current) return
      const { timer } = current
      current = null
      unschedule(timer)
    },
  }
}

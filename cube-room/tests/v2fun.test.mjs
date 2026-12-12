import assert from 'node:assert/strict'
import test from 'node:test'
import { createPreviewPrinter, describePreview, PRINT_DURATION } from '../src/v2fun/preview-print.js'

function setup() {
  const tasks = []
  const output = []
  const printer = createPreviewPrinter({
    onReady: item => output.push(item),
    schedule(callback, delay) {
      const task = { callback, delay, cancelled: false }
      tasks.push(task)
      return task
    },
    unschedule(task) { task.cancelled = true },
  })
  return { printer, tasks, output }
}

test('the preview describes a playable local object without platform provenance', () => {
  const result = describePreview(' 金属球 ')
  assert.equal(result.asset.kind, 'sphere')
  assert.equal(result.asset.label, '金属球')
  assert.equal(result.weight, 40)
  assert.equal(result.source, 'preview')
  assert.equal(result.taskId, null)
  assert.deepEqual(result, describePreview('金属球'))
  assert.equal(describePreview('压缩气瓶').asset.kind, 'cylinder')
  assert.equal(describePreview('钢制工具箱').asset.kind, 'box')
})

test('rapid repeat clicks produce one result only after the scan finishes', () => {
  const { printer, tasks, output } = setup()
  assert.equal(printer.start('铁箱'), true)
  assert.equal(printer.start('铁球'), false)
  assert.equal(tasks.length, 1)
  assert.equal(tasks[0].delay, PRINT_DURATION)
  assert.equal(output.length, 0)
  tasks[0].callback()
  tasks[0].callback()
  assert.deepEqual(output, [describePreview('铁箱')])
})

test('closing and reopening suppresses an old callback even if it has been queued', () => {
  const { printer, tasks, output } = setup()
  printer.start('箱')
  printer.cancel()
  printer.start('球')
  assert.ok(tasks[0].cancelled)
  tasks[0].callback()
  assert.deepEqual(output, [])
  tasks[1].callback()
  assert.deepEqual(output, [describePreview('球')])
})

test('invalid prompts never reserve the printer and can be retried', () => {
  const { printer, tasks } = setup()
  assert.throws(() => printer.start('   '), /请输入/)
  assert.throws(() => printer.start('兔'.repeat(81)), /请输入/)
  assert.equal(tasks.length, 0)
  assert.equal(printer.start('编织袋'), true)
})

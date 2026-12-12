import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const runner = fileURLToPath(new URL('../evals/run.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [runner, ...args], { encoding: 'utf8' })

function makeReport(t, ...selection) {
  const template = run(...selection, '--template')
  assert.equal(template.status, 0, template.stderr)
  const records = template.stdout.trim().split('\n').map(line => JSON.parse(line))
  const directory = mkdtempSync(join(tmpdir(), 'cube-room-test-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  writeFileSync(join(directory, 'observation.txt'), 'Synthetic evidence for the CLI test only.')
  for (const row of records) {
    Object.assign(row, {
      model: 'test-model', promptVersion: 'test-prompt', toolVersion: 'test-tool',
      knowledgeVersion: 'none', reviewedAt: '2026-12-12T11:00:00+08:00',
      taskId: 'synthetic-' + row.id, evidence: 'observation.txt', seconds: 12, credits: 0,
    })
    for (const key of Object.keys(row.checks)) row.checks[key] = true
  }
  function save(name) {
    const path = join(directory, name)
    writeFileSync(path, records.map(row => JSON.stringify(row)).join('\n') + '\n')
    return path
  }
  return { records, save }
}

test('scoring needs a report even when case definitions pass validation', () => {
  const definitions = run('--check')
  assert.equal(definitions.status, 0, definitions.stderr)
  assert.equal(run('--suite', 'regression').status, 2)
})

test('an observed failure changes the outcome and counts as a regression', t => {
  const { records, save } = makeReport(t, '--suite', 'smoke')
  const baseline = save('before.jsonl')
  const passed = run('--suite', 'smoke', '--results', baseline)
  assert.equal(passed.status, 0, passed.stderr)
  records.find(row => row.id === 'anchor').checks.object = false
  const failed = run('--suite', 'smoke', '--results', save('after.jsonl'), '--baseline', baseline)
  assert.equal(failed.status, 1, failed.stderr)
  assert.match(failed.stdout, /关键约束违反 1 项/)
  assert.match(failed.stdout, /退化用例 1/)
})

test('an unavailable evidence file invalidates the report', t => {
  const { records, save } = makeReport(t, '--suite', 'smoke')
  records[0].evidence = 'missing.png'
  const result = run('--suite', 'smoke', '--results', save('missing.jsonl'))
  assert.equal(result.status, 2)
  assert.match(result.stderr, /证据文件/)
})

test('generation failure can be recorded without a task ID', t => {
  const { records, save } = makeReport(t, '--suite', 'smoke')
  records[0].taskId = null
  const unsubstantiated = run('--suite', 'smoke', '--results', save('no-id.jsonl'))
  assert.equal(unsubstantiated.status, 2)
  for (const key of Object.keys(records[0].checks)) records[0].checks[key] = false
  const failure = run('--suite', 'smoke', '--results', save('failed-generation.jsonl'))
  assert.equal(failure.status, 1, failure.stderr)
})

test('each report measures one version but a baseline may measure another', t => {
  const { records, save } = makeReport(t)
  const baseline = save('baseline.jsonl')
  records[0].model = 'updated-model'
  const mixed = run('--results', save('mixed.jsonl'))
  assert.equal(mixed.status, 2)
  assert.match(mixed.stderr, /版本/)

  for (const row of records) row.model = 'updated-model'
  const comparable = run('--results', save('comparable.jsonl'), '--baseline', baseline)
  assert.equal(comparable.status, 0, comparable.stderr)
})

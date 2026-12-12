import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const caseDir = fileURLToPath(new URL('./cases/', import.meta.url))
const suites = ['smoke', 'regression', 'adversarial']
const versionFields = ['model', 'promptVersion', 'toolVersion', 'knowledgeVersion']
const hasText = value => typeof value === 'string' && value.trim().length > 0
const isDurationOrCost = value => Number.isFinite(value) && value >= 0
const zonedTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/

function requireValue(condition, message) {
  if (!condition) throw new Error(message)
}

function loadCases() {
  const cases = []
  const ids = new Set()
  for (const suite of suites) {
    const files = readdirSync(join(caseDir, suite)).filter(name => name.endsWith('.json')).sort()
    requireValue(files.length, suite + ' 缺少用例')
    for (const file of files) {
      const item = JSON.parse(readFileSync(join(caseDir, suite, file), 'utf8'))
      requireValue(item.checks && typeof item.checks === 'object' && !Array.isArray(item.checks), file + ' 验收条件须为字典')
      const keys = Object.keys(item.checks)
      requireValue(hasText(item.id) && !ids.has(item.id), file + ' 用例 ID 缺失或重复')
      requireValue(hasText(item.prompt) && keys.length && keys.every(key => hasText(item.checks[key])), file + ' 需要提示词和可读验收条件')
      requireValue(Array.isArray(item.critical) && item.critical.length && item.critical.every(key => keys.includes(key)), file + ' 关键条件无效')
      ids.add(item.id)
      cases.push({ ...item, suite })
    }
  }
  return cases
}

function blankRecord(item, dataset) {
  return {
    id: item.id, dataset, model: '', promptVersion: '', toolVersion: '', knowledgeVersion: '',
    reviewedAt: '', taskId: '', evidence: '', seconds: null, credits: null,
    checks: Object.fromEntries(Object.keys(item.checks).map(key => [key, null])),
  }
}

function readScores(filename, cases, dataset) {
  const scores = new Map()
  const selected = new Map(cases.map(item => [item.id, item]))
  let firstRecord
  for (const line of readFileSync(filename, 'utf8').split(/\r?\n/).filter(line => line.trim())) {
    const row = JSON.parse(line)
    const item = selected.get(row.id)
    requireValue(item && !scores.has(row.id), '范围外或重复的用例 ID ' + row.id)
    requireValue(row.dataset === dataset, row.id + ' 数据集版本不符')
    requireValue(versionFields.every(key => hasText(row[key])), row.id + ' 缺少版本信息')
    firstRecord ??= row
    requireValue(versionFields.every(key => row[key] === firstRecord[key]), row.id + ' 的版本与同一份成绩中的其他用例不一致')
    requireValue(hasText(row.reviewedAt) && zonedTimestamp.test(row.reviewedAt) && Number.isFinite(Date.parse(row.reviewedAt)), row.id + ' 需要含时区的有效验收时间')
    requireValue(isDurationOrCost(row.seconds) && (row.credits === null || isDurationOrCost(row.credits)), row.id + ' 耗时或积分无效')
    const keys = Object.keys(item.checks)
    requireValue(keys.every(key => typeof row.checks?.[key] === 'boolean') && Object.keys(row.checks).length === keys.length, row.id + ' 需要逐项填写 true 或 false')
    const failed = keys.filter(key => !row.checks[key])
    requireValue(hasText(row.taskId) || (row.taskId === null && failed.length === keys.length), row.id + ' 需要真实 task_id，未获得任务时须记录整例失败')
    requireValue(hasText(row.evidence), row.id + ' 需要证据文件路径')
    const evidence = statSync(resolve(dirname(filename), row.evidence), { throwIfNoEntry: false })
    requireValue(evidence?.isFile() && evidence.size > 0, row.id + ' 找不到非空证据文件')
    scores.set(row.id, { failed, seconds: row.seconds, credits: row.credits })
  }
  for (const item of cases) requireValue(scores.has(item.id), '缺少成绩 ' + item.id)
  return scores
}

function main() {
  const { values } = parseArgs({ options: {
    suite: { type: 'string' }, check: { type: 'boolean' }, template: { type: 'boolean' },
    results: { type: 'string' }, baseline: { type: 'string' },
  } })
  const modes = [values.check, values.template, values.results].filter(Boolean)
  requireValue(modes.length === 1 && (!values.baseline || values.results), '选择 --check、--template 或 --results <成绩.jsonl>，成绩对比可加 --baseline <历史成绩.jsonl>')
  requireValue(!values.suite || suites.includes(values.suite), '未知的用例集 ' + values.suite)
  const all = loadCases()
  const dataset = createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 16)
  const cases = all.filter(item => !values.suite || values.suite === item.suite)
  if (values.check) {
    console.log('用例定义有效，共 ' + cases.length + ' 条，版本 ' + dataset + '。本次仅检查用例定义。')
    return 0
  }
  if (values.template) {
    for (const item of cases) console.log(JSON.stringify(blankRecord(item, dataset)))
    return 0
  }
  const scores = readScores(values.results, cases, dataset)
  const baseline = values.baseline ? readScores(values.baseline, cases, dataset) : null
  let passed = 0
  let violations = 0
  let regressions = 0
  for (const item of cases) {
    const { failed } = scores.get(item.id)
    if (!failed.length) passed++
    violations += failed.filter(key => item.critical.includes(key)).length
    if (baseline && failed.some(key => !baseline.get(item.id).failed.includes(key))) regressions++
    console.log(item.id, failed.length ? '失败 ' + failed.join('、') : '通过')
  }
  const rows = [...scores.values()]
  const mean = (rows, key) => (rows.reduce((sum, row) => sum + row[key], 0) / rows.length).toFixed(1)
  const knownCosts = rows.filter(row => row.credits !== null)
  console.log('用例通过 ' + passed + '/' + cases.length + '，关键约束违反 ' + violations + ' 项，退化用例 ' + (baseline ? regressions : '未比较'))
  console.log('平均耗时 ' + mean(rows, 'seconds') + ' 秒，平均积分 ' + (knownCosts.length ? mean(knownCosts, 'credits') : '未知') + '（已知 ' + knownCosts.length + '/' + rows.length + '）')
  return passed === cases.length ? 0 : 1
}

try {
  process.exitCode = main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}

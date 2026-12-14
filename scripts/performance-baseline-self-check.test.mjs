import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { performanceBenchmarkIncludes } from './performance-benchmark-includes.mjs'

const root = join(fileURLToPath(import.meta.url), '..', '..')
const trackedBaselinePath = join(root, 'performance-baseline.json')
const checkScript = join(root, 'scripts/check-performance-baseline.mjs')

function loadOrSynthesizeReport(baseline) {
  const existingPath = join(root, 'benchmarks/last-report.json')
  if (existsSync(existingPath)) return JSON.parse(readFileSync(existingPath, 'utf8'))
  const correctnessObj = baseline.correctness ?? {}
  const candidateCorrectness = correctnessObj.candidate ?? correctnessObj
  return {
    schema_version: 'themeply/benchmark-report/v1',
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    warmIterations: baseline.samplePolicy?.warmIterations ?? 7,
    scenarios: structuredClone(baseline.scenarios),
    correctness: structuredClone(candidateCorrectness),
  }
}

test('performance includes match baseline SSOT', () => {
  const baseline = JSON.parse(readFileSync(trackedBaselinePath, 'utf8'))
  assert.deepEqual([...performanceBenchmarkIncludes].sort(), Object.keys(baseline.scenarios).sort())
})

test('gate fails when a scenario floor is lowered below measured report without mutating tracked baseline', () => {
  const baseline = JSON.parse(readFileSync(trackedBaselinePath, 'utf8'))
  const report = loadOrSynthesizeReport(baseline)
  const key = performanceBenchmarkIncludes[0]

  const tmp = mkdtempSync(join(tmpdir(), 'themeply-perf-self-'))
  try {
    const reportPath = join(tmp, 'report.json')
    writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)

    const okBaselinePath = join(tmp, 'baseline-ok.json')
    writeFileSync(okBaselinePath, `${JSON.stringify(baseline, null, 2)}\n`)
    const ok = spawnSync(process.execPath, [checkScript, '--baseline', okBaselinePath, '--report', reportPath], {
      cwd: root,
      encoding: 'utf8',
    })
    assert.equal(ok.status, 0, ok.stderr || ok.stdout)

    const tampered = structuredClone(baseline)
    tampered.scenarios[key] = { medianMs: 0.001 }
    const tamperedPath = join(tmp, 'baseline-tampered.json')
    writeFileSync(tamperedPath, `${JSON.stringify(tampered, null, 2)}\n`)

    const check = spawnSync(
      process.execPath,
      [checkScript, '--baseline', tamperedPath, '--report', reportPath],
      { cwd: root, encoding: 'utf8' },
    )
    assert.notEqual(check.status, 0, 'expected gate failure with impossible floor')
    assert.match(check.stderr ?? check.stdout, /check-performance-baseline/)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('same-runner gate detects regressions, versioned correctness, and incompatible environments', () => {
  const baseline = JSON.parse(readFileSync(trackedBaselinePath, 'utf8'))
  const report = loadOrSynthesizeReport(baseline)
  const correctnessObj = baseline.correctness ?? {}
  const referenceCorrectness = correctnessObj.reference ?? correctnessObj
  const reference = structuredClone(report)
  reference.correctness = structuredClone(referenceCorrectness)
  const tmp = mkdtempSync(join(tmpdir(), 'themeply-perf-ref-'))
  const reportPath = join(tmp, 'report.json')
  const referencePath = join(tmp, 'ref.json')
  const baselinePath = join(tmp, 'baseline.json')

  function check(customBaseline = baseline) {
    writeFileSync(reportPath, JSON.stringify(report))
    writeFileSync(referencePath, JSON.stringify(reference))
    writeFileSync(baselinePath, JSON.stringify(customBaseline))
    return spawnSync(
      process.execPath,
      [checkScript, '--baseline', baselinePath, '--report', reportPath, '--reference', referencePath],
      { cwd: root, encoding: 'utf8' },
    )
  }

  try {
    for (const key of performanceBenchmarkIncludes) reference.scenarios[key].medianMs *= 2
    assert.equal(check().status, 0, 'a faster candidate should pass the same-runner gate')

    const versioned = structuredClone(baseline)
    versioned.correctness = {
      reference: { small: { fingerprint: 'ref-fp-1', cssSha256: report.correctness.small.cssSha256 } },
      candidate: { small: { fingerprint: report.correctness.small.fingerprint, cssSha256: report.correctness.small.cssSha256 } },
    }
    reference.correctness.small.fingerprint = 'ref-fp-1'
    assert.equal(check(versioned).status, 0, 'versioned reference vs candidate expectations must succeed')

    reference.correctness.small.fingerprint = referenceCorrectness.small.fingerprint
    reference.scenarios[performanceBenchmarkIncludes[0]].medianMs = 0.001
    assert.notEqual(check().status, 0, 'a real regression must fail')

    reference.scenarios[performanceBenchmarkIncludes[0]].medianMs =
      report.scenarios[performanceBenchmarkIncludes[0]].medianMs * 2
    reference.nodeVersion = 'different-node-version'
    const incompatible = check()
    assert.notEqual(incompatible.status, 0)
    assert.match(incompatible.stderr, /reference nodeVersion differs/)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

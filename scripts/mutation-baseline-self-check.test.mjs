import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { criticalMutationIncludes } from './critical-mutation-includes.mjs'
import { computeMutationMetrics } from './compute-mutation-metrics.mjs'

const root = join(fileURLToPath(import.meta.url), '..', '..')
const trackedBaselinePath = join(root, 'mutation-baseline.json')
const checkScript = join(root, 'scripts/check-mutation-baseline.mjs')

function syntheticReport(overrides = {}) {
  const files = {}
  for (const includePath of criticalMutationIncludes) {
    files[includePath] = {
      mutants: overrides[includePath] ?? [
        { status: 'Killed' },
        { status: 'Killed' },
        { status: 'Killed' },
        { status: 'Killed' },
        { status: 'Survived' },
      ],
    }
  }
  return { files }
}

test('mutation includes match baseline SSOT', () => {
  const baseline = JSON.parse(readFileSync(trackedBaselinePath, 'utf8'))
  assert.deepEqual([...criticalMutationIncludes].sort(), [...baseline.includes].sort())
})

test('computeMutationMetrics returns null MSI on zero eligible mutants', () => {
  const empty = computeMutationMetrics(syntheticReport({ [criticalMutationIncludes[0]]: [] }))
  assert.equal(empty.files[criticalMutationIncludes[0]].coveredMsi, null)
  assert.equal(empty.files[criticalMutationIncludes[0]].totalMsi, null)
})

test('gate passes valid fixture and fails on impossible floor, missing report, or zero denominator', () => {
  const baseline = JSON.parse(readFileSync(trackedBaselinePath, 'utf8'))
  const tmp = mkdtempSync(join(tmpdir(), 'themeply-mut-self-'))
  try {
    const reportPath = join(tmp, 'report.json')
    writeFileSync(reportPath, JSON.stringify(syntheticReport()))

    const okBaseline = {
      ...baseline,
      overall: { coveredMsi: 70 },
      files: Object.fromEntries(criticalMutationIncludes.map((p) => [p, { coveredMsi: 70 }])),
    }
    const okBaselinePath = join(tmp, 'baseline-ok.json')
    writeFileSync(okBaselinePath, JSON.stringify(okBaseline))
    const ok = spawnSync(process.execPath, [checkScript, '--baseline', okBaselinePath, '--report', reportPath], {
      cwd: root,
      encoding: 'utf8',
    })
    assert.equal(ok.status, 0, ok.stderr || ok.stdout)

    const tamperedPath = join(tmp, 'baseline-tampered.json')
    writeFileSync(tamperedPath, JSON.stringify({ ...okBaseline, overall: { coveredMsi: 100 } }))
    const failFloor = spawnSync(
      process.execPath,
      [checkScript, '--baseline', tamperedPath, '--report', reportPath],
      { cwd: root, encoding: 'utf8' },
    )
    assert.notEqual(failFloor.status, 0, 'expected gate failure with impossible floor')
    assert.match(failFloor.stderr ?? failFloor.stdout, /check-mutation-baseline/)

    const zeroReportPath = join(tmp, 'zero-report.json')
    writeFileSync(zeroReportPath, JSON.stringify(syntheticReport({ [criticalMutationIncludes[0]]: [] })))
    const failZero = spawnSync(
      process.execPath,
      [checkScript, '--baseline', okBaselinePath, '--report', zeroReportPath],
      { cwd: root, encoding: 'utf8' },
    )
    assert.notEqual(failZero.status, 0, 'expected gate failure with zero eligible mutants')
    assert.match(failZero.stderr ?? failZero.stdout, /zero-denominator/)

    const failMissing = spawnSync(
      process.execPath,
      [checkScript, '--baseline', okBaselinePath, '--report', join(tmp, 'does-not-exist.json')],
      { cwd: root, encoding: 'utf8' },
    )
    assert.notEqual(failMissing.status, 0, 'expected gate failure when report is missing')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

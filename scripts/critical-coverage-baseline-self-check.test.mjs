import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '..', '..')
const trackedBaselinePath = join(root, 'coverage-baseline.json')
const checkScript = join(root, 'scripts/check-critical-coverage.mjs')
const summaryPath = join(root, 'coverage', 'coverage-summary.json')

test('gate passes on valid baseline copy and fails when a critical file floor is raised', () => {
  const baseline = JSON.parse(readFileSync(trackedBaselinePath, 'utf8'))
  const summary = JSON.parse(readFileSync(summaryPath, 'utf8'))
  const samplePath = Object.keys(baseline.files)[0]
  const stats = Object.entries(summary).find(([key]) => key.replaceAll('\\', '/').endsWith(samplePath))?.[1]
  assert.ok(stats, `no coverage summary for ${samplePath}`)

  const tmp = mkdtempSync(join(tmpdir(), 'themeply-cov-self-'))
  try {
    const validPath = join(tmp, 'baseline-valid.json')
    writeFileSync(validPath, `${JSON.stringify(baseline, null, 2)}\n`)
    const ok = spawnSync(process.execPath, [checkScript, '--baseline', validPath], {
      cwd: root,
      encoding: 'utf8',
    })
    assert.equal(ok.status, 0, ok.stderr || ok.stdout)

    const tampered = {
      ...baseline,
      files: {
        ...baseline.files,
        [samplePath]: {
          lines: 100,
          branches: 100,
        },
      },
    }
    const tamperedPath = join(tmp, 'baseline-tampered.json')
    writeFileSync(tamperedPath, `${JSON.stringify(tampered, null, 2)}\n`)

    const result = spawnSync(process.execPath, [checkScript, '--baseline', tamperedPath], {
      cwd: root,
      encoding: 'utf8',
    })
    assert.notEqual(result.status, 0, 'expected gate failure with impossible floor')
    assert.match(result.stderr ?? result.stdout, /check-critical-coverage/)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

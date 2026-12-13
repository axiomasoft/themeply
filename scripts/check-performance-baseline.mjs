#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performanceBenchmarkIncludes } from './performance-benchmark-includes.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const defaultBaselinePath = join(root, 'performance-baseline.json')
const defaultReportPath = join(root, 'benchmarks', 'last-report.json')

const argv = process.argv.slice(2)
function parseFlag(flag) {
  const idx = argv.indexOf(flag)
  return idx >= 0 && argv[idx + 1] ? resolve(argv[idx + 1]) : undefined
}

const baselinePath = parseFlag('--baseline') ?? defaultBaselinePath
const reportPath = parseFlag('--report') ?? defaultReportPath
const referencePath = parseFlag('--reference')

const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
const report = JSON.parse(readFileSync(reportPath, 'utf8'))
const reference = referencePath ? JSON.parse(readFileSync(referencePath, 'utf8')) : undefined

const budget = baseline.regressionBudgetRatio ?? 0.3
let failed = false

function fail(msg) {
  console.error(`check-performance-baseline: ${msg}`)
  failed = true
}

if (reference !== undefined) {
  for (const field of ['nodeVersion', 'platform', 'arch', 'warmIterations']) {
    if (reference[field] !== report[field]) fail(`reference ${field} differs from the candidate report`)
  }
}

for (const key of performanceBenchmarkIncludes) {
  const floor = (reference ?? baseline).scenarios[key]?.medianMs
  if (typeof floor !== 'number' || !Number.isFinite(floor) || floor <= 0) {
    fail(`missing baseline floor for ${key}`)
    continue
  }
  const observed = report.scenarios[key]?.medianMs
  if (typeof observed !== 'number' || !Number.isFinite(observed) || observed < 0) {
    fail(`missing observed ${key} in report`)
    continue
  }
  const ceiling = floor * (1 + budget)
  if (observed - 1e-9 > ceiling) {
    fail(`${key} median ${observed.toFixed(3)}ms > budget ceiling ${ceiling.toFixed(3)}ms (baseline ${floor}ms + ${budget * 100}%)`)
  }
}

/**
 * Supports both legacy flat `correctness: { small: { fingerprint, cssSha256 } }` and
 * versioned `{ reference: {...}, candidate: {...} }` so candidate fingerprint fixes remain
 * comparable against the historical reference commit.
 */
const correctnessObj = baseline.correctness ?? {}
const candidateCorrectness = correctnessObj.candidate ?? correctnessObj
const referenceCorrectness = correctnessObj.reference ?? correctnessObj

if (reference !== undefined) {
  for (const [corpus, expected] of Object.entries(referenceCorrectness)) {
    const referenceOutput = reference.correctness?.[corpus]
    if (
      referenceOutput?.fingerprint !== expected.fingerprint ||
      (expected.cssSha256 && referenceOutput?.cssSha256 !== expected.cssSha256)
    ) {
      fail(`${corpus} reference correctness mismatch (incomparable workload)`)
    }
  }
}

for (const [corpus, expected] of Object.entries(candidateCorrectness)) {
  const observed = report.correctness?.[corpus]
  if (!observed) {
    fail(`missing correctness block for ${corpus}`)
    continue
  }
  if (observed.fingerprint !== expected.fingerprint) {
    fail(`${corpus} fingerprint mismatch (output correctness)`)
  }
  if (expected.cssSha256 && observed.cssSha256 !== expected.cssSha256) {
    fail(`${corpus} cssSha256 mismatch (output correctness)`)
  }
}

if (failed) process.exit(1)

console.log(
  `check-performance-baseline: ${performanceBenchmarkIncludes.length} scenarios within +${budget * 100}% budget against ${reference ? 'same-runner reference' : 'recorded baseline'}; correctness fingerprints match`,
)

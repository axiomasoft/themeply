#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { computeMutationMetrics, loadMutationReport } from './compute-mutation-metrics.mjs'
import { criticalMutationIncludes } from './critical-mutation-includes.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultBaselinePath = join(root, 'mutation-baseline.json')
const defaultReportPath = join(root, 'mutation', 'mutation-report.json')

function parseFlag(argv, flag) {
  const idx = argv.indexOf(flag)
  return idx !== -1 && argv[idx + 1] ? resolve(argv[idx + 1]) : undefined
}

const argv = process.argv.slice(2)
const baselinePath = parseFlag(argv, '--baseline') ?? defaultBaselinePath
const reportPath = parseFlag(argv, '--report') ?? defaultReportPath

const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
const report = loadMutationReport(reportPath)
const metrics = computeMutationMetrics(report)

let failed = false

function checkFloor(label, metricName, observed, floor) {
  if (typeof observed !== 'number' || !Number.isFinite(observed)) {
    console.error(`check-mutation-baseline: invalid or zero-denominator ${label} ${metricName}`)
    failed = true
    return
  }
  if (observed + 1e-9 < floor) {
    console.error(
      `check-mutation-baseline: ${label} ${metricName} ${observed.toFixed(2)}% < baseline ${floor}%`,
    )
    failed = true
  }
}

checkFloor('overall', 'covered MSI', metrics.overall.coveredMsi, baseline.overall.coveredMsi)
if (typeof baseline.overall.totalMsi === 'number') {
  checkFloor('overall', 'total MSI', metrics.overall.totalMsi, baseline.overall.totalMsi)
}
if (typeof baseline.overall.maxNoCoverage === 'number') {
  if (metrics.overall.counts.NoCoverage > baseline.overall.maxNoCoverage) {
    console.error(
      `check-mutation-baseline: overall NoCoverage ${metrics.overall.counts.NoCoverage} > max ${baseline.overall.maxNoCoverage}`,
    )
    failed = true
  }
}

for (const includePath of criticalMutationIncludes) {
  const floor = baseline.files[includePath]?.coveredMsi
  if (floor === undefined) {
    console.error(`check-mutation-baseline: missing floor for ${includePath}`)
    failed = true
    continue
  }
  const observed = metrics.files[includePath]
  if (observed?.missing) {
    console.error(`check-mutation-baseline: report missing ${includePath}`)
    failed = true
    continue
  }
  checkFloor(includePath, 'covered MSI', observed.coveredMsi, floor)
  if (typeof baseline.files[includePath]?.totalMsi === 'number') {
    checkFloor(includePath, 'total MSI', observed.totalMsi, baseline.files[includePath].totalMsi)
  }
}

if (failed) process.exit(1)
console.log(
  `check-mutation-baseline: overall covered MSI ${metrics.overall.coveredMsi.toFixed(2)}% (total ${metrics.overall.totalMsi.toFixed(2)}%, NoCoverage ${metrics.overall.counts.NoCoverage}) meets baseline ${baseline.overall.coveredMsi}%`,
)

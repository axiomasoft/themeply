import { compileTheme } from '@themeply/core/compiler'
import { checkThemeContrast } from '@themeply/colors'
import { mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const DEFAULT_ROOT = fileURLToPath(new URL('..', import.meta.url))

function themeLookup(resolvedInline, themeName) {
  if (themeName === undefined) return resolvedInline.vars
  const patch = resolvedInline.themes[themeName]
  if (!patch || patch.length === 0) {
    throw new Error(`[themeply] Contrast gate: theme "${themeName}" defines no override variables`)
  }
  const lookup = { ...resolvedInline.vars }
  for (const { varName, value } of patch) lookup[varName] = value
  return lookup
}

/**
 * Compiles `theme`, runs the normative WCAG 2.2 AA + advisory APCA contrast gates (fail-closed),
 * and atomically writes `${root}/dist/tokens.css` when every check passes.
 */
export function genTokens(theme, root = DEFAULT_ROOT) {
  const { resolved: resolvedForCss, css } = compileTheme(theme, {
    serialize: { banner: false },
  })
  const { resolved: resolvedInline } = compileTheme(theme, {
    resolve: { refLayer: 'inline' },
    serialize: { banner: false },
  })

  const base = checkThemeContrast(themeLookup(resolvedInline, undefined))
  const themeNames = Object.keys(resolvedInline.themes).sort()
  const themes = {}
  const allResults = [base]
  for (const name of themeNames) {
    const res = checkThemeContrast(themeLookup(resolvedInline, name))
    themes[name] = res
    allResults.push(res)
  }
  const dark = themes.dark ?? base

  const wcagOk = allResults.every(
    (r) => r.pass && r.skipped === 0 && r.indeterminate === 0,
  )
  const apcaOk = allResults.every((r) => r.apcaPass)
  const pass = wcagOk && apcaOk

  const reports = allResults.flatMap((r) => r.reports)
  const wcagReports = allResults.flatMap((r) => r.wcagReports)

  if (!pass) {
    return { ok: false, reports, wcagReports, base, dark, themes, css: undefined, resolved: resolvedForCss }
  }

  mkdirSync(`${root}/dist`, { recursive: true })
  const dest = `${root}/dist/tokens.css`
  const tmp = `${dest}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  try {
    writeFileSync(tmp, css)
    renameSync(tmp, dest)
  } catch (error) {
    try {
      unlinkSync(tmp)
    } catch {}
    throw error
  }

  return { ok: true, reports, wcagReports, base, dark, themes, css, resolved: resolvedForCss }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const { defaultTheme } = await import('../dist/theme/default.js')
  const result = genTokens(defaultTheme)
  if (!result.ok) {
    console.error('[themeply] Contrast gate failed — dist/tokens.css was NOT written:')
    for (const report of result.wcagReports) {
      if (report.result.status === 'indeterminate') {
        console.error(`  WCAG indeterminate (${report.pair.label}): ${report.result.reason} - ${report.result.message}`)
      } else if (!report.result.pass) {
        console.error(
          `  WCAG fail (${report.pair.label}): ${report.result.ratio.toFixed(2)}:1 < ${report.result.threshold}:1`,
        )
      }
    }
    for (const report of result.reports.filter((r) => !r.pass)) {
      console.error(
        `  APCA fail (${report.pair.label}): |Lc|=${Math.abs(report.lc).toFixed(1)} < ${report.required}`,
      )
    }
    process.exitCode = 1
  } else {
    console.log(
      `[themeply] dist/tokens.css written (WCAG 2.2 AA + APCA passed, ${result.wcagReports.length} pairs).`,
    )
  }
}

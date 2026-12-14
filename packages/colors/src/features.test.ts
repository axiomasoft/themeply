import { describe, expect, test } from 'vitest'
import {
  WCAG22_AAA_LARGE_TEXT_RATIO,
  WCAG22_AAA_NORMAL_TEXT_RATIO,
  checkCvdDistinguishability,
  checkThemeContrast,
  colorToHex,
  colorToHexStrict,
  colorToOklch,
  contrastAPCA,
  contrastWCAG22Ratio,
  deltaEOk,
  ensureContrast,
  evaluateWcag22Policy,
  generateScale,
  generateThemePalette,
  oklchToHex,
  remediateThemeLookup,
  simulateCvd,
  solveOnColor,
  wcag22Threshold,
} from './index'

describe('@themeply/colors — AAA, full-spectrum preserve, remediation, palette, CVD', () => {
  test('WCAG 2.2 AAA thresholds & evaluateWcag22Policy', () => {
    expect(WCAG22_AAA_NORMAL_TEXT_RATIO).toBe(7)
    expect(WCAG22_AAA_LARGE_TEXT_RATIO).toBe(4.5)
    expect(wcag22Threshold({ kind: 'wcag22-text', context: { level: 'AAA', size: 'normal' } })).toBe(7)
    expect(wcag22Threshold({ kind: 'wcag22-text', context: { level: 'AAA', size: 'large' } })).toBe(4.5)

    const midGrayOnWhite = evaluateWcag22Policy('#6e6e6e', '#ffffff', {
      kind: 'wcag22-text',
      context: { level: 'AAA', size: 'normal' },
    })
    expect(midGrayOnWhite.status).toBe('fail')

    const aaaTheme = checkThemeContrast(
      {
        '--color-text': '#000000',
        '--color-bg-page': '#ffffff',
      },
      { level: 'AAA' },
    )
    expect(aaaTheme.pass).toBe(true)
  })

  test('generateScale seedPolicy: preserve keeps exact ultra-dark (#0f172a) and bright yellow (#facc15) seeds', () => {
    for (const seed of ['#0f172a', '#facc15']) {
      const scale = generateScale(seed, { appearance: 'light', seedPolicy: 'preserve' })
      expect(scale).toHaveLength(12)
      expect(scale[8]!.hex).toBe(seed)
      expect(scale[9]!.hex).not.toBe(seed)
    }
    expect(() => generateScale('#000000', { seedPolicy: 'preserve' })).toThrow(/preserve band/)
  })

  test('solveOnColor & ensureContrast guarantee WCAG AA/AAA + APCA across extreme seeds', () => {
    expect(contrastWCAG22Ratio(solveOnColor('#0f172a', { level: 'AAA' }), '#0f172a')).toBeGreaterThanOrEqual(7)
    expect(contrastWCAG22Ratio(solveOnColor('#facc15', { level: 'AAA' }), '#facc15')).toBeGreaterThanOrEqual(7)

    const fixed = ensureContrast('#9ca3af', '#ffffff', { level: 'AA', usage: 'body' })
    expect(contrastWCAG22Ratio(fixed, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(Math.abs(contrastAPCA(fixed, '#ffffff'))).toBeGreaterThanOrEqual(75)
  })

  test('remediateThemeLookup repairs failing tenant brand contrast', () => {
    const brokenTenant = {
      '--color-bg-page': '#ffffff',
      '--color-bg-subtle': '#f8fafc',
      '--color-bg-elevated': '#ffffff',
      '--color-text': '#94a3b8',
      '--color-text-muted': '#cbd5e1',
      '--color-action-primary': '#facc15',
      '--color-action-primary-hover': '#eab308',
      '--color-on-primary': '#ffffff',
      '--color-link': '#93c5fd',
      '--color-link-hover': '#60a5fa',
      '--color-focus-ring': '#e2e8f0',
    }
    const res = remediateThemeLookup(brokenTenant, { level: 'AA' })
    expect(res.report.pass).toBe(true)
    expect(res.adjustments.length).toBeGreaterThan(0)
  })

  test('generateThemePalette produces passing light/dark/high-contrast themes from ultra-dark or yellow seeds', () => {
    for (const brand of ['#0f172a', '#facc15', '#2563eb']) {
      for (const appearance of ['light', 'dark'] as const) {
        const std = generateThemePalette({ brand, appearance, contrastLevel: 'standard' })
        const stdCheck = checkThemeContrast(std.roles, { level: 'AA' })
        expect(stdCheck.pass, `${brand} ${appearance} AA`).toBe(true)

        const hc = generateThemePalette({ brand, appearance, contrastLevel: 'high' })
        const hcCheck = checkThemeContrast(hc.roles, { level: 'AAA' })
        expect(hcCheck.pass, `${brand} ${appearance} AAA`).toBe(true)
      }
    }
  })

  test('simulateCvd + checkCvdDistinguishability operate in linear sRGB and measure OKLab ΔE', () => {
    const protan = simulateCvd('#ef4444', 'protanopia', 1)
    expect(protan).toMatch(/^#[0-9a-f]{6}$/)
    expect(simulateCvd('#ef4444', 'protanopia', 0)).toBe('#ef4444')
    expect(deltaEOk('#ffffff', '#000000')).toBeGreaterThan(0.9)

    const statusReport = checkCvdDistinguishability(
      { success: '#16a34a', warning: '#facc15', error: '#dc2626', info: '#2563eb' },
      { minDeltaE: 0.04 },
    )
    expect(statusReport.pairs.length).toBe(18)

    expect(colorToHex('not-a-color')).toBe('not-a-color')
    expect(() => colorToHexStrict('var(--x)')).toThrow()
    expect(colorToOklch('#3355ff').alpha).toBe(1)
    expect(oklchToHex(0.5, 0, null)).toMatch(/^#[0-9a-f]{6}$/)
  })
})

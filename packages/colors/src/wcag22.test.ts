import { describe, expect, test } from 'vitest'

import {
  WCAG22_AA_NORMAL_TEXT_RATIO,
  contrastWCAG22Ratio,
  evaluateWcag22Policy,
  relativeLuminanceSrgb,
  wcagContrastRatio,
} from './wcag22'

describe('wcagContrastRatio', () => {
  test('threshold equality: 4.5:1 boundary (AA normal text)', () => {
    const ratio = contrastWCAG22Ratio('#767676', '#ffffff')
    expect(ratio).toBeGreaterThanOrEqual(WCAG22_AA_NORMAL_TEXT_RATIO)
    const justBelow = contrastWCAG22Ratio('#777777', '#ffffff')
    const evalPass = evaluateWcag22Policy('#767676', '#ffffff', {
      kind: 'wcag22-text',
      context: { level: 'AA', size: 'normal' },
    })
    const evalFail = evaluateWcag22Policy('#777777', '#ffffff', {
      kind: 'wcag22-text',
      context: { level: 'AA', size: 'normal' },
    })
    expect(evalPass.status).toBe('pass')
    expect(evalFail.status).toBe('fail')
    expect(justBelow).toBeLessThan(WCAG22_AA_NORMAL_TEXT_RATIO)
  })

  test('gradient foreground → indeterminate (not pass)', () => {
    const result = evaluateWcag22Policy('linear-gradient(#000, #fff)', '#ffffff', {
      kind: 'wcag22-text',
      context: { level: 'AA', size: 'normal' },
    })
    expect(result.status).toBe('indeterminate')
    if (result.status === 'indeterminate') expect(result.reason).toBe('gradient')
  })

  test('repeating gradients and non-solid functions classify as indeterminate', () => {
    const policy = { kind: 'wcag22-text', context: { level: 'AA', size: 'normal' } } as const
    const rep = evaluateWcag22Policy('repeating-linear-gradient(45deg, #000, #fff 10px)', '#ffffff', policy)
    expect(rep.status).toBe('indeterminate')
    if (rep.status === 'indeterminate') expect(rep.reason).toBe('gradient')

    const cssVar = evaluateWcag22Policy('var(--color-text)', '#ffffff', policy)
    expect(cssVar.status).toBe('indeterminate')
    if (cssVar.status === 'indeterminate') expect(cssVar.reason).toBe('non_solid')
  })

  test('wide-gamut colors map into sRGB before luminance so contrast ratio never exceeds 21:1', () => {
    const ratio = contrastWCAG22Ratio('oklch(0.9 0.4 140)', '#000000')
    expect(ratio).toBeLessThanOrEqual(21)
    expect(ratio).toBeGreaterThan(1)
    expect(relativeLuminanceSrgb([-0.5, 1.2, 0.5])).toBeGreaterThanOrEqual(0)
    expect(relativeLuminanceSrgb([-0.5, 1.2, 0.5])).toBeLessThanOrEqual(1)
  })

  test('symmetry via relative luminance helper', () => {
    const l1 = 0.2
    const l2 = 0.8
    expect(wcagContrastRatio(l1, l2)).toBeCloseTo(wcagContrastRatio(l2, l1), 10)
  })
})

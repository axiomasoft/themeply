import { expect, test } from 'vitest'
import {
  atelierGamutPair, axioma_protected_invariants, contrastAPCA, contrastWCAG22Ratio, enforceAtelierBrand,
} from './index'

const EXPECT = {
  'ax.color.accounting.red_storno': '#D40C1A',
  'ax.color.accounting.red_storno.fg': '#D40C1A',
  'ax.color.status.danger': '#C62828',
  'ax.color.accounting.debit': '#006755',
  'ax.color.accounting.credit': '#204F9F',
  'ax.color.tax.urgent': '#944000',
}

test('white label yellow preserves channel equality and all six protected colors', () => {
  const result = enforceAtelierBrand('light', {
    'ax.color.accent': '#FFFF00',
    'ax.color.surface': '#FFFFFF',
    'ax.color.accent.text': '#FFFF00',
    'ax.color.on.accent': '#FFFFFF',
    ...Object.fromEntries(Object.keys(EXPECT).map(key => [key, '#00FF00'])),
  })
  expect(axioma_protected_invariants.light).toEqual(EXPECT)
  expect(result).toEqual({
    ...EXPECT,
    'ax.color.accent': '#FFFF00',
    'ax.color.surface': '#FFFFFF',
    'ax.color.accent.text': '#7A7A00',
    'ax.color.on.accent': '#1B1917',
  })
  expect(contrastWCAG22Ratio('#7A7A00', '#FFFFFF')).toBeCloseTo(4.5540, 4)
  expect(contrastWCAG22Ratio('#7B7B00', '#FFFFFF')).toBeCloseTo(4.4916, 4)
  expect(contrastAPCA('#7A7A00', '#FFFFFF')).toBeCloseTo(71.457, 3)
})

test('APCA 0.0.98G-4g preserves reverse polarity on Warm Obsidian', () => {
  expect(contrastAPCA('#FF9892', '#1C1B18')).toBeCloseTo(-60.776, 3)
  expect(contrastWCAG22Ratio('#FF9892', '#1C1B18')).toBeCloseTo(8.3310, 4)
  const result = enforceAtelierBrand('dark', {
    'ax.color.accent': '#1C1B18', 'ax.color.surface': '#1C1B18',
    'ax.color.accounting.red_storno.fg': '#000000',
  })
  expect(result['ax.color.accounting.red_storno.fg']).toBe('#FF9892')
  expect(result['ax.color.on.accent']).toBe('#FFFFFF')
  expect(contrastWCAG22Ratio(result['ax.color.accent.text']!, '#1C1B18')).toBeGreaterThanOrEqual(4.5)
})

test('CSS Color 4 maps Display P3 primaries separately from the fallback', () => {
  expect(atelierGamutPair('color(display-p3 1 0 0)')).toEqual({ srgb: '#FF0B0C', p3: [1, 0, 0] })
  const wide = atelierGamutPair('oklch(0.65 0.4 30)')
  expect(wide.srgb).toBe('#FF1300')
  expect(wide.p3.map(n => Math.round(n * 255))).toEqual([255, 0, 0])
  for (const invalid of ['#fff8', 'var(--brand)']) {
    expect(() => atelierGamutPair(invalid)).toThrowError(expect.objectContaining({ code: 'BAD_COLOR' }))
  }
})

import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { atelierGamutPair } from '@themeply/colors'
import { resolveAtelier } from './index'

const EXPECT = {
  light: ['#FAF8F4', '#F3F0EB', '#FFFFFF', '#B74F27', '#007CDF'],
  dark: ['#141211', '#0F0E0C', '#1C1B18', '#FA946C', '#75BFFF'],
}

test('Atelier resolves the independent palette, density and contrast axes', async () => {
  const theme = await resolveAtelier(resolve(import.meta.dirname, '../../../tokens/theme.resolver.json'))
  expect(theme.row).toEqual({ comfortable: 44, compact: 28 })
  expect(theme.weight).toEqual({ standard: 400, high: 600 })
  expect(theme.focusWidth).toEqual({ standard: 2, high: 4 })
  expect(theme.organizationWidth).toBe(3)
  for (const mode of ['light', 'dark'] as const) {
    const colors = theme.colors[mode]
    const hex = (key: string) => atelierGamutPair(colors['ax.color.' + key]!).srgb
    expect(['canvas', 'sidebar', 'surface', 'accent', 'focus'].map(hex)).toEqual(EXPECT[mode])
    const organizations = Array.from({ length: 12 }, (_, i) => hex('organization.' + (i + 1)))
    expect(new Set(organizations).size).toBe(12)
  }
})

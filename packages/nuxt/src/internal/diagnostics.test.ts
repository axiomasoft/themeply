import { describe, expect, it } from 'vitest'
import { ThemeplyError } from '@themeply/core'
import { formatThemeFailure } from './diagnostics'

describe('Nuxt diagnostic adapter (P1.4)', () => {
  it('renders ThemeplyError by code through pretty/json without changing severity', () => {
    const err = new ThemeplyError('CYCLE', 'Circular token reference: color.a → color.b → color.a', {
      path: ['color', 'a'],
    })
    const pretty = formatThemeFailure(err, 'pretty')
    const report = JSON.parse(formatThemeFailure(err, 'json')) as {
      diagnostics: Array<{ code: string; severity: string }>
    }
    expect(pretty).toContain('error THEMEPLY_REF_CYCLE')
    expect(report.diagnostics).toEqual([
      expect.objectContaining({ code: 'THEMEPLY_REF_CYCLE', severity: 'error' }),
    ])
  })
})

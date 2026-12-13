import { describe, expect, test } from 'vitest'

import { ThemeonError } from '../errors'
import { createDtcgCollector, isLossyDtcgDiagnostic } from './diagnostics'
import { fromDTCG } from './from-dtcg'

describe('dtcg diagnostics', () => {
  test('collector records explicit structured codes directly without message inference', () => {
    const collector = createDtcgCollector()
    collector.push('THEMEON_DTCG_UNKNOWN_TYPE', 'token "a" has no resolvable $type', ['a'])
    expect(collector.warnings).toEqual(['token "a" has no resolvable $type'])
    expect(collector.diagnostics).toEqual([
      {
        code: 'THEMEON_DTCG_UNKNOWN_TYPE',
        severity: 'warning',
        message: 'token "a" has no resolvable $type',
        path: ['a'],
      },
    ])
    expect(isLossyDtcgDiagnostic('THEMEON_DTCG_EXTENSIONS_NOT_CARRIED')).toBe(true)
    expect(isLossyDtcgDiagnostic('THEMEON_DTCG_EMPTY_IMPORT')).toBe(false)
  })

  test('lossy import rejected by default (D2)', () => {
    expect(() =>
      fromDTCG({
        color: { a: { $type: 'color', $value: '#000', $extensions: { x: 1 } } },
      }),
    ).toThrow(ThemeonError)
    try {
      fromDTCG({
        color: { a: { $type: 'color', $value: '#000', $extensions: { x: 1 } } },
      })
    } catch (error) {
      expect(error).toBeInstanceOf(ThemeonError)
      expect((error as ThemeonError).code).toBe('DTCG_LOSSY_IMPORT')
    }
  })
})

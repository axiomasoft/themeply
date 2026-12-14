import { describe, expect, test } from 'vitest'
import { THEMEPLY_ERROR_CODES, ThemeplyError } from './errors'
import { THEMEPLY_ERROR_TO_DIAGNOSTIC } from './diagnostics/catalog'

describe('ThemeplyError', () => {
  test('несёт код и сообщение, является instanceof Error', () => {
    const err = new ThemeplyError('CYCLE', 'Circular token reference: color.a → color.b → color.a')

    expect(err).toBeInstanceOf(Error)
    expect(err).toBeInstanceOf(ThemeplyError)
    expect(err.code).toBe('CYCLE')
    expect(err.message).toBe('Circular token reference: color.a → color.b → color.a')
    expect(err.name).toBe('ThemeplyError')
  })

  test.each([
    'CYCLE',
    'UNKNOWN_PATH',
    'BAD_VALUE',
    'NAME_COLLISION',
    'DTCG_PARSE',
    'DTCG_LOSSY_IMPORT',
    'PATCH_LIMIT',
    'PATCH_POLICY',
    'PATCH_UNICODE',
    'PATCH_CYCLE',
  ] as const)('код %s сохраняется на инстансе', (code) => {
    const err = new ThemeplyError(code, 'msg')
    expect(err.code).toBe(code)
  })

  test('every ThemeplyError code has an additive diagnostic mapping', () => {
    for (const code of THEMEPLY_ERROR_CODES) {
      expect(THEMEPLY_ERROR_TO_DIAGNOSTIC[code]).toMatch(/^THEMEPLY_/)
    }
  })

  test('path and hint are optional structured diagnostics and omit hostile payload by contract of callers', () => {
    const err = new ThemeplyError('PATCH_LIMIT', 'Tenant patch exceeds the selected trust bounds', {
      path: ['color', 'bg', 'page'],
      hint: 'Shorten the value',
    })
    expect(err.path).toEqual(['color', 'bg', 'page'])
    expect(err.hint).toBe('Shorten the value')
    expect(Object.isFrozen(err.path)).toBe(true)
  })

  test('omitted options do not define optional properties while cause and diagnostics are preserved when supplied', () => {
    const plain = new ThemeplyError('BAD_VALUE', 'bad')
    expect('cause' in plain).toBe(false)
    expect(plain.cause).toBeUndefined()
    expect(plain.hint).toBeUndefined()
    expect(plain.path).toBeUndefined()
    expect(plain.diagnostics).toBeUndefined()

    const rootCause = new Error('root failure')
    const detailed = new ThemeplyError('VALIDATION_FAILED', 'failed', {
      cause: rootCause,
      hint: 'fix it',
      path: ['color', 'a'],
      diagnostics: [{ code: 'THEMEPLY_X', severity: 'error', message: 'm' }],
    })
    expect(detailed.cause).toBe(rootCause)
    expect(detailed.hint).toBe('fix it')
    expect(detailed.path).toEqual(['color', 'a'])
    expect(Object.isFrozen(detailed.path)).toBe(true)
    expect(detailed.diagnostics).toHaveLength(1)
    expect(Object.isFrozen(detailed.diagnostics)).toBe(true)
  })
})

import { describe, expect, test } from 'vitest'
import {
  DEFAULT_ATTRIBUTE,
  DEFAULT_STORAGE_KEY,
  asThemeName,
  resolveThemePreference,
  themeInitScript,
} from './index'

function runScript(
  script: string,
  opts: {
    stored?: string | null
    throwOnStorage?: boolean
    systemDark?: boolean
    noMatchMedia?: boolean
    attribute?: string
  } = {},
): string | undefined {
  const attrs: Record<string, string> = {}
  const document = {
    documentElement: {
      setAttribute: (name: string, val: string) => {
        attrs[name] = val
      },
    },
  }
  const localStorage = {
    getItem: () => {
      if (opts.throwOnStorage) throw new Error('SecurityError: storage blocked')
      return opts.stored ?? null
    },
  }
  const matchMedia = opts.noMatchMedia
    ? undefined
    : () => ({ matches: opts.systemDark ?? false })
  new Function('document', 'localStorage', 'matchMedia', script)(document, localStorage, matchMedia)
  return attrs[opts.attribute ?? DEFAULT_ATTRIBUTE]
}

describe('@themeply/core/anti-fouc', () => {
  test('isolates SecurityError from localStorage.getItem and still applies system/default fallback', () => {
    const script = themeInitScript({ themes: ['light', 'dark'] })
    expect(runScript(script, { throwOnStorage: true, systemDark: true })).toBe('dark')
    expect(runScript(script, { throwOnStorage: true, systemDark: false })).toBe('light')
  })

  test('supports storageKey: null without referencing localStorage', () => {
    const script = themeInitScript({ storageKey: null, default: 'dark' })
    expect(script).not.toContain('localStorage')
    expect(runScript(script, { throwOnStorage: true })).toBe('dark')
  })

  test('rejects invalid data-* attributes and unsafe tokens', () => {
    expect(() => themeInitScript({ attribute: 'class' })).toThrow(/data-/)
    expect(() => themeInitScript({ attribute: 'data-Invalid' })).toThrow(/data-/)
    expect(() => themeInitScript({ storageKey: 'x\u2028y' })).toThrow(/must not contain/)
    expect(() => themeInitScript({ darkTheme: '</script>' })).toThrow(/must not contain/)
    expect(() => themeInitScript({ default: DEFAULT_STORAGE_KEY + '"' })).toThrow(/must not contain/)
  })

  test('handles missing matchMedia gracefully', () => {
    const script = themeInitScript({ themes: ['light', 'dark'] })
    expect(runScript(script, { noMatchMedia: true })).toBe('light')
  })

  test('asThemeName and resolveThemePreference share exact behavior', () => {
    expect(asThemeName('')).toBeUndefined()
    expect(asThemeName('   ')).toBeUndefined()
    expect(asThemeName(' dark')).toBe(' dark')
    expect(
      resolveThemePreference({
        stored: 'system',
        themes: ['light', 'dark'],
        systemDark: true,
      }),
    ).toEqual({ preference: 'system', theme: 'dark' })
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { ThemeplyError } from '@themeply/core'
import {
  EXIT_CLI_ERROR,
  emitCliError,
  parseOutputFormatFlag,
  parseRefLayerFlag,
  readCliVersion,
  writeStdout,
} from './cli-flags'

describe('cli-flags helpers', () => {
  it('reads version from package.json consistently', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
    const version = readCliVersion()
    expect(version).toBe(pkg.version)
    expect(version).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('validates --format and --ref-layer flags', () => {
    expect(parseOutputFormatFlag(undefined)).toBe('pretty')
    expect(parseOutputFormatFlag('github')).toBe('github')
    expect(() => parseOutputFormatFlag('yaml')).toThrow('Invalid --format')

    expect(parseRefLayerFlag(undefined)).toBeUndefined()
    expect(parseRefLayerFlag('inline')).toBe('inline')
    expect(() => parseRefLayerFlag('nope')).toThrow('Invalid --ref-layer')
  })

  it('emits valid machine JSON errors with exit code 2 convention', () => {
    const chunks: string[] = []
    const spy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
      chunks.push(String(chunk))
      return true
    })
    try {
      emitCliError(
        new ThemeplyError('BAD_VALUE', 'Invalid prefix'),
        'json',
      )
      writeStdout('')
      expect(EXIT_CLI_ERROR).toBe(2)
      const parsed = JSON.parse(chunks.join('')) as { ok: boolean; error: { code: string; message: string } }
      expect(parsed.ok).toBe(false)
      expect(parsed.error.code).toBe('BAD_VALUE')
      expect(parsed.error.message).toContain('Invalid prefix')
    } finally {
      spy.mockRestore()
    }
  })
})

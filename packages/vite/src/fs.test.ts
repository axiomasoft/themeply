import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { THEMEPLY_VITE_ARTIFACT_OWNER } from '@themeply/core/delivery'
import { atomicWriteText, readJsonOwner, removeIfOwned, themeplyOwnsArtifact } from './fs'

describe('atomicWriteText', () => {
  const dirs: string[] = []
  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    dirs.length = 0
  })

  test('readers never see partial writes (temp + rename)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'themeply-atomic-'))
    dirs.push(dir)
    const dest = join(dir, 'out.json')
    const payload = JSON.stringify({ owner: THEMEPLY_VITE_ARTIFACT_OWNER, ok: true }) + '\n'
    atomicWriteText(dest, payload)
    expect(readFileSync(dest, 'utf8')).toBe(payload)
    expect(readJsonOwner(dest)).toBe(THEMEPLY_VITE_ARTIFACT_OWNER)
  })

  test('removeIfOwned skips foreign artifacts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'themeply-owner-'))
    dirs.push(dir)
    const foreign = join(dir, 'foreign.json')
    writeFileSync(foreign, JSON.stringify({ owner: 'other-tool' }) + '\n')
    removeIfOwned(foreign)
    expect(themeplyOwnsArtifact(foreign)).toBe(false)
    expect(readFileSync(foreign, 'utf8')).toContain('other-tool')

    const ours = join(dir, 'ours.json')
    writeFileSync(ours, `${JSON.stringify({ owner: '@themeply/vite' })}\n`)
    expect(themeplyOwnsArtifact(ours)).toBe(true)
    removeIfOwned(ours)
    expect(() => readFileSync(ours, 'utf8')).toThrow()
  })

  test('skips unchanged writes and removes temp files when destination fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'themeply-unchanged-'))
    dirs.push(dir)
    const dest = join(dir, 'out.txt')
    const first = atomicWriteText(dest, 'hello')
    expect(first.unchanged).toBe(false)
    const second = atomicWriteText(dest, 'hello')
    expect(second.unchanged).toBe(true)

    const dirTarget = join(dir, 'existing-dir')
    atomicWriteText(join(dirTarget, 'keep.txt'), 'keep')
    expect(() => atomicWriteText(dirTarget, 'overwrite-fail')).toThrow()
    const entries = readdirSync(dir)
    expect(entries.some((name) => name.endsWith('.tmp'))).toBe(false)
  })
})

import { THEMEPLY_VITE_ARTIFACT_OWNER } from '@themeply/core/delivery'
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export interface AtomicWriteResult {
  readonly path: string
  readonly bytes: number
  readonly unchanged: boolean
}

/**
 * Same-filesystem atomic replace: skips write when file content is byte-identical,
 * writes to a PID-scoped temp file, renames into place, and unlinks temp file on error.
 */
export function atomicWriteText(path: string, contents: string): AtomicWriteResult {
  const bytes = Buffer.byteLength(contents, 'utf8')
  try {
    if (readFileSync(path, 'utf8') === contents) {
      return { path, bytes, unchanged: true }
    }
  } catch {
    // Missing or unreadable target — proceed with atomic write.
  }

  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  try {
    writeFileSync(tmp, contents, 'utf8')
    renameSync(tmp, path)
  } catch (error) {
    try {
      unlinkSync(tmp)
    } catch {
      // Ignore cleanup failure when throwing the original error.
    }
    throw error
  }
  return { path, bytes, unchanged: false }
}

export function readJsonOwner(path: string): string | undefined {
  try {
    const raw = readFileSync(path, 'utf8')
    const parsed = JSON.parse(raw) as { owner?: string }
    return typeof parsed.owner === 'string' ? parsed.owner : undefined
  } catch {
    return undefined
  }
}

/** Returns true when Themeply owns the artifact at `path`. */
export function themeplyOwnsArtifact(path: string): boolean {
  const owner = readJsonOwner(path)
  if (owner === undefined) return false
  return owner === THEMEPLY_VITE_ARTIFACT_OWNER
}

export function removeIfOwned(path: string): void {
  if (!themeplyOwnsArtifact(path)) return
  try {
    unlinkSync(path)
  } catch {
    // ignore missing
  }
}

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { glob } from 'tinyglobby'
import type { SourceFile } from './types'

function compareCodeUnit(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

/**
 * Collects source files deterministically (sorted code-unit order) using `tinyglobby`.
 */
export async function scanSources(
  cwd: string,
  patterns: readonly string[],
  ignore: readonly string[],
): Promise<SourceFile[]> {
  const files = await glob(patterns, { cwd, ignore: [...ignore] })
  const sorted = [...files].sort(compareCodeUnit)
  return Promise.all(
    sorted.map(async (file): Promise<SourceFile> => ({
      file,
      content: await readFile(join(cwd, file), 'utf8'),
    })),
  )
}

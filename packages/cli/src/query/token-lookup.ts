import { canonicalId } from '@themeply/core/compiler'
import type { IrDocument, IrPath, IrToken } from '@themeply/core/compiler'

export function parseTokenPath(raw: string): IrPath {
  const trimmed = raw.trim()
  if (trimmed === '') throw new Error('Token path is required')

  const segments: string[] = []
  let current = ''
  let i = 0

  while (i < trimmed.length) {
    const ch = trimmed[i]!
    if (ch === '\\' && i + 1 < trimmed.length) {
      current += trimmed[i + 1]!
      i += 2
      continue
    }
    if (ch === '.') {
      if (current.length > 0) {
        segments.push(current)
        current = ''
      }
      i += 1
      continue
    }
    if (ch === '[') {
      if (current.length > 0) {
        segments.push(current)
        current = ''
      }
      const closeIdx = trimmed.indexOf(']', i + 1)
      if (closeIdx === -1) {
        throw new Error(`Unclosed bracket in token path: ${raw}`)
      }
      let inner = trimmed.slice(i + 1, closeIdx).trim()
      if (
        (inner.startsWith("'") && inner.endsWith("'") && inner.length >= 2) ||
        (inner.startsWith('"') && inner.endsWith('"') && inner.length >= 2)
      ) {
        inner = inner.slice(1, -1)
      }
      if (inner.length > 0) segments.push(inner)
      i = closeIdx + 1
      continue
    }
    current += ch
    i += 1
  }
  if (current.length > 0) segments.push(current)
  return segments
}

export function pathLabel(path: readonly string[]): string {
  return path.join('.')
}

export function findIrToken(document: IrDocument, path: IrPath): IrToken | undefined {
  const id = canonicalId(path)
  for (const token of document.tokens) {
    if (token.id === id) return token
  }
  for (const list of Object.values(document.themes)) {
    for (const token of list) {
      if (token.id === id) return token
    }
  }
  return undefined
}

export function pathEquals(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((segment, index) => segment === b[index])
}

export function findResolvedByPath(
  resolved: import('@themeply/core/compiler').ResolvedTheme,
  path: IrPath,
): import('@themeply/core/compiler').ResolvedToken | undefined {
  const baseMatch = resolved.tokens.find((token) => pathEquals(token.path, path))
  if (baseMatch !== undefined) return baseMatch
  for (const tokens of Object.values(resolved.themes)) {
    const themeMatch = tokens.find((token) => pathEquals(token.path, path))
    if (themeMatch !== undefined) return themeMatch
  }
  return undefined
}

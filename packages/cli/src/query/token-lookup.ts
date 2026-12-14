import { canonicalId } from '@themeply/core/compiler'
import type { IrDocument, IrPath, IrToken } from '@themeply/core/compiler'

export function parseTokenPath(raw: string): IrPath {
  const trimmed = raw.trim()
  if (trimmed === '') throw new Error('Token path is required')
  return trimmed.split('.').filter((segment) => segment.length > 0)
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

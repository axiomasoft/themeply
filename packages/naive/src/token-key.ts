import { formatVarName, type CssVarName, type ResolvedToken } from '@themeply/core'

/**
 * Computes the unprefixed canonical `--*` variable name for a resolved token so adapters
 * look up roles identically regardless of `NamingOptions.prefix`.
 */
export function canonicalTokenVarName(token: ResolvedToken): CssVarName {
  if (token.varName.endsWith('--line-height')) {
    const clean = token.path.filter((segment) => segment.length > 0)
    const basePath =
      clean.length >= 3 && clean[clean.length - 2] === 'line' && clean[clean.length - 1] === 'height'
        ? clean.slice(0, -2)
        : token.path
    return `${formatVarName(basePath)}--line-height` as CssVarName
  }
  return formatVarName(token.path)
}

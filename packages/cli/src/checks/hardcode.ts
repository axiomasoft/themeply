import { extractCssAstFacts, type CssAstFacts } from './css-ast'
import type { Finding, SourceFile } from './types'

export interface HardcodeOptions {
  /** Allowed pixel values not flagged as hardcoded (default `[0, 1]`). */
  allowPx?: readonly number[] | undefined
  /** Pre-extracted CSS AST facts to avoid reparsing sources. */
  facts?: CssAstFacts | undefined
  /** Flag hardcoded literals inside `var(--x, <fallback>)` as well. Default `false`. */
  strictFallbacks?: boolean | undefined
}

const DEFAULT_ALLOW_PX: readonly number[] = [0, 1]

export function checkHardcode(sources: readonly SourceFile[], opts?: HardcodeOptions): Finding[] {
  const allowPx = new Set(opts?.allowPx ?? DEFAULT_ALLOW_PX)
  const facts = opts?.facts ?? extractCssAstFacts(sources)
  const strictFallbacks = opts?.strictFallbacks ?? false
  const findings: Finding[] = []

  for (const literal of facts.hardcodedLiterals) {
    if (!strictFallbacks && literal.inVarFallback) continue
    if (literal.kind === 'hex') {
      findings.push({
        level: 'warning',
        rule: 'hardcode',
        message: `hardcoded hex ${literal.text}`,
        file: literal.file,
        line: literal.line,
      })
      continue
    }
    if (literal.kind === 'px') {
      if (literal.pxValue !== undefined && allowPx.has(literal.pxValue)) continue
      findings.push({
        level: 'warning',
        rule: 'hardcode',
        message: `hardcoded px value ${literal.text}`,
        file: literal.file,
        line: literal.line,
      })
      continue
    }
    findings.push({
      level: 'warning',
      rule: 'hardcode',
      message: `hardcoded color literal ${literal.text}(...)`,
      file: literal.file,
      line: literal.line,
    })
  }

  return findings
}

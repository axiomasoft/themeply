import type { ResolvedTheme } from '@themeply/core'
import type { IrDocument } from '@themeply/core/compiler'
import type { CssAstFacts } from './css-ast'
import type { Finding } from './types'

/**
 * Flags `sys`-layer tokens authored with raw literals instead of referencing a `ref`/palette token.
 */
export function checkSysNoLiterals(document: IrDocument): Finding[] {
  const sysSet = new Set(document.sysIds)
  const findings: Finding[] = []
  for (const token of document.tokens) {
    if (!sysSet.has(token.id)) continue
    if (token.value.kind !== 'alias') {
      findings.push({
        level: 'warning',
        rule: 'architecture',
        code: 'THEMEPLY_SYS_LITERAL_FORBIDDEN',
        message: `sys token "${token.path.join('.')}" uses a raw literal instead of a palette/ref alias`,
      })
    }
  }
  return findings
}

/**
 * Flags component CSS `var(--...)` references that target palette-only `ref` variables directly
 * instead of consuming semantic `sys` variables.
 */
export function checkNoPrimitiveInComponents(
  document: IrDocument,
  resolved: ResolvedTheme,
  facts: CssAstFacts,
): Finding[] {
  const sysSet = new Set(document.sysIds)
  const primitivePathKeys = new Set<string>()
  for (const token of document.tokens) {
    if (!sysSet.has(token.id)) {
      primitivePathKeys.add(JSON.stringify(token.path))
    }
  }

  const primitiveVarNames = new Set<string>()
  for (const token of resolved.tokens) {
    if (primitivePathKeys.has(JSON.stringify(token.path))) {
      primitiveVarNames.add(token.varName)
    }
  }

  const findings: Finding[] = []
  for (const ref of facts.varRefs) {
    if (primitiveVarNames.has(ref.name)) {
      findings.push({
        level: 'warning',
        rule: 'architecture',
        code: 'THEMEPLY_COMPONENT_USES_PRIMITIVE',
        message: `component references primitive palette variable ${ref.name} directly instead of a semantic sys token`,
        file: ref.file,
        line: ref.line,
      })
    }
  }
  return findings
}

import type { ResolvedTheme } from '@themeply/core'
import { extractCssAstFacts, extractTemplateAndScriptUsage, type CssAstFacts } from './css-ast'
import type { Finding, SourceFile } from './types'

function collectGenerated(resolved: ResolvedTheme): Set<string> {
  const names = new Set<string>()
  for (const token of resolved.tokens) names.add(token.varName)
  for (const patch of Object.values(resolved.themes)) {
    for (const token of patch) names.add(token.varName)
  }
  for (const alias of resolved.aliases) names.add(alias.alias)
  return names
}

export interface CoverageOptions {
  /** Custom-property prefixes (e.g. `--reka-`, `--tw-`) excluded from dead-reference errors. */
  ignorePrefixes?: readonly string[] | undefined
  /** Pre-extracted CSS AST facts to avoid reparsing sources. */
  facts?: CssAstFacts | undefined
}

export function checkCoverage(
  resolved: ResolvedTheme,
  sources: readonly SourceFile[],
  opts: CoverageOptions = {},
): Finding[] {
  const generated = collectGenerated(resolved)
  const ignorePrefixes = opts.ignorePrefixes ?? []
  const facts = opts.facts ?? extractCssAstFacts(sources)
  const used = extractTemplateAndScriptUsage(sources, resolved)
  const findings: Finding[] = []

  for (const err of facts.parseErrors) {
    findings.push({
      level: 'error',
      rule: 'token-coverage',
      message: `CSS parse error: ${err.message}`,
      file: err.file,
      line: err.line,
    })
  }

  for (const ref of facts.varRefs) {
    used.add(ref.name)
  }

  for (const ref of facts.varRefs.filter(
    (entry) =>
      !generated.has(entry.name) &&
      !facts.declaredCustomProps.has(entry.name) &&
      !ignorePrefixes.some((prefix) => entry.name.startsWith(prefix)),
  )) {
    findings.push({
      level: 'error',
      rule: 'token-coverage',
      message: `dead var reference ${ref.name}`,
      file: ref.file,
      line: ref.line,
    })
  }

  for (const varName of [...generated].filter((name) => !used.has(name))) {
    findings.push({ level: 'warning', rule: 'token-coverage', message: `unused token ${varName}` })
  }

  return findings
}

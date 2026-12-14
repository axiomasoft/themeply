import type { ResolvedTheme } from '@themeply/core'
import { createRequire } from 'node:module'
import postcss, { type Comment, type Declaration, type Node, type Root } from 'postcss'
import valueParser, { type Node as ValueNode } from 'postcss-value-parser'
import type { SourceFile } from './types'

export interface ExtractedVarRef {
  readonly name: string
  readonly file: string
  readonly line: number
}

export interface ExtractedLiteral {
  readonly kind: 'hex' | 'px' | 'color-fn'
  readonly text: string
  readonly pxValue?: number
  readonly inVarFallback?: boolean
  readonly file: string
  readonly line: number
}

export interface CssAstFacts {
  readonly declaredCustomProps: ReadonlySet<string>
  readonly varRefs: readonly ExtractedVarRef[]
  readonly hardcodedLiterals: readonly ExtractedLiteral[]
  readonly parseErrors: readonly { readonly file: string; readonly line: number; readonly message: string }[]
}

const IGNORE_DIRECTIVE_WITH_REASON_RE = /^\s*themeply-ignore:\s*\S[\s\S]*$/i
const HEX_LITERAL_RE = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
const PX_LITERAL_RE = /^(-?(?:\d+(?:\.\d+)?|\.\d+))px$/i
const COLOR_FUNCTIONS = new Set([
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
  'color-mix',
])

const require = createRequire(import.meta.url)

type ParseSfcFn = (
  source: string,
  opts?: { filename?: string },
) => {
  descriptor: {
    styles: ReadonlyArray<{ content: string; loc?: { start?: { line?: number } } }>
    template?: { content: string } | null
    script?: { content: string } | null
    scriptSetup?: { content: string } | null
  }
}

let cachedParseSfc: ParseSfcFn | undefined

function loadParseSfc(): ParseSfcFn {
  if (!cachedParseSfc) {
    const sfc = require('@vue/compiler-sfc') as { parse: ParseSfcFn }
    cachedParseSfc = sfc.parse
  }
  return cachedParseSfc
}

interface StyleChunk {
  readonly css: string
  readonly lineOffset: number
}

const NON_CSS_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mts', '.cts', '.mjs', '.cjs', '.html']

function extractStyleChunks(source: SourceFile): StyleChunk[] {
  const lower = source.file.toLowerCase()
  if (lower.endsWith('.vue')) {
    const parseSfc = loadParseSfc()
    const { descriptor } = parseSfc(source.content, { filename: source.file })
    return descriptor.styles.map((styleBlock) => ({
      css: styleBlock.content,
      lineOffset: Math.max(0, (styleBlock.loc?.start?.line ?? 1) - 1),
    }))
  }
  if (NON_CSS_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return []
  }
  return [{ css: source.content, lineOffset: 0 }]
}

function isReasonedIgnoreComment(node: Node | undefined): boolean {
  if (!node || node.type !== 'comment') return false
  return IGNORE_DIRECTIVE_WITH_REASON_RE.test((node as Comment).text)
}

function hasThemeplyIgnore(decl: Declaration): boolean {
  if (isReasonedIgnoreComment(decl.prev())) return true
  const next = decl.next()
  if (
    next &&
    next.type === 'comment' &&
    next.source?.start?.line !== undefined &&
    next.source.start.line === decl.source?.start?.line
  ) {
    return isReasonedIgnoreComment(next)
  }
  return false
}

function walkValueNodes(
  nodes: readonly ValueNode[],
  fn: (node: ValueNode, inVarFallback: boolean) => boolean | void,
  inVarFallback = false,
): void {
  for (const node of nodes) {
    const descend = fn(node, inVarFallback)
    if (descend === false) continue
    if (node.type === 'function' && Array.isArray(node.nodes)) {
      if (node.value.toLowerCase() === 'var') {
        let seenComma = false
        for (const child of node.nodes) {
          if (child.type === 'div' && child.value === ',') {
            seenComma = true
            continue
          }
          walkValueNodes([child], fn, inVarFallback || seenComma)
        }
      } else {
        walkValueNodes(node.nodes, fn, inVarFallback)
      }
    }
  }
}

/**
 * Extracts custom-property declarations, all `var()` references (including nested fallbacks),
 * and hardcoded color/px literals via PostCSS + `postcss-value-parser` + lazy `@vue/compiler-sfc`.
 */
export function extractCssAstFacts(sources: readonly SourceFile[]): CssAstFacts {
  const declaredCustomProps = new Set<string>()
  const varRefs: ExtractedVarRef[] = []
  const hardcodedLiterals: ExtractedLiteral[] = []
  const parseErrors: { file: string; line: number; message: string }[] = []

  for (const source of sources) {
    let chunks: StyleChunk[]
    try {
      chunks = extractStyleChunks(source)
    } catch (error) {
      parseErrors.push({
        file: source.file,
        line: 1,
        message: error instanceof Error ? error.message : String(error),
      })
      continue
    }

    for (const chunk of chunks) {
      let root: Root
      try {
        root = postcss.parse(chunk.css, { from: source.file, map: false })
      } catch (error) {
        const line =
          chunk.lineOffset +
          ((error as { line?: number } | undefined)?.line ?? 1)
        parseErrors.push({
          file: source.file,
          line,
          message: error instanceof Error ? error.message : String(error),
        })
        continue
      }

      root.walkDecls((decl) => {
        const line = chunk.lineOffset + (decl.source?.start?.line ?? 1)
        if (decl.prop.startsWith('--')) {
          declaredCustomProps.add(decl.prop)
        }

        const parsedValue = valueParser(decl.value)
        const ignoredHardcode = hasThemeplyIgnore(decl)

        walkValueNodes(parsedValue.nodes, (node, inVarFallback) => {
          if (node.type === 'function') {
            const fnName = node.value.toLowerCase()
            if (fnName === 'url') {
              return false
            }
            if (fnName === 'var') {
              const firstArg = node.nodes.find((child) => child.type === 'word' && child.value.startsWith('--'))
              if (firstArg) {
                varRefs.push({ name: firstArg.value, file: source.file, line })
              }
              return true
            }
            if (!ignoredHardcode && COLOR_FUNCTIONS.has(fnName)) {
              hardcodedLiterals.push({
                kind: 'color-fn',
                text: fnName,
                ...(inVarFallback ? { inVarFallback: true } : {}),
                file: source.file,
                line,
              })
            }
            return true
          }

          if (!ignoredHardcode && node.type === 'word') {
            if (HEX_LITERAL_RE.test(node.value)) {
              hardcodedLiterals.push({
                kind: 'hex',
                text: node.value,
                ...(inVarFallback ? { inVarFallback: true } : {}),
                file: source.file,
                line,
              })
              return true
            }
            const pxMatch = PX_LITERAL_RE.exec(node.value)
            if (pxMatch) {
              hardcodedLiterals.push({
                kind: 'px',
                text: node.value,
                pxValue: Number(pxMatch[1]),
                ...(inVarFallback ? { inVarFallback: true } : {}),
                file: source.file,
                line,
              })
            }
          }
          return true
        })
      })
    }
  }

  return { declaredCustomProps, varRefs, hardcodedLiterals, parseErrors }
}

const DIRECT_CSS_VAR_CALL_RE = /cssVar\(\s*['"]([^'"]+)['"]\s*\)/g
const INLINE_CSS_VAR_REF_RE = /var\(\s*(--[\w-]+)\b/g
const CLASS_TOKEN_RE = /[\w-:./[\]]+/g

function tailwindUtilityCandidatesForVar(varName: string, type: string): string[] {
  const bare = varName.slice(2)
  if (bare.startsWith('color-')) {
    const suffix = bare.slice('color-'.length)
    return ['bg-', 'text-', 'border-', 'ring-', 'fill-', 'stroke-', 'outline-', 'decoration-', 'accent-', 'shadow-', 'from-', 'via-', 'to-'].map(
      (p) => `${p}${suffix}`,
    )
  }
  if (bare.startsWith('spacing-')) {
    const suffix = bare.slice('spacing-'.length)
    return ['p-', 'px-', 'py-', 'pt-', 'pr-', 'pb-', 'pl-', 'm-', 'mx-', 'my-', 'mt-', 'mr-', 'mb-', 'ml-', 'gap-', 'gap-x-', 'gap-y-', 'w-', 'h-', 'size-', 'space-x-', 'space-y-'].map(
      (p) => `${p}${suffix}`,
    )
  }
  if (bare.startsWith('radius-')) {
    return [`rounded-${bare.slice('radius-'.length)}`]
  }
  if (bare.startsWith('shadow-')) {
    return [`shadow-${bare.slice('shadow-'.length)}`]
  }
  if (bare.startsWith('font-weight-')) {
    return [`font-${bare.slice('font-weight-'.length)}`]
  }
  if (bare.startsWith('font-')) {
    return [`font-${bare.slice('font-'.length)}`]
  }
  if (bare.startsWith('text-') && type === 'text') {
    const base = bare.replace(/--line-height$/, '')
    return [base]
  }
  return []
}

/**
 * Extracts token usage from `.vue` templates/scripts and `.ts`/`.tsx`/`.html` sources
 * via `cssVar('...')`, `var(--...)`, and Tailwind utility class names mapped from `resolved`.
 */
export function extractTemplateAndScriptUsage(
  sources: readonly SourceFile[],
  resolved: ResolvedTheme,
): Set<string> {
  const used = new Set<string>()
  const utilityToVars = new Map<string, string[]>()
  const dotPathToVar = new Map<string, string>()

  const registerToken = (path: readonly string[], varName: string, type: string): void => {
    dotPathToVar.set(path.join('.'), varName)
    for (const util of tailwindUtilityCandidatesForVar(varName, type)) {
      const list = utilityToVars.get(util) ?? []
      list.push(varName)
      utilityToVars.set(util, list)
    }
  }

  for (const token of resolved.tokens) registerToken(token.path, token.varName, token.type)
  for (const patch of Object.values(resolved.themes)) {
    for (const token of patch) registerToken(token.path, token.varName, token.type)
  }

  for (const source of sources) {
    let textToScan = source.content
    const lower = source.file.toLowerCase()
    if (lower.endsWith('.vue')) {
      try {
        const parseSfc = loadParseSfc()
        const { descriptor } = parseSfc(source.content, { filename: source.file })
        textToScan = [
          descriptor.template?.content ?? '',
          descriptor.script?.content ?? '',
          descriptor.scriptSetup?.content ?? '',
        ].join('\n')
      } catch {
        continue
      }
    } else if (!NON_CSS_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      continue
    }

    DIRECT_CSS_VAR_CALL_RE.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = DIRECT_CSS_VAR_CALL_RE.exec(textToScan)) !== null) {
      const mapped = dotPathToVar.get(match[1]!)
      if (mapped) used.add(mapped)
    }

    INLINE_CSS_VAR_REF_RE.lastIndex = 0
    while ((match = INLINE_CSS_VAR_REF_RE.exec(textToScan)) !== null) {
      used.add(match[1]!)
    }

    CLASS_TOKEN_RE.lastIndex = 0
    while ((match = CLASS_TOKEN_RE.exec(textToScan)) !== null) {
      const raw = match[0]!
      const core = raw.includes(':') ? raw.slice(raw.lastIndexOf(':') + 1) : raw
      const baseUtil = core.includes('/') ? core.slice(0, core.indexOf('/')) : core
      const vars = utilityToVars.get(baseUtil)
      if (vars) {
        for (const v of vars) used.add(v)
      }
    }
  }

  return used
}

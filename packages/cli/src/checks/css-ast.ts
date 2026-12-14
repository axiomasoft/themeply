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
) => { descriptor: { styles: ReadonlyArray<{ content: string; loc?: { start?: { line?: number } } }> } }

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

function extractStyleChunks(source: SourceFile): StyleChunk[] {
  if (!source.file.toLowerCase().endsWith('.vue')) {
    return [{ css: source.content, lineOffset: 0 }]
  }
  const parseSfc = loadParseSfc()
  const { descriptor } = parseSfc(source.content, { filename: source.file })
  return descriptor.styles.map((styleBlock) => ({
    css: styleBlock.content,
    lineOffset: Math.max(0, (styleBlock.loc?.start?.line ?? 1) - 1),
  }))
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

function walkValueNodes(nodes: readonly ValueNode[], fn: (node: ValueNode) => boolean | void): void {
  for (const node of nodes) {
    const descend = fn(node)
    if (descend === false) continue
    if (node.type === 'function' && Array.isArray(node.nodes)) {
      walkValueNodes(node.nodes, fn)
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

        walkValueNodes(parsedValue.nodes, (node) => {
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

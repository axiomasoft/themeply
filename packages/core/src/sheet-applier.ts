/**
 * Constructable Stylesheets (`adoptedStyleSheets`) runtime applier with `@layer` cascade
 * isolation, Shadow DOM support, CSP-safe `<style>` fallback, and strict CSS-safety validation.
 */

import {
  assertSafeCustomPropertyName,
  assertSafeDeclarationValue,
  assertSafeLayerName,
  assertSafeSelector,
} from './css-safety'
import { ThemeplyError } from './errors'

export interface ConstructableSheetLike {
  replaceSync(text: string): void
}

export interface SheetTargetLike {
  adoptedStyleSheets?: ConstructableSheetLike[]
  head?: {
    appendChild(node: unknown): unknown
  } | null
  appendChild?(node: unknown): unknown
  createElement?(tag: string): {
    textContent: string | null
    setAttribute(name: string, value: string): void
    remove?(): void
  }
  defaultView?: {
    CSSStyleSheet?: new () => ConstructableSheetLike
  } | null
  ownerDocument?: {
    createElement(tag: string): {
      textContent: string | null
      setAttribute(name: string, value: string): void
      remove?(): void
    }
  } | null
}

export interface SheetApplierOptions {
  /** Target `Document` or `ShadowRoot`. Defaults to `globalThis.document` when available. */
  readonly target?: SheetTargetLike | undefined
  /** CSS rule selector for `apply(vars)`. Default `':root'`. */
  readonly selector?: string | undefined
  /** Cascade layer wrapping emitted rules, or `false` to emit unwrapped rules. Default `'themeply.tenant'`. */
  readonly layer?: string | false | undefined
  /** Optional CSP nonce applied when falling back to an injected `<style>` element. */
  readonly nonce?: string | undefined
}

export interface SheetApplier {
  apply(vars: Readonly<Record<string, string>>): void
  applyCss(css: string): void
  clear(): void
  dispose(): void
}

function resolveDefaultTarget(): SheetTargetLike | undefined {
  if (typeof document !== 'undefined') return document as unknown as SheetTargetLike
  return undefined
}

function serializeVarsCss(
  vars: Readonly<Record<string, string>>,
  selector: string,
  layer: string | false,
): string {
  const names = Object.getOwnPropertyNames(vars)
  if (names.length === 0) return ''
  const lines: string[] = []
  for (const name of names) {
    const value = vars[name]!
    assertSafeCustomPropertyName(name, `Sheet CSS variable "${name}"`)
    assertSafeDeclarationValue(value, `Value of "${name}"`)
    lines.push(`  ${name}: ${value};`)
  }
  const block = `${selector} {\n${lines.join('\n')}\n}`
  if (layer === false) return `${block}\n`
  const indented = block
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n')
  return `@layer ${layer} {\n${indented}\n}\n`
}

function validateRawCssForSheet(css: string): void {
  // oxlint-disable-next-line no-control-regex -- matching control bytes excluding tab/newline
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/.test(css)) {
    throw new ThemeplyError('UNSAFE_CSS_TOKEN', 'Sheet CSS must not contain control characters')
  }
  if (css.includes('</') || css.includes('<!--')) {
    throw new ThemeplyError('UNSAFE_CSS_TOKEN', 'Sheet CSS must not contain HTML delimiters ("</" or "<!--")')
  }
  if (/@import\b|expression\s*\(|javascript:/i.test(css)) {
    throw new ThemeplyError('UNSAFE_CSS_TOKEN', 'Sheet CSS must not contain @import, expression(), or javascript:')
  }
}

function createConstructableSheet(target: SheetTargetLike): ConstructableSheetLike | undefined {
  const ctor =
    target.defaultView?.CSSStyleSheet ??
    (typeof CSSStyleSheet !== 'undefined' ? CSSStyleSheet : undefined)
  if (typeof ctor !== 'function' || !Array.isArray(target.adoptedStyleSheets)) {
    return undefined
  }
  try {
    return new ctor()
  } catch {
    return undefined
  }
}

/**
 * Creates a stylesheet-backed runtime applier using Constructable Stylesheets (`adoptedStyleSheets`)
 * with automatic fallback to `<style data-themeply-runtime>` when `adoptedStyleSheets` is unavailable.
 */
export function createSheetApplier(options: SheetApplierOptions = {}): SheetApplier {
  const selector = options.selector ?? ':root'
  const layer = options.layer === undefined ? 'themeply.tenant' : options.layer
  assertSafeSelector(selector, 'selector')
  if (layer !== false) assertSafeLayerName(layer, 'layer')

  const target = options.target ?? resolveDefaultTarget()
  let sheet: ConstructableSheetLike | undefined
  let styleEl:
    | {
        textContent: string | null
        setAttribute(name: string, value: string): void
        remove?(): void
      }
    | undefined
  let lastCss = ''
  let disposed = false

  function ensureAttached(): void {
    if (!target || disposed) return
    if (sheet === undefined && styleEl === undefined) {
      sheet = createConstructableSheet(target)
      if (sheet !== undefined) {
        if (!target.adoptedStyleSheets!.includes(sheet)) {
          target.adoptedStyleSheets = [...target.adoptedStyleSheets!, sheet]
        }
        return
      }
      const doc = target.ownerDocument ?? (typeof target.createElement === 'function' ? target : undefined)
      if (doc && doc.createElement) {
        const el = doc.createElement('style')
        el.setAttribute('data-themeply-runtime', '')
        if (options.nonce !== undefined) {
          el.setAttribute('nonce', options.nonce)
        }
        const host = target.head ?? target
        host.appendChild?.(el)
        styleEl = el
      }
      return
    }
    if (sheet !== undefined && Array.isArray(target.adoptedStyleSheets)) {
      if (!target.adoptedStyleSheets.includes(sheet)) {
        target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet]
      }
    }
  }

  function writeCss(css: string): void {
    if (disposed) return
    if (css === lastCss && (sheet !== undefined || styleEl !== undefined)) {
      ensureAttached()
      return
    }
    ensureAttached()
    lastCss = css
    if (sheet !== undefined) {
      sheet.replaceSync(css)
    } else if (styleEl !== undefined) {
      styleEl.textContent = css
    }
  }

  return Object.freeze({
    apply(vars: Readonly<Record<string, string>>): void {
      if (disposed) return
      const css = serializeVarsCss(vars, selector, layer)
      writeCss(css)
    },
    applyCss(css: string): void {
      if (disposed) return
      validateRawCssForSheet(css)
      writeCss(css)
    },
    clear(): void {
      if (disposed) return
      writeCss('')
    },
    dispose(): void {
      if (disposed) return
      disposed = true
      lastCss = ''
      if (sheet !== undefined && target && Array.isArray(target.adoptedStyleSheets)) {
        target.adoptedStyleSheets = target.adoptedStyleSheets.filter((s) => s !== sheet)
      }
      if (styleEl !== undefined) {
        styleEl.textContent = ''
        styleEl.remove?.()
      }
      sheet = undefined
      styleEl = undefined
    },
  })
}

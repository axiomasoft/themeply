import { compareCodeUnit } from '../internal/collections'
import type { IrDocument, IrToken } from '../model/ir'
import type { CompilerContext } from './types'
import { COMPILER_VERSION } from './types'

/** FNV-1a 64-bit, portable and sync — no Node/WebCrypto, no runtime dependency. */
export function fnv1a64(input: string): string {
  let hi = 0xcbf29ce4
  let lo = 0x84222325
  for (let i = 0; i < input.length; i++) {
    lo = (lo ^ input.charCodeAt(i)) >>> 0
    const lo0 = lo & 0xffff
    const lo1 = lo >>> 16
    const p0 = lo0 * 0x1b3
    const p1 = lo1 * 0x1b3 + (p0 >>> 16)
    const nextLo = ((p1 << 16) | (p0 & 0xffff)) >>> 0
    const carry = p1 >>> 16
    const nextHi = (Math.imul(hi, 0x1b3) + (lo << 8) + carry) >>> 0
    lo = nextLo
    hi = nextHi
  }
  return hi.toString(16).padStart(8, '0') + lo.toString(16).padStart(8, '0')
}

function isJsonOmitted(value: unknown): boolean {
  return value === undefined || typeof value === 'function' || typeof value === 'symbol'
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) {
    const items: string[] = []
    for (let i = 0; i < value.length; i++) {
      const item = value[i]
      items.push(isJsonOmitted(item) ? 'null' : canonicalJson(item))
    }
    return `[${items.join(',')}]`
  }
  const record = value as Record<string, unknown>
  const keys = Object.keys(record).sort(compareCodeUnit)
  const parts: string[] = []
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]!
    const item = record[key]
    if (isJsonOmitted(item)) continue
    parts.push(`${JSON.stringify(key)}:${canonicalJson(item)}`)
  }
  return `{${parts.join(',')}}`
}

function tokenPayload(token: IrToken): unknown {
  return {
    id: token.id,
    path: token.path,
    type: token.type,
    value: token.value,
    source: token.source,
    metadata: token.metadata,
  }
}

export function fingerprintPayload(document: IrDocument, context: CompilerContext): unknown {
  const themes: Record<string, unknown> = {}
  for (const name of Object.getOwnPropertyNames(document.themes).sort(compareCodeUnit)) {
    const sortedTokens = [...document.themes[name]!]
      .sort((a, b) => compareCodeUnit(a.id, b.id))
      .map(tokenPayload)
    Object.defineProperty(themes, name, {
      value: sortedTokens,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  const themeRefs: Record<string, unknown> = {}
  if (document.themeRefs !== undefined) {
    for (const name of Object.getOwnPropertyNames(document.themeRefs).sort(compareCodeUnit)) {
      const sortedRefs = [...document.themeRefs[name]!]
        .sort((a, b) => compareCodeUnit(a.id, b.id))
        .map(tokenPayload)
      Object.defineProperty(themeRefs, name, {
        value: sortedRefs,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  return {
    compilerVersion: COMPILER_VERSION,
    document: {
      tokens: [...document.tokens].sort((a, b) => compareCodeUnit(a.id, b.id)).map(tokenPayload),
      sysIds: [...document.sysIds].sort(compareCodeUnit),
      themes,
      ...(Object.getOwnPropertyNames(themeRefs).length > 0 ? { themeRefs } : {}),
      schemes: document.schemes,
    },
    resolve: context.resolve,
    serialize: context.serialize,
    extensions: context.extensions,
  }
}

export function buildFingerprint(document: IrDocument, context: CompilerContext): string {
  return fnv1a64(canonicalJson(fingerprintPayload(document, context)))
}

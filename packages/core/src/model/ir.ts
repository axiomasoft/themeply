import { canonicalPathKey } from '../internal/collections'
import type { TextStyleValue, TokenType } from '../types'

/** Canonical token identity: JSON.stringify of the path tuple (ADR ir-identity). */
export type IrPath = readonly string[]

export function canonicalId(path: IrPath): string {
  return canonicalPathKey(path)
}

export interface IrSource {
  readonly kind: 'dsl' | 'dtcg'
  readonly file?: string | undefined
  readonly pointer?: string | undefined
}

export interface IrMetadata {
  readonly description?: string | undefined
  readonly deprecated?: boolean | string | undefined
  readonly extensions?: Readonly<Record<string, unknown>> | undefined
}

export type IrValue =
  | { readonly kind: 'literal'; readonly type: TokenType; readonly value: string | number }
  | { readonly kind: 'composite'; readonly type: 'text'; readonly value: Readonly<TextStyleValue> }
  | { readonly kind: 'alias'; readonly ref: IrPath }

export interface IrToken {
  readonly id: string
  readonly path: IrPath
  readonly type: TokenType
  readonly value: IrValue
  readonly source: IrSource
  readonly metadata: IrMetadata
}

export interface IrDocument {
  readonly tokens: readonly IrToken[]
  /** Canonical ids that belong to `ThemeDefinition.sys` (palette-only refs are omitted). */
  readonly sysIds: readonly string[]
  readonly themes: Readonly<Record<string, readonly IrToken[]>>
  /** Per-theme ref-only targets referenced by theme patches (scoped per theme, never emitted in :root). */
  readonly themeRefs?: Readonly<Record<string, readonly IrToken[]>> | undefined
  readonly schemes: Readonly<Record<string, 'light' | 'dark'>>
}

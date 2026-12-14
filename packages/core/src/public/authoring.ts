/**
 * `@themeply/core/authoring` — DSL authoring surface.
 *
 * Same implementations as the root entry. Does not re-export IR normalizers
 * (`normalizeDsl` / `normalizeDtcg`) or `TOKEN_BRAND`.
 */
export { defineTokens, defineTheme, themeNames } from '../define'
export type { ThemeConfig } from '../define'
export { extendTheme } from '../extend'
export type { ExtendThemeExtension } from '../extend'
export { defineContract } from '../contract'
export type {
  ContractContrastPairSpec,
  ContractTokenRule,
  StandardSchemaV1,
  ThemeContract,
  ThemeContractSpec,
} from '../contract'
export { defineAxesTheme } from '../axes'
export type {
  AxesThemeConfig,
  AxesThemeDefinition,
  AxisBinding,
  CompoundVariant,
  ThemeAxisConfig,
} from '../axes'
export { isToken } from '../types'
export type {
  AutoComplete,
  CssVarName,
  CssVarRef,
  GroupTokenType,
  InferLeafTokenType,
  SysPatch,
  SysTreeInput,
  TextStyleValue,
  ThemeDefinition,
  Token,
  Tokenized,
  TokenizedSys,
  TokenLeafInput,
  TokenTreeInput,
  TokenType,
  WellKnownGroupTypes,
  WellKnownSys,
} from '../types'
export { cssVar, formatVarName, kebabSegment, NAMESPACE_TABLE } from '../naming'
export type { NamingOptions } from '../naming'
export { ThemeplyError, THEMEPLY_ERROR_CODES } from '../errors'
export type { ThemeplyErrorCode, ThemeplyErrorOptions } from '../errors'

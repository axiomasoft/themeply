/**
 * Immutable theme inheritance and composition (`extendTheme`).
 */

import { defineThemeInternal } from './define'
import { ThemeplyError } from './errors'
import { compareCodeUnit, isTextStyleObject, isUnsafeKey } from './internal/collections'
import { isToken } from './types'
import type { SysPatch, SysTreeInput, ThemeDefinition, Token, TokenLeafInput, TokenTreeInput } from './types'

export interface ExtendThemeExtension<
  TSys extends SysTreeInput = SysTreeInput,
  TTheme extends string = string,
> {
  readonly base?: SysPatch<TSys> | SysTreeInput | undefined
  readonly themes?: Readonly<Record<TTheme, SysPatch<TSys> | TokenTreeInput>> | undefined
  readonly schemes?: Partial<Record<TTheme | 'base', 'light' | 'dark'>> | undefined
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !isToken(value) && !isTextStyleObject(value)
}

function unwrapSysTree(sysNode: unknown): TokenTreeInput {
  if (!isPlainObject(sysNode)) return {}
  const out: Record<string, unknown> = {}
  for (const key of Object.getOwnPropertyNames(sysNode)) {
    if (isUnsafeKey(key)) continue
    const child = sysNode[key]
    if (isToken(child)) {
      Object.defineProperty(out, key, {
        value: child.value,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    } else if (isPlainObject(child)) {
      Object.defineProperty(out, key, {
        value: unwrapSysTree(child),
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  return out as TokenTreeInput
}

function mergeTrees(baseTree: unknown, patchTree: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (isPlainObject(baseTree)) {
    for (const key of Object.getOwnPropertyNames(baseTree)) {
      if (isUnsafeKey(key)) continue
      const val = baseTree[key]
      Object.defineProperty(out, key, {
        value: isPlainObject(val) ? mergeTrees(val, undefined) : val,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  if (isPlainObject(patchTree)) {
    for (const key of Object.getOwnPropertyNames(patchTree)) {
      if (isUnsafeKey(key)) {
        throw new ThemeplyError('UNSAFE_PATH', `Extension key "${key}" is reserved and not allowed`)
      }
      const nextVal = patchTree[key]
      if (nextVal === undefined) continue
      const prevVal = Object.hasOwn(out, key) ? out[key] : undefined
      const merged =
        isPlainObject(prevVal) && isPlainObject(nextVal)
          ? mergeTrees(prevVal, nextVal)
          : (nextVal as TokenLeafInput | Token)
      Object.defineProperty(out, key, {
        value: merged,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }
  return out
}

/**
 * Immutably extends a {@link ThemeDefinition} with additional or overridden base tokens,
 * theme patches, and color-scheme mappings without mutating `parent`.
 */
export function extendTheme<
  TParentSys extends SysTreeInput = SysTreeInput,
  TParentTheme extends string = string,
  TExtTheme extends string = TParentTheme,
>(
  parent: ThemeDefinition<TParentSys, TParentTheme>,
  extension: ExtendThemeExtension<TParentSys, TExtTheme>,
): ThemeDefinition<SysTreeInput, TParentTheme | TExtTheme> {
  const baseRaw = unwrapSysTree(parent.sys)
  const mergedBase = mergeTrees(baseRaw, extension.base) as SysTreeInput

  const mergedThemes: Record<string, SysPatch<SysTreeInput>> = {}
  const parentThemes = parent.themes as Readonly<Record<string, unknown>>
  for (const name of Object.getOwnPropertyNames(parentThemes).sort(compareCodeUnit)) {
    Object.defineProperty(mergedThemes, name, {
      value: mergeTrees(parentThemes[name], undefined) as SysPatch<SysTreeInput>,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  if (extension.themes !== undefined) {
    for (const name of Object.getOwnPropertyNames(extension.themes).sort(compareCodeUnit)) {
      if (isUnsafeKey(name)) {
        throw new ThemeplyError('UNSAFE_PATH', `Theme name "${name}" is reserved and not allowed`)
      }
      const patch = extension.themes[name as TExtTheme]
      if (patch === undefined) continue
      const prev = Object.hasOwn(mergedThemes, name) ? mergedThemes[name] : undefined
      Object.defineProperty(mergedThemes, name, {
        value: mergeTrees(prev, patch) as SysPatch<SysTreeInput>,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
  }

  const mergedSchemes: Record<string, 'light' | 'dark'> = {}
  for (const name of Object.getOwnPropertyNames(parent.schemes)) {
    const val = parent.schemes[name]
    if (val !== undefined) mergedSchemes[name] = val
  }
  if (extension.schemes !== undefined) {
    for (const name of Object.getOwnPropertyNames(extension.schemes)) {
      if (isUnsafeKey(name)) {
        throw new ThemeplyError('UNSAFE_PATH', `Scheme key "${name}" is reserved and not allowed`)
      }
      const val = (extension.schemes as Record<string, 'light' | 'dark' | undefined>)[name]
      if (val !== undefined) mergedSchemes[name] = val
    }
  }

  return defineThemeInternal({
    base: mergedBase,
    themes: mergedThemes as Record<TParentTheme | TExtTheme, SysPatch<SysTreeInput>>,
    schemes: mergedSchemes,
  })
}

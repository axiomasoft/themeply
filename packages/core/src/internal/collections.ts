import { ThemeplyError } from '../errors'
import { isToken } from '../types'
import type { TextStyleValue } from '../types'

/** Create a frozen wrapper implementing `ReadonlySet<T>` that cannot be mutated via `.add`/`.delete`. */
export function frozenSet<T>(values: Iterable<T>): ReadonlySet<T> {
  const backing = new Set(values)
  const view: ReadonlySet<T> = {
    get size() {
      return backing.size
    },
    has(value: T) {
      return backing.has(value)
    },
    forEach(callbackfn: (value: T, value2: T, set: ReadonlySet<T>) => void, thisArg?: unknown) {
      backing.forEach((v) => callbackfn.call(thisArg, v, v, view))
    },
    entries() {
      return backing.entries()
    },
    keys() {
      return backing.keys()
    },
    values() {
      return backing.values()
    },
    [Symbol.iterator]() {
      return backing[Symbol.iterator]()
    },
  }
  return Object.freeze(view)
}

/** Keys whose assignment on plain objects mutates prototypes or accessors. */
export const INTERNAL_UNSAFE_KEYS: ReadonlySet<string> = frozenSet([
  '__proto__',
  'constructor',
  'prototype',
])

export function isUnsafeKey(key: string): boolean {
  return INTERNAL_UNSAFE_KEYS.has(key)
}

/** Deterministic UTF-16 code-unit comparator (never locale-dependent). */
export function compareCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Canonical token path identity (handles segments containing `.` cleanly). */
export function canonicalPathKey(path: readonly string[]): string {
  return JSON.stringify(path)
}

const TEXT_STYLE_KEY_SET = new Set(['size', 'lineHeight'])

/** Exact allowlist predicate matching `TextStyleValue` (`{ size: string, lineHeight?: number | string }`). */
export function isTextStyleObject(v: unknown): v is TextStyleValue {
  if (typeof v !== 'object' || v === null || Array.isArray(v) || isToken(v)) return false
  if (typeof (v as { size?: unknown }).size !== 'string') return false
  return Object.keys(v).every((key) => TEXT_STYLE_KEY_SET.has(key))
}

/** Assigns a leaf into a plain nested object via `Object.defineProperty` while blocking unsafe keys. */
export function setOwnByPath(
  root: Record<string, unknown>,
  path: readonly string[],
  leaf: unknown,
): void {
  let node = root
  for (let i = 0; i < path.length; i++) {
    const key = path[i]!
    if (INTERNAL_UNSAFE_KEYS.has(key)) {
      throw new ThemeplyError(
        'UNSAFE_PATH',
        `Token path segment "${key}" is reserved and not allowed (path: ${path.join('.')})`,
      )
    }
    if (i === path.length - 1) {
      Object.defineProperty(node, key, {
        value: leaf,
        writable: true,
        enumerable: true,
        configurable: true,
      })
      break
    }
    if (!Object.hasOwn(node, key)) {
      Object.defineProperty(node, key, {
        value: {},
        writable: true,
        enumerable: true,
        configurable: true,
      })
    }
    node = node[key] as Record<string, unknown>
  }
}

/** Cycle-safe deep freeze for plain objects, arrays, and nested containers. */
export function deepFreeze<T>(value: T, seen = new WeakSet<object>()): T {
  if (typeof value !== 'object' || value === null) return value
  if (isToken(value)) return value
  if (seen.has(value)) return value
  seen.add(value)

  if (Array.isArray(value)) {
    for (const item of value) deepFreeze(item, seen)
    return Object.freeze(value)
  }

  for (const key of Reflect.ownKeys(value)) {
    const child = (value as Record<PropertyKey, unknown>)[key]
    deepFreeze(child, seen)
  }
  return Object.freeze(value)
}

/**
 * Recursively clones plain objects/arrays without mutating caller inputs, preserving
 * already-branded `Token` instances verbatim (reference identity).
 */
export function cloneImmutable(value: unknown, seen = new WeakMap<object, unknown>()): unknown {
  if (typeof value !== 'object' || value === null) return value
  if (isToken(value)) return value
  const existing = seen.get(value)
  if (existing !== undefined) return existing

  if (Array.isArray(value)) {
    const arr: unknown[] = []
    seen.set(value, arr)
    for (const item of value) arr.push(cloneImmutable(item, seen))
    return Object.freeze(arr)
  }

  const out: Record<string, unknown> = {}
  seen.set(value, out)
  for (const key of Object.keys(value)) {
    const child = (value as Record<string, unknown>)[key]
    Object.defineProperty(out, key, {
      value: cloneImmutable(child, seen),
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  return Object.freeze(out)
}

/** Recursively sorts plain-object keys deterministically by code unit, omitting `undefined` properties. */
export function sortPlainKeys(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(sortPlainKeys)
  const record = value as Record<string, unknown>
  const sorted: Record<string, unknown> = {}
  for (const key of Object.keys(record).sort(compareCodeUnit)) {
    const item = record[key]
    if (item === undefined) continue
    Object.defineProperty(sorted, key, {
      value: sortPlainKeys(item),
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  return sorted
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(sortPlainKeys(value))
}

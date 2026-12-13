import type { GlobalThemeOverrides } from 'naive-ui'

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function isPlain(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function cloneValue(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(cloneValue)
  if (isPlain(v)) return mergePlain({}, v)
  return v
}

function mergePlain(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
  for (const key of Object.keys(source)) {
    if (BLOCKED_KEYS.has(key)) continue
    const val = source[key]
    if (val === undefined) continue
    if (isPlain(val) && Object.hasOwn(target, key) && isPlain(target[key])) {
      target[key] = mergePlain(target[key] as Record<string, unknown>, val)
    } else {
      target[key] = cloneValue(val)
    }
  }
  return target
}

/**
 * Recursively deep-clones and merges Naive UI `GlobalThemeOverrides` layers without
 * mutating inputs, sharing nested object references, or permitting prototype pollution.
 */
export function mergeOverrides(
  ...layers: (GlobalThemeOverrides | undefined)[]
): GlobalThemeOverrides {
  const out: Record<string, unknown> = {}
  for (const layer of layers) {
    if (!isPlain(layer)) continue
    mergePlain(out, layer)
  }
  return out as GlobalThemeOverrides
}

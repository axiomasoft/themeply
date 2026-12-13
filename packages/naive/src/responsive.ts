import type { GlobalThemeOverrides } from 'naive-ui'
import { mergeOverrides } from './merge'
import type { BreakpointOverrides } from './types'

/**
 * Single-pass merge of `base` overrides with all active breakpoint patches in order.
 */
export function resolveResponsiveOverrides(
  base: GlobalThemeOverrides,
  breakpointOverrides: BreakpointOverrides,
  activeBreakpoints: readonly string[],
): GlobalThemeOverrides {
  const patches: GlobalThemeOverrides[] = []
  for (const name of activeBreakpoints) {
    if (!Object.hasOwn(breakpointOverrides, name)) continue
    const patch = breakpointOverrides[name]
    if (patch !== undefined) patches.push(patch)
  }
  return patches.length === 0 ? mergeOverrides(base) : mergeOverrides(base, ...patches)
}

import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue'
import type { ResolvedTheme } from '@themeply/core'
import type { GlobalThemeOverrides } from 'naive-ui'
import { toNaive } from './to-naive'

export interface UseNaiveThemeOptions {
  readonly theme?: MaybeRefOrGetter<string | undefined> | undefined
  readonly vars?: MaybeRefOrGetter<Readonly<Record<string, string>> | undefined> | undefined
  readonly appearance?: MaybeRefOrGetter<'light' | 'dark' | undefined> | undefined
  readonly overrides?: MaybeRefOrGetter<GlobalThemeOverrides | undefined> | undefined
  readonly onInvalidColor?: 'throw' | 'skip' | undefined
}

/**
 * Reactive Vue composable wrapping `toNaive()` so Naive UI `GlobalThemeOverrides` updates
 * automatically whenever the active theme name or multi-tenant `vars` patch changes.
 */
export function useNaiveTheme(
  resolved: MaybeRefOrGetter<ResolvedTheme>,
  opts: UseNaiveThemeOptions = {},
): ComputedRef<GlobalThemeOverrides> {
  return computed(() =>
    toNaive(toValue(resolved), {
      theme: toValue(opts.theme),
      vars: toValue(opts.vars),
      appearance: toValue(opts.appearance),
      overrides: toValue(opts.overrides),
      onInvalidColor: opts.onInvalidColor,
    }),
  )
}

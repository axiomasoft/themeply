import { hasInjectionContext, inject } from 'vue'
import { ThemeonVueError } from './errors'
import { THEME_INJECTION_KEY } from './plugin'
import type { UseThemeOptions, UseThemeReturn } from './types'

/**
 * Returns the per-app theme state injected by `themeonPlugin`.
 * Throws `ThemeonVueError('NO_PROVIDER')` if called outside an app with `themeonPlugin` installed
 * (ensuring strict SSR request isolation with zero module-global mutable state).
 */
export function useTheme(_options?: UseThemeOptions): UseThemeReturn {
  if (hasInjectionContext()) {
    const provided = inject(THEME_INJECTION_KEY, undefined)
    if (provided) return provided
  }
  throw new ThemeonVueError(
    'NO_PROVIDER',
    '[themeon] useTheme() requires `themeonPlugin` to be installed via `app.use(themeonPlugin, options)`. ' +
      'For standalone scripts without a Vue app, call `createThemeState(options)` directly.',
  )
}

export type { MediaQueryLike, StorageLike, SystemPreference, UseThemeOptions, UseThemeReturn, VueTargetElement } from './types'

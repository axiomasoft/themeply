import { computed, readonly, ref } from 'vue'
import {
  DEFAULT_ATTRIBUTE,
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  DEFAULT_STORAGE_KEY,
  SYSTEM_PREFERENCE,
  asThemeName,
  resolveThemePreference,
} from '@themeply/core/anti-fouc'
import { createStyleApplier, type StyleApplier } from '@themeply/core/runtime'
import type { MediaQueryLike, UseThemeOptions, UseThemeReturn, VueTargetElement } from './types'

const DEFAULT_THEMES = [DEFAULT_LIGHT_THEME, DEFAULT_DARK_THEME] as const
const DEFAULT_SYSTEM = { dark: DEFAULT_DARK_THEME, light: DEFAULT_LIGHT_THEME } as const
const SWITCHING_ATTR = 'data-themeply-switching'
const TRANSITION_FALLBACK_MS = 100

function isClient(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

function defaultGetTarget(): VueTargetElement | null {
  return isClient() ? document.documentElement : null
}

function defaultGetStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function defaultGetMedia(query: string): MediaQueryLike {
  return isClient() && typeof window.matchMedia === 'function'
    ? window.matchMedia(query)
    : { matches: false }
}

/** Creates an isolated per-app/per-request reactive theme state instance (SSR-safe). */
export function createThemeState(options: UseThemeOptions = {}): UseThemeReturn {
  const explicitThemes = options.themes
  const cycleThemes = options.themes ?? DEFAULT_THEMES
  const schemes = options.schemes
  const storageKey = options.storageKey === undefined ? DEFAULT_STORAGE_KEY : options.storageKey
  const attribute = options.attribute ?? DEFAULT_ATTRIBUTE
  const systemMap = options.system ?? DEFAULT_SYSTEM
  const disableTransition = options.transition === 'none' ? false : (options.disableTransition ?? true)
  const transitionMode = options.transition ?? 'css'
  const runtimeVars = options.runtimeVars ?? {}

  const getTarget = options.target ?? defaultGetTarget
  const getStorage = options.storage ?? defaultGetStorage
  const getMedia = options.media ?? defaultGetMedia
  const defaultPreference = asThemeName(options.default) ?? SYSTEM_PREFERENCE

  if (explicitThemes?.includes(SYSTEM_PREFERENCE)) {
    console.warn(
      `[themeply] useTheme: "${SYSTEM_PREFERENCE}" is a reserved preference meaning "follow the OS", ` +
        `not a theme name — remove it from \`themes\`, or the persisted preference becomes ambiguous.`,
    )
  }

  function resolvePref(pref: string): string {
    return pref === SYSTEM_PREFERENCE ? systemMap[system.value] : pref
  }

  const preference = ref<string>(defaultPreference)
  const system = ref<'dark' | 'light'>('light')
  const theme = ref<string>(resolvePref(defaultPreference))
  const isDark = computed(() => {
    const active = theme.value
    if (schemes && Object.hasOwn(schemes, active)) {
      return schemes[active] === 'dark'
    }
    return active === systemMap.dark
  })

  let initialized = false
  let activeRuntimePatch: Readonly<Record<string, string>> = {}
  let activeUserPatch: Readonly<Record<string, string>> = {}

  let boundTarget: VueTargetElement | null = null
  let runtimeApplier: StyleApplier | undefined
  let patchApplier: StyleApplier | undefined

  let switchingRoot: { setAttribute(n: string, v: string): void; removeAttribute?: (n: string) => void } | undefined
  let rafId1: number | undefined
  let rafId2: number | undefined
  let fallbackTimer: ReturnType<typeof setTimeout> | undefined

  let subscribedMedia: MediaQueryLike | undefined
  let mediaListener: (() => void) | undefined
  let storageListener: ((e: StorageEvent) => void) | undefined
  let pageshowListener: ((e: PageTransitionEvent) => void) | undefined

  function cancelTransitionTimers(): void {
    if (rafId1 !== undefined && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId1)
      rafId1 = undefined
    }
    if (rafId2 !== undefined && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId2)
      rafId2 = undefined
    }
    if (fallbackTimer !== undefined) {
      clearTimeout(fallbackTimer)
      fallbackTimer = undefined
    }
    if (switchingRoot) {
      switchingRoot.removeAttribute?.(SWITCHING_ATTR)
      switchingRoot = undefined
    }
  }

  function withoutTransition(el: VueTargetElement | null, write: () => void): void {
    if (!disableTransition || !el) {
      write()
      return
    }
    if (getMedia('(prefers-reduced-motion: reduce)').matches) {
      write()
      return
    }
    if (typeof el.setAttribute !== 'function') {
      write()
      return
    }

    cancelTransitionTimers()
    switchingRoot = el

    try {
      el.setAttribute(SWITCHING_ATTR, '')
      void (el as unknown as { offsetHeight?: number }).offsetHeight
      write()
    } catch (error) {
      cancelTransitionTimers()
      throw error
    }

    const cleanup = (): void => {
      cancelTransitionTimers()
    }
    if (typeof requestAnimationFrame === 'function') {
      rafId1 = requestAnimationFrame(() => {
        rafId1 = undefined
        rafId2 = requestAnimationFrame(() => {
          rafId2 = undefined
          cleanup()
        })
      })
    }
    fallbackTimer = setTimeout(cleanup, TRANSITION_FALLBACK_MS)
  }

  function ensureAppliers(el: VueTargetElement): { runtime: StyleApplier; patch: StyleApplier } {
    if (boundTarget !== el || !runtimeApplier || !patchApplier) {
      runtimeApplier?.dispose()
      patchApplier?.dispose()
      boundTarget = el
      runtimeApplier = createStyleApplier(el)
      patchApplier = createStyleApplier(el)
      // Re-apply active vars immediately onto the new DOM target so dynamic target switches never drop styles.
      runtimeApplier.apply(activeRuntimePatch)
      patchApplier.apply(activeUserPatch)
    }
    return { runtime: runtimeApplier, patch: patchApplier }
  }

  function writeToDom(name: string): void {
    const el = getTarget()
    if (!el) return
    el.setAttribute(attribute, name)
    const runtimePatch = Object.hasOwn(runtimeVars, name) ? (runtimeVars[name] ?? {}) : {}
    activeRuntimePatch = runtimePatch
    const appliers = ensureAppliers(el)
    appliers.runtime.apply(runtimePatch)
    appliers.patch.apply(activeUserPatch)
  }

  function applyPreference(pref: string): void {
    preference.value = pref
    const resolved = resolvePref(pref)
    theme.value = resolved
    const el = getTarget()
    if (
      transitionMode === 'view-transition' &&
      el &&
      !getMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const ownerDoc = el.ownerDocument ?? (typeof document !== 'undefined' ? document : null)
      const startVt = (ownerDoc as { startViewTransition?: (cb: () => void) => unknown } | null)?.startViewTransition
      if (typeof startVt === 'function') {
        startVt.call(ownerDoc, () => writeToDom(resolved))
        return
      }
    }
    withoutTransition(el, () => writeToDom(resolved))
  }

  function set(pref: string): void {
    if (asThemeName(pref) === undefined) {
      console.warn(
        `[themeply] useTheme: set() ignored an empty preference (${JSON.stringify(pref)}); ` +
          `pass a theme name or "${SYSTEM_PREFERENCE}" to follow the OS preference.`,
      )
      return
    }
    if (pref !== SYSTEM_PREFERENCE && explicitThemes && !explicitThemes.includes(pref)) {
      console.warn(
        `[themeply] useTheme: unknown theme "${pref}"; known themes: ${explicitThemes.join(', ')} ` +
          `(or "${SYSTEM_PREFERENCE}" to follow the OS preference)`,
      )
      return
    }
    applyPreference(pref)
    if (storageKey !== null) {
      try {
        getStorage()?.setItem(storageKey, pref)
      } catch {
        // Ignore storage write failures (private mode / quota exceeded).
      }
    }
  }

  function toggle(a?: string, b?: string): void {
    const first = a ?? cycleThemes[0] ?? DEFAULT_LIGHT_THEME
    const second = b ?? cycleThemes[1] ?? first
    set(theme.value === first ? second : first)
  }

  function applyPatch(vars: Readonly<Record<string, string>>): void {
    activeUserPatch = Object.freeze({ ...vars })
    const el = getTarget()
    if (!el) return
    ensureAppliers(el).patch.apply(activeUserPatch)
  }

  function clearPatch(): void {
    activeUserPatch = {}
    patchApplier?.clear()
  }

  function detachListeners(): void {
    if (subscribedMedia && mediaListener) {
      subscribedMedia.removeEventListener?.('change', mediaListener)
    }
    subscribedMedia = undefined
    mediaListener = undefined
    if (storageListener && isClient() && typeof window.removeEventListener === 'function') {
      window.removeEventListener('storage', storageListener)
    }
    storageListener = undefined
    if (pageshowListener && isClient() && typeof window.removeEventListener === 'function') {
      window.removeEventListener('pageshow', pageshowListener)
    }
    pageshowListener = undefined
  }

  function init(): void {
    if (initialized) return

    let stored: string | undefined
    if (storageKey !== null) {
      try {
        stored = getStorage()?.getItem(storageKey) ?? undefined
      } catch {
        stored = undefined
      }
    }

    const media = getMedia('(prefers-color-scheme: dark)')
    system.value = media.matches ? 'dark' : 'light'

    const initial = resolveThemePreference({
      stored,
      default: defaultPreference,
      themes: explicitThemes,
      systemDark: system.value === 'dark',
      darkTheme: systemMap.dark,
      lightTheme: systemMap.light,
    })

    applyPreference(initial.preference)

    detachListeners()

    const onMediaChange = (): void => {
      system.value = media.matches ? 'dark' : 'light'
      if (preference.value === SYSTEM_PREFERENCE) {
        applyPreference(SYSTEM_PREFERENCE)
      }
    }
    media.addEventListener?.('change', onMediaChange)
    subscribedMedia = media
    mediaListener = onMediaChange

    if (storageKey !== null && isClient() && typeof window.addEventListener === 'function') {
      const onStorage = (event: StorageEvent): void => {
        if (event.key !== storageKey) return
        const synced = resolveThemePreference({
          stored: event.newValue,
          default: defaultPreference,
          themes: explicitThemes,
          systemDark: system.value === 'dark',
          darkTheme: systemMap.dark,
          lightTheme: systemMap.light,
        })
        applyPreference(synced.preference)
      }
      window.addEventListener('storage', onStorage)
      storageListener = onStorage
    }

    if (isClient() && typeof window.addEventListener === 'function') {
      const onPageShow = (event: PageTransitionEvent): void => {
        if (!event.persisted) return
        system.value = media.matches ? 'dark' : 'light'
        let latestStored: string | undefined
        if (storageKey !== null) {
          try {
            latestStored = getStorage()?.getItem(storageKey) ?? undefined
          } catch {
            latestStored = undefined
          }
        }
        const synced = resolveThemePreference({
          stored: latestStored,
          default: defaultPreference,
          themes: explicitThemes,
          systemDark: system.value === 'dark',
          darkTheme: systemMap.dark,
          lightTheme: systemMap.light,
        })
        applyPreference(synced.preference)
      }
      window.addEventListener('pageshow', onPageShow)
      pageshowListener = onPageShow
    }

    initialized = true
  }

  function dispose(): void {
    detachListeners()
    cancelTransitionTimers()
    runtimeApplier?.dispose()
    patchApplier?.dispose()
    runtimeApplier = undefined
    patchApplier = undefined
    boundTarget = null
    activeRuntimePatch = {}
    activeUserPatch = {}
    initialized = false
  }

  const readonlyTheme = readonly(theme)

  return {
    preference: readonly(preference),
    theme: readonlyTheme,
    resolvedTheme: readonlyTheme,
    system: readonly(system),
    isDark,
    set,
    toggle,
    applyPatch,
    clearPatch,
    init,
    dispose,
  }
}

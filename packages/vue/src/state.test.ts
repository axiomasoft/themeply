/** @vitest-environment jsdom */
/**
 * T4 (findings/P8-nuxt-vue-runtime.md §5) — весь остальной `packages/vue/src/*.test.ts` suite
 * идёт в `environment: node` и ВСЕГДА подаёт seam'ы (`target`/`storage`/`media`), поэтому
 * дефолтные ветки `getTarget`/`getMedia` не исполнялись НИ РАЗУ (аудит #17). Этот файл — jsdom
 * БЕЗ шима `matchMedia` (jsdom по сей день его не реализует): регресс-гейт для `isClient()` +
 * гейта на наличие ФУНКЦИИ `matchMedia`, не только `window`.
 *
 * `storageKey: null` в тестах, которым персист не нужен — реальный jsdom `localStorage`
 * переживает между тестами файла, дефолтный ключ писал бы одну тему поверх другой.
 */
import { createApp, defineComponent, h, onMounted } from 'vue'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { createCookieStorage, parseClientHintColorScheme, parseThemeFromCookieHeader } from './cookie-storage'
import { createThemeState } from './state'
import { themeplyPlugin } from './plugin'
import { useTheme } from './use-theme'

afterEach(() => {
  document.documentElement.removeAttribute('data-theme')
})

describe('createThemeState — client-гейтинг в jsdom БЕЗ matchMedia-шима', () => {
  test('init() НЕ бросает и выставляет data-theme (фолбэк light)', () => {
    expect(window.matchMedia).toBeUndefined()
    const state = createThemeState({ themes: ['light', 'dark'], storageKey: null })
    expect(() => state.init()).not.toThrow()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(state.system.value).toBe('light')
  })

  test('app.use(themeplyPlugin) + onMounted(init) монтируется чисто', () => {
    // дословный сниппет из JSDoc `use-theme.ts:32-33`
    const App = defineComponent({
      setup() {
        const { init } = useTheme()
        onMounted(() => init())
        return () => h('div', 'ok')
      },
    })
    const app = createApp(App)
    app.use(themeplyPlugin, { themes: ['light', 'dark'], storageKey: null })
    const el = document.createElement('div')
    document.body.appendChild(el)
    expect(() => app.mount(el)).not.toThrow()
    expect(el.textContent).toBe('ok')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    app.unmount()
    el.remove()
  })

  test('второй init() — no-op, не сбрасывает применённую тему', () => {
    const state = createThemeState({ themes: ['light', 'dark'], storageKey: null })
    state.init()
    state.set('dark')
    state.init()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  test('бросающий seam НЕ отравляет `initialized` — повтор инициализирует', () => {
    let calls = 0
    const state = createThemeState({
      themes: ['light', 'dark'],
      storageKey: null,
      media: () => {
        calls += 1
        if (calls === 1) throw new Error('broken seam')
        return { matches: false }
      },
    })
    expect(() => state.init()).toThrow('broken seam')
    expect(document.documentElement.getAttribute('data-theme')).toBeNull()
    expect(() => state.init()).not.toThrow()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })
})

describe('createThemeState — с matchMedia-шимом (P-D49 живое следование за ОС)', () => {
  test("preference==='system' резолвится в dark, событие change перекрашивает", () => {
    let changeHandler: (() => void) | undefined
    let matches = true
    const media = {
      get matches() {
        return matches
      },
      addEventListener: (_type: 'change', cb: () => void) => {
        changeHandler = cb
      },
    }
    // jsdom не реализует matchMedia — определяем её только на время теста
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => media,
    })
    try {
      const state = createThemeState({ themes: ['light', 'dark'], default: 'system', storageKey: null })
      state.init()
      expect(state.theme.value).toBe('dark')
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark')

      matches = false
      changeHandler?.()
      expect(state.theme.value).toBe('light')
      expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    } finally {
      // @ts-expect-error — снимаем определение, восстанавливая «matchMedia отсутствует»
      delete window.matchMedia
    }
  })

  test('CSP-safe withoutTransition uses data-themeply-switching instead of injecting <style> (F12)', async () => {
    const initialStyles = document.head.querySelectorAll('style').length
    const state = createThemeState({ themes: ['light', 'dark'], storageKey: null })
    state.init()
    state.set('dark')

    expect(document.head.querySelectorAll('style').length).toBe(initialStyles)
    expect(document.documentElement.hasAttribute('data-themeply-switching')).toBe(true)

    await new Promise((r) => setTimeout(r, 130))
    expect(document.documentElement.hasAttribute('data-themeply-switching')).toBe(false)
    state.dispose()
  })

  test('cross-tab storage event syncs preference without echoing back to localStorage', () => {
    const state = createThemeState({ themes: ['light', 'dark'], storageKey: 'themeply-sync-test' })
    state.init()
    expect(state.theme.value).toBe('light')

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'themeply-sync-test',
        newValue: 'dark',
      }),
    )
    expect(state.theme.value).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    state.dispose()
  })

  test('scoped withoutTransition only locks target container, supports view-transition & pageshow bfcache sync', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)

    const state = createThemeState({
      themes: ['light', 'dark'],
      storageKey: null,
      target: () => container,
    })
    state.init()
    state.set('dark')

    expect(container.hasAttribute('data-themeply-switching')).toBe(true)
    expect(document.documentElement.hasAttribute('data-themeply-switching')).toBe(false)
    await new Promise((r) => setTimeout(r, 130))
    expect(container.hasAttribute('data-themeply-switching')).toBe(false)
    state.dispose()

    // View Transitions API hook
    const startViewTransition = vi.fn((cb: () => void) => {
      cb()
      return {}
    })
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startViewTransition,
    })
    try {
      let storedTheme: string | null = null
      const vtState = createThemeState({
        themes: ['light', 'dark'],
        storageKey: 'vt-key',
        transition: 'view-transition',
        target: () => container,
        storage: () => ({
          getItem: (key) => (key === 'vt-key' ? storedTheme : null),
          setItem: (key, value) => {
            if (key === 'vt-key') storedTheme = value
          },
        }),
      })
      vtState.init()
      expect(startViewTransition).toHaveBeenCalled()
      storedTheme = 'dark'
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
      expect(vtState.theme.value).toBe('dark')
      vtState.dispose()
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition')
      container.remove()
    }
  })

  test('cookie storage, Cookie header parser, and Sec-CH-Prefers-Color-Scheme parser', () => {
    const cookieStore = createCookieStorage({ path: '/', sameSite: 'Lax' })
    cookieStore.setItem('themeply-theme', 'midnight')
    expect(cookieStore.getItem('themeply-theme')).toBe('midnight')
    expect(parseThemeFromCookieHeader('foo=1; themeply-theme=midnight%20blue; bar=2', 'themeply-theme')).toBe(
      'midnight blue',
    )
    expect(parseThemeFromCookieHeader(undefined, 'themeply-theme')).toBeNull()
    expect(parseClientHintColorScheme('"dark"')).toBe('dark')
    expect(parseClientHintColorScheme('dark')).toBe('dark')
    expect(parseClientHintColorScheme('LIGHT')).toBe('light')
    expect(parseClientHintColorScheme('unknown')).toBeUndefined()
  })
})

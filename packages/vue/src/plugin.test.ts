import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, test } from 'vitest'
import { createApp } from 'vue'
import { ThemeplyVueError } from './errors'
import { THEME_INJECTION_KEY, themeplyPlugin } from './plugin'
import { useTheme } from './use-theme'

// Файл не входит в Files P3.2 буквального ТЗ, но обязателен для Validation (Code Guidance
// «Обязательные тесты» #5) — идемпотентность install не покрыта ни api.test.ts, ни
// anti-fouc.test.ts. См. Known Deviations phases/P3.md §P3.2.
describe('themeplyPlugin', () => {
  test('install кладёт состояние в provide под THEME_INJECTION_KEY', () => {
    const app = createApp({})
    app.use(themeplyPlugin, { storageKey: null })
    expect(app._context.provides[THEME_INJECTION_KEY as unknown as string]).toBeDefined()
  })

  test('повторный install идемпотентен — состояние не пересоздаётся', () => {
    const app = createApp({})
    app.use(themeplyPlugin, { storageKey: null })
    const first = app._context.provides[THEME_INJECTION_KEY as unknown as string]
    app.use(themeplyPlugin, { storageKey: null })
    const second = app._context.provides[THEME_INJECTION_KEY as unknown as string]
    expect(second).toBe(first)
  })

  test('устанавливает $theme в globalProperties', () => {
    const app = createApp({})
    app.use(themeplyPlugin, { storageKey: null })
    expect(app.config.globalProperties.$theme).toBeDefined()
  })

  test('useTheme() outside an installed app throws ThemeplyVueError(NO_PROVIDER)', () => {
    expect(() => useTheme()).toThrow(ThemeplyVueError)
    try {
      useTheme()
      expect.unreachable()
    } catch (err) {
      expect(err).toBeInstanceOf(ThemeplyVueError)
      expect((err as ThemeplyVueError).code).toBe('NO_PROVIDER')
    }
  })

  test('concurrent SSR apps remain completely isolated per request (N14)', async () => {
    const Comp = defineComponent({
      setup() {
        const theme = useTheme()
        return () => h('span', `${theme.preference.value}:${theme.theme.value}`)
      },
    })
    const appA = createSSRApp(Comp)
    appA.use(themeplyPlugin, { default: 'light', storageKey: null })
    const appB = createSSRApp(Comp)
    appB.use(themeplyPlugin, { default: 'dark', storageKey: null })

    const [htmlA, htmlB] = await Promise.all([renderToString(appA), renderToString(appB)])
    expect(htmlA).toBe('<span>light:light</span>')
    expect(htmlB).toBe('<span>dark:dark</span>')
  })
})

import type { App, InjectionKey, Plugin } from 'vue'
import { createThemeState } from './state'
import type { UseThemeOptions, UseThemeReturn } from './types'

/** Injection key for the per-app theme state instance provided by `themeonPlugin`. */
export const THEME_INJECTION_KEY: InjectionKey<UseThemeReturn> = Symbol('themeon')

const installedApps = new WeakSet<App>()

export const themeonPlugin: Plugin<UseThemeOptions | undefined> = {
  install(app: App, options?: UseThemeOptions) {
    if (installedApps.has(app)) return
    installedApps.add(app)
    const api = createThemeState(options)
    app.provide(THEME_INJECTION_KEY, api)
    app.config.globalProperties.$theme = api
    app.onUnmount(() => {
      installedApps.delete(app)
      api.dispose()
    })
  },
}

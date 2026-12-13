import { themeInitScript } from '@themeon/core/anti-fouc'
import { diagnosticFromUnknown, formatDiagnostics } from '@themeon/core/compiler'
import { normalizePath, type HtmlTagDescriptor, type Plugin, type ResolvedConfig } from 'vite'
import { createDeliveryController, resolveCssImportPath } from './controller'
import type { ThemeonViteOptions, ViteFoucOptions } from './types'

export type { ThemeonArtifactsOptions, ThemeonViteOptions, ViteFoucOptions } from './types'

function renderThemeFailure(err: unknown): string {
  return `[themeon] ${formatDiagnostics(
    [diagnosticFromUnknown(err, { provenance: { stage: 'adapter', producer: '@themeon/vite' } })],
    'plain',
  )}`
}

/** Creates the ThemeOn Vite plugin with single-flight HMR, virtual CSS module, and CSP artifacts. */
export function themeon(options: ThemeonViteOptions): Plugin {
  if (!options?.theme) {
    throw new Error('[themeon] vite plugin: `theme` option is required')
  }

  const V_ID = options.virtualId ?? 'virtual:themeon.css'
  const RESOLVED = `\0${V_ID}`
  const controller = createDeliveryController(options, V_ID)

  return {
    name: 'themeon',

    config(config) {
      const root = config.root ?? process.cwd()
      const cssImportFile = resolveCssImportPath(root, options.cssImport)
      if (!cssImportFile) return undefined
      return { resolve: { alias: [{ find: V_ID, replacement: cssImportFile }] } }
    },

    configResolved(config: ResolvedConfig) {
      controller.configure(config.root)
    },

    configureServer(server) {
      server.httpServer?.once('close', () => {
        controller.dispose()
      })
    },

    async buildStart() {
      try {
        await controller.deliverNow()
      } catch (err) {
        this.error(renderThemeFailure(err))
      }
    },

    resolveId(id) {
      if (id === V_ID) return RESOLVED
      return undefined
    },

    load(id) {
      if (id !== RESOLVED) return undefined
      return controller
        .ensureDelivered()
        .then((r) => r.css)
        .catch((err: unknown) => {
          this.error(renderThemeFailure(err))
        })
    },

    async hotUpdate({ file }) {
      const normalized = normalizePath(file)
      if (!controller.hasTokenFile(normalized)) return undefined
      try {
        await controller.refreshForFile(normalized)
      } catch (err) {
        this.error(renderThemeFailure(err))
      }
      const mod = this.environment.moduleGraph.getModuleById(RESOLVED)
      if (!mod) return undefined
      this.environment.moduleGraph.invalidateModule(mod)
      return [mod]
    },

    closeBundle() {
      controller.dispose()
    },

    transformIndexHtml() {
      if (!options.injectFouc) return undefined
      const foucOpts: ViteFoucOptions = options.injectFouc === true ? {} : options.injectFouc
      const tag: HtmlTagDescriptor = {
        tag: 'script',
        ...(foucOpts.nonce !== undefined ? { attrs: { nonce: foucOpts.nonce } } : {}),
        children: themeInitScript(foucOpts),
        injectTo: 'head-prepend',
      }
      return [tag]
    },
  }
}

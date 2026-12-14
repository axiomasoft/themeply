import {
  addImports,
  addPlugin,
  addTemplate,
  createResolver,
  defineNuxtModule,
  resolvePath,
  updateTemplates,
  useLogger,
} from '@nuxt/kit'
import { themeInitScript } from '@themeply/core/anti-fouc'
import { compileTheme } from '@themeply/core/compiler'
import { resolve as resolveAbs } from 'node:path'
import { formatThemeFailure } from './internal/diagnostics'
import {
  FOUNDATION_CSS,
  MODULE_DEFAULTS,
  buildFoucScriptOptions,
  deriveThemeMeta,
  effectiveThemeAttribute,
  shouldPushCss,
  toPublicRuntimeConfig,
  type DerivedThemeMeta,
} from './internal/normalize'
import { createThemeLoader } from './internal/theme-loader'
import { isWithinWatchTarget, resolveWatchTarget } from './internal/watch-target'
import { createWatchUpdater } from './internal/watch-updater'
import type { ModuleOptions } from './types'

export type { ModuleOptions } from './types'

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@themeply/nuxt',
    configKey: 'themeply',
    compatibility: { nuxt: '>=4.0.0' },
  },
  defaults: {
    ...MODULE_DEFAULTS,
    default: undefined,
    themes: undefined,
    schemes: undefined,
  },
  async setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)

    if (shouldPushCss(options)) {
      nuxt.options.css.unshift(...FOUNDATION_CSS)
    }

    const attribute = effectiveThemeAttribute(options)
    const compileOpts = {
      resolve: options.resolve,
      serialize: {
        ...options.serialize,
        themeAttribute: attribute,
      },
      ...(options.extensions !== undefined ? { extensions: options.extensions } : {}),
    }

    let derived: DerivedThemeMeta | undefined
    let compiledTemplateSetup:
      | {
          readonly themePath: string
          readonly loadTheme: () => Promise<unknown>
          readonly updater: ReturnType<typeof createWatchUpdater>
        }
      | undefined

    if (options.theme) {
      const themePath = await resolvePath(options.theme)
      const { loadTheme } = createThemeLoader(themePath, options.theme, nuxt.options.alias)
      const initialCompiled = compileTheme(await loadTheme(), compileOpts)
      derived = deriveThemeMeta(initialCompiled.resolved)

      const logger = useLogger('themeply')
      const buildCss = async (): Promise<string> => {
        try {
          return compileTheme(await loadTheme(), compileOpts).css
        } catch (err) {
          logger.error(formatThemeFailure(err, 'pretty'))
          throw err
        }
      }

      const updater = createWatchUpdater({
        initialCss: initialCompiled.css,
        buildCss,
        updateTemplates: () => updateTemplates({ filter: (t) => t.filename === 'themeply-tokens.css' }),
        onError: (err) => {
          logger.error(formatThemeFailure(err, 'pretty'))
        },
      })
      compiledTemplateSetup = { themePath, loadTheme, updater }
    }

    nuxt.options.runtimeConfig.public.themeply = toPublicRuntimeConfig(options, derived)

    addImports({ name: 'useTheme', from: '@themeply/vue' })
    addPlugin({ src: resolver.resolve('./runtime/plugin'), mode: 'all' })

    if (options.fouc !== false) {
      if (nuxt.options.ssr === false) {
        nuxt.options.app.head ||= {}
        nuxt.options.app.head.script ||= []
        nuxt.options.app.head.script.push({
          key: 'themeply-fouc',
          innerHTML: themeInitScript(buildFoucScriptOptions(options, derived)),
          tagPosition: 'head',
          tagPriority: 'critical',
        })
      } else {
        addPlugin({ src: resolver.resolve('./runtime/fouc.server'), mode: 'server' })
      }
    }

    if (compiledTemplateSetup) {
      const { themePath, updater } = compiledTemplateSetup
      const template = addTemplate({
        filename: 'themeply-tokens.css',
        write: true,
        getContents: () => updater.getCss(),
      })

      const tokensIndex = nuxt.options.css.indexOf('@themeply/css/tokens.css')
      if (tokensIndex !== -1) nuxt.options.css[tokensIndex] = template.dst
      else nuxt.options.css.unshift(template.dst)

      if (nuxt.options.dev) {
        const explicitTokensDir = options.tokensDir ? await resolvePath(options.tokensDir) : undefined
        const target = resolveWatchTarget({
          themePath,
          tokensDir: explicitTokensDir,
          rootDir: nuxt.options.rootDir,
          srcDir: nuxt.options.srcDir,
          buildDir: nuxt.options.buildDir,
        })

        nuxt.options.watch.push(target.path)

        if (target.kind === 'directory') {
          nuxt.hook('builder:watch', async (_event, path) => {
            const abs = resolveAbs(nuxt.options.srcDir, path)
            if (!isWithinWatchTarget(abs, target)) return
            await updater.refresh()
          })
        } else {
          useLogger('themeply').info(
            '[themeply] Theme file is at the project root — edits will restart the dev server. ' +
              'Move it to a dedicated folder (e.g. `theme/`) or set `themeply.tokensDir` for CSS-only HMR.',
          )
        }
      }
    }
  },
})

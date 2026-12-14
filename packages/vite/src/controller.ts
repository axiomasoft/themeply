import { compileTheme, type CompileResult } from '@themeply/core/compiler'
import { resolve as resolveFromRoot } from 'node:path'
import { normalizePath } from 'vite'
import { resolveArtifactPaths, writeDeliveryArtifacts, type ArtifactPaths } from './artifacts'
import { atomicWriteText } from './fs'
import type { ThemeplyArtifactsOptions, ThemeplyViteOptions } from './types'

const DEFAULT_CSS_IMPORT_FILE = '.themeply/theme.css'

export function resolveArtifactsOption(options: ThemeplyViteOptions): false | ThemeplyArtifactsOptions {
  if (options.artifacts === false) return false
  if (options.artifacts !== undefined) {
    return options.artifacts === true ? {} : options.artifacts
  }
  return options.cssImport ? {} : false
}

export function resolveCssImportPath(
  root: string,
  cssImport: ThemeplyViteOptions['cssImport'],
): string | undefined {
  if (!cssImport) return undefined
  const rel = typeof cssImport === 'object' && cssImport.file ? cssImport.file : DEFAULT_CSS_IMPORT_FILE
  return resolveFromRoot(root, rel)
}

export interface DeliveryController {
  configure(root: string): void
  hasTokenFile(normalizedFile: string): boolean
  deliverNow(): Promise<CompileResult>
  ensureDelivered(): Promise<CompileResult>
  refreshForFile(normalizedFile: string): Promise<CompileResult>
  getGeneration(): number
  getLastGood(): CompileResult | undefined
  dispose(): void
}

interface Waiter {
  resolve: (result: CompileResult) => void
  reject: (err: unknown) => void
}

/**
 * Single-flight coalescing delivery state machine:
 * - preserves `lastGood` across compile or write failures (never clobbers last-good CSS/artifacts)
 * - serializes writes and coalesces overlapping triggers into a single trailing rerun
 * - deduplicates concurrent multi-environment `hotUpdate` events for the same token file
 */
export function createDeliveryController(options: ThemeplyViteOptions, virtualModuleId: string): DeliveryController {
  const artifactsOpt = resolveArtifactsOption(options)

  let projectRoot = process.cwd()
  let cssImportFile = resolveCssImportPath(projectRoot, options.cssImport)
  let artifactPaths: ArtifactPaths | undefined
  let tokensFiles = new Set<string>(
    (options.tokensFiles ?? []).map((f) => normalizePath(resolveFromRoot(projectRoot, f))),
  )
  let debounceMs = artifactsOpt === false ? 0 : (artifactsOpt.debounceMs ?? 50)

  let generation = 0
  let disposed = false
  let lastGood: CompileResult | undefined

  let activeRun: Promise<CompileResult> | undefined
  let rerunQueued = false
  let queuedWaiters: Waiter[] = []

  let debounceTimer: ReturnType<typeof setTimeout> | undefined
  let debounceWaiters: Waiter[] = []
  let activeHotRefresh: { readonly file: string; readonly promise: Promise<CompileResult> } | undefined

  function resolvePaths(): ArtifactPaths | undefined {
    if (artifactsOpt === false) return undefined
    artifactPaths ??= resolveArtifactPaths(projectRoot, artifactsOpt, cssImportFile)
    return artifactPaths
  }

  async function compileAndWriteOnce(): Promise<CompileResult> {
    const theme = typeof options.theme === 'function' ? await options.theme() : options.theme
    const compiled = compileTheme(theme, {
      resolve: options.resolve,
      serialize: options.serialize,
      ...(options.aliasesCacheKey !== undefined ? { aliasesCacheKey: options.aliasesCacheKey } : {}),
      ...(options.extensions !== undefined ? { extensions: options.extensions } : {}),
    })

    if (cssImportFile !== undefined) {
      atomicWriteText(cssImportFile, compiled.css)
    }
    const paths = resolvePaths()
    if (paths !== undefined && artifactsOpt !== false) {
      writeDeliveryArtifacts({
        root: projectRoot,
        paths,
        compiled,
        virtualModuleId,
        fouc: options.injectFouc,
        csp: artifactsOpt.csp,
      })
    }

    lastGood = compiled
    generation += 1
    return compiled
  }

  function startRun(): Promise<CompileResult> {
    if (disposed) {
      return Promise.reject(new Error('[themeply] vite delivery controller has been disposed'))
    }
    const run = compileAndWriteOnce().finally(() => {
      activeRun = undefined
      if (rerunQueued && !disposed) {
        const waiters = queuedWaiters
        queuedWaiters = []
        rerunQueued = false
        const nextRun = startRun()
        nextRun.then(
          (res) => {
            for (const w of waiters) w.resolve(res)
          },
          (err) => {
            for (const w of waiters) w.reject(err)
          },
        )
      }
    })
    activeRun = run
    return run
  }

  function deliverNow(): Promise<CompileResult> {
    if (disposed) {
      return Promise.reject(new Error('[themeply] vite delivery controller has been disposed'))
    }
    if (!activeRun) {
      return startRun()
    }
    rerunQueued = true
    return new Promise<CompileResult>((resolve, reject) => {
      queuedWaiters.push({ resolve, reject })
    })
  }

  function scheduleDebouncedDeliver(): Promise<CompileResult> {
    if (disposed) {
      return Promise.reject(new Error('[themeply] vite delivery controller has been disposed'))
    }
    if (debounceMs <= 0) {
      return deliverNow()
    }
    if (debounceTimer !== undefined) clearTimeout(debounceTimer)
    return new Promise<CompileResult>((resolve, reject) => {
      debounceWaiters.push({ resolve, reject })
      debounceTimer = setTimeout(() => {
        debounceTimer = undefined
        const waiters = debounceWaiters
        debounceWaiters = []
        deliverNow().then(
          (res) => {
            for (const w of waiters) w.resolve(res)
          },
          (err) => {
            for (const w of waiters) w.reject(err)
          },
        )
      }, debounceMs)
    })
  }

  return {
    configure(root: string): void {
      projectRoot = root
      cssImportFile = resolveCssImportPath(projectRoot, options.cssImport)
      artifactPaths = undefined
      resolvePaths()
      tokensFiles = new Set(
        (options.tokensFiles ?? []).map((f) => normalizePath(resolveFromRoot(projectRoot, f))),
      )
      debounceMs = artifactsOpt === false ? 0 : (artifactsOpt.debounceMs ?? 50)
    },

    hasTokenFile(normalizedFile: string): boolean {
      return tokensFiles.has(normalizedFile)
    },

    deliverNow,

    async ensureDelivered(): Promise<CompileResult> {
      if (lastGood !== undefined) return lastGood
      if (activeRun) return activeRun
      return deliverNow()
    },

    refreshForFile(normalizedFile: string): Promise<CompileResult> {
      if (activeHotRefresh && activeHotRefresh.file === normalizedFile) {
        return activeHotRefresh.promise
      }
      const promise = scheduleDebouncedDeliver().finally(() => {
        if (activeHotRefresh?.promise === promise) {
          activeHotRefresh = undefined
        }
      })
      activeHotRefresh = { file: normalizedFile, promise }
      return promise
    },

    getGeneration(): number {
      return generation
    },

    getLastGood(): CompileResult | undefined {
      return lastGood
    },

    dispose(): void {
      disposed = true
      if (debounceTimer !== undefined) {
        clearTimeout(debounceTimer)
        debounceTimer = undefined
      }
      const err = new Error('[themeply] vite delivery controller disposed')
      for (const w of debounceWaiters.splice(0)) w.reject(err)
      for (const w of queuedWaiters.splice(0)) w.reject(err)
      activeHotRefresh = undefined
    },
  }
}

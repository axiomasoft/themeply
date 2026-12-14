/**
 * Error-safe CSS-HMR template updater (`N17`): compiles candidate CSS first, updates templates,
 * and rolls back `cachedCss` if either compilation or `updateTemplates` throws.
 */
export interface WatchUpdater {
  getCss(): Promise<string>
  refresh(): Promise<boolean>
}

export interface CreateWatchUpdaterOptions {
  readonly initialCss: string
  readonly buildCss: () => Promise<string>
  readonly updateTemplates: () => Promise<void>
  readonly onError?: (err: unknown) => void
}

export function createWatchUpdater(opts: CreateWatchUpdaterOptions): WatchUpdater {
  let cachedCss: string = opts.initialCss
  let activeRefresh: Promise<boolean> | undefined
  let rerunQueued = false
  let queuedWaiters: Array<{ resolve: (changed: boolean) => void; reject: (err: unknown) => void }> = []

  async function runOnce(): Promise<boolean> {
    let next: string
    try {
      next = await opts.buildCss()
    } catch (err) {
      opts.onError?.(err)
      return false
    }
    if (next === cachedCss) return false

    const previous = cachedCss
    cachedCss = next
    try {
      await opts.updateTemplates()
      return true
    } catch (err) {
      cachedCss = previous
      opts.onError?.(err)
      throw err
    }
  }

  function startRefresh(): Promise<boolean> {
    const run = runOnce().finally(() => {
      activeRefresh = undefined
      if (rerunQueued) {
        const waiters = queuedWaiters
        queuedWaiters = []
        rerunQueued = false
        startRefresh().then(
          (changed) => {
            for (const w of waiters) w.resolve(changed)
          },
          (err) => {
            for (const w of waiters) w.reject(err)
          },
        )
      }
    })
    activeRefresh = run
    return run
  }

  return {
    async getCss(): Promise<string> {
      return cachedCss
    },

    refresh(): Promise<boolean> {
      if (!activeRefresh) return startRefresh()
      rerunQueued = true
      return new Promise<boolean>((resolve, reject) => {
        queuedWaiters.push({ resolve, reject })
      })
    },
  }
}

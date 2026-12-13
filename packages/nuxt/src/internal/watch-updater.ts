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

  return {
    async getCss(): Promise<string> {
      return cachedCss
    },

    async refresh(): Promise<boolean> {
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
    },
  }
}

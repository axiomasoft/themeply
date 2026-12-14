/** Error codes thrown by `@themeply/vue`. */
export type ThemeplyVueErrorCode = 'NO_PROVIDER' | 'UNKNOWN_THEME'

/** Typed runtime error for `@themeply/vue`. */
export class ThemeplyVueError extends Error {
  readonly code: ThemeplyVueErrorCode

  constructor(code: ThemeplyVueErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ThemeplyVueError'
    this.code = code
  }
}

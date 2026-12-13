/** Error codes thrown by `@themeon/vue`. */
export type ThemeonVueErrorCode = 'NO_PROVIDER' | 'UNKNOWN_THEME'

/** Typed runtime error for `@themeon/vue`. */
export class ThemeonVueError extends Error {
  readonly code: ThemeonVueErrorCode

  constructor(code: ThemeonVueErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ThemeonVueError'
    this.code = code
  }
}

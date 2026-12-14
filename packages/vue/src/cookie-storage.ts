import type { StorageLike } from './types'

export interface CookieStorageOptions {
  /** Cookie max-age in seconds (default 31536000 = 1 year). */
  readonly maxAge?: number | undefined
  /** Cookie path (default `'/'`). */
  readonly path?: string | undefined
  /** SameSite policy (default `'Lax'`). */
  readonly sameSite?: 'Strict' | 'Lax' | 'None' | undefined
  /** Set `Secure` attribute. */
  readonly secure?: boolean | undefined
  /** Optional cookie domain. */
  readonly domain?: string | undefined
}

/**
 * Parses a named cookie from an HTTP `Cookie` header string (SSR-safe).
 */
export function parseThemeFromCookieHeader(cookieHeader: string | null | undefined, key: string): string | null {
  if (!cookieHeader || !key) return null
  const pairs = cookieHeader.split(';')
  for (const part of pairs) {
    const eq = part.indexOf('=')
    if (eq === -1) continue
    const rawName = part.slice(0, eq).trim()
    if (rawName !== key) continue
    const rawValue = part.slice(eq + 1).trim()
    try {
      return decodeURIComponent(rawValue)
    } catch {
      return rawValue
    }
  }
  return null
}

/**
 * Parses HTTP `Sec-CH-Prefers-Color-Scheme` header accepting both quoted (`"dark"`)
 * and unquoted (`dark` / `light`) wire forms per Chromium/WICG spec.
 */
export function parseClientHintColorScheme(headerValue: string | null | undefined): 'dark' | 'light' | undefined {
  if (!headerValue) return undefined
  const normalized = headerValue.trim().replace(/^"|"$/g, '').trim().toLowerCase()
  if (normalized === 'dark' || normalized === 'light') return normalized
  return undefined
}

/**
 * Creates a `StorageLike` driver backed by `document.cookie` so SSR requests receive the active
 * theme preference without hydration mismatches.
 */
export function createCookieStorage(opts: CookieStorageOptions = {}): StorageLike {
  const maxAge = opts.maxAge ?? 31_536_000
  const path = opts.path ?? '/'
  const sameSite = opts.sameSite ?? 'Lax'

  return {
    getItem(key: string): string | null {
      if (typeof document === 'undefined') return null
      return parseThemeFromCookieHeader(document.cookie, key)
    },
    setItem(key: string, value: string): void {
      if (typeof document === 'undefined') return
      const parts = [
        `${key}=${encodeURIComponent(value)}`,
        `Max-Age=${Math.max(0, Math.floor(maxAge))}`,
        `Path=${path}`,
        `SameSite=${sameSite}`,
      ]
      if (opts.domain) parts.push(`Domain=${opts.domain}`)
      if (opts.secure) parts.push('Secure')
      document.cookie = parts.join('; ')
    },
  }
}

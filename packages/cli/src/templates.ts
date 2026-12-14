/**
 * Starter scaffolding templates emitted by `themeply init`.
 */

export const THEME_CONFIG_TEMPLATE = `import { defineTheme } from '@themeply/core'

/**
 * Starter Themeply configuration — customize tokens and themes for your app.
 * Run \`themeply build\` to compile this file into \`tokens.css\`.
 */
export default defineTheme({
  base: {
    color: {
      bg: {
        page: 'oklch(1 0 0)',
        elevated: 'oklch(0.98 0 0)',
      },
      text: 'oklch(0.2 0 0)',
      action: {
        primary: 'oklch(0.55 0.15 255)',
      },
    },
    space: {
      sm: '0.5rem',
      md: '1rem',
      lg: '1.5rem',
    },
    radius: {
      md: '0.5rem',
    },
  },
  themes: {
    dark: {
      color: {
        bg: {
          page: 'oklch(0.2 0 0)',
          elevated: 'oklch(0.25 0 0)',
        },
        text: 'oklch(0.95 0 0)',
        action: {
          primary: 'oklch(0.7 0.15 255)',
        },
      },
    },
  },
})
`

/** CSS import line documented for consuming the compiled stylesheet. */
export const APP_CSS_IMPORT = '@import "@themeply/css";'

export const TAILWIND_BRIDGE_HINT = `/* Themeply + Tailwind v4:
 * 1. Run \`themeply build --tailwind\` to generate the \`@theme reference\` bridge.
 * 2. Import order does not matter: \`reference\` emits zero duplicate :root vars while
 *    Tailwind utilities resolve via var() fallbacks (e.g. bg-action-primary).
 */
`

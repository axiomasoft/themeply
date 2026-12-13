/**
 * Ambient types for ThemeOn Vite virtual CSS modules.
 *
 * @example
 * ```ts
 * /// <reference types="@themeon/vite/client" />
 * import themeCss from 'virtual:themeon.css'
 * import inlineCss from 'virtual:themeon.css?inline'
 * ```
 */
declare module 'virtual:themeon.css' {
  const css: string
  export default css
}

declare module 'virtual:themeon.css?inline' {
  const css: string
  export default css
}

declare module 'virtual:themeon.css?raw' {
  const css: string
  export default css
}

declare module 'virtual:themeon.css?url' {
  const url: string
  export default url
}

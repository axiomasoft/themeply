/**
 * Ambient types for Themeply Vite virtual CSS modules.
 *
 * @example
 * ```ts
 * /// <reference types="@themeply/vite/client" />
 * import themeCss from 'virtual:themeply.css'
 * import inlineCss from 'virtual:themeply.css?inline'
 * ```
 */
declare module 'virtual:themeply.css' {
  const css: string
  export default css
}

declare module 'virtual:themeply.css?inline' {
  const css: string
  export default css
}

declare module 'virtual:themeply.css?raw' {
  const css: string
  export default css
}

declare module 'virtual:themeply.css?url' {
  const url: string
  export default url
}

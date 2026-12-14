import { afterAll, describe, expect, test } from 'vitest'
import { activeBrowserName, closeBrowser, withBrowserPage } from '../helpers/browser'
import { canonicalThemeCss } from '../conformance/compiled-contract'

/**
 * Periodic Firefox/WebKit lane (P2.6). Skipped on PR Chromium smoke unless
 * `THEMEPLY_CROSS_BROWSER=firefox|webkit` is set (see `.github/workflows/browser.yml`).
 */
describe.skipIf(activeBrowserName() === 'chromium')('cross-browser compiled contract smoke', () => {
  afterAll(async () => {
    await closeBrowser()
  })

  test('resolved theme CSS applies on [data-theme=dark]', async () => {
    const css = canonicalThemeCss()
    const lightColor = await withBrowserPage(
      '<div id="t">x</div>',
      `${css} #t { color: var(--color-action-primary); }`,
      (page) => page.evaluate(() => getComputedStyle(document.getElementById('t')!).color),
      { theme: 'light' },
    )
    const darkColor = await withBrowserPage(
      '<div id="t">x</div>',
      `${css} #t { color: var(--color-action-primary); }`,
      (page) => page.evaluate(() => getComputedStyle(document.getElementById('t')!).color),
      { theme: 'dark' },
    )
    expect(lightColor).toMatch(/^(rgb|oklch)\(/)
    expect(darkColor).toMatch(/^(rgb|oklch)\(/)
    expect(darkColor).not.toBe(lightColor)
  })
})

import { defineTheme } from '@themeply/core/authoring'
import { compileTheme } from '@themeply/core/compiler'
import { contrastWCAG22Ratio } from '@themeply/colors'

if (typeof globalThis.document !== 'undefined') {
  throw new Error('DOM must not be required for this cell')
}

const theme = defineTheme({
  base: { color: { bg: { page: '#ffffff' }, text: { primary: '#111111' } } },
})
const { css } = compileTheme(theme)
if (!css.includes('--color-bg-page')) {
  throw new Error('compiler path failed without DOM')
}

const ratio = contrastWCAG22Ratio('#111111', '#ffffff')
if (!Number.isFinite(ratio) || ratio < 18) {
  throw new Error(`unexpected contrast ratio: ${ratio}`)
}

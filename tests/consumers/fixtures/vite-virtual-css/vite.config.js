import { defineTheme } from '@themeply/core'
import { themeply } from '@themeply/vite'

const theme = defineTheme({
  base: {
    color: { action: { primary: 'oklch(0.55 0.15 255)' } },
    bg: { page: 'oklch(1 0 0)' },
  },
})

export default {
  plugins: [themeply({ theme, artifacts: true })],
}

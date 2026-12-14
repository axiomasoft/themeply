import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import ThemePlayground from './components/ThemePlayground.vue'
import './custom.css'

const theme: Theme = {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ThemePlayground', ThemePlayground)
  },
}

export default theme

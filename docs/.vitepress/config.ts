import { defineConfig } from 'vitepress'

// Available at build time (Node) without pulling in @types/node.
declare const process: { env: Record<string, string | undefined> }

// GitHub Pages serves a project site under /<repo>/. CI sets VITEPRESS_BASE=/themeply/;
// local builds fall back to '/' (or pass VITEPRESS_BASE=/themeply/ to test Pages paths).
const base = process.env.VITEPRESS_BASE || '/'
const repo = 'https://github.com/axiomasoft/themeply'

const sidebar = [
  {
    text: 'Getting Started',
    items: [
      { text: 'Introduction', link: '/introduction/why-themeply' },
      { text: 'Installation', link: '/introduction/installation' },
      { text: 'Quick Start', link: '/introduction/quick-start' },
      { text: 'Live Playground', link: '/playground' },
    ],
  },
  {
    text: 'Concepts',
    items: [
      { text: 'Token model', link: '/concepts/token-model' },
      { text: 'Colors & contrast', link: '/concepts/colors-and-contrast' },
      { text: 'Multi-theme & tenants', link: '/concepts/themes-and-tenants' },
      { text: 'DTCG 2025.10', link: '/standards/dtcg-2025.10' },
    ],
  },
  {
    text: 'Packages',
    items: [
      { text: '@themeply/core', link: '/basic-usage/core' },
      { text: '@themeply/colors', link: '/basic-usage/colors' },
      { text: '@themeply/css', link: '/basic-usage/css' },
      { text: '@themeply/vue', link: '/basic-usage/vue' },
      { text: '@themeply/nuxt', link: '/basic-usage/nuxt' },
      { text: '@themeply/vite', link: '/basic-usage/vite' },
      { text: '@themeply/tailwind', link: '/basic-usage/tailwind' },
      { text: '@themeply/naive', link: '/basic-usage/naive' },
      { text: 'CLI (themeply)', link: '/basic-usage/cli' },
    ],
  },
  {
    text: 'Guides & Recipes',
    items: [
      { text: 'Fail loud & errors', link: '/best-practices/fail-loud' },
      { text: 'Tailwind @theme reference', link: '/best-practices/tailwind-reference' },
      { text: 'Anti-FOUC', link: '/recipes/anti-fouc' },
      { text: 'Strict-CSP SSR Apps', link: '/recipes/strict-csp-ssr' },
      { text: 'Laravel + Vite', link: '/recipes/laravel-vite' },
    ],
  },
  {
    text: 'Architecture',
    collapsed: true,
    items: [
      { text: 'Overview & Index', link: '/architecture/' },
      { text: 'Architecture Overview', link: '/architecture/overview' },
      { text: 'Package Graph', link: '/architecture/package-graph' },
      { text: 'Compiler Map', link: '/architecture/current-compiler' },
      { text: 'Compiler Compatibility', link: '/architecture/compiler-compatibility' },
      { text: 'Diagnostics & Errors', link: '/architecture/diagnostics-and-errors' },
      { text: 'Machine Contracts', link: '/architecture/machine-contracts' },
      { text: 'Security Model', link: '/architecture/security-model' },
      { text: 'Release Security', link: '/architecture/release-security' },
      { text: 'Testing Strategy', link: '/architecture/testing-strategy' },
      { text: 'ADR Index', link: '/adr/' },
    ],
  },
  {
    text: 'Testing & Gates',
    collapsed: true,
    items: [
      { text: 'Conformance Matrix', link: '/testing/conformance' },
      { text: 'Consumer Matrix', link: '/testing/consumers' },
      { text: 'Type Matrix', link: '/testing/types' },
      { text: 'Performance', link: '/testing/performance' },
      { text: 'Mutation Testing', link: '/testing/mutation' },
    ],
  },
  {
    text: 'More',
    items: [
      { text: 'Comparison', link: '/comparison' },
      { text: 'Changelog', link: '/introduction/changelog' },
    ],
  },
]

export default defineConfig({
  lang: 'en-US',
  title: 'Themeply',
  description:
    'Typed design-token pipeline: TS tokens → CSS custom properties → Tailwind v4 & UI-library adapters.',

  base,
  cleanUrls: true,
  ignoreDeadLinks: false,
  lastUpdated: true,

  sitemap: {
    hostname: 'https://axiomasoft.github.io/themeply/',
  },

  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }]],

  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'Themeply',

    nav: [
      {
        text: 'Guide',
        link: '/introduction/why-themeply',
        activeMatch: '/(introduction|concepts|best-practices|standards)/',
      },
      { text: 'Packages', link: '/basic-usage/core', activeMatch: '/basic-usage/' },
      { text: 'Playground', link: '/playground' },
      { text: 'Recipes', link: '/recipes/anti-fouc', activeMatch: '/recipes/' },
      { text: 'Architecture', link: '/architecture/', activeMatch: '/(architecture|adr|testing)/' },
      { text: 'Comparison', link: '/comparison' },
    ],

    sidebar,

    socialLinks: [{ icon: 'github', link: repo }],

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2026-present Axiomasoft',
    },

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: `${repo}/edit/main/docs/:path`,
      text: 'Edit this page on GitHub',
    },
  },
})

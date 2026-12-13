import { bundle, Features } from 'lightningcss'
import { mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const TARGETS = { chrome: 125 << 16, firefox: 132 << 16, safari: (18 << 16) | (2 << 8) }
const EXCLUDE = Features.VendorPrefixes
const DEFAULT_ROOT = fileURLToPath(new URL('..', import.meta.url))

const ENTRIES = [
  'index.css',
  'layers.css',
  'layers-tailwind.css',
  'reset.css',
  'base.css',
  'composition.css',
  'blueprints.css',
  'components.css',
  'utilities.css',
]

export function buildCss(root = DEFAULT_ROOT) {
  mkdirSync(`${root}/dist`, { recursive: true })
  for (const entry of ENTRIES) {
    const { code } = bundle({
      filename: `${root}/src/${entry}`,
      minify: true,
      targets: TARGETS,
      exclude: EXCLUDE,
    })
    const dest = `${root}/dist/${entry}`
    const tmp = `${dest}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
    try {
      writeFileSync(tmp, code)
      renameSync(tmp, dest)
    } catch (error) {
      try {
        unlinkSync(tmp)
      } catch {}
      throw error
    }
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) buildCss()

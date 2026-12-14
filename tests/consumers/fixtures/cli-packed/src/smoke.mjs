import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const bin = './node_modules/.bin/themeply'

function runCli(args) {
  return spawnSync(bin, args, { encoding: 'utf8' })
}

const ver = runCli(['--version'])
if (ver.status !== 0 || !/\d+\.\d+\.\d+/.test(ver.stdout)) {
  throw new Error(`themeply --version failed (status=${ver.status}): ${ver.stdout} ${ver.stderr}`)
}

writeFileSync(
  'theme.config.ts',
  `import { defineTheme } from '@themeply/core'
export default defineTheme({
  base: {
    color: {
      text: '#111111',
      bg: { page: '#ffffff' },
    },
  },
})
`,
  'utf8',
)
writeFileSync('app.css', '.a { color: var(--color-text); background: var(--color-bg-page); }\n', 'utf8')

const build = runCli(['build', '--config', 'theme.config.ts', '--out', 'tokens.css'])
if (build.status !== 0 || !existsSync('tokens.css')) {
  throw new Error(`themeply build failed (status=${build.status}): ${build.stdout} ${build.stderr}`)
}
const css = readFileSync('tokens.css', 'utf8')
if (!css.includes('--color-text') || !css.includes('--color-bg-page')) {
  throw new Error('tokens.css missing expected CSS variables')
}

const check = runCli(['check', '--config', 'theme.config.ts', '--no-hardcode', '--format', 'json'])
if (check.status !== 0) {
  throw new Error(`themeply check failed (status=${check.status}): ${check.stdout} ${check.stderr}`)
}

const bad = runCli(['inspect', '--config', 'theme.config.ts', '--ref-layer', 'nope', '--format', 'json'])
if (bad.status !== 2) {
  throw new Error(`expected exit code 2 for invalid CLI flag, got ${bad.status}: ${bad.stdout} ${bad.stderr}`)
}
const errJson = JSON.parse(bad.stdout.trim())
if (errJson.ok !== false || typeof errJson.error?.message !== 'string') {
  throw new Error(`expected structured JSON error, got: ${bad.stdout}`)
}

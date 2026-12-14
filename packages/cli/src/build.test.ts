import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createJiti } from 'jiti'
import type { ResolvedTheme, ThemeDefinition } from '@themeply/core'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { BuildOptions, BuildResult } from './commands/build'

/**
 * `themeply build` (P4.4): jiti-загрузка реального `theme.config.ts` на tmp-фикстуре →
 * `resolveTheme`/`serializeThemeCss` ядра → `tokens.css` (+опц. Tailwind-bridge) —
 * обязательные тесты Code Guidance (1)-(5).
 *
 * Тест-харнесс грузит и `commands/build.ts`, и `@themeply/core` через ОДИН И ТОТ ЖЕ jiti-
 * инстанс (`nativeModules`, реальный Node `import()`), а не через обычный ESM-импорт этого
 * тестового файла. Причина: Vitest выполняет тестовые файлы в собственном SSR-модульном
 * графе (vite-node), а jiti (Rule 1 `load-theme.ts`) намеренно резолвит `@themeply/*` родным
 * `import()` в обход этого графа (иначе — «No "exports" main defined», пакеты чисто-ESM
 * без `require`-условия) — под Vitest это создаёт ДВА разных экземпляра `@themeply/core` с
 * разными `TOKEN_BRAND`-символами (`isToken` из одного экземпляра не узнаёт Token,
 * созданный другим), из-за чего резолвер молча теряет ветки дерева. В реальном
 * (не-Vitest) запуске `node dist/cli.js` эта развилка не существует — один Node-процесс,
 * один модульный реестр по резолвнутому URL (проверено вручную вне Vitest — см. Known
 * Deviations). Фикстура-tmpdir создаётся ВНУТРИ `src/` (а не в ОС-tmpdir): `theme.config.ts`
 * реально импортирует `@themeply/core`, а jiti резолвит bare-specifier'ы по расположению
 * ЗАГРУЖАЕМОГО файла — вне дерева монорепо `node_modules`-цепочка не поднимается до
 * workspace-пакетов. Каталог git-игнорируется (`.gitignore`: `.tmp-*`) и удаляется в
 * `afterEach`.
 */

/** Фикстура с var-chain (`--color-text` → `--color-neutral-900`) — годится и для ref-layer,
 *  и для паритет-теста «CLI-вывод байт-в-байт равен прямому вызову ядра». */
const FIXTURE_CONFIG = `import { defineTokens, defineTheme } from '@themeply/core'

const palette = defineTokens('color', { neutral: { 900: '#111111' } })

export default defineTheme({
  base: {
    color: {
      text: palette.neutral[900],
      bg: { page: '#ffffff' },
    },
    space: { md: '1rem' },
  },
  themes: {
    dark: {
      color: { bg: { page: '#000000' } },
    },
  },
})
`

const jiti = createJiti(import.meta.url, {
  nativeModules: ['@themeply/core', '@themeply/tailwind', '@themeply/colors'],
})

interface CoreModule {
  resolveTheme: (def: ThemeDefinition, opts?: unknown) => ResolvedTheme
  serializeThemeCss: (resolved: ResolvedTheme) => string
}
interface BuildModule {
  runBuild: (opts: BuildOptions) => Promise<BuildResult>
}

let runBuild: BuildModule['runBuild']
let core: CoreModule

describe('runBuild', () => {
  let cwd: string

  beforeAll(async () => {
    ;({ runBuild } = await jiti.import<BuildModule>(join(import.meta.dirname, 'commands', 'build.ts'), {}))
    core = await jiti.import<CoreModule>('@themeply/core', {})
  })

  beforeEach(() => {
    cwd = mkdtempSync(join(import.meta.dirname, '.tmp-build-'))
    writeFileSync(join(cwd, 'theme.config.ts'), FIXTURE_CONFIG, 'utf8')
  })

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true })
  })

  it('пишет tokens.css с :root и [data-theme=…] из реального theme.config.ts', async () => {
    const { outPath } = await runBuild({ cwd, config: 'theme.config.ts', out: 'tokens.css' })

    const css = readFileSync(outPath, 'utf8')
    expect(css).toContain(':root')
    expect(css).toContain('[data-theme="dark"]')
    expect(css).toContain('--color-text')
  })

  it('--tailwind пишет bridge-файл с @theme reference (P8.3)', async () => {
    const { bridgePath } = await runBuild({
      cwd,
      config: 'theme.config.ts',
      out: 'tokens.css',
      tailwind: 'bridge.css',
    })

    expect(bridgePath).toBeDefined()
    const bridge = readFileSync(bridgePath!, 'utf8')
    expect(bridge).toContain('@theme reference')
  })

  it('--ref-layer inline инлайнит финальное значение, убирая var-chain на --color-neutral-900', async () => {
    const referenced = await runBuild({ cwd, config: 'theme.config.ts', out: 'referenced.css', refLayer: 'referenced' })
    const inline = await runBuild({ cwd, config: 'theme.config.ts', out: 'inline.css', refLayer: 'inline' })

    const referencedCss = readFileSync(referenced.outPath, 'utf8')
    const inlineCss = readFileSync(inline.outPath, 'utf8')

    expect(referencedCss).toContain('--color-neutral-900')
    expect(inlineCss).not.toContain('--color-neutral-900')
    expect(inlineCss).toContain('#111111')
  })

  it('--tailwind-layers вставляет order-statement первой строкой (P8.15)', async () => {
    const { outPath } = await runBuild({
      cwd,
      config: 'theme.config.ts',
      out: 'tokens.css',
      tailwindLayers: true,
    })

    const css = readFileSync(outPath, 'utf8')
    const firstLine = css.split('\n')[0]
    expect(firstLine).toBe(
      '@layer theme, base, themeply.tokens, themeply.reset, themeply.base, themeply.composition, themeply.blueprints, themeply.components, themeply.utilities, components, utilities;',
    )
  })

  it('без --tailwind-layers вывод байт-в-байт прежний (регресс-гейт dterema/P5.11)', async () => {
    const withoutFlag = await runBuild({ cwd, config: 'theme.config.ts', out: 'plain.css' })
    const explicitFalse = await runBuild({
      cwd,
      config: 'theme.config.ts',
      out: 'explicit-false.css',
      tailwindLayers: false,
    })

    const plainCss = readFileSync(withoutFlag.outPath, 'utf8')
    const explicitFalseCss = readFileSync(explicitFalse.outPath, 'utf8')

    expect(plainCss).not.toContain('@layer theme, base, themeply.tokens')
    expect(plainCss).toBe(explicitFalseCss)
  })

  it('битый config (нет .sys) — reject', async () => {
    writeFileSync(join(cwd, 'bad.config.ts'), 'export default { notATheme: true }\n', 'utf8')

    await expect(runBuild({ cwd, config: 'bad.config.ts', out: 'tokens.css' })).rejects.toThrow()
  })

  it('вывод tokens.css байт-идентичен прямому serializeThemeCss(resolveTheme(...)) ядра', async () => {
    const { outPath } = await runBuild({ cwd, config: 'theme.config.ts', out: 'tokens.css' })
    const cliOutput = readFileSync(outPath, 'utf8')

    // Тот же загруженный theme.config.ts, резолвнутый напрямую тем же (jiti-native) экземпляром
    // ядра, что и `runBuild` изнутри — «два независимых пути дают один и тот же CSS».
    const themeModule = await jiti.import<{ default: ThemeDefinition }>(join(cwd, 'theme.config.ts'), {})
    const directOutput = core.serializeThemeCss(core.resolveTheme(themeModule.default))

    expect(cliOutput).toBe(directOutput)
  })

  it('--prefix emits prefixed CSS variables matching core compiler', async () => {
    const { outPath } = await runBuild({
      cwd,
      config: 'theme.config.ts',
      out: 'prefixed.css',
      prefix: 'acme',
    })

    const css = readFileSync(outPath, 'utf8')
    expect(css).toContain('--acme-color-text:')
    expect(css).toContain('var(--acme-color-neutral-900)')
  })

  it('reloads changed theme.config.ts cleanly on consecutive calls (moduleCache disabled)', async () => {
    const first = await runBuild({ cwd, config: 'theme.config.ts', out: 'v1.css' })
    expect(readFileSync(first.outPath, 'utf8')).toContain('#ffffff')

    writeFileSync(join(cwd, 'theme.config.ts'), FIXTURE_CONFIG.replace('#ffffff', '#fafafa'), 'utf8')
    const second = await runBuild({ cwd, config: 'theme.config.ts', out: 'v2.css' })
    expect(readFileSync(second.outPath, 'utf8')).toContain('#fafafa')
  })
})

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createJiti } from 'jiti'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { checkNoPrimitiveInComponents, checkSysNoLiterals } from './checks/architecture'
import { extractCssAstFacts } from './checks/css-ast'
import { checkCoverage } from './checks/coverage'
import { checkHardcode } from './checks/hardcode'
import { parseTokenPath } from './query/token-lookup'
import { buildInspectPayload } from './query/inspect'
import { defineTheme, defineTokens, resolveTheme } from '@themeply/core'
import { normalizeDsl } from '@themeply/core/compiler'
import type { CheckOptions, CheckResult } from './commands/check'
import type { SchemaOptions, SchemaResult } from './commands/schema'
import type { JsonRpcRequest, JsonRpcResponse } from './commands/mcp'

const jiti = createJiti(import.meta.url, {
  nativeModules: ['@themeply/core', '@themeply/tailwind', '@themeply/colors'],
})

describe('@themeply/cli — AUD-11, AUD-12 & MCP server', () => {
  let cwd: string
  let runCheck: (opts: CheckOptions) => Promise<CheckResult>
  let runSchema: (opts: SchemaOptions) => Promise<SchemaResult>
  let createMcpHandler: (opts?: { cwd?: string; config?: string }) => (req: JsonRpcRequest) => Promise<JsonRpcResponse | null>

  beforeAll(async () => {
    ;({ runCheck } = await jiti.import<{ runCheck: typeof runCheck }>(
      join(import.meta.dirname, 'commands', 'check.ts'),
      {},
    ))
    ;({ runSchema } = await jiti.import<{ runSchema: typeof runSchema }>(
      join(import.meta.dirname, 'commands', 'schema.ts'),
      {},
    ))
    ;({ createMcpHandler } = await jiti.import<{ createMcpHandler: typeof createMcpHandler }>(
      join(import.meta.dirname, 'commands', 'mcp.ts'),
      {},
    ))
  })

  beforeEach(() => {
    cwd = mkdtempSync(join(import.meta.dirname, '.tmp-cli-feat-'))
  })

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true })
  })

  it('checkHardcode ignores var(--x, <fallback>) unless strictFallbacks: true', () => {
    const src = [{ file: 'app.css', content: '.a { color: var(--color-text, #ffffff); margin: var(--space-md, 16px); }' }]
    expect(checkHardcode(src)).toHaveLength(0)
    expect(checkHardcode(src, { strictFallbacks: true })).toHaveLength(2)
  })

  it('checkCoverage recognizes Tailwind utilities and cssVar() in .vue/.ts files', () => {
    const resolved = resolveTheme(
      defineTheme({
        base: {
          color: { action: { primary: '#2563eb' }, text: '#111111' },
          space: { 4: '1rem' },
        },
      }),
    )
    const sources = [
      { file: 'Card.vue', content: '<template><div class="bg-action-primary p-4" /></template><style>.x{color:var(--color-text)}</style>' },
      { file: 'helper.ts', content: "const c = cssVar('color.text')" },
    ]
    const facts = extractCssAstFacts(sources)
    const findings = checkCoverage(resolved, sources, { facts })
    expect(findings).toHaveLength(0)
  })

  it('architecture checks flag sys literals and primitive refs in components', () => {
    const pal = defineTokens('color', { neutral: { 12: '#111111' } })
    const def = defineTheme({
      base: {
        color: { text: pal.neutral[12], bg: { page: '#ffffff' } },
      },
    })
    const doc = normalizeDsl(def)
    const resolved = resolveTheme(def)
    const facts = extractCssAstFacts([{ file: 'btn.css', content: '.btn { color: var(--color-neutral-12); }' }])

    const sysFindings = checkSysNoLiterals(doc)
    expect(sysFindings.some((f) => f.code === 'THEMEPLY_SYS_LITERAL_FORBIDDEN')).toBe(true)

    const primFindings = checkNoPrimitiveInComponents(doc, resolved, facts)
    expect(primFindings.some((f) => f.code === 'THEMEPLY_COMPONENT_USES_PRIMITIVE')).toBe(true)
  })

  it('parseTokenPath supports escaped dots and bracket notation for fractional keys', () => {
    expect(parseTokenPath('space.1\\.5')).toEqual(['space', '1.5'])
    expect(parseTokenPath('space[1.5]')).toEqual(['space', '1.5'])
    expect(parseTokenPath("space['1.5'].sm")).toEqual(['space', '1.5', 'sm'])
  })

  it('buildInspectPayload counts sysIds instead of palette refs in sysTokens', () => {
    const pal = defineTokens('color', { neutral: { 12: '#111111' } })
    const def = defineTheme({ base: { color: { text: pal.neutral[12] } } })
    const doc = normalizeDsl(def)
    const payload = buildInspectPayload({
      configRel: 'theme.config.ts',
      document: doc,
      graph: { nodes: new Map(), edges: [], adjacency: new Map(), issues: [], order: [] },
    })
    expect(payload.counts.sysTokens).toBe(1)
  })

  it('schema --policy and check --tenant support extended policies & multi-theme TenantThemePatch', async () => {
    writeFileSync(
      join(cwd, 'theme.config.ts'),
      `import { defineTheme } from '@themeply/core'
export default defineTheme({
  base: {
    color: {
      bg: { page: '#ffffff', subtle: '#f8fafc', elevated: '#ffffff' },
      text: '#111111',
      textMuted: '#4b5563',
      link: '#1d4ed8',
      linkHover: '#1e40af',
      action: { primary: '#1d4ed8', primaryHover: '#1e40af' },
      onPrimary: '#ffffff',
      focusRing: '#1d4ed8',
    },
    space: { md: '1rem' },
  },
  themes: {
    dark: {
      color: {
        bg: { page: '#09090b', subtle: '#18181b', elevated: '#18181b' },
        text: '#f9fafb',
        textMuted: '#d4d4d8',
        link: '#93c5fd',
        linkHover: '#bfdbfe',
        action: { primary: '#3b82f6', primaryHover: '#60a5fa' },
        onPrimary: '#09090b',
        focusRing: '#93c5fd',
      },
    },
  },
})
`,
      'utf8',
    )
    const extSchema = await runSchema({ cwd, config: 'theme.config.ts', policy: 'extended' })
    expect('space' in extSchema.schema.properties).toBe(true)

    writeFileSync(
      join(cwd, 'tenant.json'),
      JSON.stringify({
        base: { color: { action: { primary: '#15803d', primaryHover: '#166534' } } },
        themes: { dark: { color: { action: { primary: '#4ade80', primaryHover: '#86efac' } } } },
      }),
      'utf8',
    )
    const checkRes = await runCheck({ cwd, config: 'theme.config.ts', tenant: 'tenant.json' })
    expect(checkRes.ok).toBe(true)

    // MCP handler integration
    const handle = createMcpHandler({ cwd, config: 'theme.config.ts' })
    const initRes = await handle({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    expect(initRes?.result).toMatchObject({ serverInfo: { name: 'themeply-mcp' } })
    const toolsRes = await handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
    const toolsList = (toolsRes?.result as { tools?: unknown[] } | undefined)?.tools ?? []
    expect(toolsList.length).toBeGreaterThanOrEqual(6)
    const inspectRes = await handle({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'themeply_inspect', arguments: {} },
    })
    const contentText = (inspectRes?.result as { content?: Array<{ text: string }> } | undefined)?.content?.[0]?.text ?? '{}'
    const parsedInspect = JSON.parse(contentText) as { counts: { sysTokens: number } }
    expect(parsedInspect.counts.sysTokens).toBe(12)
  })
})

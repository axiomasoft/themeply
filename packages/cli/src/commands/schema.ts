import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve } from 'node:path'
import { defineCommand } from 'citty'
import { consola } from 'consola'
import { compileTheme } from '@themeply/core/compiler'
import { tenantThemeSchema, type JsonSchema, type TenantPatchPolicyOptions, type TenantTrustLevel } from '@themeply/core/tenant'
import { EXIT_CLI_ERROR, writeStdout } from '../cli-flags'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import { loadThemeConfig } from '../load-theme'

export interface SchemaOptions {
  cwd: string
  config: string
  out?: string | undefined
  prefix?: string | undefined
  policy?: TenantTrustLevel | TenantPatchPolicyOptions | undefined
}

export interface SchemaResult {
  schema: JsonSchema
  outPath?: string
}

/** Loads `opts.config`, compiles it, and emits the draft 2020-12 tenant-patch JSON Schema. */
export async function runSchema(opts: SchemaOptions): Promise<SchemaResult> {
  const theme = await loadThemeConfig(resolve(opts.cwd, opts.config))
  const { resolved } = compileTheme(theme, {
    resolve: { prefix: opts.prefix },
  })
  const schema = tenantThemeSchema(resolved, opts.policy !== undefined ? { policy: opts.policy } : undefined)

  if (opts.out === undefined) return { schema }

  const outPath = resolve(opts.cwd, opts.out)
  await mkdir(dirname(outPath), { recursive: true })
  await writeFile(outPath, `${JSON.stringify(schema, null, 2)}\n`, 'utf8')
  consola.success(`themeply schema → ${relative(opts.cwd, outPath)}`)
  return { schema, outPath }
}

export const schemaCommand = defineCommand({
  meta: {
    name: 'schema',
    description: 'Emit the tenant-patch JSON Schema (draft 2020-12) for a theme',
  },
  args: {
    config: {
      type: 'string',
      description: 'Path to the theme config file',
      default: DEFAULT_THEME_CONFIG_PATH,
    },
    out: {
      type: 'string',
      description: 'Write the schema JSON to this path (default: print to stdout)',
    },
    prefix: {
      type: 'string',
      description: 'Optional CSS custom-property prefix matching build options',
    },
    policy: {
      type: 'string',
      description: 'Tenant trust level: branding (default), extended, or trusted',
    },
    'allow-paths': {
      type: 'string',
      description: 'Comma-separated dot-paths allowed under the tenant policy',
    },
    'deny-paths': {
      type: 'string',
      description: 'Comma-separated dot-paths denied under the tenant policy',
    },
  },
  async run({ args }) {
    try {
      const trust = args.policy as TenantTrustLevel | undefined
      const allowPaths = args['allow-paths']
        ? args['allow-paths'].split(',').map((s) => s.trim()).filter(Boolean)
        : undefined
      const denyPaths = args['deny-paths']
        ? args['deny-paths'].split(',').map((s) => s.trim()).filter(Boolean)
        : undefined
      const policy: TenantTrustLevel | TenantPatchPolicyOptions | undefined =
        allowPaths || denyPaths
          ? {
              ...(trust !== undefined ? { trust } : {}),
              ...(allowPaths ? { allowPaths } : {}),
              ...(denyPaths ? { denyPaths } : {}),
            }
          : trust
      const { schema, outPath } = await runSchema({
        cwd: process.cwd(),
        config: args.config,
        out: args.out,
        prefix: args.prefix,
        policy,
      })
      if (outPath === undefined) {
        writeStdout(JSON.stringify(schema, null, 2))
      }
    } catch (err) {
      consola.error(err instanceof Error ? err.message : String(err))
      process.exitCode = EXIT_CLI_ERROR
    }
  },
})

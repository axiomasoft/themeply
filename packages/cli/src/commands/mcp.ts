import { defineCommand } from 'citty'
import type { TenantTrustLevel } from '@themeply/core'
import { readCliVersion } from '../cli-flags'
import { DEFAULT_THEME_CONFIG_PATH } from '../constants'
import { runCheck } from './check'
import { runDiff } from './diff'
import { runExplain } from './explain'
import { runGraph } from './graph'
import { runInspect } from './inspect'
import { runSchema } from './schema'

export interface JsonRpcRequest {
  readonly jsonrpc?: string
  readonly id?: string | number | null
  readonly method: string
  readonly params?: Record<string, unknown>
}

export interface JsonRpcResponse {
  readonly jsonrpc: '2.0'
  readonly id: string | number | null
  readonly result?: unknown
  readonly error?: { readonly code: number; readonly message: string; readonly data?: unknown }
}

export interface McpServerOptions {
  readonly cwd?: string | undefined
  readonly config?: string | undefined
}

const MCP_TOOLS = [
  {
    name: 'themeply_inspect',
    description: 'Inspect compiled theme token counts, fingerprint, themes, and diagnostics.',
    inputSchema: {
      type: 'object',
      properties: {
        config: { type: 'string', description: 'Path to theme config file' },
        prefix: { type: 'string', description: 'Optional CSS variable prefix' },
        refLayer: { type: 'string', enum: ['referenced', 'all', 'inline'] },
      },
    },
  },
  {
    name: 'themeply_explain',
    description: 'Explain a token path: resolved value, CSS variable name, alias chain, and theme overrides.',
    inputSchema: {
      type: 'object',
      required: ['token'],
      properties: {
        token: { type: 'string', description: 'Token path (e.g. color.action.primary or space[1.5])' },
        config: { type: 'string' },
        prefix: { type: 'string' },
      },
    },
  },
  {
    name: 'themeply_graph',
    description: 'Return the deterministic token alias reference graph.',
    inputSchema: {
      type: 'object',
      properties: {
        config: { type: 'string' },
        prefix: { type: 'string' },
      },
    },
  },
  {
    name: 'themeply_check',
    description: 'Run token coverage, WCAG/APCA contrast, hardcoded literal, and optional tenant patch checks.',
    inputSchema: {
      type: 'object',
      properties: {
        config: { type: 'string' },
        tenant: { type: 'string', description: 'Optional tenant patch JSON file path' },
        policy: { type: 'string', enum: ['branding', 'extended', 'trusted'] },
        prefix: { type: 'string' },
      },
    },
  },
  {
    name: 'themeply_schema',
    description: 'Generate the draft 2020-12 JSON Schema for tenant patches.',
    inputSchema: {
      type: 'object',
      properties: {
        config: { type: 'string' },
        policy: { type: 'string', enum: ['branding', 'extended', 'trusted'] },
        prefix: { type: 'string' },
      },
    },
  },
  {
    name: 'themeply_diff',
    description: 'Compute a semantic diff between two theme configs.',
    inputSchema: {
      type: 'object',
      required: ['oldConfig', 'newConfig'],
      properties: {
        oldConfig: { type: 'string' },
        newConfig: { type: 'string' },
        prefix: { type: 'string' },
      },
    },
  },
] as const

function strOpt(args: Record<string, unknown>, key: string): string | undefined {
  const v = args[key]
  return typeof v === 'string' && v.trim() !== '' ? v : undefined
}

/**
 * Creates a pure JSON-RPC 2.0 MCP request handler backed by `@themeply/cli` query/check engines.
 */
export function createMcpHandler(defaults: McpServerOptions = {}) {
  const defaultCwd = defaults.cwd ?? process.cwd()
  const defaultConfig = defaults.config ?? DEFAULT_THEME_CONFIG_PATH

  return async function handleMcpRequest(req: JsonRpcRequest): Promise<JsonRpcResponse | null> {
    if (req.id === undefined && req.method.startsWith('notifications/')) {
      return null
    }
    const id = req.id ?? null

    if (req.method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'themeply-mcp', version: readCliVersion() },
        },
      }
    }

    if (req.method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} }
    }

    if (req.method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }
    }

    if (req.method === 'tools/call') {
      const toolName = typeof req.params?.name === 'string' ? req.params.name : ''
      const args = (req.params?.arguments ?? {}) as Record<string, unknown>
      const cwd = strOpt(args, 'cwd') ?? defaultCwd
      const config = strOpt(args, 'config') ?? defaultConfig
      const prefix = strOpt(args, 'prefix')

      try {
        let text: string
        switch (toolName) {
          case 'themeply_inspect': {
            const refLayer = strOpt(args, 'refLayer') as 'referenced' | 'all' | 'inline' | undefined
            const res = await runInspect({ cwd, config, format: 'json', refLayer, prefix })
            text = res.output.trim()
            break
          }
          case 'themeply_explain': {
            const token = strOpt(args, 'token')
            if (!token) throw new Error('Missing required argument "token"')
            const res = await runExplain({ cwd, config, token, format: 'json', prefix })
            text = res.output.trim()
            break
          }
          case 'themeply_graph': {
            const res = await runGraph({ cwd, config, format: 'json', prefix })
            text = res.output.trim()
            break
          }
          case 'themeply_check': {
            const tenant = strOpt(args, 'tenant')
            const policy = strOpt(args, 'policy') as TenantTrustLevel | undefined
            const res = await runCheck({ cwd, config, tenant, policy, prefix })
            text = JSON.stringify(res)
            break
          }
          case 'themeply_schema': {
            const policy = strOpt(args, 'policy') as TenantTrustLevel | undefined
            const res = await runSchema({ cwd, config, policy, prefix })
            text = JSON.stringify(res.schema)
            break
          }
          case 'themeply_diff': {
            const oldConfig = strOpt(args, 'oldConfig')
            const newConfig = strOpt(args, 'newConfig')
            if (!oldConfig || !newConfig) throw new Error('Missing required "oldConfig" and "newConfig"')
            const res = await runDiff({ cwd, oldConfig, newConfig, format: 'json', prefix })
            text = res.output.trim()
            break
          }
          default:
            return {
              jsonrpc: '2.0',
              id,
              error: { code: -32601, message: `Unknown MCP tool: ${toolName}` },
            }
        }
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text }] },
        }
      } catch (err) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
          },
        }
      }
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${req.method}` },
    }
  }
}

function writeFramedMessage(payload: JsonRpcResponse, useContentLength: boolean): void {
  const json = JSON.stringify(payload)
  if (useContentLength) {
    const bytes = Buffer.byteLength(json, 'utf8')
    process.stdout.write(`Content-Length: ${bytes}\r\n\r\n${json}`)
  } else {
    process.stdout.write(`${json}\n`)
  }
}

export async function runMcpStdio(opts: McpServerOptions = {}): Promise<void> {
  const handle = createMcpHandler(opts)
  let buffer = Buffer.alloc(0)
  let useContentLength = false

  const processMessage = async (raw: string): Promise<void> => {
    const trimmed = raw.trim()
    if (!trimmed) return
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest
      const res = await handle(req)
      if (res !== null) writeFramedMessage(res, useContentLength)
    } catch (err) {
      writeFramedMessage(
        {
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: err instanceof Error ? err.message : String(err) },
        },
        useContentLength,
      )
    }
  }

  await new Promise<void>((resolve) => {
    process.stdin.on('data', (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk])
      while (buffer.length > 0) {
        const asText = buffer.toString('utf8')
        if (/^Content-Length:/i.test(asText)) {
          useContentLength = true
          const headerEnd = buffer.indexOf('\r\n\r\n')
          if (headerEnd === -1) break
          const header = buffer.slice(0, headerEnd).toString('utf8')
          const match = /Content-Length:\s*(\d+)/i.exec(header)
          if (!match) {
            buffer = buffer.slice(headerEnd + 4)
            continue
          }
          const len = Number(match[1])
          const totalLen = headerEnd + 4 + len
          if (buffer.length < totalLen) break
          const body = buffer.slice(headerEnd + 4, totalLen).toString('utf8')
          buffer = buffer.slice(totalLen)
          void processMessage(body)
        } else {
          const nl = buffer.indexOf('\n')
          if (nl === -1) break
          const line = buffer.slice(0, nl).toString('utf8')
          buffer = buffer.slice(nl + 1)
          void processMessage(line)
        }
      }
    })
    process.stdin.on('end', () => resolve())
  })
}

export const mcpCommand = defineCommand({
  meta: {
    name: 'mcp',
    description: 'Start a stdio Model Context Protocol (MCP) server for AI agents',
  },
  args: {
    config: {
      type: 'string',
      description: 'Default path to the theme config file',
      default: DEFAULT_THEME_CONFIG_PATH,
    },
  },
  async run({ args }) {
    await runMcpStdio({ cwd: process.cwd(), config: args.config })
  },
})

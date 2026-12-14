#!/usr/bin/env node
/**
 * `themeply` CLI entrypoint. Lazily delegates subcommands through citty.
 */
import { defineCommand, runMain } from 'citty'
import { readCliVersion } from './cli-flags'

const main = defineCommand({
  meta: {
    name: 'themeply',
    version: readCliVersion(),
    description: 'Themeply design-token CLI',
  },
  subCommands: {
    init: () => import('./commands/init').then((m) => m.initCommand),
    build: () => import('./commands/build').then((m) => m.buildCommand),
    check: () => import('./commands/check').then((m) => m.checkCommand),
    schema: () => import('./commands/schema').then((m) => m.schemaCommand),
    inspect: () => import('./commands/inspect').then((m) => m.inspectCommand),
    explain: () => import('./commands/explain').then((m) => m.explainCommand),
    graph: () => import('./commands/graph').then((m) => m.graphCommand),
    diff: () => import('./commands/diff').then((m) => m.diffCommand),
    doctor: () => import('./commands/doctor').then((m) => m.doctorCommand),
    migrate: () => import('./commands/migrate').then((m) => m.migrateCommand),
    mcp: () => import('./commands/mcp').then((m) => m.mcpCommand),
  },
})

runMain(main)

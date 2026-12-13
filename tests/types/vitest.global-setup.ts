import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { packConsumerTarballs, writePackManifest } from '../../scripts/pack-consumer-tarballs.mjs'

let createdPackDir: string | undefined

export async function setup() {
  if (!process.env.THEMEON_CONSUMER_PACK_DIR) {
    const packDir = mkdtempSync(join(tmpdir(), 'themeon-types-packs-'))
    createdPackDir = packDir
    const packages = packConsumerTarballs(packDir)
    writePackManifest(packDir, packages)
    process.env.THEMEON_CONSUMER_PACK_DIR = packDir
  }
}

export async function teardown() {
  if (createdPackDir) {
    rmSync(createdPackDir, { recursive: true, force: true })
    createdPackDir = undefined
  }
}

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from 'vitest'
import { atelierGamutPair } from '@themeply/colors'
import { generateFlutter, resolveAtelier } from './index'

const EXPECT = {
  light: ['#FAF8F4', '#F3F0EB', '#FFFFFF', '#B74F27', '#007CDF'],
  dark: ['#141211', '#0F0E0C', '#1C1B18', '#FA946C', '#75BFFF'],
}

test('Atelier resolves the independent palette, density and contrast axes', async () => {
  const theme = await resolveAtelier(resolve(import.meta.dirname, '../../../tokens/theme.resolver.json'))
  expect(theme.row).toEqual({ comfortable: 44, compact: 28 })
  expect(theme.weight).toEqual({ standard: 400, high: 600 })
  expect(theme.focusWidth).toEqual({ standard: 2, high: 4 })
  expect(theme.organizationWidth).toBe(3)
  for (const mode of ['light', 'dark'] as const) {
    const colors = theme.colors[mode]
    const hex = (key: string) => atelierGamutPair(colors['ax.color.' + key]!).srgb
    expect(['canvas', 'sidebar', 'surface', 'accent', 'focus'].map(hex)).toEqual(EXPECT[mode])
    const organizations = Array.from({ length: 12 }, (_, i) => hex('organization.' + (i + 1)))
    expect(new Set(organizations).size).toBe(12)
  }
})

test('Atelier supports custom bundleDir, touch density, classPrefix and product protected invariants', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'themeply-flutter-custom-'))
  try {
    const srcTokens = resolve(import.meta.dirname, '../../../tokens')
    cpSync(join(srcTokens, 'aifina-atelier'), join(dir, 'custom-atelier'), { recursive: true })
    writeFileSync(
      join(dir, 'custom-atelier/touch.json'),
      JSON.stringify({ ax: { space: { row: { $type: 'dimension', $value: { value: 52, unit: 'px' } } } } }),
    )
    for (const [mode, stopHex] of [['light', '#B71C1C'], ['dark', '#FF8A80']] as const) {
      const p = join(dir, `custom-atelier/${mode}.json`)
      const doc = JSON.parse(readFileSync(p, 'utf8'))
      doc.ax.color.pos = {
        stop_list: { $value: { colorSpace: 'srgb', components: mode === 'light' ? [0.717647, 0.109804, 0.109804] : [1, 0.541176, 0.501961], hex: stopHex } },
      }
      writeFileSync(p, JSON.stringify(doc))
    }
    const resolver = JSON.parse(readFileSync(join(srcTokens, 'theme.resolver.json'), 'utf8'))
    resolver.sets.atelier.sources = [{ $ref: './custom-atelier/base.json' }]
    resolver.modifiers.mode.contexts.light = [{ $ref: './custom-atelier/light.json' }]
    resolver.modifiers.mode.contexts.dark = [{ $ref: './custom-atelier/dark.json' }]
    resolver.modifiers.density.contexts.comfortable = [{ $ref: './custom-atelier/comfortable.json' }]
    resolver.modifiers.density.contexts.compact = [{ $ref: './custom-atelier/compact.json' }]
    resolver.modifiers.density.contexts.touch = [{ $ref: './custom-atelier/touch.json' }]
    resolver.modifiers.contrast.contexts.high = [{ $ref: './custom-atelier/high.json' }]
    const resolverPath = join(dir, 'theme.resolver.json')
    writeFileSync(resolverPath, JSON.stringify(resolver))

    const customProtected = {
      light: { 'ax.color.pos.stop_list': '#B71C1C' },
      dark: { 'ax.color.pos.stop_list': '#FF8A80' },
    }
    const theme = await resolveAtelier(resolverPath, {
      densities: ['comfortable', 'compact', 'touch'],
      protectedInvariants: customProtected,
    })
    expect(theme.row).toEqual({ comfortable: 44, compact: 28, touch: 52 })
    const out = generateFlutter(theme, {
      classPrefix: 'Pos',
      tokensFileName: 'pos_tokens.g.dart',
      invariantsFileName: 'pos_protected_invariants.g.dart',
      densities: ['comfortable', 'compact', 'touch'],
      protectedInvariants: customProtected,
    })
    expect(Object.keys(out).sort()).toEqual(['pos_protected_invariants.g.dart', 'pos_tokens.g.dart'])
    const dart = out['pos_tokens.g.dart']!
    const inv = out['pos_protected_invariants.g.dart']!
    expect(dart).toContain('enum PosDensity { comfortable, compact, touch }')
    expect(dart).toContain('PosDensity.touch => 52.0')
    expect(dart).toContain("import 'pos_protected_invariants.g.dart';")
    expect(dart).toContain('final class PosTheme extends InheritedModel<PosThemeAspect>')
    expect(inv).toContain('abstract final class PosProtectedInvariants')
    expect(inv).toContain("'ax.color.pos.stop_list': PosGamutColor(\n      Color(0xFFB71C1C),")
    expect(inv).toContain("'ax.color.pos.stop_list': PosGamutColor(\n      Color(0xFFFF8A80),")

    await expect(resolveAtelier(resolverPath, {
      protectedInvariants: { light: { 'ax.color.accounting.red_storno': '#111111' } },
    })).rejects.toThrow(/Cannot weaken Axioma protected light invariant/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

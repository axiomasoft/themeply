import { describe, expect, it } from 'vitest'
import { checkHardcode } from './hardcode'
import type { SourceFile } from './types'

function src(content: string, file = 'app.css'): SourceFile {
  return { file, content }
}

describe('checkHardcode', () => {
  it('hex-литерал — warning с file:line', () => {
    const findings = checkHardcode([src('.a{}\n.y{color:#ff0000}', 'src/app.css')])

    expect(findings).toContainEqual(
      expect.objectContaining({
        level: 'warning',
        rule: 'hardcode',
        message: 'hardcoded hex #ff0000',
        file: 'src/app.css',
        line: 2,
      }),
    )
  })

  it('1px и 0px не флагаются (дефолтный allowlist), 24px — флагуется', () => {
    const findings = checkHardcode([src('.a{border:1px solid;margin:0px;padding:24px}')])

    expect(findings.some((f) => f.message.includes('1px'))).toBe(false)
    expect(findings.some((f) => f.message.includes('0px'))).toBe(false)
    expect(findings).toContainEqual(expect.objectContaining({ message: 'hardcoded px value 24px' }))
  })

  it('allowPx расширяет разрешённый набор', () => {
    const findings = checkHardcode([src('.a{gap:2px}')], { allowPx: [0, 1, 2] })

    expect(findings).toHaveLength(0)
  })

  // Исключение сгенерированных/конфиг-файлов из скана переехало в `commands/check.ts`
  // `scanIgnorePatterns`+баннер-фильтр (P8.13, Major #23) — `checkHardcode` теперь считает
  // литералы в ЛЮБОМ переданном ему источнике, что и проверено ниже.
  it('checkHardcode больше не фильтрует по имени файла — исключения выше по стеку (P8.13)', () => {
    const findings = checkHardcode([src('.x{color:#ff0000}', 'dist/tokens.css')])
    expect(findings).toContainEqual(expect.objectContaining({ message: 'hardcoded hex #ff0000' }))
  })

  it('rgb/hsl/oklch литералы — warning', () => {
    const findings = checkHardcode([src('.z{color:rgb(0 0 0);background:oklch(0.5 0.1 200)}')])

    expect(findings.filter((f) => f.rule === 'hardcode')).toHaveLength(2)
  })

  it('ignores CSS comments, @media width queries, and url(#clip) fragments', () => {
    const findings = checkHardcode([
      src([
        '/* .commented { color: #ff0000; padding: 24px; } */',
        '@media (min-width: 768px) { .a { clip-path: url(#clip); margin: 0px; } }',
      ].join('\n')),
    ])

    expect(findings).toHaveLength(0)
  })

  it('detects 4/8-digit hex, fractional px, hwb/lab/color-mix', () => {
    const findings = checkHardcode([
      src('.x{color:#cafe;outline-color:#11223344;border-width:0.5px;background:hwb(120 10% 20%);fill:lab(50% 40 20);stroke:color-mix(in oklch, red, blue)}'),
    ])

    expect(findings.some((f) => f.message === 'hardcoded hex #cafe')).toBe(true)
    expect(findings.some((f) => f.message === 'hardcoded hex #11223344')).toBe(true)
    expect(findings.some((f) => f.message === 'hardcoded px value 0.5px')).toBe(true)
    expect(findings.filter((f) => f.message.startsWith('hardcoded color literal')).length).toBe(3)
  })

  it('suppresses next declaration only with reasoned /* themeply-ignore: <reason> */', () => {
    const findings = checkHardcode([
      src([
        '.a {',
        '  /* themeply-ignore: legacy hairline separator */',
        '  color: #123456;',
        '  border-color: #abcdef; /* themeply-ignore: inline exception */',
        '}',
        '.b {',
        '  /* themeply-ignore */',
        '  color: #654321;',
        '}',
      ].join('\n')),
    ])

    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({ message: 'hardcoded hex #654321', line: 8 })
  })

  it('extracts .vue <style> hardcode with accurate line numbers', () => {
    const vue = [
      '<template><div class="a" /></template>',
      '<style>',
      '.a { padding: 12px; }',
      '</style>',
    ].join('\n')
    const findings = checkHardcode([src(vue, 'src/Panel.vue')])

    expect(findings).toContainEqual(
      expect.objectContaining({
        level: 'warning',
        rule: 'hardcode',
        message: 'hardcoded px value 12px',
        file: 'src/Panel.vue',
        line: 3,
      }),
    )
  })
})

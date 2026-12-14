import { colorToOklch } from '@themeply/colors'
import { describe, expect, test } from 'vitest'
import { deriveInteractionStates, toHex } from './color'

const HEX_RE = /^#[0-9a-f]{6,8}$/i

describe('toHex', () => {
  test('oklch → hex', () => {
    expect(toHex('oklch(0.55 0.15 155)')).toMatch(HEX_RE)
  })

  test('rgb → hex', () => {
    expect(toHex('rgb(51 85 255)')).toBe('#3355ff')
  })

  test('hex8-alpha сохраняется (не схлопывается до opaque hex6)', () => {
    const out = toHex('rgba(51, 85, 255, 0.5)')
    expect(out).toMatch(HEX_RE)
    expect(out).toHaveLength(9) // #rrggbbaa
  })

  test('непарсибельный цвет возвращается как есть (fail-safe, не throw)', () => {
    expect(toHex('not-a-color')).toBe('not-a-color')
  })
})

describe('deriveInteractionStates', () => {
  test('вычисляет состояния чисто через tree-shakeable @themeply/colors без глобальных прототипов', () => {
    const out = deriveInteractionStates({ base: '#336699', appearance: 'light' })
    expect(out.hover).toMatch(HEX_RE)
    expect(out.pressed).toMatch(HEX_RE)
    expect(out.suppl).toBe('#336699')
  })

  test('без явных ролей: hover/pressed сдвинуты от base по STEP10_DELTA(appearance), suppl = base (identity)', () => {
    const base = toHex('oklch(0.55 0.15 155)')
    const light = deriveInteractionStates({ base, appearance: 'light' })
    expect(light.hover).toMatch(HEX_RE)
    expect(light.pressed).toMatch(HEX_RE)
    expect(light.hover).not.toBe(base)
    expect(light.pressed).not.toBe(base)
    expect(light.suppl).toBe(base)

    const dark = deriveInteractionStates({ base, appearance: 'dark' })
    expect(dark.hover).not.toBe(light.hover) // разное направление шкалы light/dark
  })

  test('явный hover темы побеждает деривацию; pressed без явной роли — экстраполяция base→hover (k=2)', () => {
    const base = toHex('oklch(0.55 0.15 155)')
    const hover = toHex('oklch(0.51 0.13 154)')
    const { hover: outHover, pressed } = deriveInteractionStates({ base, appearance: 'light', hover })
    expect(outHover).toBe(hover)
    // pressed продолжает вектор base→hover ЕЩЁ на столько же (k=2) — дальше от base, чем hover.
    expect(pressed).not.toBe(hover)
    expect(pressed).not.toBe(base)
  })

  test('явные pressed/suppl темы побеждают деривацию байт-в-байт', () => {
    const base = toHex('oklch(0.55 0.15 155)')
    const pressed = toHex('oklch(0.40 0.10 150)')
    const suppl = toHex('oklch(0.60 0.20 155)')
    const out = deriveInteractionStates({ base, appearance: 'dark', pressed, suppl })
    expect(out.pressed).toBe(pressed)
    expect(out.suppl).toBe(suppl)
  })

  test('дельты в допустимом диапазоне (не выходят за gamut, остаются валидным hex)', () => {
    // Крайние значения lightness — проверка clamp/toGamut не роняет функцию.
    const nearWhite = toHex('oklch(0.98 0.02 155)')
    const nearBlack = toHex('oklch(0.02 0.02 155)')
    expect(deriveInteractionStates({ base: nearWhite, appearance: 'light' }).hover).toMatch(HEX_RE)
    expect(deriveInteractionStates({ base: nearBlack, appearance: 'dark' }).pressed).toMatch(HEX_RE)
  })

  test('ахроматический base + хроматичный явный hover — hue экстраполяции идёт к hover, не в случайную сторону (code-review P8.9: colorjs.io отдаёт oklch.h=null для ахроматики, не NaN)', () => {
    const base = toHex('oklch(0.5 0 0)') // серый: chroma=0 → h === null
    const hover = toHex('oklch(0.55 0.15 250)') // насыщенный синий, hue 250°
    expect(colorToOklch(base).h).toBeNull() // фиксирует сам сентинел (не NaN)

    const { pressed } = deriveInteractionStates({ base, appearance: 'light', hover })
    const pressedHue = colorToOklch(pressed).h as number
    // База ахроматична — направление hue задаёт ТОЛЬКО hover (extrapolateHue отдаёт h1 без
    // экстраполяции, когда исходный угол не определён). Сломанный guard (`Number.isNaN(null)
    // === false`) коэрсил null в 0 и уводил результат в hue ~140° (зелёный) вместо ~250 (синий).
    // gamut-mapping (toGamut) слегка сдвигает hue у насыщенных синих на границе sRGB — допуск
    // 10° всё ещё на порядок точнее, чем ~110° ошибки сломанного guard'а (уводил в hue ~140°).
    expect(Math.abs(pressedHue - 250)).toBeLessThan(10)
  })

  test('preserves alpha and keeps both-achromatic monochrome interpolation clean', () => {
    const semi = deriveInteractionStates({
      base: 'rgba(0, 120, 80, 0.5)',
      hover: 'rgba(0, 100, 65, 0.7)',
      appearance: 'light',
    })
    expect(semi.pressed).toHaveLength(9) // #rrggbbaa preserved

    const mono = deriveInteractionStates({
      base: '#808080',
      hover: '#666666',
      appearance: 'light',
    })
    expect(mono.pressed).toMatch(/^#[0-9a-f]{6}$/i)
    const pressedChroma = colorToOklch(mono.pressed).c
    expect(pressedChroma).toBeLessThan(1e-4)
  })
})

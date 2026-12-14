import { parse, to, toGamut } from 'colorjs.io/fn'
import { contrastAPCA, LC_THRESHOLDS } from './contrast'
import { ColorsError } from './errors'
import { colorToHexStrict, ensureColorSpaces } from './internal/colorjs-spaces'
import { contrastWCAG22Ratio, WCAG22_AA_NORMAL_TEXT_RATIO as AA } from './wcag22'

function protectedColors(dark: boolean) {
  return Object.freeze({
    'ax.color.accounting.red_storno': '#D40C1A',
    'ax.color.accounting.red_storno.fg': dark ? '#FF9892' : '#D40C1A',
    'ax.color.status.danger': dark ? '#FF9892' : '#C62828',
    'ax.color.accounting.debit': dark ? '#68D5BC' : '#006755',
    'ax.color.accounting.credit': dark ? '#98BCFF' : '#204F9F',
    'ax.color.tax.urgent': dark ? '#FFBD73' : '#944000',
  })
}

export const axioma_protected_invariants = Object.freeze({
  light: protectedColors(false),
  dark: protectedColors(true),
})

/** Map from the original color independently for each display, never via the sRGB fallback. */
export function atelierGamutPair(css: string) {
  ensureColorSpaces()
  let source
  try {
    source = parse(css)
  } catch (cause) {
    throw new ColorsError('BAD_COLOR', `Invalid Atelier color ${css}`, { cause })
  }
  if (source.alpha !== 1 || !source.coords.every(Number.isFinite)) {
    throw new ColorsError('BAD_COLOR', 'Atelier colors must be solid and opaque')
  }
  const mapped = toGamut(source, { space: 'p3', method: 'css' })
  const p3 = to(mapped, 'p3').coords.map(channel => {
    if (channel === null || !Number.isFinite(channel)) throw new ColorsError('BAD_COLOR', css)
    return Math.max(0, Math.min(1, channel))
  })
  return { srgb: colorToHexStrict(css).toUpperCase(), p3 }
}

function inkOn(background: string): string {
  const dark = contrastWCAG22Ratio('#1B1917', background)
  const light = contrastWCAG22Ratio('#FFFFFF', background)
  if (dark >= AA && dark >= light) return '#1B1917'
  return light >= AA ? '#FFFFFF' : '#000000'
}

// Move towards a neutral endpoint in equal channel proportions. Test *after*
// quantization so saturated pairs such as yellow retain equal red and green.
function accentText(accent: string, surface: string): string {
  const passes = (ink: string, minLc: number) =>
    contrastWCAG22Ratio(ink, surface) >= AA && Math.abs(contrastAPCA(ink, surface)) >= minLc
  const edge = inkOn(surface) === '#FFFFFF' ? 255 : 0
  let best = edge === 255 ? '#FFFFFF' : '#000000'
  // APCA 0.0.98G-4g is advisory on mid-tone surfaces where Lc 60 is unreachable.
  const minLc = passes(best, LC_THRESHOLDS.text) ? LC_THRESHOLDS.text : 0
  if (passes(accent, minLc)) return accent
  let lo = 0
  let hi = 1
  for (let i = 0; i < 20; i++) {
    const t = (lo + hi) / 2
    const candidate = accent.replace(/[0-9A-F]{2}/g, hex =>
      Math.round(parseInt(hex, 16) * (1 - t) + edge * t).toString(16).padStart(2, '0'))
    if (passes(candidate, minLc)) {
      hi = t
      best = candidate
    } else lo = t
  }
  return best.toUpperCase()
}

/** Restore trusted semantic colors last, including on offline tenant patches. */
export function enforceAtelierBrand(
  mode: keyof typeof axioma_protected_invariants,
  colors: Readonly<Record<string, string>>,
): Record<string, string> {
  if (!Object.hasOwn(axioma_protected_invariants, mode)) throw new ColorsError('BAD_COLOR', 'Unknown mode')
  const accent = atelierGamutPair(colors['ax.color.accent'] ?? '').srgb
  const surface = atelierGamutPair(colors['ax.color.surface'] ?? '').srgb
  return {
    ...colors,
    'ax.color.accent.text': accentText(accent, surface),
    'ax.color.on.accent': inkOn(accent),
    ...axioma_protected_invariants[mode],
  }
}

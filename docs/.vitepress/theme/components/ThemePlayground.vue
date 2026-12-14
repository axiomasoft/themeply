<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  defineTheme,
  defineTokens,
  resolveTheme,
  serializeThemeCss,
  toDTCG,
} from '@themeply/core'
import {
  STEP_ROLES,
  checkThemeContrast,
  contrastWCAG22Ratio,
  generateScalePair,
  scaleToTokens,
} from '@themeply/colors'
import { tailwindBridge } from '@themeply/tailwind'
import { toNaive } from '@themeply/naive'

interface Preset {
  id: string
  label: string
  brand: string
  neutral: string
}

const PRESETS: Preset[] = [
  { id: 'forest', label: 'Forest', brand: '#16a34a', neutral: '#71717a' },
  { id: 'ocean', label: 'Ocean', brand: '#0284c7', neutral: '#64748b' },
  { id: 'indigo', label: 'Indigo', brand: '#4f46e5', neutral: '#6b7280' },
  { id: 'amber', label: 'Amber', brand: '#d97706', neutral: '#78716c' },
  { id: 'rose', label: 'Rose', brand: '#e11d48', neutral: '#737373' },
]

const RADIUS_PRESETS = {
  sharp: { label: 'Sharp (2px)', sm: '0.125rem', md: '0.25rem', lg: '0.375rem' },
  rounded: { label: 'Rounded (8px)', sm: '0.375rem', md: '0.5rem', lg: '0.75rem' },
  pill: { label: 'Soft (14px)', sm: '0.5rem', md: '0.875rem', lg: '1.25rem' },
} as const

type RadiusKey = keyof typeof RADIUS_PRESETS
type OutputTab = 'config' | 'css' | 'tailwind' | 'naive' | 'dtcg'

const activePreset = ref<string>('forest')
const brandHex = ref('#16a34a')
const neutralHex = ref('#71717a')
const radiusKey = ref<RadiusKey>('rounded')
const gamut = ref<'srgb' | 'p3'>('srgb')
const mode = ref<'light' | 'dark'>('light')
const activeTab = ref<OutputTab>('config')
const copiedNotice = ref('')
const sampleName = ref('Design Token Pipeline')

function selectPreset(preset: Preset) {
  activePreset.value = preset.id
  brandHex.value = preset.brand
  neutralHex.value = preset.neutral
}

function onManualBrandInput(val: string) {
  activePreset.value = 'custom'
  brandHex.value = val
}

const compiled = computed(() => {
  try {
    const brandPair = generateScalePair(brandHex.value, { gamut: gamut.value, seedPolicy: 'clamp' })
    const neutralPair = generateScalePair(neutralHex.value, { gamut: gamut.value, seedPolicy: 'clamp' })
    const radius = RADIUS_PRESETS[radiusKey.value]

    const lightBrand = scaleToTokens(brandPair.light)
    const darkBrand = scaleToTokens(brandPair.dark)
    const lightNeutral = scaleToTokens(neutralPair.light)
    const darkNeutral = scaleToTokens(neutralPair.dark)

    const lightOnPrimary =
      contrastWCAG22Ratio('#ffffff', brandPair.light[8]!.css) >=
      contrastWCAG22Ratio(neutralPair.light[11]!.css, brandPair.light[8]!.css)
        ? '#ffffff'
        : neutralPair.light[11]!.css

    const darkOnPrimary =
      contrastWCAG22Ratio('#ffffff', brandPair.dark[8]!.css) >=
      contrastWCAG22Ratio('#09090b', brandPair.dark[8]!.css)
        ? '#ffffff'
        : '#09090b'

    const palette = defineTokens('color', {
      brandLight: lightBrand,
      brandDark: darkBrand,
      neutralLight: lightNeutral,
      neutralDark: darkNeutral,
      ink: {
        onPrimaryLight: lightOnPrimary,
        onPrimaryDark: darkOnPrimary,
      },
    })

    const theme = defineTheme({
      base: {
        color: {
          bg: {
            page: palette.neutralLight['1'],
            subtle: palette.neutralLight['3'],
            elevated: '#ffffff',
          },
          text: palette.neutralLight['12'],
          textMuted: palette.neutralLight['11'],
          border: palette.neutralLight['6'],
          action: {
            primary: palette.brandLight['9'],
            primaryHover: palette.brandLight['10'],
          },
          onPrimary: palette.ink.onPrimaryLight,
          link: palette.brandLight['11'],
          linkHover: palette.brandLight['12'],
          focusRing: palette.brandLight['8'],
        },
        radius: {
          sm: radius.sm,
          md: radius.md,
          lg: radius.lg,
        },
        space: {
          2: '0.5rem',
          4: '1rem',
          6: '1.5rem',
        },
        font: {
          sans: 'Inter, system-ui, sans-serif',
        },
        text: {
          sm: { size: '0.875rem', lineHeight: 1.4 },
          base: { size: '1rem', lineHeight: 1.5 },
          lg: { size: '1.125rem', lineHeight: 1.4 },
        },
      },
      themes: {
        dark: {
          color: {
            bg: {
              page: palette.neutralDark['1'],
              subtle: palette.neutralDark['3'],
              elevated: palette.neutralDark['2'],
            },
            text: palette.neutralDark['12'],
            textMuted: palette.neutralDark['11'],
            border: palette.neutralDark['6'],
            action: {
              primary: palette.brandDark['9'],
              primaryHover: palette.brandDark['10'],
            },
            onPrimary: palette.ink.onPrimaryDark,
            link: palette.brandDark['11'],
            linkHover: palette.brandDark['12'],
            focusRing: palette.brandDark['8'],
          },
        },
      },
      schemes: {
        dark: 'dark',
      },
    })

    const resolved = resolveTheme(theme, { refLayer: 'referenced' })
    const css = serializeThemeCss(resolved)
    const tailwind = tailwindBridge(resolved, { darkVariant: true })
    const naive = toNaive(resolved, {
      theme: mode.value === 'dark' ? 'dark' : undefined,
      appearance: mode.value,
    })
    const dtcg = toDTCG(theme)

    const baseLookup = Object.fromEntries(resolved.tokens.map((t) => [t.varName, t.value]))
    const darkLookup = Object.fromEntries((resolved.themes.dark ?? []).map((t) => [t.varName, t.value]))
    const activeVars = mode.value === 'dark' ? { ...baseLookup, ...darkLookup } : baseLookup

    const contrast = checkThemeContrast(activeVars)

    const configSource = `import { defineTokens, defineTheme } from '@themeply/core'
import { generateScalePair, scaleToTokens } from '@themeply/colors'

const brand = generateScalePair('${brandHex.value}', { gamut: '${gamut.value}', seedPolicy: 'clamp' })
const neutral = generateScalePair('${neutralHex.value}', { gamut: '${gamut.value}', seedPolicy: 'clamp' })

const palette = defineTokens('color', {
  brandLight: scaleToTokens(brand.light),
  brandDark: scaleToTokens(brand.dark),
  neutralLight: scaleToTokens(neutral.light),
  neutralDark: scaleToTokens(neutral.dark),
})

export const theme = defineTheme({
  base: {
    color: {
      bg: { page: palette.neutralLight['1'], subtle: palette.neutralLight['3'], elevated: '#ffffff' },
      text: palette.neutralLight['12'],
      textMuted: palette.neutralLight['11'],
      border: palette.neutralLight['6'],
      action: { primary: palette.brandLight['9'], primaryHover: palette.brandLight['10'] },
      onPrimary: '${lightOnPrimary}',
      link: palette.brandLight['11'],
      linkHover: palette.brandLight['12'],
      focusRing: palette.brandLight['8'],
    },
    radius: { sm: '${radius.sm}', md: '${radius.md}', lg: '${radius.lg}' },
    space: { 2: '0.5rem', 4: '1rem', 6: '1.5rem' },
  },
  themes: {
    dark: {
      color: {
        bg: { page: palette.neutralDark['1'], subtle: palette.neutralDark['3'], elevated: palette.neutralDark['2'] },
        text: palette.neutralDark['12'],
        textMuted: palette.neutralDark['11'],
        border: palette.neutralDark['6'],
        action: { primary: palette.brandDark['9'], primaryHover: palette.brandDark['10'] },
        onPrimary: '${darkOnPrimary}',
        link: palette.brandDark['11'],
        linkHover: palette.brandDark['12'],
        focusRing: palette.brandDark['8'],
      },
    },
  },
  schemes: { dark: 'dark' },
})`

    return {
      error: null as string | null,
      activeScale: mode.value === 'dark' ? brandPair.dark : brandPair.light,
      activeVars,
      contrast,
      outputs: {
        config: configSource,
        css,
        tailwind,
        naive: JSON.stringify(naive, null, 2),
        dtcg: JSON.stringify(dtcg.files, null, 2),
      },
    }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : String(err),
      activeScale: [],
      activeVars: {} as Record<string, string>,
      contrast: null,
      outputs: { config: '', css: '', tailwind: '', naive: '', dtcg: '' },
    }
  }
})

const currentCode = computed(() => compiled.value.outputs[activeTab.value] || '')

const contrastHighlights = computed(() => {
  const c = compiled.value.contrast
  if (!c) return []
  return c.wcagReports.slice(0, 6).map((w, idx) => {
    const apca = c.reports[idx]
    const ratio = w.result.status === 'indeterminate' ? 'n/a' : `${w.result.ratio.toFixed(2)}:1`
    const lc = apca && Number.isFinite(apca.lc) ? `Lc ${Math.abs(apca.lc).toFixed(0)}` : 'Lc n/a'
    return {
      label: w.pair.label ?? `${w.pair.fg} / ${w.pair.bg}`,
      pass: w.result.status === 'pass',
      ratio,
      lc,
    }
  })
})

async function copyText(text: string, label: string) {
  if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(text)
    copiedNotice.value = label
    setTimeout(() => {
      if (copiedNotice.value === label) copiedNotice.value = ''
    }, 1800)
  } catch {
    // Ignore clipboard errors in restricted contexts
  }
}
</script>

<template>
  <div class="tp-pg">
    <div class="tp-pg-toolbar">
      <div class="tp-pg-group">
        <span class="tp-pg-label">Preset</span>
        <button
          v-for="preset in PRESETS"
          :key="preset.id"
          type="button"
          class="tp-pg-btn"
          :class="{ 'is-active': activePreset === preset.id }"
          @click="selectPreset(preset)"
        >
          <span class="tp-pg-dot" :style="{ background: preset.brand }" />
          {{ preset.label }}
        </button>
      </div>

      <div class="tp-pg-group">
        <span class="tp-pg-label">Seed</span>
        <label class="tp-pg-color-wrap">
          <input
            type="color"
            class="tp-pg-color-input"
            :value="/^#[0-9a-f]{6}$/i.test(brandHex) ? brandHex : '#16a34a'"
            @input="onManualBrandInput(($event.target as HTMLInputElement).value)"
          />
          <input
            type="text"
            class="tp-pg-hex-input"
            :value="brandHex"
            aria-label="Brand seed color"
            @input="onManualBrandInput(($event.target as HTMLInputElement).value)"
          />
        </label>

        <select v-model="radiusKey" class="tp-pg-select" aria-label="Border radius preset">
          <option v-for="(opt, key) in RADIUS_PRESETS" :key="key" :value="key">
            {{ opt.label }}
          </option>
        </select>

        <select v-model="gamut" class="tp-pg-select" aria-label="Color gamut">
          <option value="srgb">sRGB</option>
          <option value="p3">Display P3</option>
        </select>

        <button
          type="button"
          class="tp-pg-btn"
          :class="{ 'is-active': mode === 'light' }"
          @click="mode = 'light'"
        >
          Light
        </button>
        <button
          type="button"
          class="tp-pg-btn"
          :class="{ 'is-active': mode === 'dark' }"
          @click="mode = 'dark'"
        >
          Dark
        </button>
      </div>
    </div>

    <div v-if="compiled.error" class="tp-pg-error">
      {{ compiled.error }}
    </div>

    <template v-else>
      <div class="tp-pg-body">
        <!-- Left column: OKLCH Scale + Contrast Gate -->
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <div class="tp-pg-panel">
            <div class="tp-pg-panel-title">
              <span>12-Step OKLCH Scale ({{ mode }})</span>
              <span>{{ copiedNotice ? `Copied ${copiedNotice}` : 'Click swatch to copy CSS' }}</span>
            </div>
            <div class="tp-pg-scale">
              <button
                v-for="step in compiled.activeScale"
                :key="step.index"
                type="button"
                class="tp-pg-swatch"
                :title="`Step ${step.index}: ${STEP_ROLES[step.index - 1]} — ${step.css} (${step.hex})`"
                @click="copyText(step.css, `step ${step.index}`)"
              >
                <span class="tp-pg-swatch-chip" :style="{ background: step.css }" />
                <span class="tp-pg-swatch-num">{{ step.index }}</span>
              </button>
            </div>
          </div>

          <div v-if="compiled.contrast" class="tp-pg-panel">
            <div class="tp-pg-panel-title">
              <span>Contrast Gate (WCAG 2.2 AA + APCA)</span>
              <span
                class="tp-contrast-pill"
                :class="compiled.contrast.pass ? 'is-pass' : 'is-fail'"
              >
                {{ compiled.contrast.pass ? 'PASS' : 'FAIL' }} · {{ compiled.contrast.checked }} pairs
              </span>
            </div>
            <div class="tp-contrast-list">
              <div v-for="row in contrastHighlights" :key="row.label" class="tp-contrast-row">
                <code>{{ row.label }}</code>
                <span style="display: inline-flex; gap: 6px; align-items: center;">
                  <span style="opacity: 0.78;">{{ row.lc }}</span>
                  <span class="tp-contrast-pill" :class="row.pass ? 'is-pass' : 'is-fail'">
                    {{ row.ratio }}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Right column: Live UI Preview driven purely by generated CSS vars -->
        <div class="tp-pg-panel">
          <div class="tp-pg-panel-title">
            <span>Live UI Preview (CSS Custom Properties)</span>
            <span><code>[data-theme="{{ mode }}"]</code></span>
          </div>

          <div class="tp-preview-surface" :style="compiled.activeVars">
            <div class="tp-preview-card">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <strong style="font-size: 16px;">Workspace Theme</strong>
                <span
                  style="
                    font-size: 11px;
                    font-weight: 600;
                    padding: 2px 8px;
                    border-radius: 999px;
                    background: var(--color-bg-subtle);
                    color: var(--color-link);
                    border: 1px solid var(--color-border);
                  "
                >
                  {{ gamut.toUpperCase() }}
                </span>
              </div>
              <p style="margin: 6px 0 0; font-size: 13px; color: var(--color-text-muted);">
                Every surface, border, ink, and focus ring below reads live variables compiled by
                <code>@themeply/core</code>.
              </p>

              <div class="tp-preview-subtle">
                <span style="font-size: 12.5px;">Active seed: <code>{{ brandHex }}</code></span>
                <a
                  href="#output-inspector"
                  style="font-size: 12.5px; font-weight: 600; color: var(--color-link); text-decoration: none;"
                >
                  Inspect output →
                </a>
              </div>

              <label style="display: block; font-size: 12px; font-weight: 600;">
                Token namespace preview
                <input v-model="sampleName" type="text" class="tp-preview-input" />
              </label>

              <div class="tp-preview-actions">
                <button type="button" class="tp-preview-btn-primary">Primary Action</button>
                <button type="button" class="tp-preview-btn-secondary">Secondary</button>
                <button type="button" class="tp-preview-btn-ghost">Ghost Link</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Output tabs -->
      <div id="output-inspector" class="tp-pg-code-wrap">
        <div class="tp-pg-tabs">
          <div class="tp-pg-group">
            <button
              type="button"
              class="tp-pg-btn"
              :class="{ 'is-active': activeTab === 'config' }"
              @click="activeTab = 'config'"
            >
              theme.config.ts
            </button>
            <button
              type="button"
              class="tp-pg-btn"
              :class="{ 'is-active': activeTab === 'css' }"
              @click="activeTab = 'css'"
            >
              tokens.css
            </button>
            <button
              type="button"
              class="tp-pg-btn"
              :class="{ 'is-active': activeTab === 'tailwind' }"
              @click="activeTab = 'tailwind'"
            >
              tailwind.css
            </button>
            <button
              type="button"
              class="tp-pg-btn"
              :class="{ 'is-active': activeTab === 'naive' }"
              @click="activeTab = 'naive'"
            >
              naive-overrides.json
            </button>
            <button
              type="button"
              class="tp-pg-btn"
              :class="{ 'is-active': activeTab === 'dtcg' }"
              @click="activeTab = 'dtcg'"
            >
              tokens.dtcg.json
            </button>
          </div>

          <button
            type="button"
            class="tp-pg-btn"
            @click="copyText(currentCode, activeTab)"
          >
            {{ copiedNotice === activeTab ? 'Copied!' : 'Copy output' }}
          </button>
        </div>

        <pre class="tp-pg-code"><code>{{ currentCode }}</code></pre>
      </div>
    </template>
  </div>
</template>

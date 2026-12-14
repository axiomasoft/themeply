import { expect, test } from 'vitest'

/**
 * API-freeze (P1.8): snapshot публичной поверхности пакета. Любое случайное
 * добавление/удаление рантайм-экспорта делает diff видимым — дисциплина OSS-пакета до 1.0.
 * Типовые экспорты покрыты typecheck'ом (index.ts реэкспортирует их через `export type`).
 */
test('публичная поверхность заморожена (рантайм-экспорты)', async () => {
  const mod = await import('./index')
  expect(Object.keys(mod).sort()).toMatchInlineSnapshot(`
    [
      "ALLOWED_TENANT_TYPES",
      "DEFAULT_TENANT_TRUST",
      "DIAGNOSTIC_CODES",
      "DIAGNOSTIC_SCHEMA_VERSION",
      "NAMESPACE_TABLE",
      "TENANT_PATCH_POLICIES",
      "THEMEPLY_ERROR_CODES",
      "ThemeplyError",
      "aggregateDiagnostics",
      "applyTenantThemePatch",
      "applyTheme",
      "applyThemePatch",
      "clearTheme",
      "composeTenantTheme",
      "createStyleApplier",
      "cssVar",
      "defineTheme",
      "defineTokens",
      "diagnosticFromDtcg",
      "diagnosticFromGraphIssue",
      "diagnosticFromThemeplyError",
      "diagnosticFromUnknown",
      "diagnosticsFromGraphIssues",
      "formatColor",
      "formatDiagnostics",
      "formatVarName",
      "fromDTCG",
      "isToken",
      "kebabSegment",
      "legacyV0Alias",
      "parseColor",
      "resolveTenantPatchPolicy",
      "resolveTheme",
      "serializeThemeCss",
      "serializeThemePatch",
      "tenantThemeSchema",
      "themeNames",
      "themeVars",
      "toDTCG",
    ]
  `)
})

test('stub-экспорт P0.3 снесён', async () => {
  const mod = (await import('./index')) as Record<string, unknown>
  expect('THEMEPLY_CORE_STUB' in mod).toBe(false)
})

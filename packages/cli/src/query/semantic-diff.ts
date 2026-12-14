import { aggregateDiagnostics, canonicalId } from '@themeply/core/compiler'
import type { IrDocument, IrToken, ResolvedToken } from '@themeply/core/compiler'
import type { QueryContext } from './context'
import { requireCompile } from './context'
import { pathLabel } from './token-lookup'
import type {
  ChangeConfidence,
  DiffPayload,
  DiffSummary,
  MigrationHint,
  SemanticChange,
} from './semantic-types'
import { CLI_SEMANTIC_SCHEMA_VERSION } from './semantic-types'

interface IndexedToken {
  readonly scope: 'base' | 'theme'
  readonly theme?: string
  readonly token: IrToken
}

type ResolvedComponent = 'value' | 'lineHeight'

function compareCodeUnit(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function canonicalSortValue(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(canonicalSortValue)
  const record = value as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(record).sort(compareCodeUnit)) {
    const v = record[key]
    if (v !== undefined) out[key] = canonicalSortValue(v)
  }
  return out
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalSortValue(value))
}

function tokenSignature(token: IrToken): string {
  return canonicalJson({
    type: token.type,
    value: token.value,
    metadata: token.metadata,
  })
}

function canonicalKey(
  scope: 'base' | 'theme',
  theme: string | undefined,
  path: readonly string[],
  component: ResolvedComponent = 'value',
): string {
  return `${scope}\0${theme ?? ''}\0${JSON.stringify(path)}\0${component}`
}

function indexAuthored(document: IrDocument): Map<string, IndexedToken> {
  const map = new Map<string, IndexedToken>()
  for (const token of document.tokens) {
    map.set(canonicalKey('base', undefined, token.path, 'value'), { scope: 'base', token })
  }
  for (const [theme, list] of Object.entries(document.themes)) {
    for (const token of list) {
      map.set(canonicalKey('theme', theme, token.path, 'value'), { scope: 'theme', theme, token })
    }
  }
  return map
}

function componentOfResolved(token: ResolvedToken): ResolvedComponent {
  return token.varName.endsWith('--line-height') ? 'lineHeight' : 'value'
}

interface IndexedResolvedToken {
  readonly scope: 'base' | 'theme'
  readonly theme?: string
  readonly component: ResolvedComponent
  readonly token: ResolvedToken
}

function indexResolved(
  resolved: { tokens: readonly ResolvedToken[]; themes: Readonly<Record<string, readonly ResolvedToken[]>> },
): Map<string, IndexedResolvedToken> {
  const map = new Map<string, IndexedResolvedToken>()
  for (const token of resolved.tokens) {
    const component = componentOfResolved(token)
    map.set(canonicalKey('base', undefined, token.path, component), {
      scope: 'base',
      component,
      token,
    })
  }
  for (const [theme, list] of Object.entries(resolved.themes)) {
    for (const token of list) {
      const component = componentOfResolved(token)
      map.set(canonicalKey('theme', theme, token.path, component), {
        scope: 'theme',
        theme,
        component,
        token,
      })
    }
  }
  return map
}

function pushChange(
  into: SemanticChange[],
  input: Omit<SemanticChange, 'id' | 'provenance'> & { provenance?: SemanticChange['provenance'] },
  provenance: SemanticChange['provenance'],
  componentSuffix = 'value',
): void {
  const baseParts = [
    input.class,
    input.theme ?? 'base',
    input.path ? JSON.stringify(input.path) : '',
    componentSuffix,
    ...(input.class === 'token.renamed.candidate' ? [String(input.after ?? '')] : []),
  ]
  into.push({
    ...input,
    provenance,
    id: baseParts.join('|'),
  })
}

function classifyAuthoredDelta(
  key: string,
  oldEntry: IndexedToken | undefined,
  newEntry: IndexedToken | undefined,
  provenance: SemanticChange['provenance'],
  into: SemanticChange[],
  authoredClassifiedKeys: Set<string>,
): void {
  if (!oldEntry && newEntry) {
    authoredClassifiedKeys.add(key)
    pushChange(
      into,
      {
        class: 'token.added',
        confidence: 'high',
        safety: newEntry.scope === 'base' ? 'unknown' : 'non-breaking',
        path: newEntry.token.path,
        ...(newEntry.theme ? { theme: newEntry.theme } : {}),
        after: tokenSignature(newEntry.token),
        evidence: [{ kind: 'authored-ir', detail: 'Token present only in new theme' }],
      },
      provenance,
    )
    return
  }
  if (oldEntry && !newEntry) {
    authoredClassifiedKeys.add(key)
    pushChange(
      into,
      {
        class: 'token.removed',
        confidence: 'high',
        safety: 'breaking',
        path: oldEntry.token.path,
        ...(oldEntry.theme ? { theme: oldEntry.theme } : {}),
        before: tokenSignature(oldEntry.token),
        evidence: [{ kind: 'authored-ir', detail: 'Token present only in old theme' }],
      },
      provenance,
    )
    return
  }
  if (!oldEntry || !newEntry) return

  const oldToken = oldEntry.token
  const newToken = newEntry.token
  const path = oldToken.path
  const theme = oldEntry.theme

  if (oldToken.type !== newToken.type) {
    authoredClassifiedKeys.add(key)
    pushChange(
      into,
      {
        class: 'type.changed',
        confidence: 'high',
        safety: 'breaking',
        path,
        ...(theme ? { theme } : {}),
        before: oldToken.type,
        after: newToken.type,
        evidence: [{ kind: 'authored-ir', detail: 'Token type differs' }],
      },
      provenance,
    )
  } else if (canonicalJson(oldToken.value) !== canonicalJson(newToken.value)) {
    authoredClassifiedKeys.add(key)
    const isAliasShift =
      oldToken.value.kind === 'alias' &&
      newToken.value.kind === 'alias' &&
      canonicalId(oldToken.value.ref) !== canonicalId(newToken.value.ref)
    pushChange(
      into,
      {
        class: isAliasShift ? 'alias.target.changed' : oldEntry.scope === 'theme' ? 'theme.override.changed' : 'value.changed',
        confidence: 'high',
        safety: oldEntry.scope === 'theme' ? 'non-breaking' : 'unknown',
        path,
        ...(theme ? { theme } : {}),
        before: oldToken.value,
        after: newToken.value,
        evidence: [{ kind: 'authored-ir', detail: isAliasShift ? 'Alias target changed' : 'Authored value changed' }],
      },
      provenance,
    )
  }

  const oldMeta = canonicalJson(oldToken.metadata)
  const newMeta = canonicalJson(newToken.metadata)
  if (oldMeta !== newMeta) {
    pushChange(
      into,
      {
        class: 'metadata.changed',
        confidence: 'high',
        safety: 'unknown',
        path,
        ...(theme ? { theme } : {}),
        before: oldToken.metadata,
        after: newToken.metadata,
        evidence: [{ kind: 'authored-ir', detail: 'Token metadata differs' }],
      },
      provenance,
    )
  }
}

function detectRenameCandidates(
  oldDoc: IrDocument,
  newDoc: IrDocument,
  provenance: SemanticChange['provenance'],
  into: SemanticChange[],
): void {
  const removed: IrToken[] = []
  const added: IrToken[] = []
  const oldBase = new Set(oldDoc.tokens.map((t) => t.id))
  const newBase = new Set(newDoc.tokens.map((t) => t.id))

  for (const token of oldDoc.tokens) {
    if (!newBase.has(token.id)) removed.push(token)
  }
  for (const token of newDoc.tokens) {
    if (!oldBase.has(token.id)) added.push(token)
  }

  const addedBySig = new Map<string, IrToken[]>()
  for (const token of added) {
    const sig = tokenSignature(token)
    const list = addedBySig.get(sig) ?? []
    list.push(token)
    addedBySig.set(sig, list)
  }

  for (const oldToken of removed) {
    const sig = tokenSignature(oldToken)
    const candidates = addedBySig.get(sig) ?? []
    if (candidates.length === 0) continue
    const confidence: ChangeConfidence = candidates.length === 1 ? 'medium' : 'low'
    for (const candidate of candidates) {
      pushChange(
        into,
        {
          class: 'token.renamed.candidate',
          confidence,
          safety: 'unknown',
          path: oldToken.path,
          before: pathLabel(oldToken.path),
          after: candidate.path,
          evidence: [
            { kind: 'rename-heuristic', detail: 'Removed and added base tokens share identical type/value/metadata' },
            ...(candidates.length > 1 ? [{ kind: 'ambiguous', detail: 'Multiple added tokens match the same signature' }] : []),
          ],
        },
        provenance,
      )
    }
  }
}

function classifyResolvedDelta(
  oldCtx: QueryContext,
  newCtx: QueryContext,
  provenance: SemanticChange['provenance'],
  into: SemanticChange[],
  authoredClassifiedKeys: ReadonlySet<string>,
): void {
  try {
    const oldResolved = requireCompile(oldCtx).resolved
    const newResolved = requireCompile(newCtx).resolved
    const oldMap = indexResolved(oldResolved)
    const newMap = indexResolved(newResolved)
    const keys = [...new Set([...oldMap.keys(), ...newMap.keys()])].sort(compareCodeUnit)

    for (const key of keys) {
      const before = oldMap.get(key)
      const after = newMap.get(key)
      if (!before || !after) continue

      const authoredKey = canonicalKey(before.scope, before.theme, before.token.path, 'value')
      if (before.token.varName !== after.token.varName) {
        pushChange(
          into,
          {
            class: 'css.variable.changed',
            confidence: 'high',
            safety: 'breaking',
            path: before.token.path,
            ...(before.theme !== undefined ? { theme: before.theme } : {}),
            before: before.token.varName,
            after: after.token.varName,
            evidence: [{ kind: 'resolved-output', detail: 'Public CSS variable name changed for the same token path' }],
          },
          provenance,
          before.component,
        )
        continue
      }

      // Skip value delta when authored delta already classified the same token+value change (prevents N20 double-counting).
      if (authoredClassifiedKeys.has(authoredKey) && before.component === 'value') continue

      if (before.token.value !== after.token.value) {
        if (before.scope === 'theme') {
          pushChange(
            into,
            {
              class: 'theme.override.changed',
              confidence: 'high',
              safety: 'non-breaking',
              path: after.token.path,
              ...(before.theme !== undefined ? { theme: before.theme } : {}),
              before: { varName: before.token.varName, value: before.token.value },
              after: { varName: after.token.varName, value: after.token.value },
              evidence: [{ kind: 'resolved-output', detail: 'Theme override output changed' }],
            },
            provenance,
            before.component,
          )
        } else {
          pushChange(
            into,
            {
              class: 'value.changed',
              confidence: 'high',
              safety: 'unknown',
              path: before.token.path,
              before: before.token.value,
              after: after.token.value,
              evidence: [{ kind: 'resolved-output', detail: 'Resolved CSS value changed' }],
            },
            provenance,
            before.component,
          )
        }
      }
    }
  } catch {
    // Resolved comparison is skipped cleanly when either side failed compilation.
  }
}

export function summarizeChanges(changes: readonly SemanticChange[]): DiffSummary {
  let breaking = 0
  let nonBreaking = 0
  let unknown = 0
  for (const change of changes) {
    if (change.safety === 'breaking') breaking++
    else if (change.safety === 'non-breaking') nonBreaking++
    else unknown++
  }
  return { total: changes.length, breaking, nonBreaking, unknown }
}

export function migrationHintsFromChanges(changes: readonly SemanticChange[]): MigrationHint[] {
  const hints: MigrationHint[] = []
  for (const change of changes) {
    if (change.class === 'token.renamed.candidate') {
      const afterSegments = Array.isArray(change.after)
        ? (change.after as readonly string[])
        : typeof change.after === 'string'
          ? change.after.split('.')
          : undefined
      const afterDisplay = afterSegments ? pathLabel(afterSegments) : String(change.after)
      hints.push({
        confidence: change.confidence,
        action: 'replace-reference',
        message: `Review rename ${String(change.before)} → ${afterDisplay} (dry-run; update references manually)`,
        evidence: change.evidence,
        ...(change.path !== undefined ? { fromPath: change.path } : {}),
        ...(afterSegments !== undefined ? { toPath: [...afterSegments] } : {}),
      })
    } else if (change.class === 'token.removed') {
      hints.push({
        confidence: change.confidence,
        action: 'update-consumer',
        message: `Token ${change.path ? pathLabel(change.path) : '(unknown)'} was removed; update or drop consumers`,
        evidence: change.evidence,
        ...(change.path !== undefined ? { fromPath: change.path } : {}),
      })
    } else if (change.class === 'css.variable.changed') {
      hints.push({
        confidence: change.confidence,
        action: 'replace-reference',
        message: `CSS variable ${String(change.before)} → ${String(change.after)} for ${change.path ? pathLabel(change.path) : 'token'}`,
        evidence: change.evidence,
        ...(change.path !== undefined ? { fromPath: change.path } : {}),
      })
    } else if (change.safety === 'breaking') {
      hints.push({
        confidence: change.confidence,
        action: 'review',
        message: `Breaking ${change.class} at ${change.path ? pathLabel(change.path) : 'theme'} — review before release`,
        evidence: change.evidence,
        ...(change.path !== undefined ? { fromPath: change.path } : {}),
      })
    }
  }
  return hints
}

function sortChanges(changes: SemanticChange[]): SemanticChange[] {
  return [...changes].sort((a, b) => {
    const ak = `${a.class}:${a.theme ?? ''}:${a.path ? pathLabel(a.path) : ''}:${a.id}`
    const bk = `${b.class}:${b.theme ?? ''}:${b.path ? pathLabel(b.path) : ''}:${b.id}`
    return compareCodeUnit(ak, bk)
  })
}

export function buildSemanticDiff(oldCtx: QueryContext, newCtx: QueryContext): DiffPayload {
  const provenance = { oldConfig: oldCtx.configRel, newConfig: newCtx.configRel }
  const changes: SemanticChange[] = []
  const authoredClassifiedKeys = new Set<string>()

  const oldIndex = indexAuthored(oldCtx.document)
  const newIndex = indexAuthored(newCtx.document)
  const keys = [...new Set([...oldIndex.keys(), ...newIndex.keys()])].sort(compareCodeUnit)
  for (const key of keys) {
    classifyAuthoredDelta(
      key,
      oldIndex.get(key),
      newIndex.get(key),
      provenance,
      changes,
      authoredClassifiedKeys,
    )
  }

  detectRenameCandidates(oldCtx.document, newCtx.document, provenance, changes)
  classifyResolvedDelta(oldCtx, newCtx, provenance, changes, authoredClassifiedKeys)

  const oldFp = oldCtx.compile?.fingerprint
  const newFp = newCtx.compile?.fingerprint
  if (oldFp && newFp && oldFp !== newFp && changes.length === 0) {
    pushChange(
      changes,
      {
        class: 'fingerprint.changed',
        confidence: 'high',
        safety: 'unknown',
        before: oldFp,
        after: newFp,
        evidence: [{ kind: 'fingerprint', detail: 'Compiler fingerprint differs without classified token deltas' }],
      },
      provenance,
    )
  }

  const diagnostics = aggregateDiagnostics([
    ...(oldCtx.compileError ? [oldCtx.compileError] : []),
    ...(newCtx.compileError ? [newCtx.compileError] : []),
  ])

  const sorted = sortChanges(changes)
  const summary = summarizeChanges(sorted)
  const hasBlocking = diagnostics.some((d) => d.severity === 'error')
  const ok = !hasBlocking && summary.breaking === 0

  return {
    schemaVersion: CLI_SEMANTIC_SCHEMA_VERSION,
    command: 'diff',
    oldConfig: oldCtx.configRel,
    newConfig: newCtx.configRel,
    ...(oldFp ? { oldFingerprint: oldFp } : {}),
    ...(newFp ? { newFingerprint: newFp } : {}),
    changes: sorted,
    summary,
    diagnostics,
    ok,
  }
}

export function diffHasBreaking(changes: readonly SemanticChange[]): boolean {
  return changes.some((c) => c.safety === 'breaking')
}

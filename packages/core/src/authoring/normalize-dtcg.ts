import { fromDTCG } from '../dtcg/from-dtcg'
import type { FromDTCGOptions, FromDTCGResult } from '../dtcg/from-dtcg'
import type { DTCGDocument } from '../dtcg/types'
import type { IrDocument } from '../model/ir'

export interface NormalizeDtcgResult extends FromDTCGResult {
  document: IrDocument
}

/**
 * DTCG → IR + `ThemeDefinition` facade.
 * Scoped metadata is preserved both on `result.document` and attached internally for `compileTheme`/`toDTCG`.
 */
export function normalizeDtcg(
  input: DTCGDocument | Record<string, DTCGDocument>,
  opts: FromDTCGOptions = {},
): NormalizeDtcgResult {
  return fromDTCG(input, opts)
}

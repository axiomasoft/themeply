# @themeply/flutter

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { axioma_protected_invariants } from "@themeply/colors";

//#region src/resolve.d.ts
type Mode = keyof typeof axioma_protected_invariants;
type AtelierDensity = 'comfortable' | 'compact' | 'touch';
type Contrast = 'standard' | 'high';
interface ProtectedInvariants {
  light?: Readonly<Record<string, string>> | undefined;
  dark?: Readonly<Record<string, string>> | undefined;
}
interface ResolveAtelierOptions<D extends AtelierDensity = AtelierDensity> {
  bundleDir?: string | undefined;
  densities?: readonly D[] | undefined;
  protectedInvariants?: ProtectedInvariants | undefined;
  requireOrganizationColors?: boolean | undefined;
}
interface Atelier<D extends AtelierDensity = 'comfortable' | 'compact'> {
  colors: Record<Mode, Record<string, string>>;
  row: Record<D, number>;
  focusWidth: Record<Contrast, number>;
  weight: Record<Contrast, number>;
  organizationWidth: number;
}
declare function resolveAtelier<D extends AtelierDensity = 'comfortable' | 'compact'>(path: string, options?: ResolveAtelierOptions<D>): Promise<Atelier<D>>;
//#endregion
//#region src/generate.d.ts
interface GenerateFlutterOptions {
  classPrefix?: string | undefined;
  tokensFileName?: string | undefined;
  invariantsFileName?: string | undefined;
  densities?: readonly AtelierDensity[] | undefined;
  protectedInvariants?: ProtectedInvariants | undefined;
  includeOrganizationHelper?: boolean | undefined;
}
declare function generateFlutter(theme: Atelier<AtelierDensity>, options?: GenerateFlutterOptions): Record<string, string>;
//#endregion
export { type Atelier, type AtelierDensity, type GenerateFlutterOptions, type ProtectedInvariants, type ResolveAtelierOptions, generateFlutter, resolveAtelier };
```

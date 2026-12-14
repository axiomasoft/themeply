# @themeply/flutter

> Packed `.d.ts` snapshot for public export map entries. Update with `pnpm api-report:update`.

## Export `.`

<!-- types: ./dist/index.d.ts -->

### File `dist/index.d.ts`

```dts
import { axioma_protected_invariants } from "@themeply/colors";

//#region src/resolve.d.ts
type Mode = keyof typeof axioma_protected_invariants;
type Density = 'comfortable' | 'compact';
type Contrast = 'standard' | 'high';
interface Atelier {
  colors: Record<Mode, Record<string, string>>;
  row: Record<Density, number>;
  focusWidth: Record<Contrast, number>;
  weight: Record<Contrast, number>;
  organizationWidth: number;
}
declare function resolveAtelier(path: string): Promise<Atelier>;
//#endregion
//#region src/generate.d.ts
declare function generateFlutter(theme: Atelier): {
  'aifina_tokens.g.dart': string;
  'aifina_protected_invariants.g.dart': string;
};
//#endregion
export { type Atelier, generateFlutter, resolveAtelier };
```

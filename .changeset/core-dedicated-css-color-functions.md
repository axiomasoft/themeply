---
"@themeply/core": patch
---

Preserve valid CSS functions when formatting HSL, HWB, Lab, LCH and OKLab colors,
including alpha, in DTCG imports and tenant patch values. Normalize percentage
Lab/OKLab axes and LCH chroma to their numeric CSS coordinates so parsing and
formatting preserve the original color. Existing numeric-channel contracts and
sRGB/OKLCH/predefined color-space output remain unchanged.

OKLCH chroma percentages remain outside the existing parser grammar; this fix
changes no accepted syntax or public signatures.

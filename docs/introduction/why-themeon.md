# Why ThemeOn

## The problem

Theming was historically re-implemented across projects with ad-hoc token objects,
inconsistent CSS-variable naming, and separate dark-mode switching helpers — causing subtle
visual and contrast drift across apps.

ThemeOn extracts that pattern once into a typed, tested, versioned package.

## What it does

A typed design-token pipeline: author tokens in TypeScript
([`@themeon/core`](https://github.com/axiomasoft/themeon/tree/main/packages/core)), resolve
them once, and emit the exact same variable set through two channels — static CSS for the build
(anti-FOUC in `<head>`) and an inline runtime applier for theme/tenant switching without a
rebuild. On top of the engine: a CSS foundation (`@layer`, reset, layout primitives —
[`@themeon/css`](https://github.com/axiomasoft/themeon/tree/main/packages/css)), a color-scale
generator with a WCAG 2.2 AA + APCA contrast gate
([`@themeon/colors`](https://github.com/axiomasoft/themeon/tree/main/packages/colors)),
framework wiring for Vue/Nuxt/Vite, and UI-library adapters (Naive UI first).

## Where it fits

Research and design decisions live under [Architecture docs](/architecture/). The closest
token compiler alternative, TokiForge, stops at token compilation and ships no adapters to
component libraries. ThemeOn's niche is the full chain: tokens → CSS
variables → the adapters that make a component library actually respect them.

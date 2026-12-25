# Decisions, in the order to ask them

Each: what to show, the options, what each leads to, and the usual recommendation.
Ground the recommendation in the vendor's own docs (fetch them; don't cite from memory) and say which.

## 1. Token tiers and names

Show three columns with the app's real values: reference (raw values) → system (named by meaning) → component (only where a part needs its own), and a before/after of a real line (`background: #1c1c1e` in 16 files → `var(--color-panel)`).

- Source: Material 3's design tokens (reference, system, component tiers).
- Name system tokens by meaning: `color.page`, `color.panel`, `color.text`, `color.textSecondary`; families for what a color means (`accent`, `done`, `alert`, `warn`), each with tint, tintInk, fill, fillInk, outline, text; categorical hues (`hue.violet`) only where the color is the point (a card kind, a game piece).
- Recommend: three tiers; screens use system tokens only; a runtime look (a member's accent, a palette) rewrites system tokens, never screens.

## 2. Where the values live

Show the pipeline: one source → CSS variables → what reads them (stylesheets, components, typed props).

- TypeScript source (vanilla-extract `createGlobalThemeContract` + `createGlobalTheme`, or a theme object) — typed names, no build step.
- W3C Design Tokens Format (DTCG, stable 2025.10) JSON + a build step (Style Dictionary) — only worth it when a design tool reads or writes tokens.
- Recommend TS unless a design tool is in the loop. Keep the raw values in a plain module (`tokens.values.ts`) that scripts can import; the `.css.ts` file only names and themes them.
- Several frameworks share one look (React and Svelte apps): plain CSS is the only format all of them read. The package's classes are the contract, each component file opens with a comment naming its classes, the attributes they read and the custom properties a container may set, and stylelint holds the values; each framework keeps thin wrappers that render the classes.

## 3. Missing token groups

Show each group's scattered values today next to the few tokens that replace them.

- Motion: 2 easings (standard, spring), 3 durations — Material 3's motion tokens.
- Layers: named z-levels (raised, sticky, sheet, menu, toast).
- Elevation and material: shadows, blur recipes.
- Type roles: Material 3's scale names (label, body, title, headline, display, with sizes); keep today's exact pixel sizes so the migration moves nothing.
- Recommend all four (multi-select).

## 4. How the rules are enforced

Show the lint rules with a rejected and an accepted example each, and where they run (pre-commit, check, CI).

- If tokens are TS, put styles in TS too (vanilla-extract, `*.css.ts` beside the component): one language, typed token references, one linter (oxlint/ESLint) checks everything.
- Otherwise: stylelint + `declaration-strict-value`; Biome's GritQL CSS plugins (experimental); ESLint's `@eslint/css`.
- Check the linter's docs before claiming what it can read (oxlint reads JS/TS only).
- Rules worth having (`assets/lint-rules.ts`): no raw colors outside the token files (data colors listed with why), `style` sets only CSS variables, nothing clickable outside the parts folder except through a part.

## 5. Keep or replace the component library

Measure first: how many of its variables the app overrides, the hacks around its color model, how many of its style props carry raw values, which of its parts the app really uses (survey script).

- Keep it, wrap it: cheapest, but its model keeps leaking into screens.
- Replace with a headless library for behavior and own every look. Draw a coverage table: each part used today → React Aria Components / Base UI / Radix equivalent, marking unstable and missing ones; layout primitives and hooks are the app's own either way.
- Recommend the headless library whose coverage is complete for this app (React Aria for touch/press handling and locale formatting; Base UI if its stable Toast/Drawer matter more).

## 6. Layering and fences

Show the stack: features → parts folder → headless library → tokens, with the guard at each floor.

- The headless library (and any sheet/drawer library) is imported only inside the parts folder (`no-restricted-imports`).
- Primitives (`Stack`, `Row`, `Text`, `Grid`) accept tokens only (sprinkles), so a raw value is a type error.

## 7. Cascade layers

Order: `reset, tokens, base, layout, components, features, utilities`. A later layer wins whatever the selectors, so a feature's rule beats a part's and a utility prop beats both, however chunks load. State the order inline in the HTML before any stylesheet (minifiers drop empty `@layer` statements). Unlayered CSS beats every layer: layer everything.

## 8. Light and dark

Set the scheme on `<html>` before first paint (an inline script, or a tiny same-origin file if the CSP forbids inline scripts), keep it from settings and the system, turn transitions off for the frame it switches. Let the dark selector also match a part of a page (`[data-scheme="dark"]` on any element) so the styleguide can draw both side by side.

## 9. The styleguide

Show a mockup: header pickers (each runtime look: palette, accent, language), a nav grouped by kind, each part drawn in every surface style, light and dark rows side by side.

- An in-app route (lazy, staff only) beats Storybook when looks are runtime state: it renders the real parts in the real looks.
- A package several apps import owns its styleguide as a standalone page (its own dev server), drawn from the package's classes alone, since no one app's routes hold every look.
- One page per part, real components, both schemes side by side, a nav; not one long page of copied markup.
- A dev-only page that renders from the parts alone, so it previews while the app is mid-migration.
- Checks: every exported part has a page (`assets/check-styleguide.ts`); an e2e walks every page at phone and desktop widths under each look and fails on cut text (see rebuild.md). Screenshot baselines need images generated where CI renders; ask before adding them.

## 10. Contrast

Port a contrast check (`assets/check-contrast.ts`): WCAG AA 4.5:1 for text, 3:1 for control edges and marks, light and dark, over every runtime look, computing color-mix/oklch as the browser does. Today's failures are design decisions: record them as known so only new ones fail, and give the user the grouped list.

Cover every surface that repaints the text tokens (a hero, a band, a dark card), not the page and panels alone: its quiet text, its buttons and tiles at rest and pressed, and a button on a tile, over each paint. A paint tuned so that white just clears 4.5:1 leaves no room for a fainter white or a white-tinted button: set quiet text apart by size and weight, and tint toward black.

## 11. Docs and instruction files

A design doc (principles, layers, tokens by meaning, parts, escape hatches, checks). Changes to the project's instruction files (CLAUDE.md, rules) are shown as exact text and wait for the user's yes.

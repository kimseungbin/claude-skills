# Agent brief template

Write this to a file the agents read, filled in for the app, and send each agent only its folders plus the line "Read <brief path> first: it is your full brief".

---

# <Old library> → <parts folder> migration guide

The app is moving off <old library> onto its own design system: tokens in `<tokens file>`, parts in `<parts folder>`, behavior from <headless library> (imported **only** inside `<parts folder>`). A codemod already rewrote imports and simple props; what's left in your folders is what it couldn't map. Read the parts you use: their JSDoc and prop types are the reference.

## Done means, for every file in your folders
1. No `<old library>` import (except <lines the lead will replace>: leave them as they are).
2. Zero type errors: `<lint command> <your paths>` (type-aware; slow, run it a few times, not after every edit).
3. Zero `<no-raw-color rule>` and `<style-sets-vars rule>` warnings.
4. The screen looks and behaves as before: same copy, layout, colors by meaning.

## Where things are
| Was | Now | File |
|---|---|---|
| <old part> | <new part, prop changes> | <path> |

Call out every API change that isn't a rename, in bold: event → value callbacks (`onChange(value)`, `onChange(checked)`), compound components that became props (`<Menu trigger={…}>`), anything the codemod can't see.

## Token-typed props
List the sprinkle props and their values, the type roles with pixel sizes, the tones and fills.
A value that isn't a token goes in the component's `*.css.ts`, or rounds to the nearest token when that's what was meant.

## Styles
- A component's own look: a co-located `Name.css.ts` against `vars`, every rule `layered(features, …)`.
- `style` sets only CSS variables: a run-time value goes through `assignInlineVars({ [someVar]: value })` with `someVar = createVar()` in the css.ts.
- Colors are always `vars.*`; translucent white/black is `color-mix(in srgb, ${vars.color.white} 22%, transparent)`. A color that is the feature's own data (a game piece, a skin tone) may stay raw: list the file in your report, no lint disables.
- Dark-only rules: `` [`${dark} &`] `` with `dark` from the tokens file.
- <framework rule, e.g. a stylesheet under routes/ starts with "-" or the router takes it for a route>.

## Boundaries
- Edit only your folders (and new `*.css.ts` beside them). Never the parts folder, tokens, lint config, messages, or another group's files.
- A missing part or prop: use the nearest thing that keeps the screen right and report it as a gap, with the exact change you'd want.
- No git commands that change anything. No dev server, no e2e.

## Report
Files changed (count), new stylesheets, API changes other folders must follow, gaps in the parts with exact changes, files whose raw colors are data, visible changes to check, anything left undone and why.

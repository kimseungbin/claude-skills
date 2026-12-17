# Rebuild, commit by commit

Each commit builds and lints. Commit as you go; push when the user says.
The stack below is the default (vanilla-extract, React Aria Components, oxlint); swap names if the user decided otherwise.

## 1. Tokens

- `ui/tokens.values.ts`: every raw value, light and dark, as plain data (scripts import it).
- `ui/tokens.css.ts`: `createGlobalThemeContract` with explicit CSS names (`--color-page`, `--accent-fill`, `--hue-violet-tint`), `createGlobalTheme(':root, [data-scheme="light"]', …)` and the dark values under `[data-scheme="dark"]`, all with `"@layer": tokens`. Export `dark` for `` [`${dark} &`] `` rules.
- Generate the values from the old library's resolved output (call its own CSS-variable resolver with the app's theme) so nothing shifts.
- Rename every old variable reference across CSS and TS to the token's name with a table-driven script. Watch for self-references where two old names map to one (`--x: var(--x)`).
- A temporary bridge (`globalStyle("body, body *", { vars: { "--old-name": vars.x } })`) so the old library's components follow the tokens until they're gone; a custom property resolves where it's declared, so `:root` alone misses subtrees a runtime look rewrites.
- `ui/layers.css.ts` (`assets/layers.css.ts`) and `ui/layered.ts` (`assets/layered.ts`), and the order stated in the HTML.

## 2. Primitives

Sprinkles (`@vanilla-extract/sprinkles`) with token values only, in the `utilities` layer: spacing, gap, align/justify, flex, display, width keywords, text tone, fills, weight, line height; responsive conditions only where screens need them (cols, direction, display).
`Box` (polymorphic `as`), `Stack`, `Row`, `Grid`, `Center`, `Container`, `Text` (size = type role), `Title`.
Port the library's hooks the app uses as small files (`useMediaQuery` via `useSyncExternalStore`, `useHotkeys`, `useDisclosure`, `useClipboard`, `useDebouncedValue`).
Probe with a scratch file that good props compile and raw ones fail, then delete it.

## 3. Controls

Read the old library's stylesheets for exact sizes (heights, paddings, font sizes per size) so the rebuild draws the same.
Color families (`createThemeContract` + `styleVariants` setting it) let every variant work in every color without a class per pair.
Use `recipe` for variants; layer each variant group (`layeredEach`).
React Aria: `Button` (keeps `onClick` as an alias), `ToggleButtonGroup` + `SelectionIndicator` for a segmented control, `Switch`, `Checkbox`, `TextField`, `Select`, `MenuTrigger`/`Menu`, `TooltipTrigger`, `DialogTrigger`/`Popover`, `ModalOverlay`/`Modal`, `Disclosure`/`DisclosureGroup`, `FileTrigger`, `Slider`, `ProgressBar`/`Meter`.
Write your own: toasts (a tiny store + one live region), skeleton, kbd, alert, list, table, divider, image, aspect ratio.
A table is a base and a layer per kind, not one look: the base every table takes (cell padding, a muted header with its rule, `.num` for numbers that line up), a records layer for lists of things (full width, taller rows, no rule between rows, the row under the pointer fills, row groups with a rule between groups), and a ruled layer for content whose cells wrap (a rule under every row). The base leaves width to the content, so a short content table stays short.
A status that moves through steps draws a glyph per step instead of a dot, each fuller than the one before (empty ring, half, a dashed ring for "handed back", an outlined check for "done, awaiting acceptance", a filled check for the end), and the ways off the path have shapes of their own. Glyphs that fill can't live in a stroke-only icon set: give them their own map on the same grid, a stroked part and a filled part with `fill-rule: evenodd`.
Keep a well-tuned sheet library (vaul) when the headless one's sheet isn't proven against its tuned behaviors; say so.
Build once with every new part imported (a throwaway barrel imported from the entry) so each stylesheet compiles.

## 4. Migration

1. **Codemod** (`scripts/codemod-mantine.mjs` is the worked example: adapt its tables). A tag-aware JSX scanner (balanced braces, strings, templates) rewrites imports to the parts' modules, renames tags (`Group`→`Row`), and maps literal prop values (spacing numbers to space keys, `c="dimmed"`→`tone="secondary"`, `fw={700}`→`weight="bold"`, variant and color names). It leaves the rest for the type check to point at. Alias your names where a file already declares one (`Row as Inline`).
2. **Stylesheets** (`scripts/css-to-vanilla-extract.mjs`): every CSS module becomes `*.css.ts` beside it, each rule a `globalStyle` on the same selector with class refs interpolated (specificity and order unchanged), a class's first plain rule its own `style()`, `var(--token)` → `vars.x`, keyframes renamed `…Motion`. Importers switch to `import * as x from "./x.css.ts"`.
3. **Lint rules on as warnings** (`assets/lint-rules.ts`), so agents can check their folders against them.
4. **Agents**: group folders so each has a similar error count (feature folders, their routes, the console, the games, the parts folder's own wrappers), one agent each, all launched together, with `references/agent-brief.md` filled in. You keep the foundations (tokens, primitives, controls, look/theming, the entry). Relay what one agent learns that others need (a router naming rule) and the cross-folder follow-ups each reports. Allow-list the data colors they report, with why.
5. **Layer everything** (`scripts/layer.mjs`): `style`, `globalStyle`, `style([…])` and `styleVariants` into the file's layer (parts folder → components, layout primitives → layout, the rest → features). Check that no rule was left unlayered.
6. Lint, build, commit.

## 5. Remove the old library

Uninstall it and its PostCSS preset; delete the bridge and the old theme file (re-point its re-exports); replace its color-scheme hooks with yours.
Turn the rules to errors, and fix what the clickable rule finds with narrow escape hatches in the parts folder (`NativeInput`, `PlainButton`, `PlainAnchor`, `useFilePicker`) rather than disables.

## 6. Styleguide

Route `/admin/styleguide/$part` (or wherever staff tools live), a registry of parts (`{ id, names, draw, once? }`) grouped by kind, each drawn in every surface style with light and dark rows, the look pickers and the language switch in the header.
The page holds its own scheme light so dark samples are dark only where they say (`[data-scheme="dark"]` on the stage), and `contain: paint` keeps a surface's fixed backdrop inside its stage.
Coverage: `assets/check-styleguide.ts` in `npm run check` and CI. Hand the missing pages to the agent that rebuilt those parts.
E2E: walk every page at 1280 and 375 under each look and fail on cut text, scanning only elements with text of their own:

```ts
const ownText = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
if (!ownText || e.closest("[data-truncates], [aria-hidden=true], [inert]")) return false;
const s = getComputedStyle(e);
const hides = (o: string) => o !== "visible" && o !== "auto" && o !== "scroll";
return (hides(s.overflowX) && e.scrollWidth > e.clientWidth + 1) || (hides(s.overflowY) && e.scrollHeight > e.clientHeight + 1);
```

Give the walk its own timeout. Attach screenshots; baselines are the user's call.

## 7. Docs

A design doc, the contrast check (`assets/check-contrast.ts`, known failures in a JSON list), and the instruction-file edits shown as exact text before applying.
Then the full e2e. Expect the failure classes in `pitfalls.md`; fix the app where behavior changed, the test where it read the old library's markup.

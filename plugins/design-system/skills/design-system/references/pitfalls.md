# Pitfalls, with fixes

Met while rebuilding a production app this way. Read before commit 3 and when e2e fails.

## Build and styles

- **A stylesheet under a file-based router's routes folder becomes a route.** TanStack Router: name it with a leading `-` (`routes/admin/-console.css.ts`). Tell every agent before they start.
- **vanilla-extract `.css.ts` files may export only serializable values.** A helper function (`photoScrim(45)`) fails the build with "Invalid exports": put it in a plain `.ts`. `createVar`, `style` and friends only run in `.css.ts`.
- **Keyframe names collide with class names** (`.shake` and `@keyframes shake`) and kebab names aren't identifiers: name keyframes `shakeMotion`.
- **Two old variables renamed to one token** give duplicate keys in a JS object (`"--color-text"` twice): keep the last. A property written twice in CSS is a fallback list: emit an array.
- **`assignInlineVars` with `""`** writes an empty custom property, which beats the `fallbackVar` default: pass `undefined` to leave it unset.
- **A generic helper widens literal types** (`display: "grid"` → `string`), and the style type rejects it: `<const R extends object>` or `as const`.
- **`styleVariants` whose values are arrays** (`[base, {...}]`) can't be wrapped in a layer as a whole: layer the object inside the array.
- **Minifiers drop empty `@layer x;` statements,** so layers order by first use across chunks: state `@layer reset, tokens, …;` inline in the HTML head before any stylesheet.
- **Unlayered CSS beats every layer,** including utilities: a converted file left unlayered silently overrides every prop. Grep for rules outside `layered(` before calling it done.
- **`position: fixed` decorations** (a glass surface's backdrop) escape a sample on the styleguide: `contain: paint` on the stage.
- **A CSP without `'unsafe-inline'` scripts** blocks an inline first-paint scheme script: serve a tiny same-origin file loaded synchronously in the head.
- **A dark selector written as a descendant** (`[data-scheme="dark"] .page`) misses the element that carries both: `:is([data-scheme="dark"] .page, .page[data-scheme="dark"])`, and `&, &${dark}` in vanilla-extract selectors. A light subtree inside a dark page still matches descendant rules: hold the styleguide page light.
- **Two generators writing the same generated folder** (a dev-server plugin and the CLI an e2e build runs, e.g. Paraglide) leave half-written output: restart the dev server.

## React Aria behavior

- **`NumberField` reports its value on blur,** so a button enabled by the number stays disabled while typing. Build the number field on `TextField` with your own parsing: live value, grouping once it's left, ↑/↓ steps, clamp on blur.
- **A focused `ToggleButton` takes Enter as its own press** and stops it: a document key handler that drives a game board must listen in the capture phase and stop propagation for the keys it uses.
- **`Pressable`/`Focusable` want a DOM element child;** a `MenuTrigger`/`TooltipTrigger` child should be the parts' own React Aria button. A router link or a plain button gets no tooltip until you wrap it properly; report it rather than ship silent tooltips.
- **`data-*` attributes pass through** React Aria's DOM filter; `onClick` on `Button` is an alias for `onPress`; `className` and `style` may be functions.
- **A switch's input is visually hidden,** so `click({ force: true })` on it lands elsewhere: click its label.

## Tests that read the old library's markup

- `locator("label")` for a segmented control (the old library drew labels): `getByRole("radio", { name })`.
- An attribute the old library set (`data-variant`): set it on your part if tests or styles need it.
- A class name (`.mantine-Group-root`) or an inline style (`[style*="scroll-snap-type"]`): give the element a `data-` hook.
- A long walk in one test (the styleguide) needs its own timeout.
- A test that finds a cell by its position (`cells[3]`) breaks on every added column, often in a suite that isn't the feature's: find it by its column header.

## Design behavior

- **A built-in ellipsis hides cut labels.** Parts shouldn't truncate unless asked (`truncate`, `lineClamp`); a segment never shrinks below its label (`flex: 1 0 auto`).
- **An inline style was hiding something:** moving it to CSS can reveal a ring or border that never showed. Report it as a visible change.
- **Contrast checks find real debt** in the old palette (white on light fills, placeholder and separator contrast): record it as known, don't block the migration on it.
- **A near-miss part pushes a feature to copy it.** A badge 6px too tall for a line, a tone class that also fills, an avatar one size off: the feature writes its own, and every value lint passes. Add the variant to the package.
- **A status named for the worker's side reads wrong to the next person.** A done-coloured "resolved" that still waits on the requester's check makes the real end look like a step back. The label, colour and shape follow whose turn it is.
- **A look's surface variable leaks into a surface with its own ink.** A card reads `var(--surface-bg, <panel>)`, and a band turns text white and repaints the panel token; a look that sets `--surface-bg` still wins, and the card is white on white. Reset the look's variables on that surface, and test a card on it under every look.
- **An inline custom property beats a look's stylesheet rule on the same element.** The look's rule needs `!important`, or the value belongs in the stylesheet.
- **A position measured while a placeholder shows goes stale when it leaves.** `ResizeObserver` reports a change of size, not a move: a skeleton leaving above an element moves it without resizing it. Measure again when the placeholder goes.

## Process

- zsh doesn't split `$FILES` into words: use arrays or `xargs`.
- A codemod run twice on a file it already changed may mis-nest: make it skip files it marked (`layered(` present) and recover a broken file by hand, not by re-running.
- Keep generated barrels or probe files out of commits; delete them after the probe.
- A nested instruction file loads only for files under its folder: a naming rule in the design package's own file is never read while editing an app's CSS. Put what app code must follow where app edits load it.

---
name: design-system
description: Plan, audit and rebuild a web app's design system. Measures where design leaks today (raw colors, inline styles, px, one-off curves and z-indexes, component-library style props), decides the structure with the user one visualized step at a time (token tiers, source of truth, enforcement, keep or replace the component library, headless behavior, cascade layers, light/dark, styleguide), then migrates the app in buildable commits with codemods and parallel agents, and adds the checks that hold it (lint rules, contrast ratchet, styleguide coverage, cut-text e2e). Use whenever someone asks how to maintain design systematically, wants design tokens or "design cores" extracted, wants to define styles or a styleguide, wants to replace or drop a component library (Mantine, MUI, Chakra, Ant, Bootstrap) for headless parts (React Aria, Base UI, Radix), wants to move CSS to tokens or to CSS-in-TS, or asks why their UI drifts — even if they don't say "design system" — or asks whether a new feature follows the design system it already has.
---

# Design system: survey, decide, rebuild

Three phases, in order. The first two change nothing; the third rebuilds in commits that each build.
The user decides every structural choice; you recommend, show it, and wait.

## Phase 1: Survey before proposing

Measure the app, don't read it file by file.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/survey.mjs" <app-src-dir> [ComponentName,…]
```

It counts raw colors (hex, rgb/hsl/oklch) in TS and CSS, `px` in CSS, inline `style={{…}}`, easing curves, durations, z-index values, font sizes, and, for the components named, each prop and its values (how `size`, `color`, `gap` are really used).
Then read the theme, the global stylesheet and any runtime theming (a member-picked look, dark mode).
Note where meaning lives in comments rather than names ("every green that means done comes from here"): those are the tokens waiting to be named.

Report as a short table of leaks with counts, and say what's already a core (the theme, the shared components).

## Phase 2: Decide, one step at a time

For each decision: draw it (a diagram, a mockup of the tokens or the page, a coverage table), cite the official source it rests on, recommend one option, then ask one question with the reasoning inside its options.
Wait for the answer before showing the next step.
The decisions, their options and what each leads to are in `references/decisions.md`; read it before the first question.

Two habits matter more than any single answer:
- **Don't anchor on what's installed.** Measure whether the current component library fits the design (overrides of its variables, hacks around its color model, style props that leak raw values) before building on it. If the user asks "why is X the default?", answer honestly and re-decide.
- **Fold in what the user brings mid-stream.** A reference design system, a peer session's notes, a new requirement: place each piece in the commit it belongs to, say where, and keep going.

## Phase 3: Rebuild in commits

Follow `references/rebuild.md`. In short:

1. **Tokens**: one contract of every value, named by meaning, light and dark; a temporary bridge so the old library follows the tokens.
2. **Primitives** typed to the tokens: a raw size or color is a type error.
3. **Controls** on a headless library, drawn with the tokens.
4. **Migration**: a codemod for the mechanical part, a CSS→TS converter, then parallel agents by folder group with `references/agent-brief.md`; you keep the foundations.
5. **Remove the old library**, turn the guards from warnings to errors.
6. **Styleguide**: a page per part, every look side by side, plus the coverage check and a cut-text e2e.
7. **Docs**, and the project's instruction files (show the exact text, wait for yes).

`assets/` holds the pieces to copy and adapt: the lint rules, the layer helpers, the contrast check and the coverage check.
`scripts/` holds the codemods.

## Reviewing one feature against a system that exists

When the system is built and the question is one feature's diff, skip the phases and check the diff against the package:

- Each class the feature added, against the package's classes. A near-miss (a size one step off, a tone that also fills, a state the part lacks) becomes a variant in the package, not a class in the feature; value-level lints pass either way, so only this comparison finds it.
- Each inline `<svg>` against the icon set, and each part a feature folder exports to its neighbours.
- Each opt-out prop (`shortcut={null}`) against the rule that requires it. A rule mostly opted out of is a decision for the user, not a fix.
- Each token used outside its scale, such as a spacing token as a size.
- Meaning written in a comment ("only this level takes a colour"): name it with the part that already means it.
- Each text color the feature puts on a colored or see-through surface, measured on that surface in every look. A check that covers only the page and panel tokens passes whatever a hero, a band or a tile does.
- Each component name the feature exports, against the names already in use: two parts with one name get mixed up.

Then look at it running: every state the feature has, on the narrowest phone, a usual phone and a PC, in the longest language, under every look a person can pick. The diff alone doesn't show a label that wraps onto a row of its own, a card that takes a look's white panel under the feature's white text, or a countdown that reads "0 days left".

Draw each finding beside the package part it maps to, and fix them one at a time with the user's yes.

## Verify

Lint and build after every commit; the full e2e before calling it done.
A migration breaks tests and behavior in predictable ways; `references/pitfalls.md` lists them with fixes. Read it before the first build of commit 3 and again when e2e fails.

## Working with the user

- Let them see it while you work: a dev page for the styleguide that renders from the new parts alone, so it runs while the rest of the app is mid-migration. Give the LAN URL for a phone.
- Commit as you go; push only when asked.
- Report what you decided by default, every visible change ("a heading moved from 34px to 32px"), and every place you deviated from the plan, with why.
- Known design debt the checks surface (contrast failures today) goes to the user as decisions, recorded so only new ones fail.

# design-system

Plan, audit and rebuild a web app's design system with Claude.

## What it does

1. **Survey**: measures where design leaks today (raw colors, inline styles, px, one-off curves and layers, component-library style props).
2. **Decide**: one structural choice at a time, each drawn first and grounded in official sources: token tiers, where values live, missing token groups, enforcement, keeping or replacing the component library, headless behavior, cascade layers, light/dark, the styleguide, contrast.
3. **Rebuild**: buildable commits from a token contract to a styleguide, with a codemod, a CSS → vanilla-extract converter, a layering codemod and parallel agents for the migration, and the checks that hold it (lint rules, contrast ratchet, styleguide coverage, a cut-text e2e).

Defaults to vanilla-extract, React Aria Components and oxlint; every choice is the user's.

## Contents

- `skills/design-system/SKILL.md`: the workflow.
- `references/`: the decisions and their options, the commit-by-commit rebuild, the agents' brief template, and the pitfalls met on a real migration.
- `scripts/`: `survey.mjs`, `codemod-mantine.mjs` (a worked example to adapt), `css-to-vanilla-extract.mjs`, `layer.mjs`.
- `assets/`: the lint rules, the cascade-layer helpers, the contrast check and the styleguide coverage check, to copy and adapt.

## Installation

```bash
claude install kimseungbin/claude-skills
```

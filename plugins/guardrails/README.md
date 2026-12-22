# guardrails

Find what a repository relies on that can stop being true without anyone noticing, and add the check that holds it.

## Skills

- `/close-gaps [gap, file or incident]`: takes known gaps, drops the ones already closed, sorts the rest by kind and closes them one at a time, each with proof that the check fails when it should.
- `/test-gaps [app, suite or incident]`: finds what the tests couldn't catch: a setup that differs from production, paths no test takes, checks with blind spots, and gates that don't block a release.

## With other plugins

- `practice-miner` finds gaps while it studies a repository; `close-gaps` closes them.
- `lint-gate` runs the project's checks, including the ones added here.

## In your project

Checks are written into the project, so CI doesn't need this plugin. For production parity that includes `prod-parity.json`, the list of accepted differences; its format is in `skills/test-gaps/references/prod-parity.md`.

`skills/test-gaps/assets/` has the pieces to start from: `parity.ts`, which compares two setups against the list, with its tests, and `check-parity.example.ts`, one project's reading of its own files, to adapt.

## Installation

```
/plugin install guardrails --marketplace kimseungbin/claude-skills
```

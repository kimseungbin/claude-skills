# guardrails

Find what a repository relies on that can stop being true without anyone noticing, and add the check that holds it.

## Skills

- `/close-gaps [gap, file or incident]`: takes known gaps, drops the ones already closed, sorts the rest by kind and closes them one at a time, each with proof that the check fails when it should.
- `/test-design [feature, fix or suite]`: decides which tests to write and at what level, by giving each behavior to the cheapest test that would fail, and reshapes a suite that is slow, flaky or growing.
- `/test-gaps [app, suite or incident]`: finds what the tests couldn't catch: a setup that differs from production, paths no test takes, checks with blind spots, and gates that don't block a release.

## With other plugins

- `practice-miner` finds gaps while it studies a repository; `close-gaps` closes them.
- `designing-features` cuts a feature into steps, each with a test; `test-design` gives that test its level.
- `lint-gate` runs the project's checks, including the ones added here.

## In your project

Checks are written into the project, so CI doesn't need this plugin. For production parity that includes `prod-parity.json`, the list of accepted differences; its format is in `skills/test-gaps/references/prod-parity.md`.

`skills/test-gaps/assets/` has the pieces to start from: `parity.ts`, which compares two setups against the list, with its tests, and `check-parity.example.ts`, one project's reading of its own files, to adapt.

## Installation

```
/plugin install guardrails --marketplace kimseungbin/claude-skills
```

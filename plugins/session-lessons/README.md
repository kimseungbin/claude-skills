# session-lessons

Find what a session taught, and put each lesson where the next session will load it.

## Usage

`/session-lessons`, or ask "what did we learn?" at the end of a session.

It collects corrections, failed checks, rework, wrong claims, skill gaps and practices that worked, drops what won't recur, and routes the rest to a check, a `CLAUDE.md`, a rule, a doc or a skill. It shows the exact text of each edit and waits for your yes.

## In your project

There is no config file. When the project's `CLAUDE.md` says where instructions live, the skill follows it.

## With other plugins

- `guardrails` adds the checks this skill finds missing.

## Installation

```
/plugin install session-lessons --marketplace kimseungbin/claude-skills
```

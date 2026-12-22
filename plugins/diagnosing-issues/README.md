# diagnosing-issues

Find why a screen or api route misbehaves, and explain it before changing anything.

## Usage

`/diagnosing-issues [the screen or route, and what it does wrong]`, or just say that a page is slow, shows the wrong number, or broke after a deploy.

It traces what the screen waits on from the UI to the data, measures each call, names the cause and the commit that brought it in, and draws it. Then it asks whether to fix it now or file it.

## Symptoms

Each kind of problem has a file in `skills/diagnosing-issues/symptoms/`. Only `slow.md` exists so far; others are added at their first case.

## In your project

There is no config file. The skill uses what the project's `CLAUDE.md` already says about finding code, calling the api and filing work.

## With other plugins

- `guardrails` adds the check that would have caught the cause.

## Installation

```
/plugin install diagnosing-issues --marketplace kimseungbin/claude-skills
```

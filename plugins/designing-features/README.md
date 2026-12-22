# designing-features

Settle a feature's design with you before any of it is built.

## Usage

`/designing-features [the feature, and who it's for]`, or just ask to design or plan a new screen, flow or route.

It looks for what already exists, settles the screen with you, works out what each part of it reads and writes, and cuts the work into steps that each ship on their own. It asks one decision at a time and builds nothing until you say so.

## In your project

There is no config file. The skill follows what the project's `CLAUDE.md` says about conventions, build order and where plans are kept.

## With other plugins

- `design-system` decides how things look; this decides what is on the screen and what it needs.
- `diagnosing-issues` is for something that already exists and misbehaves.

## Installation

```
/plugin install designing-features --marketplace kimseungbin/claude-skills
```

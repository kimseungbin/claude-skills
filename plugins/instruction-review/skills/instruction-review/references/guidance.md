# Anthropic's CLAUDE.md guidance

Checked 2026-12-01 against https://code.claude.com/docs/en/memory, https://code.claude.com/docs/en/best-practices and https://code.claude.com/docs/en/skills.

## Size

- Keep a CLAUDE.md under 200 lines; longer files cost context and lower adherence.
- A file loaded on demand (nested CLAUDE.md, rule, `@import`) is cut at 40,000 characters on a 200K window; Claude gets the start and a note to Read the rest.
- Each CLAUDE.md, rule and import counts as its own file for the startup size warning.
- Rules without `paths` load at launch like CLAUDE.md; rules with `paths` load when a matching file is read or edited.
- `@path` imports organize but don't save context: they load with the file that imports them.
- Block-level HTML comments are stripped before loading, so maintainer notes cost nothing.
- A skill's description is cut at 1,536 characters in the listing; keep a SKILL.md under 500 lines.

## Content

- Include what Claude can't find by reading the code: commands, conventions, gotchas, decisions not recorded elsewhere.
- Leave out what the code shows: directory layouts, dependency lists, architecture overviews.
- Add a line when Claude makes the same mistake twice, or the same correction repeats across sessions.
- Procedures go in skills; rules for part of the codebase go in path-scoped rules.
- A rule that must always hold needs a hook; CLAUDE.md is context, delivered as a user message, not enforcement.
- Contradicting files are resolved arbitrarily; review them together.

## Form

- Group instructions under headings and bullets; make each one concrete and checkable.
- Adding IMPORTANT or capitals rarely fixes an ignored line; the cause is file length or a missing hook, and piled-on emphasis makes Claude over-apply the rule.
- Neither page sets a line length.

## Tools

- `/doctor prompt-audit [path]` reports instructions written for older models, references to missing files or commands, and contradictions between files; it changes nothing until asked.
- `/context all` lists the memory files that loaded.

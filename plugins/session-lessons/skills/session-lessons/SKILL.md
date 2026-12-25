---
name: session-lessons
description: Run a retrospective on the current session, or on a past week or branch — collect what went wrong and what worked, turn each into a one-line lesson, and route it to the file that will load it the next time it applies (a rule, a nested CLAUDE.md, a tool description, a doc, a check, a skill, or the user's personal layer), then visualize the result and draft the exact edits. Use when asked "what did we learn", "lessons from this session", "retro", "so we don't repeat this", or at the end of a long session.
---

# Session lessons

A lesson is only learned once it sits where the next session will load it. This skill finds the lessons in the sessions it covers and puts each one there.

## 1. Collect

Ask what to cover, unless the user already said: this session, the past week, or a branch. For a week or a branch, read its commits first, looking for fixes, reverts and files changed again and again. Then read the user's own messages in those sessions' transcripts to find what each correction was about.

Read back through the session for:

- **Corrections**: the user said something was wrong, ugly, redundant, or asked "why".
- **Failed checks**: a hook, test, typecheck or lint that blocked, and what caused it.
- **Rework**: something built, then rebuilt or reverted; a commit re-cut.
- **Wrong claims**: something stated about a tool or system that turned out false.
- **Practices that worked**: an approach the user accepted at once or asked to repeat.
- **Skill gaps**: a skill used this session whose steps were missing, wrong, or worked around.

Write each as one sentence: what to do (or not), then the case that taught it. Tag it **avoid** or **keep**.

## 2. Drop

Leave out a lesson that:

- happened once and depends on nothing that will recur;
- a check already enforces (the failure was the check working);
- the code already follows nearly everywhere: search for it before proposing a rule;
- the code, a commit message or git history already records.

## 3. Route

Put each lesson in the narrowest place that loads it when it is needed:

| The lesson is about… | Home |
|---|---|
| a machine-checkable mistake | a lint rule, test or hook (prefer this over prose); the guardrails plugin's `close-gaps` skill adds it when installed |
| one directory's code | that directory's nested `CLAUDE.md` |
| a file type or feature spread across paths | a path-scoped rule (`.claude/rules/*.md`, `paths:` globs) |
| how a model should use a tool | the tool's description |
| something to read before a kind of task | the doc that task reads |
| a multi-step procedure | a skill |
| a skill used this session | that skill, where it is maintained (below) |
| how this user likes to work, in any repo | `~/.claude/CLAUDE.md` or a personal skill |
| any project lesson | never auto memory: memory stays on one machine, the repo reaches everyone |

When the repo has its own map of where instructions live (a "Where instructions live" section in the root `CLAUDE.md`), follow it over this table.

A skill's fix goes where the skill is maintained, not where it is installed:

- A repo's skill (`.claude/skills/`) is edited and committed in that repo.
- A personal skill (`~/.claude/skills/`) is edited in place.
- A plugin's skill is edited in its marketplace's source repository, which `claude plugin marketplace list` names. The copy under `~/.claude/plugins/` is not the source. When the user doesn't own that repository, draft an issue for it instead.

A public repository gets the general lesson only: no customer, project or internal names.

## 4. Show

Draw the lessons grouped by destination: one card per file (its path and when it loads), each lesson in it tagged avoid or keep, with a one-line legend. Use the visualization tool when available, otherwise a markdown table.

## 5. Draft and apply

For each destination, draft the exact text and where it goes in the file. Show it and wait for the user's yes before editing any instruction file (`CLAUDE.md`, `.claude/rules/*`, a `SKILL.md`), even in auto mode. Apply only what was approved, one file at a time. Then offer to commit the repo's changes; personal files are not committed.

Before showing a draft, search the other instruction files and memory for rules on the same subject. Where one says otherwise, show both and propose which line changes; never leave two rules that disagree.

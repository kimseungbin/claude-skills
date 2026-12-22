---
name: instruction-review
description: Review CLAUDE.md files, rules, skills and agent prompts for stale, misplaced and noisy instructions — per-line age and length from git blame, claims checked against the code, cross-layer duplicates and contradictions, past-session corrections, and markup that tells the model nothing — then show the findings as a visual and propose exact edits. Use when asked to review, audit, refactor, slim or clean up CLAUDE.md, or to find what in it is out of date.
---

# Review CLAUDE.md

Scope is every prompt file: the root and nested `CLAUDE.md`, `.claude/rules`, skills, and any prompt file the project's agents load.
Review one file when the user names one.

Propose; don't edit.
Every change to an instruction file is shown as exact text and waits for the user's yes.

## 1. Re-read Anthropic's guidance

Have a `web-fetch` agent read https://code.claude.com/docs/en/memory and https://code.claude.com/docs/en/best-practices and list what changed against `references/guidance.md` (checked 2026-12-01).
Judge the file against the current pages, and update `references/guidance.md` (shown to the user first) when they moved.

## 2. Run the mechanical checks

```bash
node "${CLAUDE_SKILL_DIR}/scripts/analyze.ts" CLAUDE.md --out <scratchpad>/report.json
```

It reports size, a per-line `[ageDays, chars]` map, section churn, per-section usage, multi-sentence lines, markup, stale-prone wording, missing paths, reference drift, symbols absent from the code, and missing npm scripts (when there is a `package.json`).
Blame skips the commits in `.git-blame-ignore-revs`; add any new whole-file reformat there, or every line looks new.

Usage counts, per section, the past sessions whose tool calls (Bash commands, file paths, MCP tool names) contain one of the section's own keywords: its code spans and the first words of its fenced commands.
Read each section's top keywords before trusting its number: a broad keyword (`aws sso login`) inflates it.
`null` means the section is prose with no keyword of its own, so its use can't be measured; a rule that forbids something scores 0 when it is followed.

Every hit is a lead, not a finding.
Verify every hit, not a sample: each missing path, symbol, drifted reference and stale-prone word gets a verdict in the report (stale, fine, or why it can't be told).
A missing symbol can be a tool name or a deliberately removed service the text warns about; a missing path can be an S3 key.
Open the code and confirm each one before it reaches the report.
Match globs with `git ls-files ':(glob)<glob>'`, never a hand-written regex.

## 3. Gather the evidence the script can't

Run these in parallel:

- Past sessions: `node "${CLAUDE_SKILL_DIR}/scripts/analyze.ts" --transcripts <scratchpad>/user-messages.txt`, then have a subagent read the file for corrections the user repeated (a rule worth adding), decisions that contradict a CLAUDE.md line, and lines no session ever needed.
- Built-in audit: ask the user to run `/doctor prompt-audit CLAUDE.md` and paste the result; merge what it finds.
  If no result has come back by step 6, ask once more, and if it still hasn't, list it under "not checked".
- Other layers: read `~/.claude/CLAUDE.md`, the project's auto-memory `MEMORY.md`, `CLAUDE.local.md`, every nested `CLAUDE.md` (`git ls-files '*/CLAUDE.md'`) and `.claude/rules/*.md`, for rules the root repeats or contradicts.
- Hooks: read the hooks in `.claude/settings.json`, `.claude/settings.local.json` and the plugins they enable, and the git hooks (`git config core.hooksPath`, else `.git/hooks`), for rules a hook already enforces (shrink them to a pointer) and "always" rules no hook enforces.

## 4. Judge each section

For each section decide one home.
When the project's CLAUDE.md says where instructions live, follow it over this list:

- keep — applies whatever the task touches, and the code doesn't say it
- nested `CLAUDE.md` or a path-scoped rule — applies to one directory or a set of paths
- skill — a multi-step procedure
- inline comment — the why of one piece of code, kept beside it
- `README.md` — an overview or setup a person reads and the model doesn't need to act
- `docs/` — a runbook or reference a person opens
- delete — wrong, retired, or findable by reading the code: a list of routes, tabs, folders, endpoints or columns, or a pointer to where one is defined.
  Delete such a list rather than correcting it.

Decide from usage, not from how important a section sounds.
A large section few sessions used (3.5K characters, used in 3 of 59 sessions) moves to a skill or doc that loads on demand; root keeps a one-line pointer and any safety rule that must hold even when nobody opens the skill.
Use the churn count: a section rewritten many times is contested, so ask what keeps changing.
Use the stale-prone words ("now", "still", "until", "legacy"): each describes a moment, so check the moment hasn't passed.

## 5. Strip markup that carries nothing

The model reads headings, list markers, code spans, fences and links to other targets.
Bold, italics, emphasis words (`MUST`, `NEVER`, `IMPORTANT`), labels like "Meta-instruction" and a link whose text is its own path add nothing for it.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/analyze.ts" CLAUDE.md --strip <scratchpad>/stripped.md
```

It removes bold and italics and turns `[`p`](p)` into `` `p` ``, outside code, and prints whether the text is otherwise identical.
Rewrite emphasis words and labels by hand as plain sentences.

## 6. Show the findings

Draw one `show_widget` visual (load `visualize` `read_me` first):

- a metric row: lines (target under 200), characters (limit 40,000), lines untouched for six months, markup count
- the line map from `report.lineMap`, built with `references/line-map.html`: one bar per line, height for length, color for age, with markers under the lines each finding names
- findings in groups — stale (wrong today), move out, strip markup, add — each with line numbers, age, usage, the evidence and the proposed change
- a "not checked" list: every check this run skipped or sampled, and why

Write the explanation in the reply, not in the visual.

## 7. Propose the edits

Group the edits by meaning so each becomes its own commit: markup stripping (no change of wording), deletions of stale text, moves to other files, new rules.
Before proposing a moved or new rule, read the destination and the rules and skills on the same topic, so it isn't a second copy.
A commit that changes no wording (a reformat, the markup strip) goes into `.git-blame-ignore-revs` in the next commit.
Show each group's exact text, wait for the user's yes, then commit it the way the project's instructions say to.

# Third round of edits to mine-practices

**Priority:** Medium
**Type:** Skill revision
**Skill:** practice-miner / mine-practices
**Estimated Time:** 2 hours of edits, plus one test run (about 30 minutes and 7M tokens on a mid-sized repository)

## Problem

The skill has been tested blind three times on one private repository, each run graded against a hand-run analysis of 319 findings.

| Run | Skill text | Matched | Partial | Missed | Findings | Subagent tokens |
|---|---|---|---|---|---|---|
| v1 | as first written | 76% | 29 | 46 | 443 | 1.5M |
| v2 | first revision | 93% | 12 | 8 | 837 | 4.5M |
| v3 | second revision (current text) | about 87% | about 33 | 6 | 943 | 6.8M or more |

The second revision did not improve recall and cost about half as much again. Accuracy stayed high (19 of 20 sampled findings held, 12 of 12 claims of absence held), so the problem is coverage and cost, not truth.

The data is in the private catalog folder, not in this repository. `practices-catalog/skill-test/_protocol/README.md` is the way in: it lists the hand-run baseline, each run's output and per-finding verdicts, the skill text each run followed, the briefs given to the runs and the graders, and how to grade a new run so it can be compared.

## Current State

- ✅ Evidence trim, the absence check by subagents and the memory-note finding all worked.
- ✅ About two thirds of the findings with no counterpart in the hand-run analysis are worth having.
- ❌ `## Owned elsewhere`: 20 of 182 hand-off lines name a finding the owning slice never wrote, which lost at least five practices earlier runs had. Restatement across slices barely fell (22% to 19% of new findings).
- ❌ Fifteen high-effort subagents started at once exhausted a five-hour usage limit within minutes. The run then sat for ten days, its temporary files were wiped and the target moved 40 commits.
- ❌ The trivia rule changed nothing (15% of new findings, as before; most product-only findings carry no incident).
- ❌ `LLM: coding-agent` is wrong in 11 of 25 sampled findings: slices label by where a rule is written (an instruction file, a memory note) and not by what it governs.
- ❌ `Scale: team` rose from 23 to 51 labels, of which 31 are right.

## Progress

The nine edits below are made (2026-12-22). The blind test hasn't been run on them, so none of the acceptance criteria that measure a run are met yet. The 20,000-line cap on a part is a first guess for that test to check. Each gap in a findings file now also names its kind and the missing check, which the `guardrails` plugin's `close-gaps` reads.

## Task

Edit `plugins/practice-miner/skills/mine-practices/SKILL.md` and `references/finding-format.md`. Show the exact text for approval before writing. In order of value:

1. **Close every hand-off.** A slice cannot know the owner's finding title while slices run in parallel, so an `## Owned elsewhere` line should give the owning slice, the practice in one sentence and one evidence pointer. After all slices return, the check step resolves each line against the owner's file; for one that does not resolve, the owner is sent back with the list, or the pointing slice's line is promoted to a finding. Decide first whether to keep the section at all: reverting to "cite the owner by title" is the alternative.
2. **Stage the fan-out.** Start parts in waves (for example four at a time) instead of all at once, and say what a run does when it stops partway: where its working files live until hand-over, and that the commit is recorded again on resume.
3. **Size parts by reading load.** "About 150 files, read in full" is more than one subagent can do when files are long. Say whether a part may start helpers of its own, when a part that returns with files unread is sent back, and how style and copy files are mined (one finding per rule, not per property).
4. **Fill the ownership holes the run found.** Git hooks (harness or static-tests-git), CI workflows that are both the test gate and the release pipeline (one slice should read them all), general docs, and which test files count as test logic.
5. **Define `coding-agent` by the practice.** A code, UI or data rule that happens to be written in an instruction file is not a coding-agent practice. Decide which slice writes such a rule, since the harness slice currently restates findings other slices own.
6. **Move the trivia rule into the check step.** A product-only finding with no incident is dropped or moved there, mechanically, instead of trusting each slice.
7. **Tighten `Scale: team`,** with two or three examples of what is not team, or switch to the alternative definition (who builds and runs the software, never the product's users).
8. **Define the terms the run had to guess:** a hand-named migration, customer names in a product whose tenants are few and added by hand, "parts that mostly inventory", the model and effort for checkers and for the cheaper model, how many spot checks a large file gets, and which three evidence pointers survive a trim.
9. **Say how to start the run** so the target's own session hooks do not fire, since a session opened inside the target cannot comply with "leave no trace".

Then rerun the blind test, with two changes to the test itself:

- Grade with the same grader brief as the run before, and re-grade the previous run's sample with it, so that grader strictness is not mistaken for a change in the skill.
- Run it on a second repository as well. Every revision so far was tuned on one.

## Acceptance Criteria

- [ ] Every `## Owned elsewhere` line resolves to a finding, checked in the skill's own check step
- [ ] A full run completes inside one usage window
- [ ] Matched recall on the first test repository is back to 93% or better, with no more tokens than the v2 run
- [ ] At most 10% of sampled new findings are tutorial-level or product trivia
- [ ] At least 90% of sampled `coding-agent` and `team` labels are right
- [ ] The revised text has been run once on a second repository
- [ ] Both skills in the plugin are committed

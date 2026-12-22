---
name: mine-practices
description: Mine a repository for the deliberate engineering and LLM-usage practices it actually follows, with evidence, and write them as catalog findings. Use when asked to mine, survey, audit or extract the practices, conventions, harness setup or ways of working of a codebase, to compare how repositories work, or to add a repository to the practices catalog.
argument-hint: [repo-path] [--out <dir>]
---

# Mine practices

Produce raw findings about one repository: things it does on purpose that a tutorial project would not, each with its reason and where to see it. This is not a code review and not a feature list. It does not write catalog entries; the catalog's own build does that from these findings.

## Before starting

- **Target.** The path in `$ARGUMENTS`, else the current directory.
- **Read-only.** No edits, commits, installs, builds, tests, generators, network calls or cloud CLI commands in the target. Mining someone's repository must leave no trace in it. Run from a session opened in the output folder, with the target's path as the argument: a session opened inside the target fires its hooks.
- **Commit.** Record `git rev-parse HEAD` and `git status --short` at the start and again at the end. Tell every slice the starting commit and to cite against it; if HEAD moved during the run, re-check cited lines with `git show <commit>:<path>` and say so in the summary.
- **Output.** `--out <dir>` if given; else `~/repos/personal/practices-catalog/practices` when it exists; else ask. Files are named `<slug>-<slice>.md`, or `<slug>-<slice>-<part>.md` when a slice is split. The slug is the repository's directory name; if that name is a customer's, ask for a neutral slug.
- **Privacy.** Findings carry no customer names (in a product whose tenants are added by hand, each tenant is a customer unless it is the operator's own), account or organisation IDs, domains, people's names or secret values, even when the code does. This covers evidence paths: write a customer-named path segment as `<customer-a>`. Findings get copied into shared catalogs.

## 1. Survey

Do this yourself in about fifteen tool calls, to decide which slices exist and what each must read:

- layout, manifests, workspaces, languages. Leave out nested checkouts and worktrees, dependencies, build output and vendored code.
- instruction files for agents (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.cursor/`, Copilot instructions), and the plugins that committed settings enable. Untracked local settings are left out.
- the agent memory notes for this repository, when the person running the skill owns them (for Claude Code, under `~/.claude/projects/`). Each note is an owner instruction; it goes to the harness slice and is cited as `memory/<file>`. The notes' own form (rule, incident, how to apply, links between notes) is a harness finding too, and a note that names deleted code or files is a Gap. Attachments beside the notes are not read.
- lint and format configuration, custom rules, test setup, git hooks, CI workflows, infrastructure code, docs, glossaries and writing rules
- `CODEOWNERS`, pull-request and issue templates, `CONTRIBUTING`, decision records
- the shape of history: `git shortlog -sn | wc -l` for how many people commit, merge or linear, commit style
- what changed recently: `git log --since=90.days --name-only --format= | sort | uniq -c | sort -rn | head -150`. Instruction files and docs lag the newest code, so these files are must-read for the slice that owns them.
- reverts, and commits that change instruction files, rules or hooks. Hand them to the harness slice.

## 2. Slices

Run the slices the repository has.

| Slice | Read | Look for |
|---|---|---|
| harness | agent instruction files, scoped rules, hooks, skills, settings, enabled plugins, memory notes, scripts written for an agent to run | where each instruction lives and why, what is enforced instead of asked, how the human and the agent hand work back and forth |
| static-tests-git | lint and type configuration, custom rules, test strategy and budgets, git hooks, commit conventions | one rule per incident, what a check costs and when it fires, how tests are selected |
| team | `CODEOWNERS`, PR and issue templates, review rules, branch protection notes, decision records, onboarding, on-call and release docs | who must approve what, how ownership is divided, how a decision is recorded and found again, how a newcomer gets productive, how work is handed over |
| backend-data | services, API contracts, schema, migrations, jobs, pipelines | invariants and where they are enforced, compatibility across releases, money and time handling |
| frontend-ux | UI code, design system, copy, glossaries and writing rules, accessibility, end-to-end tests | how state loads and stays fresh, input parity, how copy is checked |
| infra-ops | infrastructure code, deploy pipeline, observability, runbooks | what deploys and when, version skew, what alarms and who hears it, how secrets move |
| llm-product | prompts, tools, agents and evals inside the product; product content a coding agent writes offline, with the endpoints, alerts and feedback built for it | what code decides and what the model decides, confirmation and memory, how a prompt rule became a check |
| generation | generators, scaffolds, codemods, generated files | what a tool produces from one source, what is still synced by hand |
| standards | contracts, rule modules, templates, scaffolds, baselines and intake questions the repository serves to projects it governs | what a governed project must do and why, how a rule reaches the people who follow it, how a rule changes and whom the change binds |

- **Size.** Split a slice past about 150 files or 20,000 lines, whichever comes first: `wc -l` its list. A part does not start helpers of its own. Give each slice or part an explicit file list from the survey, recently changed files first. Generated data and long backlogs may be sampled. Migrations are sampled too: the newest thirty, every one a person named (not the generator's random words or a bare number), and a grep of the rest. Style and copy files are read for their rules: one finding per rule, not per property or message. Everything else on the list is read, not only opened: a file read in part or only through its comments counts as not read. Each output file ends with the listed files it did not read. A part that returns with some is sent back once with that list; what is still unread goes in the summary.
- **Ownership.** Each shared source has one owning slice: instruction files, agent hooks, memory notes, commit configuration and scripts that give an agent access belong to harness; lint, git hooks, and what tests share (configuration, fixtures, helpers) to static-tests-git, a test file's own cases to the slice of the code it tests, and e2e specs to the frontend-ux part whose screens they drive; migrations and the migration checker to backend-data; every CI workflow, test gate or release, and production-reading scripts to infra-ops; general docs to team; product content a coding agent writes offline to llm-product; product code that decides who approves, assigns or is notified to team. The survey also lists the practices that cross slices (a shared date module, expected error statuses, audit columns) and names one owner for each in every brief. A rule about code, UI or data that happens to sit in an instruction file belongs to the slice of what it governs; harness writes only how instructions are placed, loaded and enforced. Other slices hand a practice over under `## Owned elsewhere` instead of writing it, with the evidence the owner needs.
- **Team.** This is the slice a single-developer repository cannot show in the usual way, so give it the same weight as harness. With one committer it covers hand-over between the human and agents and between sessions. When the product is itself a team tool, it also reads the product code that decides who approves, assigns, is notified and receives a hand-over.
- **Standards.** Run it only when the repository governs other projects, and phrase its findings as rules for the governed project.

## 3. Fan out

Start one subagent per slice or part, four at a time: fifteen at once used up a five-hour limit within minutes. Use the stronger model at high effort for every slice and part, frontend-ux and infra-ops included; a cheaper model is enough only for generation and for parts that only list what exists (locale files, seed data). Checkers use the stronger model at medium effort. Without subagents, run the slices one after another.

Keep the file lists, the shared brief and a `state.md` (starting commit, parts done, parts running) in `~/.cache/practice-miner/<slug>/`, which outlives a reboot. A run that stopped continues from `state.md`: record HEAD again, and re-check cited lines if it moved.

Each brief states: the goal in one sentence, the starting commit, the file list, the read-only and privacy rules, the claim rules below, the output file, and a final message under 150 words. It gives the absolute path of `references/finding-format.md` and says to follow it exactly. The rules every brief shares may live in one file that each brief tells its subagent to read first, with the read-only and privacy rules repeated inline. It also says:

- There is no target count. Every deliberate choice the files show is a finding; a thin slice with fifteen real findings beats a padded one.
- Read `git log --format='%h %s%n%b' -- <slice paths>`, up to the last 200 commits that touch the slice's own paths; only harness reads the repository-wide reverts the survey listed. A fix, revert or measured change whose body states a reason is a finding: the commit is the evidence and its incident is the Why.
- In CI workflows, Dockerfiles, compose files and deploy scripts, read every step: a step with a comment, a non-default flag, a pinned version or a workaround is a finding unless another finding already states it.
- When a Why states a second practice with its own mechanism or incident, write that practice as its own finding and keep the Why to the first.
- Before finishing, reopen every file you cited and every rule-bearing file on your list (instruction files, skills, lint plugins, hooks, system prompts), and add a finding for each rule or explanatory comment that has none yet.
- Record what the repository chose not to do when it says why.

## 4. Rules for claims

These exist because each one was broken once and produced a wrong catalog entry.

- **Evidence or it is not a finding.** A path with a line, or a commit. A memory note is cited by file.
- **A gap needs a search.** Before writing that something is unchecked or that the repository breaks its own rule, look for the check in lint rules, tests, hooks and CI, and say where you looked.
- **Read the copy that runs.** For a library's behaviour, read the version the workspace resolves (`npm ls <pkg>`, `go list -m`, the lockfile) and state it. A hoisted or stale copy can be a different major version.
- **What it says is not what it does.** A rule in a document is prose until you find the mechanism. Record both.
- **Say which kind of rule it is.** How the work is done, or how the built software must behave. They are different findings even when one test guards both.
- **Not what the tutorial teaches.** A practice a framework's own guide teaches is not a finding unless the repository records why it chose it. Product trivia is not a finding either: a rule only this product's domain could use (a game's scoring, how a join date is stored) needs Layer L6 and an incident in its Why, or it is left out. A memory note about code the repository has deleted or put out of scope goes under Gaps as stale, not into a finding.

## 5. Check and hand over

- **Close the hand-offs.** For each `## Owned elsewhere` line, find the practice in the owner's file. Where it is missing, open the evidence and write the finding there. Then delete the line.
- **Drop the trivia.** Remove every Layer L6 finding whose Why cites no incident, and count them.
- **Check the risky claims first.** Open the evidence for every claim of absence (a gap, "not enforced", "nothing checks this"), then for five findings spread through each file, ten in a file of more than 80. Fix or drop what does not hold, in place, and record each fix. When there are more than about 30 claims of absence, check them with subagents, about three slice files each.
- **Validate the format.** Every finding has every field, at most three axes and one to three evidence pointers; trim extra pointers to three, in this order: what enforces the practice, where it is followed, the incident. Count findings as blocks with a `- Why:` line; a subagent's own count is often wrong.
- **Scan for leaks.** Grep every output file for 12-digit IDs, organisation IDs, emails, domains and the customer names the survey found. Report the counts, and say whether the operator's own company and product names were kept.
- **Keep working files out.** File lists, the shared brief and the checkers' logs stay in the cache folder, outside both the target and the output, and are deleted at hand-over.

Write `<out>/<slug>-summary.md`: the commit at the start and end, slices run and skipped, counts per file, the ten most notable findings (chosen for how well they transfer and how unusual they are against a tutorial project), practices that appear in more than one file, new axes the format could not hold, gaps, the fixes made in the check, and what could not be read.

Tell the user the file paths, the counts, the ten most notable practices, and what was left out.

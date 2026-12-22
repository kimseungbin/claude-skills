# Finding format

One file per slice or part. The first line is exactly:

`# <slug> · <slice> · commit <short hash> · <YYYY-MM-DD>`

## A finding

### <the practice as one imperative sentence, stated so another team could adopt it>
- Why: the failure it prevents. Cite the incident, commit or comment when the repository records one.
- Evidence: one to three pointers, `path:line` or a commit hash; a memory note as `memory/<file>`.
- Layer: exactly one of
  L0 any software · L1 any LLM-assisted engineering · L2 any networked or web service ·
  L3 platform (browser, runtime, database, cloud) · L4 language · L5 framework, library or tool (name it) · L6 this product only
- Axes: one to three of
  code-craft, type-design, testing, static-analysis, security, performance, reliability,
  ux-flow, ux-writing, a11y-input, ui-components, design-system, fe-state, fe-routing, pwa,
  api-contract, server-framework, architecture, database, orm, data-modeling, migrations, data-pipeline,
  infra, ci-cd, observability, cost, git-workflow, docs, dx, team-review, team-ownership, team-decisions,
  llm-context, llm-enforcement, llm-skills, llm-protocol, llm-tools, llm-orchestration, llm-product, llm-evals
- Subject: process (how the work is done), product (how the built software must behave) or prescribed (what the repository requires of projects it governs)
- LLM: coding-agent (the practice would make no sense without one; where the rule is written says nothing: a code, UI or data rule in an instruction file is none), product-agent (a model the running product calls) or none
- Enforcement: every one that applies, strongest first:
  generate, type, lint, test, hook, script, ci, runtime, scoped-rule, prose, none
- Scale: solo or team, about the people who build and run the software, never the product's users. Team needs a second one of them to matter (an approver, a reviewer, whoever is on call). Not team: a product screen where one user approves another, several tenants or accounts, several agents of one person. When unsure, solo.
- Generalizes: yes, partly or no, with one clause

A prose rule the repository breaks, an alternative it rejected, and a practice it has decided but not built are findings too, when the reasoning is recorded: Enforcement `prose` or `none`, and for the last the Why starts with "Planned:".

## End of file

Use exactly these `##` headings, and point to findings by title instead of repeating them:

## New axes or perspectives
Anything the lists above cannot hold.

## Gaps
At most ten, each as `- <kind>: what can stop being true unnoticed · missing check · where you looked · evidence`. The kind is rule (written down, nothing fails), copies (kept in step by hand), blind test (it could break and every test pass), silent failure (nobody is told) or other.

## Not done on purpose
Things the repository decided against, with its stated reason.

## Owned elsewhere
Practices on this slice's files that another slice owns, each as `- <owning slice>: the practice in one sentence · one evidence pointer`. The check step resolves every line and deletes it.

## Not read
Files on this slice's list that were not read, or were read only in part.

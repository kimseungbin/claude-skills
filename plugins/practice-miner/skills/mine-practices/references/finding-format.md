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
- LLM: coding-agent (including a coding agent that writes product content offline), product-agent (a model the running product calls) or none
- Enforcement: every one that applies, strongest first:
  generate, type, lint, test, hook, script, ci, runtime, scoped-rule, prose, none
- Scale: solo (makes sense for one person with agents) or team (needs a second human, such as an approver, reviewer or receiving team, to matter). Several accounts, customers, containers or apps is not team; when unsure, solo. For a product finding, team means the practice depends on a second person in a role inside the product (an approver, a reviewer, a receiving staff member); the product's ordinary users, and several clubs, tenants or customers, are not team.
- Generalizes: yes, partly or no, with one clause

A prose rule the repository breaks, an alternative it rejected, and a practice it has decided but not built are findings too, when the reasoning is recorded: Enforcement `prose` or `none`, and for the last the Why starts with "Planned:".

## End of file

Use exactly these `##` headings, and point to findings by title instead of repeating them:

## New axes or perspectives
Anything the lists above cannot hold.

## Gaps
At most ten places the repository contradicts its own rule, or a prose rule that could be mechanical. Say where you looked for a check.

## Not done on purpose
Things the repository decided against, with its stated reason.

## Owned elsewhere
Practices on this slice's files that another slice owns, each as the owner's finding title and the owning slice.

## Not read
Files on this slice's list that were not read, or were read only in part.

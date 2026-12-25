---
name: designing-features
description: Settle a feature's design with the user before building it, starting from the screen, then the reads, writes and data each part of it needs, then steps that each ship on their own. Use when asked to design, plan or spec a feature, or to add a screen, flow or route that needs new data or new behavior, or when asked "how should we build this". Not for restyling, a small change to something that exists, or a bug.
argument-hint: "[the feature, and who it's for]"
---

# Design a feature

Decide with the user what to build. Change no application code until they say to build it. If the request turns out to be a small change, say so and skip this.

The project's own instructions come first: its conventions, its build order, and how its user likes to be asked. Where they say nothing, ask one decision at a time. Put in each question what the person would see, what each option leads to, and your recommendation.

## 1. Find what already exists

Say in one or two sentences who uses the feature, when, and what they can do afterwards that they can't now. Mark what the request didn't say as a question, not a fact.

Then search the code for the closest existing feature, the shared parts it uses, and the routes that already answer some of this. Look at the server's routes as well as the client's calls: a route may take a filter the client never uses. Open the code behind everything you'd reuse: what it answers, who may call it, which index serves it. Tell the user what you'd reuse.

## 2. Settle the screen

Draw it, with realistic data. When there are two or more sound ways, draw them side by side and let the user pick. Go through [`references/frontend.md`](references/frontend.md) for what a first drawing leaves out.

For a feature with no screen, settle what its caller sees instead: an example request and answer, a command and its output, a message.

## 3. Work out what each part needs

Fill in both tables from the settled screen, and go through [`references/backend.md`](references/backend.md).

| Part of the screen | Needs | Read from (existing or new) | Work grows with |
|---|---|---|---|

| Action | Changes | If it fails or runs twice | What the screen shows next |
|---|---|---|---|

Include the reads the screen already makes: a slow one holds back whatever is added beside it. A part that can be drawn alone gets its own read. When a read's work grows with rows, users or time, say how it stays fast before going on.

## 4. Settle what is hard to undo

Ask about the choices that cost most to change later: what is stored and in what shape, what a route promises its callers, who may do what, and anything other people or systems will rely on. A label, a threshold or a time window is easy to change later: decide those yourself and list them.

## 5. Cut it into steps

Each step ships on its own and leaves the product working. New goes in beside old, and old is removed last. For each step, write what it adds and what proves it works, including a test that would fail without it, at the level `test-design` gives it when that's installed.

## 6. Write it down

Record it, in as few words as it takes, where the project keeps its plans, or in the conversation if it has no such place: the settled screen, both tables, each decision with the option turned down and why, the steps, and what is still open. Then ask whether to start on the first step.

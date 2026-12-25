---
name: test-gaps
description: Find what a project's tests could not catch, because the test setup differs from production, no test takes the path, a check can't see every case, or a failing test doesn't block the release, then close each one with proof. Use when something broke that tests should have caught, when asked whether the tests or e2e can be trusted, whether e2e matches production, or when adding a header, variable or host to production.
argument-hint: "[app, test suite or incident]"
---

# Test gaps

A passing suite only proves what it could have failed on. Find what it couldn't.

## 1. Survey (change nothing)

- **Setup**: what production has that the tests don't. Follow `references/prod-parity.md`.
- **Paths**: code that exists for failure, recovery, deploys or rare input, and that no test reaches.
- **Sight**: for each custom check, the ways of breaking its rule that it doesn't recognize.
- **Gate**: whether CI runs every test that exists (compare the two lists), whether a failing test stops the release, and who can skip it.

Start from past incidents and fixes in git history: for each, would today's tests catch it?

Show a table: the gap, what it hides, and what a user would see if that broke.

## 2. Decide

Recommend closing or accepting each one, with the reason. Ask one at a time about those a user could notice. Group the rest into one question.

## 3. Close and prove

Write the test at the level `test-design` gives it, break the feature on purpose, see it fail, then undo that. A test never seen failing doesn't count.

## 4. Report

What the tests now catch, the proof, and what they still can't.

---
name: test-design
description: Decide which tests a feature, fix or suite needs and at what level, by listing what could break and giving each to the cheapest test that would fail, or reshape a suite that is slow, flaky or growing without losing what it catches. Use when adding tests, when asked how or where something should be tested, when e2e is too heavy, or when the suite grows faster than the product. Not for whether the test setup matches production (test-gaps).
argument-hint: "[feature, fix or suite]"
---

# Test design

A test earns its place by failing when something a person relies on breaks. Give each behavior to the cheapest test that would still fail.

For a new feature or fix, follow 1 to 3. For a suite that is slow, flaky or growing, start at 4.

## 1. List what could break

Write one line per behavior, from what was asked for and what users rely on. Reading the code only tells you what it does now. Add the states a first draft forgets (empty, late, refused, twice, long text) and what broke before, from git history.

Drop what a type or lint rule already holds, and what the framework promises.

If a break would only show in production because the tests are set up differently, that's `test-gaps`.

## 2. Give each a level

| What would break | Level |
|---|---|
| A rule: a price, a ranking, a date, wording | Unit, on plain values. If it's tangled with queries or drawing, lift it out first |
| A guard, a query, a transaction, a route's answer | API, against a real database |
| What one screen or part shows in a given state | Component, handed that state |
| Parts working together: a flow through pages, saved state, live updates | End to end, one test per flow |
| Something one browser engine does its own way | End to end, on that engine |
| A look every part must keep: cut text, contrast | One check that walks them all |

- An end-to-end test walks the path once. Its variants (each state, role, language or width) go a level down.
- When an end-to-end test catches a bug that nothing below it caught, add the lower test too.
- If the project has no tests at a level, say what would move there and what it would save. A new tool is the user's decision.

Show the list as a table: behavior, level, the test that already covers it, or the new one. Settle it with the user before writing.

## 3. Write it so only a real break fails it

- Act and look as a user or caller does: a role and label, a route, a public function.
- Assert what came of it, not which functions were called.
- Give each test its own data, and set the clock and anything random.
- Wait for what the last action causes, never for a fixed time. Check that what you wait for can't already be there: a sent message's text is also in the box it was typed in.
- Name it for the behavior, so a failure reads as what broke.
- Break the feature, see the test fail, then undo that.

## 4. Reshape a suite

1. **Measure** before proposing. From real runs: time by test, file and browser, how much is setup, which tests needed a retry, how the count has grown. Check that the gate has been running at all.
2. **Look for** the same walk repeated across languages, widths or browsers; variants held end to end that a lower level could hold; one test making hundreds of small actions from outside the page; recordings nobody opens.
3. **Propose in this order**, with the time each saves and what could slip through:
   1. The same checks for less.
   2. The same checks later, saying how long a break could be live and who hears of it.
   3. A check moved down a level: write the lower test and see it fail before removing the higher one.
   4. A check dropped, which is the user's decision.
4. **Split by measured time**, not by count: a few long tests make one part the slowest.
5. **Prove nothing was lost.** Compare the list of tests before and after. Every test that left the gate runs somewhere, and for each one made faster, break what it guards and see it fail.

Fix a flaky test's cause. A retry hides it and costs time on every run.

## 5. Report

What each new test catches, the proof, the time before and after where it was measured, and what still has no test.

Propose the project's levels as a short rule its test files load, and a check for anything a machine can hold. Show the text and wait for a yes.

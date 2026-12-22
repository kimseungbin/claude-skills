---
name: close-gaps
description: Close a known gap in a repository, a rule nobody checks, two copies kept in step by hand, tests that couldn't catch it, or a failure nobody hears about, by adding the check that holds it. Use when asked to close or fix gaps, after an incident that nothing caught, when a written rule keeps being broken, or with a list of gaps from practice-miner or a retrospective.
argument-hint: "[a gap, a file of gaps, or an incident]"
---

# Close gaps

A gap is something the repository relies on that can stop being true without anyone noticing. Close each one with a check, not with more prose.

## 1. Confirm

Gap lists go stale. For each gap, read the code as it is now, and search lint rules, tests, hooks and CI for a check that already covers it. Drop what is closed, and say so.

## 2. Sort

| Kind | Sign | What closes it, best first |
|---|---|---|
| rule | Written down, but nothing fails when it's broken | a type that makes it impossible, a lint rule, a test, a hook |
| copies | Two places are kept in step by hand | generate one from the other, else a CI check that compares them |
| blind test | It could break and every test would still pass | the `test-gaps` skill |
| silent failure | It breaks and no one is told | report it where someone already looks, then an alarm |

A one-off defect or a style choice is none of these. List it separately and leave it.

## 3. Order

Put first what has already broken, then what users would meet, then what only slows development. Show the list with the check you'd add for each, and let the user pick.

## 4. Close one at a time

1. Fix what breaks the rule today, or record each exception with its reason.
2. Add the check to the project's existing tools. A new tool is the user's decision.
3. Run it over past changes. One that would have stopped safe work is the user's decision, with the count.
4. Prove it: break the rule on purpose, see the check fail, then undo that.
5. If prose now repeats the check, propose cutting it. Show the exact edit and wait for a yes.

## 5. Report

For each gap: what now fails if it returns, the proof, and what the check can't see.

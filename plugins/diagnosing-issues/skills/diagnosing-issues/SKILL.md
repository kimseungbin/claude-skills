---
name: diagnosing-issues
description: Find why a screen or api route misbehaves (slow to load, showing wrong data, failing after a deploy) by tracing what it waits on from the UI to the data behind it, measuring each call, and naming the cause and the commit that brought it in, before any fix. Explains it with a drawing and ends with a fix the user approved or a filed item. Use when someone says a page "takes too long", "is slow", "shows the wrong number" or "broke after the deploy", or asks what went wrong with a screen.
argument-hint: "[the screen or route, and what it does wrong]"
---

# Diagnose an issue

Work from what the person sees back to the code that causes it. Change nothing until the user asks for the fix.

`$ARGUMENTS` names the screen or route and what is wrong. Ask once for its address when it is missing. When the project has its own skill for the part that fails, use that one.

Read the symptom's file before step 2: [`symptoms/slow.md`](symptoms/slow.md) for anything that takes too long. With no file for the symptom, follow the steps alone.

## 1. Find the screen's code

Start from the project's own map of its code when it has one, else from its routes. List every provider, layout and frame the page renders inside: a gate above the page holds it back as much as the page's own reads.

## 2. List what each element waits on

For each element the person named, write which read it waits for, and what that read waits for in turn. Follow each client call to its route, then to the code and queries behind it.

## 3. Measure

Call each route the way the project's instructions say to, against the environment where the problem shows. Send reads only. Without such a way, read the timings from the browser's network panel.

A route's name says nothing about its cost, and neither does its code: report what you timed, and say which numbers are added up rather than seen on the screen.

## 4. Name the cause and when it came in

The cause is the code that makes the symptom happen. `git log -S'<the call>' -- <file>` finds the commit that brought it in. Its message often states the trade-off it made; quote that.

## 5. Explain it

Draw what the screen waits on as a timeline with the measured times: one bar per read, and a marker where the element appears. Then show how the cause came about, and why nothing caught it.

## 6. Fix it, or file it

Ask whether to fix it now.

- A fix carries a test that fails if the cause comes back, seen failing once, and is checked running before it is called done.
- A fix for later is filed where the project keeps its work, with the measurements.
- Search for other callers with the same cause, and list them either way.
- Name the check that would have caught it. When the guardrails plugin is installed, its `close-gaps` skill adds it.

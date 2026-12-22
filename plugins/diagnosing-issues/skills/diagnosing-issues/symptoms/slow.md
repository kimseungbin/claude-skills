# Slow

A screen takes too long to show something, or a route takes too long to answer.

## Frontend: what holds the element back

- A provider or frame that draws nothing until its read answers.
- One `Promise.all` holding an element that needs only part of it: the element waits for the slowest read.
- The same route read twice because the data hook doesn't cache or share. Read the hook before assuming it does.
- A whole list read to find one row, where a filtered route exists.
- A redirect after a read, then the next page's own reads: the times add up.

## Backend: what grows with the data

- An `await` per row (`Promise.all(rows.map(async …))`): one query or computation for each.
- A row read again that the list already holds.
- A costly field added to an existing route, which every caller now pays for.

## Measure

- First call and repeat calls, at least three in all: the first shows the cold cost.
- The row count beside the time, so a per-row cost shows.
- A sibling route that returns the same rows without the costly part: it shows the floor.
- What the existing alarms watch. Page-load metrics often cover only the document, not the requests a single-page app makes after it starts.

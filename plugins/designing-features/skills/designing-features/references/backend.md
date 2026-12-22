# What the data side has to answer

Answer each for the tables in hand. Skip those that can't apply.

## Reads

- **How the work grows**: a query or computation per row passes with three rows and fails with a thousand. Work a value out when it is written, or once per item rather than once per viewer or per row.
- **What makes a stored value stale**: list every write that changes it, and every rule change that does. If the list can't be finished, compute it on read and bound the read.
- **Adding to an existing route**: every caller pays for it. A costly field gets its own route, or is asked for by name.
- **How much**: is the list bounded or paged, and does it state its order?
- **Missing or zero**: "no data" and 0 are different answers.

## Writes

- **What must always hold**: put it in a database constraint, not only in code.
- **Two at once**: what happens when two people save the same thing?
- **Twice**: a retry or a double press gives the same result as one.
- **Effects outside the database** (a message, a payment, another system): what happens if they fail after the save, or the save fails after them?
- **What comes back**: the new state, so the screen doesn't have to guess or read again.

## Data

- **Source or derived**: say which each stored value is, and what rebuilds the derived ones.
- **What was true then**: does a past amount, name or rule stay as it was when today's changes?
- **Rows that already exist**: what do they hold for the new column, and does a new check refuse any of them?

## Access

- **Who**: each read and write names who may do it, and the server refuses the rest. Hiding a button isn't a rule.

## Once it runs

- **How anyone finds out** that it broke or got slow, before a user says so.

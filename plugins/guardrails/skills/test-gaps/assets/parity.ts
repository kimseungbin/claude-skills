/** A setup as names (`env:PORT`, `header:…`, `route:/games/*`) and what each is set to; null where the file only says it comes from elsewhere (a secret, the commit). */
export type Setup = Map<string, string | null>;
/** How the suite differs: a stand-in, something only production has, or something only the suite sets. */
export type State = "substituted" | "absent" | "tests-only";
export type Listed = { what: string; state: State; why: string; coveredBy: string | null };

/** Every name the two setups don't set alike. One production takes from elsewhere is never the suite's own. */
export function differences(production: Setup, tests: Setup): Map<string, State> {
  const found = new Map<string, State>();
  for (const [what, value] of production) {
    if (!tests.has(what)) found.set(what, "absent");
    else if (value === null || value !== tests.get(what)) found.set(what, "substituted");
  }
  for (const what of tests.keys()) if (!production.has(what)) found.set(what, "tests-only");
  return found;
}

/** What's wrong with the list: a difference it leaves out or calls something else, one that's gone, a reason not given, a test that isn't there. */
export function problems(found: Map<string, State>, listed: Listed[], exists: (path: string) => boolean): string[] {
  const wrong: string[] = [];
  const byName = new Map(listed.map((l) => [l.what, l]));
  if (byName.size !== listed.length) wrong.push("a difference is listed twice");
  for (const [what, state] of found) {
    const entry = byName.get(what);
    if (!entry) wrong.push(`${what} is ${state} and not listed`);
    else if (entry.state !== state) wrong.push(`${what} is ${state}, listed as ${entry.state}`);
  }
  for (const { what, why, coveredBy } of listed) {
    if (!found.has(what)) wrong.push(`${what} is listed but no longer differs`);
    if (!why.trim()) wrong.push(`${what} gives no reason`);
    if (coveredBy !== null && !exists(coveredBy)) wrong.push(`${what} is covered by ${coveredBy}, which isn't there`);
  }
  return wrong;
}

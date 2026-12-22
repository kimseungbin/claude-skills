import { expect, test } from "vitest";
import { differences, type Listed, problems } from "./parity.ts";

const production = new Map([["env:PORT", "3001"], ["env:BUCKET", "media"], ["env:SECRET", null], ["env:BACKUP", "dumps"]]);
const tests = new Map([["env:PORT", "3101"], ["env:BUCKET", "media"], ["env:SECRET", "e2e"], ["env:THROTTLE", "off"]]);
const found = differences(production, tests);
const listed: Listed[] = [
  { what: "env:PORT", state: "substituted", why: "its own", coveredBy: null },
  { what: "env:SECRET", state: "substituted", why: "made up", coveredBy: null },
  { what: "env:BACKUP", state: "absent", why: "no bucket", coveredBy: "backup.test.ts" },
  { what: "env:THROTTLE", state: "tests-only", why: "one address", coveredBy: null },
];
const wrong = (list: Listed[], exists = () => true) => problems(found, list, exists);

test("names set alike aren't a difference; a stand-in, one missing and one of the suite's own are", () => {
  expect([...found]).toEqual([["env:PORT", "substituted"], ["env:SECRET", "substituted"], ["env:BACKUP", "absent"], ["env:THROTTLE", "tests-only"]]);
});

test("every difference listed as it is passes", () => {
  expect(wrong(listed)).toEqual([]);
});

test("a new difference, one that's gone, a wrong state, no reason and a missing test each fail", () => {
  expect(wrong(listed.slice(1))).toEqual(["env:PORT is substituted and not listed"]);
  expect(wrong([...listed, { what: "env:OLD", state: "absent", why: "gone", coveredBy: null }])).toEqual(["env:OLD is listed but no longer differs"]);
  expect(wrong(listed.map((l) => ({ ...l, state: "absent" as const }))).length).toBe(3);
  expect(wrong(listed.map((l) => (l.what === "env:PORT" ? { ...l, why: " " } : l)))).toEqual(["env:PORT gives no reason"]);
  expect(wrong(listed, () => false)).toEqual(["env:BACKUP is covered by backup.test.ts, which isn't there"]);
  expect(wrong([...listed, listed[0]!])).toEqual(["a difference is listed twice"]);
});

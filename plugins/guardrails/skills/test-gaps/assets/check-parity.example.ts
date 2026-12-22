/**
 * An example to adapt, not to copy as is: how one project (Vite, Playwright,
 * CloudFront, a GitHub workflow) reads its two setups for `parity.ts`. What a
 * project reads, and how, is its own; the comparison isn't.
 *
 * Compares what production puts around the app with what the e2e suite
 * does, and exits 1 on a difference apps/web/e2e/prod-parity.json doesn't
 * list with its reason, or lists though it's gone: a header, variable, file or
 * route added to production reaches the suite, or someone says why not.
 *
 * Production is read from the files it's deployed from (ci.yml, infra/), the
 * suite from playwright.config.ts and the proxy in vite.config.ts.
 *
 *   node scripts/check-parity.ts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import playwright from "../apps/web/playwright.config.ts";
import { siteHeaders } from "../apps/web/siteHeaders.ts";
import { differences, type Listed, problems, type Setup } from "./parity.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const LIST = "apps/web/e2e/prod-parity.json";

const production: Setup = new Map();
const tests: Setup = new Map();

/** The matches of `pattern`, at least one: a file reworded past it would otherwise compare as nothing. */
function all(text: string, pattern: RegExp, what: string) {
  const found = [...text.matchAll(pattern)];
  if (!found.length) throw new Error(`check-parity: no ${what} found; has the file changed shape?`);
  return found;
}

const ci = read(".github/workflows/ci.yml");
const [[, build]] = all(ci, /run: npm run build -w @debut\/web\n\s+env:\n((?:\s+VITE_\w+: .*\n)+)/g, "web build variables in ci.yml") as [RegExpExecArray];
for (const [, name] of all(build!, /(VITE_\w+):/g, "web build variables")) production.set(`build:${name}`, null);
const [[, container]] = all(ci, /environment: \{\n([\s\S]*?)\n\s*\}/g, "container environment in ci.yml") as [RegExpExecArray];
for (const [, name, literal] of all(container!, /^\s*(\w+): (?:"([^"]*)"|\$\w+),?$/gm, "container variables")) production.set(`env:${name}`, literal ?? null);
for (const [, file] of all(ci, /> apps\/web\/dist\/(\S+)/g, "files the deploy adds")) production.set(`file:${file}`, "");

const servers = [playwright.webServer].flat();
const server = (command: string) => {
  const found = servers.find((s) => s?.command.includes(command));
  if (!found) throw new Error(`check-parity: playwright.config.ts runs no "${command}"`);
  return found;
};
const site = server("vite preview");
for (const [name, value] of Object.entries(server("e2e:serve").env ?? {})) tests.set(`env:${name}`, value);
for (const [name, value] of Object.entries(site.env ?? {})) tests.set(`${name.startsWith("VITE_") ? "build" : "site"}:${name}`, value);
for (const [, file] of site.command.matchAll(/> dist\/(\S+)/g)) tests.set(`file:${file}`, "");

for (const [name, value] of Object.entries(siteHeaders())) production.set(`header:${name}`, value);
// A header added to the policy that siteHeaders.ts doesn't send yet.
const SENT = new Set(["ContentSecurityPolicy", "ContentTypeOptions", "FrameOptions", "ReferrerPolicy", "StrictTransportSecurity"]);
const policy = JSON.parse(read("infra/cloudfront-response-headers-policy.json")) as { SecurityHeadersConfig: object; CustomHeadersConfig?: { Items?: { Header: string }[] } };
const unsent = [...Object.keys(policy.SecurityHeadersConfig).filter((name) => !SENT.has(name)), ...(policy.CustomHeadersConfig?.Items ?? []).map((h) => h.Header)];
for (const name of unsent) production.set(`header:${name}`, null);
for (const [name, value] of Object.entries(siteHeaders(site.env?.MEDIA_ORIGIN))) tests.set(`header:${name}`, value);

// Everything CloudFront doesn't send to the bucket; the suite's Vite proxies some of it, and answers the rest with index.html.
const { CacheBehaviors } = JSON.parse(read("infra/cloudfront-distribution.json")) as { CacheBehaviors: { Items: { PathPattern: string }[] } };
for (const { PathPattern } of CacheBehaviors.Items) production.set(`route:${PathPattern}`, "");
for (const [, prefix] of all(read("apps/web/vite.config.ts"), /^\s+"(\/\w+)": \{ target:/gm, "proxied paths in vite.config.ts")) {
  if (production.has(`route:${prefix}/*`)) tests.set(`route:${prefix}/*`, "");
}

const { differences: listed } = JSON.parse(read(LIST)) as { differences: Listed[] };
const wrong = problems(differences(production, tests), listed, (file) => existsSync(path.join(root, file)));
if (wrong.length) {
  console.error(`The e2e suite differs from production in ways ${LIST} doesn't say:`);
  for (const w of wrong) console.error(`  ${w}`);
  console.error("Give the suite what production has, or list the difference with its reason and the test that covers it.");
  process.exit(1);
}
const accepted = listed.filter((l) => l.coveredBy === null);
console.log(`e2e matches production but for ${listed.length} listed differences; ${accepted.length} have no test: ${accepted.map((l) => l.what).join(", ")}`);

#!/usr/bin/env node
/**
 * Where a web app's design leaks: raw colors, px, inline styles, one-off curves,
 * durations, z-indexes and font sizes, and how named components' props are
 * really used (each prop with its most common values).
 *
 *   node survey.mjs <src-dir> [Component,Component,...]
 *
 * Prints a table to read before proposing anything; changes nothing.
 */
import fs from "node:fs";
import path from "node:path";

const [root, compsArg] = process.argv.slice(2);
if (!root) {
  console.error("usage: node survey.mjs <src-dir> [Component,...]");
  process.exit(1);
}
const comps = compsArg ? compsArg.split(",") : [];
const skip = new Set(["node_modules", "dist", "build", ".next", "paraglide", "generated"]);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (!skip.has(e.name)) walk(p);
    } else if (/\.(tsx?|jsx?|css|scss)$/.test(e.name) && !e.name.endsWith(".gen.ts")) files.push(p);
  }
})(root);

const count = (re, filter) => files.filter(filter).reduce((n, f) => n + (fs.readFileSync(f, "utf8").match(re)?.length ?? 0), 0);
const tally = (re, filter) => {
  const m = new Map();
  for (const f of files.filter(filter)) for (const x of fs.readFileSync(f, "utf8").match(re) ?? []) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
};
// A stylesheet written in TypeScript (vanilla-extract's `*.css.ts`) is one too, so an app already rebuilt that way isn't read as having none.
const isCssInTs = (f) => /\.css\.[jt]s$/.test(f);
const isCss = (f) => /\.s?css$/.test(f) || isCssInTs(f);
const isCode = (f) => /\.[jt]sx?$/.test(f) && !isCssInTs(f);
/** Lengths written as bare numbers, which CSS in TypeScript reads as px (`height: 36`). */
const BARE_PX = /\b(?:(?:min|max)?(?:[wW]idth|[hH]eight|(?:Inline|Block)Size)|(?:padding|margin|inset)\w*|(?:row|column)?[gG]ap|top|right|bottom|left|fontSize|border(?:\w*)Radius|outlineOffset)["']?\s*:\s*-?[1-9][\d.]*(?=\s*[,}\n])/g;
// Sample data draws colours on purpose (a chart's series, a mock avatar); counted apart from the leaks.
const isSample = (f) => /(^|[\\/])(mocks?|fixtures?|__fixtures__|tests?|__tests__|stories)[\\/]|\.(test|spec|stories)\.[jt]sx?$/.test(f);
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const FN = /\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/g;

const rows = [
  ["hex colors in code", count(HEX, (f) => isCode(f) && !isSample(f))],
  ["hex colors in mocks, fixtures and tests", count(HEX, (f) => isCode(f) && isSample(f))],
  ["hex colors in CSS", count(HEX, isCss)],
  ["rgb/hsl/oklch literals", count(FN, () => true)],
  ["px values in CSS", count(/\b\d+(?:\.\d+)?px\b/g, isCss) + count(BARE_PX, isCssInTs)],
  ["inline style={{…}}", count(/style=\{\{/g, isCode)],
  ["CSS files", files.filter(isCss).length],
  ["component files", files.filter((f) => /\.[jt]sx$/.test(f)).length],
];
console.log("## Leaks\n\n| What | Count |\n|---|---|");
for (const [k, v] of rows) console.log(`| ${k} | ${v} |`);

const show = (title, entries, n = 10) => {
  console.log(`\n## ${title} (${entries.length} distinct)\n`);
  for (const [k, v] of entries.slice(0, n)) console.log(`- ${v} × \`${k}\``);
};
show("Easing curves", tally(/cubic-bezier\([^)]*\)/g, () => true));
show("Durations", tally(/\b\d+m?s\b(?=[\s;,"'`)])/g, isCss));
show("z-index values", tally(/z-?[iI]ndex:\s*-?\d+/g, () => true));
show("Font sizes in CSS", tally(/font-size:\s*[^;]+|\bfontSize:\s*(?:"[^"]*"|'[^']*'|`[^`]*`|[^,}\n]+)/g, isCss));
show("CSS variables read", tally(/var\(--[\w-]+/g, () => true), 25);

/**
 * The attributes of the JSX tag whose name ends at `from`: only names at the tag's own level, so words inside an
 * expression value (`{x ? a : b}`, an arrow function's body) are never read as props.
 */
function* attributes(s, from) {
  let i = from;
  const skipString = (q) => {
    for (i++; i < s.length && s[i] !== q; i++) if (s[i] === "\\") i++;
    i++;
  };
  const skipBraces = () => {
    let depth = 0;
    for (; i < s.length; i++) {
      const c = s[i];
      if (c === '"' || c === "'" || c === "`") { skipString(c); i--; continue; }
      if (c === "{") depth++;
      else if (c === "}" && --depth === 0) { i++; return; }
    }
  };
  while (i < s.length) {
    const c = s[i];
    if (c === ">" || (c === "/" && s[i + 1] === ">")) return;
    if (c === "{") { skipBraces(); continue; } // a spread, `{...rest}`
    const name = /^[a-zA-Z][\w-]*/.exec(s.slice(i, i + 64))?.[0];
    if (!name) { i++; continue; }
    i += name.length;
    if (s[i] !== "=") { yield [name, null]; continue; }
    const start = ++i;
    if (s[i] === '"' || s[i] === "'") skipString(s[i]);
    else if (s[i] === "{") skipBraces();
    yield [name, s.slice(start, i)];
  }
}

// Component props: each prop of each named component, with its top values.
for (const comp of comps) {
  const props = new Map();
  let uses = 0;
  for (const f of files.filter((x) => /\.[jt]sx$/.test(x))) {
    const s = fs.readFileSync(f, "utf8");
    const re = new RegExp(`<${comp.replace(".", "\\.")}(?=[\\s>/])`, "g");
    let m;
    while ((m = re.exec(s))) {
      uses++;
      for (const [name, value] of attributes(s, m.index + m[0].length)) {
        const entry = props.get(name) ?? { n: 0, values: new Map() };
        entry.n++;
        if (value) {
          const shown = value.replace(/\s+/g, " ");
          const key = shown.length > 40 ? `${shown.slice(0, 39)}…` : shown;
          entry.values.set(key, (entry.values.get(key) ?? 0) + 1);
        }
        props.set(name, entry);
      }
    }
  }
  console.log(`\n## <${comp}> — ${uses} uses\n`);
  for (const [name, { n, values }] of [...props].sort((a, b) => b[1].n - a[1].n).slice(0, 15)) {
    const top = [...values].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([v, c]) => `${v}×${c}`).join(" ");
    console.log(`- ${name}: ${n}${top ? ` — ${top}` : ""}`);
  }
}

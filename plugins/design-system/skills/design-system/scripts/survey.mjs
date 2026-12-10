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
const isCss = (f) => /\.s?css$/.test(f);
const isCode = (f) => /\.[jt]sx?$/.test(f);
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const FN = /\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/g;

const rows = [
  ["hex colors in code", count(HEX, isCode)],
  ["hex colors in CSS", count(HEX, isCss)],
  ["rgb/hsl/oklch literals", count(FN, () => true)],
  ["px values in CSS", count(/\b\d+(?:\.\d+)?px\b/g, isCss)],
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
show("Font sizes in CSS", tally(/font-size:\s*[^;]+/g, isCss));
show("CSS variables read", tally(/var\(--[\w-]+/g, () => true), 25);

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
      let i = m.index + m[0].length, depth = 0, buf = "";
      for (; i < s.length; i++) {
        const c = s[i];
        if (c === "{") depth++;
        else if (c === "}") depth--;
        else if (c === ">" && depth === 0) break;
        buf += c;
      }
      for (const [, name, value] of buf.matchAll(/(?:^|\s)([a-zA-Z][\w-]*)(?:=("[^"]*"|\{[^}]{0,40}\}))?/g)) {
        const entry = props.get(name) ?? { n: 0, values: new Map() };
        entry.n++;
        if (value) entry.values.set(value, (entry.values.get(value) ?? 0) + 1);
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

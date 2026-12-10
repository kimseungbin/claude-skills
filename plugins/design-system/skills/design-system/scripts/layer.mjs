#!/usr/bin/env node
/**
 * Puts every rule of the given vanilla-extract *.css.ts files into a cascade layer:
 * `style({...})`, `style([a, {...}])`, `globalStyle(sel, {...})` and `styleVariants(...)`
 * become `layered(<layer>, {...})`, and the file imports `layered` and the layer.
 * A file already holding `layered(` is skipped, so a second run can't nest it.
 *
 *   node layer.mjs <layer> <file.css.ts>...
 *
 * Layers (ui/layers.css.ts): tokens, base, layout, components, features, utilities.
 * Imports point at <src>/ui/layered.ts and <src>/ui/layers.css.ts; set UI=<dir> otherwise.
 * Afterwards grep for any globalStyle/style left without `layered(`, and lint: a generic
 * mapper can widen literal types (`as const` on the object fixes it).
 */
import fs from "node:fs";
import path from "node:path";

const [layer, ...files] = process.argv.slice(2);

/** The index just past the bracket that closes the one at `i`, skipping strings, templates and comments. */
function close(s, i) {
  let depth = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === "/" && s[i + 1] === "/") { i = s.indexOf("\n", i); continue; }
    if (c === "/" && s[i + 1] === "*") { i = s.indexOf("*/", i) + 1; continue; }
    if (c === '"' || c === "'") { const q = c; for (i++; s[i] !== q; i++) if (s[i] === "\\") i++; continue; }
    if (c === "`") { for (i++; s[i] !== "`"; i++) { if (s[i] === "\\") i++; else if (s[i] === "$" && s[i + 1] === "{") i = close(s, i + 1) - 1; } continue; }
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c) && --depth === 0) return i + 1;
  }
  throw new Error("unbalanced");
}

/** The index of the first top-level comma in `s`, or -1. */
function comma(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ("([{".includes(c)) { i = close(s, i) - 1; continue; }
    if (c === '"' || c === "'" || c === "`") { const q = c; for (i++; s[i] !== q; i++) if (s[i] === "\\") i++; continue; }
    if (c === ",") return i;
  }
  return -1;
}

const wrap = (obj) => `layered(${layer}, ${obj})`;
const wrapArray = (arr) => {
  let out = "[", k = 1;
  while (k < arr.length - 1) {
    if (arr[k] === "{") { const e = close(arr, k); out += wrap(arr.slice(k, e)); k = e; } else out += arr[k++];
  }
  return out + "]";
};

for (const file of files) {
  try {
    const s = fs.readFileSync(file, "utf8");
    if (s.includes("layered(")) { console.log(`skip ${file}`); continue; }
    let out = "", last = 0, n = 0, m;
    const re = /\b(style|globalStyle|styleVariants)\(/g;
    while ((m = re.exec(s))) {
      const open = m.index + m[0].length - 1;
      const end = close(s, open);
      const inner = s.slice(open + 1, end - 1);
      let args;
      if (m[1] === "style") {
        const a = inner.trim();
        if (a === "{}") continue;
        args = a.startsWith("[") ? wrapArray(a) : a.startsWith("{") ? wrap(a) : null;
      } else if (m[1] === "globalStyle") {
        const c = comma(inner);
        const rule = inner.slice(c + 1).trim().replace(/,\s*$/, "");
        args = rule.startsWith("{") ? `${inner.slice(0, c)}, ${wrap(rule)}` : null;
      } else {
        const c = comma(inner);
        if (c < 0 || inner.slice(c + 1).trim() === "") args = `${(c < 0 ? inner : inner.slice(0, c)).trimEnd()}, (rule) => ${wrap("rule")}`;
        else {
          const fn = inner.slice(c + 1), arrow = fn.indexOf("=>");
          const body = fn.slice(arrow + 2).trim().replace(/,\s*$/, "");
          args = body.startsWith("[") ? `${inner.slice(0, c)}, ${fn.slice(0, arrow + 2)} ${wrapArray(body)}` : `${inner.slice(0, c)}, ${fn.slice(0, arrow + 2)} ${wrap(body)}`;
        }
      }
      if (!args) continue;
      out += s.slice(last, m.index) + `${m[1]}(${args})`;
      last = end;
      re.lastIndex = end;
      n++;
    }
    if (!n) { console.log(`none ${file}`); continue; }
    out += s.slice(last);
    const ui = process.env.UI ? path.resolve(process.env.UI) : path.resolve(file).replace(/\/src\/.*$/, "/src/ui");
    let rel = path.relative(path.dirname(path.resolve(file)), ui) || ".";
    if (!rel.startsWith(".")) rel = "./" + rel;
    const at = [...out.matchAll(/^import[^;]*;\n/gm)].pop();
    const idx = at ? at.index + at[0].length : 0;
    out = out.slice(0, idx) + `import { layered } from "${rel}/layered.ts";\nimport { ${layer} } from "${rel}/layers.css.ts";\n` + out.slice(idx);
    fs.writeFileSync(file, out);
    console.log(`${n} rules → ${layer}: ${file}`);
  } catch (e) {
    console.log(`FAILED ${file}: ${e.message}`);
  }
}

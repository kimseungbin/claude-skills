#!/usr/bin/env node
/**
 * Converts CSS (modules and a global sheet) to vanilla-extract *.css.ts beside each file, keeping
 * every rule's selector and order: a module class's first plain rule becomes its exported
 * `style({...})`, every other rule a `globalStyle` on the same selector with the classes
 * interpolated, so specificity and cascade order are unchanged. `var(--token)` becomes the
 * token's `vars.x`; keyframes become `<name>Motion = keyframes(...)`. Importers of each file are
 * switched to `import * as x from "./x.css.ts"`. The original .css is deleted (git has it).
 *
 *   SRC=apps/web/src TOKENS=apps/web/src/ui/tokens.css.ts PKG=apps/web/package.json \
 *     node css-to-vanilla-extract.mjs <file.css>...
 *
 * ADAPT: the token map below reads a `createGlobalThemeContract` whose leaves are CSS names
 * (`page: "color-page"`) in groups, plus families built by a `family("prefix")` helper over
 * the parts listed in FAMILY_PARTS. Change those two to match your contract.
 * Afterwards: rename kebab-case keyframes if any, lint, and build once with every file imported.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.resolve(process.env.PKG ?? "package.json"));
const postcss = require("postcss");

const SRC = path.resolve(process.env.SRC ?? "src");
const TOKENS = path.resolve(process.env.TOKENS ?? path.join(SRC, "ui/tokens.css.ts"));

// css var name -> JS path, from the contract (its leaves are the CSS names).
const tokenSrc = fs.readFileSync(TOKENS, "utf8");
const valuesSrc = fs.existsSync(TOKENS.replace(/\.css\.ts$/, ".values.ts")) ? fs.readFileSync(TOKENS.replace(/\.css\.ts$/, ".values.ts"), "utf8") : "";
const tokenMap = new Map();
{
  const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  const listOf = (name) => JSON.parse((tokenSrc + valuesSrc).match(new RegExp(`${name} = (\\[[^\\]]*\\])`))?.[1]?.replace(/'/g, '"') ?? "[]");
  // ADAPT: the parts of a family, and the categorical hues, as the contract names them.
  const FAMILY_PARTS = listOf("HUE_PARTS");
  const HUES = listOf("HUES");
  const contract = tokenSrc.slice(tokenSrc.indexOf("createGlobalThemeContract("));
  for (const [, key, prefix] of contract.matchAll(/^\s+(\w+): family\("([\w-]+)"\)/gm))
    for (const p of FAMILY_PARTS) tokenMap.set(`--${prefix}-${kebab(p)}`, `vars.${key}.${p}`);
  if (/hue: Object\.fromEntries\(HUES/.test(contract))
    for (const h of HUES) for (const p of FAMILY_PARTS) tokenMap.set(`--hue-${h}-${kebab(p)}`, `vars.hue.${h}.${p}`);
  let group = null;
  for (const line of contract.split("\n")) {
    const g = line.match(/^ {4}(\w+): \{$/);
    if (g) group = g[1];
    const kv = line.match(/^ {6}(\w+): "([\w-]+)",$/);
    if (kv && group) tokenMap.set(`--${kv[2]}`, `vars.${group}.${kv[1]}`);
  }
}

const motion = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()) + "Motion";
const camel = (p) => (p.startsWith("--") ? p : p.replace(/^-(webkit|moz|ms)-/, (_, v) => `${v[0].toUpperCase()}${v.slice(1)}-`).replace(/-([a-z])/g, (_, c) => c.toUpperCase()));

function jsValue(value, keyframeNames) {
  let v = value.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
  let usedVars = false;
  v = v.replace(/var\((--[\w-]+)\)/g, (all, name) => {
    const js = tokenMap.get(name);
    if (!js) return all;
    usedVars = true;
    return `\${${js}}`;
  });
  for (const k of keyframeNames) v = v.replace(new RegExp(`(^|[\\s,])${k}(?=$|[\\s,])`, "g"), `$1\${${motion(k)}}`);
  const whole = v.match(/^\$\{([\w.]+)\}$/);
  return { text: whole ? whole[1] : v.includes("${") ? `\`${v}\`` : JSON.stringify(value), usedVars };
}

function convertSelector(sel, classes, isModule) {
  // :global(x) -> x ; .cls -> ${cls}
  let out = "";
  let i = 0;
  while (i < sel.length) {
    if (sel.startsWith(":global(", i)) {
      let depth = 1, j = i + 8;
      for (; j < sel.length && depth; j++) depth += sel[j] === "(" ? 1 : sel[j] === ")" ? -1 : 0;
      out += sel.slice(i + 8, j - 1);
      i = j;
      continue;
    }
    if (isModule && sel[i] === "." && /[A-Za-z_]/.test(sel[i + 1] ?? "")) {
      const name = sel.slice(i + 1).match(/^[\w-]+/)[0];
      classes.add(name);
      out += `\${${name}}`;
      i += 1 + name.length;
      continue;
    }
    out += sel[i] === "`" ? "\\`" : sel[i];
    i++;
  }
  return out;
}

function declsOf(node, keyframeNames, state) {
  const lines = [];
  const customs = new Map();
  const props = new Map();
  for (const d of node.nodes ?? []) {
    if (d.type === "comment") { lines.push(`/* ${d.text} */`); continue; }
    if (d.type !== "decl") continue;
    const { text, usedVars } = jsValue(d.value + (d.important ? " !important" : ""), keyframeNames);
    state.usedVars ||= usedVars;
    // A custom property set twice keeps the later; a property set twice is a fallback list.
    if (d.prop.startsWith("--")) customs.set(d.prop, text);
    else {
      const key = camel(d.prop);
      if (!props.has(key)) lines.push(key);
      props.set(key, [...(props.get(key) ?? []), text]);
    }
  }
  const out = lines.map((l) => (props.has(l) ? `${l}: ${props.get(l).length > 1 ? `[${props.get(l).join(", ")}]` : props.get(l)[0]},` : l));
  if (customs.size) out.unshift(`vars: { ${[...customs].map(([k, v]) => `${JSON.stringify(k)}: ${v}`).join(", ")} },`);
  return out;
}

function convert(file) {
  const css = fs.readFileSync(file, "utf8");
  const isModule = file.endsWith(".module.css");
  const root = postcss.parse(css);
  const classes = new Set();
  const keyframeNames = [];
  root.walkAtRules("keyframes", (a) => keyframeNames.push(a.params.trim()));
  const state = { usedVars: false };
  const body = [];
  const pendingComments = [];
  const owned = new Set();
  const emitRule = (rule, media) => {
    const seen = new Set(classes);
    const sels = rule.selectors.map((s) => convertSelector(s, classes, isModule));
    const decls = declsOf(rule, keyframeNames, state);
    if (!decls.length) return;
    const own = !media && sels.length === 1 && /^\$\{(\w+)\}$/.test(sels[0]) ? sels[0].slice(2, -1) : null;
    if (own && !seen.has(own)) {
      owned.add(own);
      body.push(...pendingComments.splice(0), `export const ${own} = style({\n${decls.map((l) => "  " + l).join("\n")}\n});`);
      return;
    }
    const inner = decls.map((l) => "  " + l).join("\n");
    const blockStyle = media ? `{\n  "@media": {\n    ${JSON.stringify(media)}: {\n${decls.map((l) => "      " + l).join("\n")}\n    },\n  },\n}` : `{\n${inner}\n}`;
    body.push(...pendingComments.splice(0), `globalStyle(\`${sels.join(", ")}\`, ${blockStyle});`);
  };
  for (const node of root.nodes) {
    if (node.type === "comment") pendingComments.push(`/*${node.text.includes("\n") ? "\n " + node.text.split("\n").join("\n ") + "\n" : " " + node.text + " "}*/`);
    else if (node.type === "rule") emitRule(node);
    else if (node.type === "atrule" && node.name === "media") {
      for (const child of node.nodes) {
        if (child.type === "rule") emitRule(child, node.params);
        else if (child.type === "comment") pendingComments.push(`/* ${child.text} */`);
      }
    } else if (node.type === "atrule" && node.name === "keyframes") {
      const name = node.params.trim();
      const steps = node.nodes.filter((n) => n.type === "rule").map((r) => `  ${JSON.stringify(r.selector)}: { ${declsOf(r, [], state).join(" ")} },`);
      body.push(...pendingComments.splice(0), `const ${motion(name)} = keyframes({\n${steps.join("\n")}\n});`);
    } else throw new Error(`${file}: unhandled ${node.type} ${node.name ?? ""}`);
  }
  // keyframes must be declared before use: move them to the top of the body.
  const kfs = body.filter((l) => l.startsWith("const ") && l.includes("keyframes("));
  const rest = body.filter((l) => !kfs.includes(l));
  const out = path.join(path.dirname(file), path.basename(file).replace(/(\.module)?\.css$/, ".css.ts"));
  const relTokens = path.relative(path.dirname(out), TOKENS).replace(/^(?!\.)/, "./");
  const imports = [`import { ${["globalStyle", kfs.length && "keyframes", classes.size && "style"].filter(Boolean).join(", ")} } from "@vanilla-extract/css";`];
  if (state.usedVars) imports.push(`import { vars } from "${relTokens}";`);
  const classLines = [...classes].filter((c) => !owned.has(c)).map((c) => `export const ${c} = style({});`);
  const text = [...imports, "", ...classLines, "", ...kfs, "", ...rest, ""].join("\n").replace(/\n{3,}/g, "\n\n");
  fs.writeFileSync(out, text);
  fs.unlinkSync(file);
  return { out, isModule };
}

const targets = process.argv.slice(2);
for (const t of targets) {
  const { out, isModule } = convert(path.resolve(t));
  // Point importers at the new file.
  const base = path.basename(t);
  const newBase = path.basename(out);
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== "paraglide") walk(p); continue; }
      if (!/\.tsx?$/.test(p)) continue;
      let s = fs.readFileSync(p, "utf8");
      const before = s;
      const resolved = (spec) => path.resolve(path.dirname(p), spec) === path.resolve(t);
      s = s.replace(/import (\w+) from "([^"]+)";/g, (all, name, spec) => (spec.endsWith(base) && resolved(spec) ? `import * as ${name} from "${spec.replace(base, newBase)}";` : all));
      s = s.replace(/import "([^"]+)";/g, (all, spec) => (spec.endsWith(base) && resolved(spec) ? `import "${spec.replace(base, newBase)}";` : all));
      if (s !== before) fs.writeFileSync(p, s);
    }
  };
  walk(SRC);
  console.log(`${t} -> ${path.relative(process.cwd(), out)}${isModule ? "" : " (global)"}`);
}

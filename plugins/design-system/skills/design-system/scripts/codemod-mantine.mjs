#!/usr/bin/env node
/**
 * Mechanical Mantine → ui/ migration, the worked example to adapt for any component library:
 * rewrites imports to the parts' modules, renames tags (Group → Row), and maps literal prop
 * values to tokens (gap={6} → gap="snug", c="dimmed" → tone="secondary", fw={700} →
 * weight="bold", variant/color names). Anything it can't map is left as is, so the type check
 * points at it. A file that already declares `Row` gets ours as `Row as Inline`.
 *
 *   node codemod-mantine.mjs <src-dir> [path-fragment ...]   (fragments limit it to matching files)
 *
 * ADAPT: CORE / HOOKS (old export → [ui module, new name]), TAGS, SPACE, TEXT_SIZE, FZ, TONE,
 * WEIGHT, VARIANT, COLOR, BUTTON_SIZE. Run on a clean tree so `git diff` shows what it did.
 */
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(process.argv[2]);
const UI = path.join(SRC, "ui");
const only = process.argv.slice(3);

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (e.name !== "paraglide") walk(p);
    } else if (/\.tsx?$/.test(p) && !p.endsWith(".css.ts") && !p.endsWith("routeTree.gen.ts")) files.push(p);
  }
})(SRC);

const CORE = {
  Stack: ["layout.tsx", "Stack"], Box: ["layout.tsx", "Box"], Center: ["layout.tsx", "Center"], Container: ["layout.tsx", "Container"],
  Group: ["layout.tsx", "Row"], SimpleGrid: ["layout.tsx", "Grid"],
  Text: ["Text.tsx", "Text"], Title: ["Text.tsx", "Title"],
  Button: ["Button.tsx", "Button"], UnstyledButton: ["Button.tsx", "PlainButton"], ActionIcon: ["Button.tsx", "IconButton"], CloseButton: ["Button.tsx", "CloseButton"], Loader: ["Button.tsx", "Loader"],
  Badge: ["Badge.tsx", "Badge"], Skeleton: ["Skeleton.tsx", "Skeleton"], Kbd: ["Kbd.tsx", "Kbd"], Anchor: ["TextLink.tsx", "TextLink"],
  Progress: ["Progress.tsx", "Progress"], Switch: ["Switch.tsx", "Switch"], Checkbox: ["Switch.tsx", "Checkbox"], Chip: ["Chip.tsx", "Chip"],
  SegmentedControl: ["SegmentedControl.tsx", "SegmentedControl"],
  TextInput: ["fields.tsx", "TextInput"], NumberInput: ["fields.tsx", "NumberInput"], Select: ["fields.tsx", "Select"], NativeSelect: ["fields.tsx", "NativeSelect"],
  Menu: ["overlays.tsx", "Menu"], Tooltip: ["overlays.tsx", "Tooltip"], Modal: ["overlays.tsx", "Modal"], Collapse: ["overlays.tsx", "Collapse"], VisuallyHidden: ["overlays.tsx", "VisuallyHidden"], Portal: ["overlays.tsx", "Portal"],
  Alert: ["content.tsx", "Alert"], List: ["content.tsx", "List"], Table: ["content.tsx", "Table"], Divider: ["content.tsx", "Divider"], Image: ["content.tsx", "Image"], AspectRatio: ["content.tsx", "AspectRatio"], FileButton: ["content.tsx", "FileButton"], Slider: ["content.tsx", "Slider"],
};
const HOOKS = {
  useMediaQuery: ["useMediaQuery.ts", "useMediaQuery"], useReducedMotion: ["useMediaQuery.ts", "useReducedMotion"], useHotkeys: ["useHotkeys.ts", "useHotkeys"],
  useDisclosure: ["useDisclosure.ts", "useDisclosure"], useClipboard: ["useClipboard.ts", "useClipboard"], useDebouncedValue: ["useDebouncedValue.ts", "useDebouncedValue"],
};
const TAGS = { Group: "Row", SimpleGrid: "Grid", UnstyledButton: "PlainButton", ActionIcon: "IconButton", Anchor: "TextLink" };

const SPACE = { 0: "none", 2: "hair", 4: "tight", 6: "snug", 8: "close", 10: "xs", 12: "sm", 16: "md", 20: "lg", 32: "xl" };
const SPACE_PROPS = new Set(["gap", "p", "px", "py", "pt", "pb", "pl", "pr", "m", "mx", "my", "mt", "mb", "ml", "mr", "rowGap"]);
const TEXT_SIZE = { xs: "label", sm: "bodySm", md: "body", lg: "titleSm", xl: "title" };
const FZ = { 12: "label", 14: "bodySm", 16: "body", 18: "titleSm", 20: "title", 22: "titleLg", 26: "headlineSm", 28: "headline", 32: "headlineLg", 40: "display", 44: "display", 48: "displayLg", xs: "label", sm: "bodySm", md: "body", lg: "titleSm", xl: "title" };
const TONE = { dimmed: "secondary", red: "alert", orange: "warn", inherit: "inherit", white: "white", teal: "teal", green: "green", grape: "grape", violet: "violet", pink: "pink", blue: "blue", yellow: "yellow", gray: "secondary", "var(--accent-fill)": "accent", "var(--done-fill)": "done", "var(--accent-tint-ink)": "accentInk", "var(--color-text)": "text", "var(--color-text-secondary)": "secondary" };
const WEIGHT = { 400: "regular", 500: "medium", 600: "semibold", 700: "bold", 800: "heavy" };
const VARIANT = { light: "tinted", subtle: "plain", default: "panel", filled: "filled", outline: "outline", transparent: "plain" };
const COLOR = { red: "alert", orange: "warn", gray: "gray", grape: "grape", yellow: "yellow", teal: "teal", green: "green", violet: "violet", pink: "pink", blue: "blue", cyan: "cyan", indigo: "indigo", lime: "lime", iosGreen: "done" };
const BUTTON_SIZE = { "compact-xs": "compactXs", "compact-sm": "compactSm", "compact-md": "compactMd" };

// ---------- JSX attribute scanning ----------

/** Reads a balanced `{...}` from `i` (at the `{`), aware of strings and templates; returns the index after the `}`. */
function readBraces(s, i) {
  let depth = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      const q = c;
      for (i++; i < s.length && s[i] !== q; i++) if (s[i] === "\\") i++;
    } else if (c === "`") {
      for (i++; i < s.length && s[i] !== "`"; i++) {
        if (s[i] === "\\") i++;
        else if (s[i] === "$" && s[i + 1] === "{") i = readBraces(s, i + 1) - 1;
      }
    } else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return i;
}

/** Parses an opening tag's attributes from `i` (just after the name); returns { attrs, end, selfClosing }. */
function readTag(s, i) {
  const attrs = [];
  while (i < s.length) {
    const ws = s.slice(i).match(/^\s*/)[0];
    i += ws.length;
    if (s[i] === ">" ) return { attrs, end: i + 1, selfClosing: false, tail: ws };
    if (s[i] === "/" && s[i + 1] === ">") return { attrs, end: i + 2, selfClosing: true, tail: ws };
    if (s[i] === "{") {
      const j = readBraces(s, i);
      attrs.push({ ws, raw: s.slice(i, j), spread: true });
      i = j;
      continue;
    }
    const name = s.slice(i).match(/^[A-Za-z_][\w:.-]*/)?.[0];
    if (!name) return null;
    i += name.length;
    let value = null;
    if (s[i] === "=") {
      i++;
      if (s[i] === '"' || s[i] === "'") {
        const q = s[i];
        const j = s.indexOf(q, i + 1);
        value = s.slice(i, j + 1);
        i = j + 1;
      } else if (s[i] === "{") {
        const j = readBraces(s, i);
        value = s.slice(i, j);
        i = j;
      }
    }
    attrs.push({ ws, name, value });
  }
  return null;
}

const lit = (v) => (v && v[0] === '"' ? v.slice(1, -1) : v && /^\{-?\d+(\.\d+)?\}$/.test(v) ? v.slice(1, -1) : v && /^\{"[^"]*"\}$/.test(v) ? v.slice(2, -2) : undefined);
const str = (x) => `"${x}"`;

function mapSpace(a) {
  const v = lit(a.value);
  if (v === undefined) return;
  if (["xs", "sm", "md", "lg", "xl", "auto"].includes(v)) return;
  if (v in SPACE) a.value = str(SPACE[v]);
}

function transform(tag, attrs, ctx) {
  let newTag = tag === "Group" ? ctx.rowName : (TAGS[tag] ?? tag);
  const out = [];
  for (const a of attrs) {
    if (a.spread) { out.push(a); continue; }
    const v = lit(a.value);
    if (SPACE_PROPS.has(a.name)) mapSpace(a);
    if (["Stack", "Group", "Box", "SimpleGrid", "Center", "Container", "Text", "Title", "Button", "UnstyledButton", "Badge", "Anchor"].includes(tag)) {
      if (a.name === "w" && v === "100%") a.value = str("full");
      if (a.name === "c" && v !== undefined && v in TONE) { a.name = "tone"; a.value = str(TONE[v]); }
      if (a.name === "fw" && v !== undefined && v in WEIGHT) { a.name = "weight"; a.value = str(WEIGHT[v]); }
      if (a.name === "lh" && v === "1") a.value = str("tight");
    }
    if (tag === "Text" || tag === "Title" || tag === "Anchor") {
      if (a.name === "size" && v !== undefined && v in TEXT_SIZE) a.value = str(TEXT_SIZE[v]);
      if (a.name === "fz" && v !== undefined && v in FZ) { a.name = "size"; a.value = str(FZ[v]); }
      if (a.name === "span" && a.value === null) { a.name = "as"; a.value = str("span"); }
      if (a.name === "inherit" && a.value === null) { a.name = "size"; a.value = str("inherit"); }
    }
    if (tag === "SimpleGrid") {
      if (a.name === "spacing") { a.name = "gap"; mapSpace(a); }
      if (a.name === "verticalSpacing") { a.name = "rowGap"; mapSpace(a); }
    }
    if (tag === "Container" && a.name === "pb" && v === "120") { a.name = "dock"; a.value = null; }
    if (["Button", "ActionIcon", "Badge", "CloseButton"].includes(tag)) {
      if (a.name === "variant" && v !== undefined && v in VARIANT) a.value = str(VARIANT[v]);
      if (a.name === "color" && v !== undefined && v in COLOR) a.value = str(COLOR[v]);
      if (a.name === "size" && v !== undefined && v in BUTTON_SIZE) a.value = str(BUTTON_SIZE[v]);
      if (a.name === "radius" && v === "xl") continue;
      if (tag === "Badge" && a.name === "tt" && v === "none") { a.name = "caps"; a.value = "{false}"; }
      if (a.name === "component" && a.value === "{Link}") { newTag = tag === "Button" ? "ButtonLink" : newTag; ctx.needButtonLink ||= tag === "Button"; continue; }
    }
    if (tag === "SegmentedControl" && a.name === "radius" && v === "xl") a.value = str("capsule");
    if (a.name === "component" && !["Button", "Anchor"].includes(tag) && a.value !== null) a.name = "as";
    if (tag === "Anchor" && a.name === "component" && v === "button") { newTag = "TextButton"; ctx.needTextButton = true; continue; }
    if (tag === "Anchor" && a.name === "component" && a.value === "{Link}") continue;
    out.push(a);
  }
  return { newTag, attrs: out };
}

const emit = (attrs) => attrs.map((a) => a.ws + (a.spread ? a.raw : a.name + (a.value === null ? "" : "=" + a.value))).join("");

function rewriteJsx(s, ctx) {
  const names = Object.keys(CORE).filter((n) => ctx.imported.has(n));
  if (!names.length) return s;
  const re = new RegExp(`<(/?)(${names.join("|")})(?=[\\s>/])`, "g");
  let out = "", last = 0, m;
  const closeMap = [];
  while ((m = re.exec(s))) {
    const [all, slash, tag] = m;
    if (slash) {
      // closing tag: rename like its opener
      const opener = closeMap.findLast((o) => o.tag === tag && !o.closed);
      const newTag = opener ? opener.newTag : tag === "Group" ? ctx.rowName : (TAGS[tag] ?? tag);
      if (opener) opener.closed = true;
      out += s.slice(last, m.index) + `</${newTag}`;
      last = m.index + all.length;
      continue;
    }
    const parsed = readTag(s, m.index + all.length);
    if (!parsed) continue;
    const { newTag, attrs } = transform(tag, parsed.attrs, ctx);
    out += s.slice(last, m.index) + `<${newTag}` + emit(attrs) + parsed.tail + (parsed.selfClosing ? "/>" : ">");
    if (!parsed.selfClosing) closeMap.push({ tag, newTag, closed: false });
    last = parsed.end;
    re.lastIndex = parsed.end;
  }
  return out + s.slice(last);
}

// ---------- imports ----------

function rel(file, target) {
  let r = path.relative(path.dirname(file), path.join(UI, target));
  if (!r.startsWith(".")) r = "./" + r;
  return r;
}

let touched = 0;
for (const file of files) {
  if (only.length && !only.some((o) => file.includes(o))) continue;
  let s = fs.readFileSync(file, "utf8");
  const before = s;
  const ctx = { imported: new Set(), rowName: /\bRow\b/.test(s) ? "Inline" : "Row" };
  const adds = new Map(); // module -> Set(names)
  const add = (mod, name) => (adds.get(mod) ?? adds.set(mod, new Set()).get(mod)).add(name);

  s = s.replace(/import\s*\{([^}]*)\}\s*from\s*"@mantine\/(core|hooks|notifications)";\n/g, (all, list, pkg) => {
    const keep = [];
    for (const raw of list.split(",").map((x) => x.trim()).filter(Boolean)) {
      const isType = raw.startsWith("type ");
      const name = raw.replace(/^type\s+/, "").split(/\s+as\s+/)[0];
      const table = pkg === "core" ? CORE : pkg === "hooks" ? HOOKS : {};
      if (pkg === "notifications" && name === "notifications") { add("toast.tsx", "showToast"); add("toast.tsx", "hideToast"); add("toast.tsx", "updateToast"); ctx.toasts = true; continue; }
      if (!isType && table[name] && !raw.includes(" as ")) {
        const [mod, newName] = table[name];
        add(mod, newName);
        if (pkg === "core") ctx.imported.add(name);
        else if (newName !== name) ctx.renameHook = [...(ctx.renameHook ?? []), [name, newName]];
      } else keep.push(raw);
    }
    return keep.length ? `import { ${keep.join(", ")} } from "@mantine/${pkg}";\n` : "";
  });
  if (s === before) continue;

  s = rewriteJsx(s, ctx);
  if (ctx.needButtonLink) add("Button.tsx", "ButtonLink");
  if (ctx.needTextButton) add("TextLink.tsx", "TextButton");
  if (ctx.toasts) {
    s = s.replace(/notifications\.show\(/g, "showToast(").replace(/notifications\.hide\(/g, "hideToast(").replace(/notifications\.update\(/g, "updateToast(");
    s = s.replace(/(showToast\(\{[^}]*?)color: "red"/g, '$1color: "alert"').replace(/(showToast\(\{[^}]*?)color: "orange"/g, '$1color: "warn"');
  }
  // Group/UnstyledButton/… used as values (not JSX) keep their old names: rename bare identifiers too.
  for (const [from, to0] of Object.entries(TAGS)) { const to = from === "Group" ? ctx.rowName : to0; if (ctx.imported.has(from)) s = s.replace(new RegExp(`\\b${from}\\b(?!\\.)`, "g"), (x, off) => (s.slice(Math.max(0, off - 1), off) === "<" || s.slice(Math.max(0, off - 2), off) === "</" ? x : to)); }
  // Drop imports a file no longer uses.
  if (ctx.rowName !== "Row" && adds.get("layout.tsx")?.delete("Row")) adds.get("layout.tsx").add("Row as Inline");
  const lines = [...adds].map(([mod, names]) => {
    const file2 = rel(file, mod);
    if (file.startsWith(UI + path.sep) && path.dirname(file) === UI) return `import { ${[...names].sort().join(", ")} } from "./${mod}";`;
    return `import { ${[...names].sort().join(", ")} } from "${file2}";`;
  });
  // Insert after the last import line.
  const importEnd = [...s.matchAll(/^import[^;]*;\n/gm)].pop();
  const at = importEnd ? importEnd.index + importEnd[0].length : 0;
  s = s.slice(0, at) + lines.map((l) => l + "\n").join("") + s.slice(at);
  fs.writeFileSync(file, s);
  touched++;
}
console.log(`files rewritten: ${touched}`);

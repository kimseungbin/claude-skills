/**
 * Lists the parts of apps/web/src/ui/ the styleguide (/admin/styleguide)
 * never draws. A part is a component ui/ exports (a capitalized function or
 * constant from a .tsx file); it's drawn when apps/web/src/styleguide/ renders
 * it (`<Name`). A part with nothing to see (a provider, a portal) is listed in
 * `UNDRAWN` with why. `npm run check` runs it; it exits 1 on a part neither
 * drawn nor listed, so a new part comes with its styleguide page.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// ADAPT: the app's src folder (the parts are in ui/, the styleguide in styleguide/).
const root = new URL(process.env.SRC ?? "../apps/web/src/", import.meta.url).pathname;

/** Parts with nothing of their own to look at, and why. */
const UNDRAWN: Record<string, string> = {
  Portal: "moves its children to <body>; draws nothing",
  VisuallyHidden: "read by screen readers only",
  LeaveGuard: "asks before leaving a page with unsaved work; draws the browser's own prompt",
  PullToRefresh: "mounted once at the app's root (__root.tsx), the styleguide's page included; draws only while a finger pulls the page down from its top",
  HeroSlot: "a context: where `StepScreen` portals a `Band`; the band page draws the band itself",
  CtaSlot: "a context: where `StepScreen` pins a `StickyCTA` drawn in its content; the step-screen page draws that",
};

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith(".tsx") ? [path.join(dir, e.name)] : []));

const parts = new Map<string, string>();
for (const file of readdirSync(path.join(root, "ui")).filter((f) => f.endsWith(".tsx"))) {
  for (const [, name] of readFileSync(path.join(root, "ui", file), "utf8").matchAll(/^export (?:function|const) ([A-Z][a-z]\w*)/gm)) parts.set(name!, file);
}

const drawn = new Set(files(path.join(root, "styleguide")).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/<([A-Z]\w*)[\s/>]/g)].map(([, name]) => name!)));

const missing = [...parts].filter(([name]) => !drawn.has(name) && !(name in UNDRAWN));
const stale = Object.keys(UNDRAWN).filter((name) => !parts.has(name) || drawn.has(name));

if (stale.length) console.log(`Styleguide: UNDRAWN lists parts ui/ no longer exports or the styleguide now draws: ${stale.join(", ")}`);
if (missing.length) {
  console.error(`Styleguide: ${missing.length} of ${parts.size} ui/ parts never drawn\n${missing.map(([name, file]) => `  ${name} (ui/${file})`).join("\n")}`);
  process.exit(1);
}
console.log(`Styleguide: all ${parts.size} ui/ parts drawn or listed`);

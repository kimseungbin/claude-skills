/**
 * WCAG 2.1 contrast for what the web app draws, light and dark, in every
 * look a member can pick: each 강조 색 (every band paint), each 색감 (vivid,
 * calm, mono) and, under vivid's 배색, every hue a harmony can turn a card
 * to. Values come from apps/web/src/ui/tokens.values.ts as the browser
 * resolves them; a translucent fill is composited over the surface below it
 * and look/'s color-mix() and oklch() are computed as CSS does, so a ratio
 * is the one a reader sees. `npm run check` runs it: it exits 1 on a pair
 * below its floor that isn't in `KNOWN`, with the pair and its ratio.
 *
 * Floors: 4.5:1 (AA) for text; 3:1 for what WCAG 1.4.11 holds to the
 * non-text floor (a control's fill against the page, disabled text).
 *
 * ADAPT, all marked below: where the values module is (it exports LIGHT, DARK and HUES), where
 * the runtime looks come from (here: the band paints a member picks as 강조 색, parsed from
 * ui/homeBackground.ts), how a look derives its accent family (`accentOf`, mirroring
 * look/accent.css.ts) and its card tints (`harmony`, mirroring look/palette.css.ts), and the
 * pairs. The color math (hex, rgb, oklch, color-mix in oklab/srgb, compositing) is general.
 * Start with `--list` to write today's failures into check-contrast.known.json.
 */
import { readFileSync } from "node:fs";
// ADAPT: the values module.
import { DARK, HUES, LIGHT } from "../apps/web/src/ui/tokens.values.ts";

type Rgba = [number, number, number, number];
const TEXT = 4.5;
const NON_TEXT = 3;

// ---------- colors as CSS computes them ----------

const toLinear = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (c: number) => Math.min(255, Math.max(0, c));

function oklabToRgb(L: number, a: number, b: number): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    clamp(fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
    clamp(fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
    clamp(fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)),
  ];
}

function rgbToOklab([r, g, b]: Rgba): [number, number, number] {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363015228 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** A color as tokens and look/ write one: hex, rgb(), oklch(), or color-mix() of two. */
function parse(value: string): Rgba {
  const v = value.trim();
  const hex = v.match(/^#([0-9a-f]{3,8})$/i)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
    const [r = 0, g = 0, b = 0, a = 255] = (full.match(/../g) ?? []).map((h) => parseInt(h, 16));
    return [r, g, b, a / 255];
  }
  if (v === "transparent") return [0, 0, 0, 0];
  const rgb = v.match(/^rgba?\(([^)]+)\)$/)?.[1];
  if (rgb) {
    const [r = 0, g = 0, b = 0, a = 1] = rgb.split(/[\s,/]+/).filter(Boolean).map(Number);
    return [r, g, b, a];
  }
  const lch = v.match(/^oklch\(([^)]+)\)$/)?.[1];
  if (lch) {
    const [L = 0, C = 0, H = 0, A = 1] = lch.split(/[\s/]+/).filter(Boolean).map(Number);
    const h = (H * Math.PI) / 180;
    return [...oklabToRgb(L, C * Math.cos(h), C * Math.sin(h)), A];
  }
  const mix = v.match(/^color-mix\(in (oklab|srgb), (.+?)(?: (\d+)%)?, (.+?)(?: (\d+)%)?\)$/);
  if (mix) {
    const [, space, first, p1, second, p2] = mix;
    const a = parse(first!);
    const b = parse(second!);
    const wb = p2 !== undefined ? Number(p2) / 100 : p1 !== undefined ? 1 - Number(p1) / 100 : 0.5;
    const wa = 1 - wb;
    const alpha = a[3] * wa + b[3] * wb;
    if (alpha === 0) return [0, 0, 0, 0];
    // Premultiplied, as CSS mixes.
    const pa = space === "oklab" ? rgbToOklab(a) : ([a[0], a[1], a[2]] as const);
    const pb = space === "oklab" ? rgbToOklab(b) : ([b[0], b[1], b[2]] as const);
    const ch = [0, 1, 2].map((i) => (pa[i]! * a[3] * wa + pb[i]! * b[3] * wb) / alpha);
    return space === "oklab" ? [...oklabToRgb(ch[0]!, ch[1]!, ch[2]!), alpha] : [ch[0]!, ch[1]!, ch[2]!, alpha];
  }
  throw new Error(`not a color: ${value}`);
}

const over = (top: Rgba, below: Rgba): Rgba => {
  const a = top[3];
  return [top[0] * a + below[0] * (1 - a), top[1] * a + below[1] * (1 - a), top[2] * a + below[2] * (1 - a), 1];
};
const luminance = ([r, g, b]: Rgba) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
const ratio = (fg: Rgba, bg: Rgba) => {
  const [a, b] = [luminance(fg), luminance(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

// ---------- the looks ----------

type Scheme = "light" | "dark";
const tokens = { light: LIGHT, dark: { ...LIGHT, ...DARK } };

// ADAPT: the looks a person can pick.
/** Every band paint's color at its top edge (`PAINTS` in ui/homeBackground.ts): a 강조 색; `neutral` for the greys. */
const paints = [...readFileSync(new URL("../apps/web/src/ui/homeBackground.ts", import.meta.url), "utf8").matchAll(/^\s+"?([\w-]+)"?: (solid|gradient)\("(#[0-9A-Fa-f]{6})"(?:, (true))?/gm)].map(([, name, , top, neutral]) => ({
  name: name!,
  top: top!,
  neutral: neutral === "true",
}));

// ADAPT: how a surface that repaints the text tokens (a hero, a band) fills what's on it, in percent of black over its paint.
const BAND_TINT = { rest: 16, over: 24 };

/**
 * What's read on such a surface, over every paint it takes: white on the
 * paint, on a button or tile, and on a button on a tile, at rest and
 * pressed; and the primary action, its white fill with the paint as its ink.
 * Give a gradient each of its stops: between two, its light never passes
 * the lighter one's.
 */
function bandPairs(): Pair[] {
  const { white, black } = LIGHT.color;
  const tint = (percent: number, over: string) => `color-mix(in srgb, ${black} ${percent}%, ${over})`;
  return paints.flatMap(({ name, top }) => {
    const tile = tint(BAND_TINT.rest, top);
    return [
      { what: `band(${name}): white on the paint`, fg: white, bg: top, min: TEXT },
      { what: `band(${name}): white on a button or tile`, fg: white, bg: tile, min: TEXT },
      { what: `band(${name}): white on one pressed`, fg: white, bg: tint(BAND_TINT.over, top), min: TEXT },
      { what: `band(${name}): white on a tile's button`, fg: white, bg: tint(BAND_TINT.rest, tile), min: TEXT },
      { what: `band(${name}): white on a tile's button, pressed`, fg: white, bg: tint(BAND_TINT.over, tile), min: TEXT },
      { what: `band(${name}): the primary action`, fg: top, bg: white, min: TEXT },
    ];
  });
}

// ADAPT: mirror how your look layer derives its accent.
/** The accent family look/accent.css.ts makes of a band, in a scheme. */
function accentOf(band: string, neutral: boolean, scheme: Scheme) {
  const t = tokens[scheme].color;
  const base = neutral ? t.text : band;
  const fill = scheme === "dark" ? `color-mix(in oklab, ${base}, ${t.white} 10%)` : base;
  return {
    fill,
    fillInk: neutral ? t.page : t.white,
    tint: `color-mix(in srgb, ${base} 14%, transparent)`,
    tintInk: scheme === "dark" ? `color-mix(in oklab, ${base}, ${t.white} 35%)` : `color-mix(in oklab, ${base}, ${t.black} 22%)`,
  };
}

/** Vivid's card tint turned to hue `h` (look/palette.css.ts, `data-harmony`). */
const harmony = (h: number, scheme: Scheme) =>
  scheme === "light"
    ? { tint: `oklch(0.925 0.075 ${h})`, tintInk: `oklch(0.4 0.15 ${h})`, fill: `oklch(0.53 0.15 ${h})` }
    : { tint: `oklch(0.31 0.085 ${h})`, tintInk: `oklch(0.86 0.09 ${h})`, fill: `oklch(0.55 0.14 ${h})` };

type Pair = { what: string; fg: string; bg: string; base?: string; min: number };

// ADAPT: the pairs your parts draw.
function pairs(scheme: Scheme): Pair[] {
  const t = tokens[scheme];
  const c = t.color;
  const list: Pair[] = [];
  for (const fg of ["text", "textSecondary", "placeholder"] as const)
    for (const bg of ["page", "panel", "panelHover"] as const) list.push({ what: `color.${fg} on color.${bg}`, fg: c[fg], bg: c[bg], min: TEXT });
  list.push({ what: "color.disabledInk on color.disabled", fg: c.disabledInk, bg: c.disabled, base: c.panel, min: NON_TEXT });
  for (const bg of ["page", "panel"] as const) list.push({ what: `color.separator on color.${bg}`, fg: c.separator, bg: c[bg], min: NON_TEXT });
  for (const fam of ["done", "alert", "warn"] as const) {
    const f = t[fam];
    list.push({ what: `${fam}.fillInk on ${fam}.fill`, fg: f.fillInk, bg: f.fill, min: TEXT });
    list.push({ what: `${fam}.tintInk on ${fam}.tint`, fg: f.tintInk, bg: f.tint, base: c.panel, min: TEXT });
    for (const bg of ["page", "panel"] as const) list.push({ what: `${fam}.text on color.${bg}`, fg: f.text, bg: c[bg], min: TEXT });
  }
  for (const h of HUES) {
    const f = t.hue[h];
    list.push({ what: `hue.${h}.tintInk on hue.${h}.tint`, fg: f.tintInk, bg: f.tint, base: c.panel, min: TEXT });
    list.push({ what: `hue.${h}.fillInk on hue.${h}.fill`, fg: f.fillInk, bg: f.fill, min: TEXT });
  }
  for (const p of paints) {
    const a = accentOf(p.top, p.neutral, scheme);
    list.push({ what: `accent(${p.name}).fillInk on fill`, fg: a.fillInk, bg: a.fill, min: TEXT });
    for (const base of ["page", "panel"] as const) list.push({ what: `accent(${p.name}).tintInk on tint over color.${base}`, fg: a.tintInk, bg: a.tint, base: c[base], min: TEXT });
    list.push({ what: `accent(${p.name}).fill against color.page`, fg: a.fill, bg: c.page, min: NON_TEXT });
  }
  // 흑백 draws every accent in the text's color, with the page's color on it.
  const mono = accentOf("", true, scheme);
  list.push({ what: "accent(흑백).fillInk on fill", fg: mono.fillInk, bg: mono.fill, min: TEXT });
  for (let h = 0; h < 360; h += 5) {
    const v = harmony(h, scheme);
    list.push({ what: `harmony(${h}°).tintInk on tint`, fg: v.tintInk, bg: v.tint, base: c.panel, min: TEXT });
    list.push({ what: `harmony(${h}°).white on fill`, fg: c.white, bg: v.fill, min: TEXT });
  }
  // calm and mono tint every card with the panel and write on it in the text's color: covered by color.text on color.panel.
  return list;
}

/**
 * Pairs below their floor today, each a design decision rather than a slip:
 * the check fails only on a pair not listed. Shrink this as they're decided;
 * a pair that passes but is still listed is reported, so the list can't go stale.
 */
const KNOWN = new Set<string>(JSON.parse(readFileSync(new URL("./check-contrast.known.json", import.meta.url), "utf8")) as string[]);

const failures: string[] = [];
const fixed: string[] = [];
let checked = 0;
for (const scheme of ["light", "dark"] as const) {
  const page = parse(tokens[scheme].color.page);
  for (const { what, fg, bg, base, min } of [...pairs(scheme), ...bandPairs()]) {
    const under = base ? over(parse(base), page) : page;
    const ground = over(parse(bg), under);
    const ink = over(parse(fg), ground);
    const r = ratio(ink, ground);
    const key = `${scheme}: ${what}`;
    checked++;
    if (r < min && !KNOWN.has(key)) failures.push(`  ${key}: ${r.toFixed(2)}:1 (needs ${min}:1)`);
    if (r >= min && KNOWN.has(key)) fixed.push(`  ${key}: ${r.toFixed(2)}:1`);
  }
}

if (process.argv.includes("--list")) {
  for (const scheme of ["light", "dark"] as const) {
    const page = parse(tokens[scheme].color.page);
    for (const { what, fg, bg, base, min } of [...pairs(scheme), ...bandPairs()]) {
      const under = base ? over(parse(base), page) : page;
      const ground = over(parse(bg), under);
      if (ratio(over(parse(fg), ground), ground) < min) console.log(JSON.stringify(`${scheme}: ${what}`) + ",");
    }
  }
  process.exit(0);
}
if (fixed.length) console.log(`Contrast: ${fixed.length} pairs in check-contrast.known.json pass now; take them out:\n${fixed.join("\n")}`);
if (failures.length) {
  console.error(`Contrast: ${failures.length} of ${checked} pairs below their floor\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`Contrast: ${checked} pairs checked in light and dark, ${KNOWN.size} known below their floor (scripts/check-contrast.known.json)`);

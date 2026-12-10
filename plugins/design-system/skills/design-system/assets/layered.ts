/**
 * `rule` in the cascade layer `layer` (ui/layers.css.ts): every style names
 * its layer, so which rule wins never depends on the order chunks load in.
 * `style(layered(components, {...}))`, `globalStyle(sel, layered(base, {...}))`.
 */
export const layered = <const R extends object>(layer: string, rule: R): R => ({ "@layer": { [layer]: rule } }) as R;

/** Each of a recipe's variant rules in `layer`: `size: layeredEach(components, { sm: {...}, md: {...} })`. */
export const layeredEach = <R extends Record<string, object>>(layer: string, rules: R): R =>
  Object.fromEntries(Object.entries(rules).map(([key, rule]) => [key, layered(layer, rule)])) as R;

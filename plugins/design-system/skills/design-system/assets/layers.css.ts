import { globalLayer } from "@vanilla-extract/css";

/*
 * The cascade's layers, in order: a later layer wins over an earlier one
 * whatever the selectors' specificity, so a feature's rule beats a part's and
 * a utility prop (`gap="sm"`) beats both, however the bundler orders the
 * chunks' CSS. index.html states the order before any stylesheet loads (the
 * minifier drops these names' own empty statements). Every rule names its
 * layer: `style(layered(components, {...}))`.
 */
export const reset = globalLayer("reset");
export const tokens = globalLayer("tokens");
export const base = globalLayer("base");
export const layout = globalLayer("layout");
export const components = globalLayer("components");
export const features = globalLayer("features");
export const utilities = globalLayer("utilities");

/**
 * Design-system lint rules, as an oxlint JS plugin (ESLint-compatible API):
 *   no-raw-color                 colors are tokens; data colors are listed in the config's overrides, with why
 *   style-sets-vars              an element's `style` only sets CSS variables
 *   clickable-through-primitive  outside the parts folder, what's clicked or typed into is a part
 *
 * oxlint.config.ts:
 *   jsPlugins: ["./lint/design.ts"],
 *   rules: { "design/no-raw-color": "error", "design/style-sets-vars": "error", "design/clickable-through-primitive": "error" },
 *   overrides: [
 *     { files: ["src/ui/tokens.css.ts", "src/ui/tokens.values.ts", "src/look/**"], rules: { "design/no-raw-color": "off" } },
 *     { files: ["src/ui/**"], rules: { "design/clickable-through-primitive": "off" } },
 *   ]
 * Start them as "warn" while migrating, so agents can check their folders; turn them to "error" once the old library is gone.
 * ADAPT: the messages name this app's parts and tokens.
 */

type Node = { type: string; [key: string]: unknown };
type Attribute = { type: "JSXAttribute"; name: { name: string }; value: Node | null } | { type: "JSXSpreadAttribute" };
type Context = { filename: string; report: (report: { node: unknown; message: string }) => void };

/** A color written out: hex, or rgb/hsl/oklch/oklab with numbers for channels. */
const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/;

/**
 * Colors come from the tokens (`vars` in ui/tokens.css.ts), named by what
 * they mean, so a color changes in one place and every look (질감, 색감,
 * 강조 색, dark) reaches it. Only the token file and look/, which give the
 * tokens their values, write a color out; a feature whose colors are its
 * data (a game's pieces, a face's skin) is listed in oxlint.config.ts.
 */
const noRawColor = {
  meta: { type: "problem" as const },
  create(context: Context) {
    const check = (node: unknown, text: string) => {
      if (RAW_COLOR.test(text)) context.report({ node, message: "Name a color by its token (vars.color.text, vars.accent.fill, vars.hue.teal.tint …), or mix one from tokens (color-mix(in srgb, ${vars.color.black} 12%, transparent)); a color of the feature's own data goes in oxlint.config.ts's list." });
    };
    return {
      Literal(node: Node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node: Node & { value: { raw: string } }) {
        check(node, node.value.raw);
      },
    };
  },
};

/**
 * An element's `style` only sets CSS variables (`"--x"`, a vanilla-extract
 * var, `assignInlineVars`): what it looks like lives in a *.css.ts, against
 * the tokens, where it's checked; a value only known at run time (a drag's
 * offset, a share's width) reaches it through a variable.
 */
const styleSetsVars = {
  meta: { type: "problem" as const },
  create(context: Context) {
    return {
      JSXAttribute(node: { name: { name: string }; value: Node | null }) {
        if (node.name.name !== "style" || node.value?.type !== "JSXExpressionContainer") return;
        const expression = node.value.expression as Node;
        if (expression.type !== "ObjectExpression") return;
        for (const property of expression.properties as Node[]) {
          if (property.type !== "Property" || property.computed) continue;
          const key = property.key as Node;
          const name = key.type === "Identifier" ? (key.name as string) : key.type === "Literal" ? String(key.value) : "";
          if (!name.startsWith("--")) context.report({ node: property, message: `style sets only CSS variables; move \`${name}\` into the component's *.css.ts (a variable carries a value known only at run time).` });
        }
      },
    };
  },
};

/** The HTML elements a person clicks or types into. */
const CLICKABLE_ELEMENTS = new Set(["a", "button", "input", "select", "textarea", "summary"]);

/**
 * Outside ui/, what a person clicks or types into comes from ui/'s parts
 * (Button, PlainButton, TextLink, TextInput, Switch …), never a raw element
 * or an onClick on a div: those carry React Aria's press, focus and keyboard
 * handling and the tokens' look. ui/ itself draws the raw elements and
 * doesn't switch the rule on.
 */
const clickableThroughPrimitive = {
  meta: { type: "problem" as const },
  create(context: Context) {
    return {
      JSXOpeningElement(node: { name: Node; attributes: Attribute[] }) {
        if (node.name.type !== "JSXIdentifier") return;
        const name = node.name.name as string;
        if (name[0] !== name[0]?.toLowerCase()) return;
        const onClick = node.attributes.some((a) => a.type === "JSXAttribute" && a.name.name === "onClick");
        if (CLICKABLE_ELEMENTS.has(name) || onClick)
          context.report({
            node,
            message: `Use a part from ui/ (Button, PlainButton, TextLink, TextAnchor, TextInput, Switch …) instead of <${name}>${onClick ? " with onClick" : ""}: it brings React Aria's press and keyboard handling and the tokens' look.`,
          });
      },
    };
  },
};

export default {
  meta: { name: "design" },
  rules: { "no-raw-color": noRawColor, "style-sets-vars": styleSetsVars, "clickable-through-primitive": clickableThroughPrimitive },
};

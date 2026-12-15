import css from "./tokens.css?raw";

/**
 * The values in tokens.css, for the few places that cannot use a CSS variable:
 * the branding colour pickers and the print window.
 */
function readBlocks(selector) {
  const blocks = css.matchAll(/^([^\s{][^{]*)\{([^}]*)\}/gm);
  const tokens = {};
  for (const [, name, body] of blocks) {
    const selectors = name.replace(/\/\*[\s\S]*?\*\//g, "").split(",");
    if (!selectors.some((item) => item.trim() === selector)) continue;
    for (const [, key, value] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) tokens[key] = value.trim();
  }
  return tokens;
}

function resolve(tokens) {
  const read = (value) => {
    const alias = /^var\((--[\w-]+)\)$/.exec(value);
    return alias ? read(tokens[alias[1]]) : value;
  };
  return Object.fromEntries(Object.entries(tokens).map(([key, value]) => [key, read(value)]));
}

const light = readBlocks(":root");

export const LIGHT_TOKENS = resolve(light);
export const DARK_TOKENS = resolve({ ...light, ...readBlocks(".dark") });

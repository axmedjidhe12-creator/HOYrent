/**
 * Blocks colour values and Tailwind palette classes in components. Colours come
 * from src/styles/tokens.css through the semantic names (bg-primary, text-muted-foreground).
 */
const HEX = /(?<![\w&/-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/i
const COLOR_FUNCTION = /(?<![a-z])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(/i

const PREFIX =
  '(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|inset-ring|fill|stroke|from|via|to|outline|divide|shadow|inset-shadow|drop-shadow|decoration|accent|caret|placeholder)'
const PALETTE =
  'slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const PALETTE_CLASS = new RegExp(`(?<![\\w-])${PREFIX}-(?:(?:${PALETTE})-\\d{2,3}|white|black)(?![\\w-])`)
const NAMED_ARBITRARY = new RegExp(
  `(?<![\\w-])${PREFIX}-\\[(?:color:)?(?:${PALETTE}|white|black|grey|navy|brown|gold|silver|magenta)\\b`
)

const CHECKS = [
  [PALETTE_CLASS, 'palette'],
  [NAMED_ARBITRARY, 'arbitrary'],
  [HEX, 'raw'],
  [COLOR_FUNCTION, 'raw'],
]

/** A bare "#abc" used as a link target or selector is an id, not a colour. */
const LINK_ATTRIBUTES = new Set(['href', 'to', 'id', 'xlinkHref'])

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Use the design tokens in src/styles/tokens.css instead of raw colours' },
    schema: [],
    messages: {
      raw: '"{{match}}" is a raw colour. Use a token from src/styles/tokens.css (see BRAND_UI_GUIDE.md).',
      palette: '"{{match}}" is a Tailwind palette colour. Use a semantic class such as bg-primary or text-muted-foreground.',
      arbitrary: '"{{match}}" is an arbitrary colour class. Use a semantic class such as bg-primary or text-muted-foreground.',
    },
  },
  create(context) {
    function check(node, text) {
      if (node.parent?.type === 'JSXAttribute' && LINK_ATTRIBUTES.has(node.parent.name.name)) return
      for (const [pattern, messageId] of CHECKS) {
        const found = pattern.exec(text)
        if (!found) continue
        context.report({ node, messageId, data: { match: found[0] } })
        return
      }
    }

    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value)
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw)
      },
    }
  },
}

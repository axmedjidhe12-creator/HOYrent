import config from './eslint.config.js'

/** Only the brand rule, for `npm run lint:brand`. */
export default config.map((entry) => ({
  ...entry,
  linterOptions: { reportUnusedDisableDirectives: 'off' },
  ...(entry.rules && {
    rules: Object.fromEntries(Object.entries(entry.rules).filter(([name]) => name.startsWith('brand/'))),
  }),
}))

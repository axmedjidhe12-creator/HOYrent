# HooyRent brand and UI guide

For developers who change the HooyRent frontend. It covers where colours live, how to use the shared components, and what to check before you open a pull request.

The running app has a live sample of every token and component at `/style-guide`.

## The five rules

1. **Colours come from tokens.** Only `frontend/src/styles/tokens.css` holds colour values. Components use semantic classes such as `bg-primary` or `text-muted-foreground`.
2. **Never put white text on orange.** Labels on orange are navy, in light and dark mode.
3. **One orange button per view.** Orange marks the main action. Everything else is `outline`, `secondary` or `ghost`.
4. **Orange text uses `text-accent-text`.** `--primary` is too pale to read on white.
5. **Colour never carries meaning alone.** A status has a label, and a chart with several series has a legend.

## Token architecture

Colours pass through three layers:

| Layer | File | Holds |
|---|---|---|
| Values | `frontend/src/styles/tokens.css` | Each colour, once for light (`:root`) and once for dark (`.dark`) |
| Tailwind names | `frontend/src/index.css` (`@theme inline`) | `--color-*` names that turn a token into classes, plus type scale and radius |
| Components | `frontend/src/components/` | Semantic classes only |

`.theme-light` and `.theme-dark` fix one panel to a theme, whatever the page uses. The footer is an example.

### Main tokens

| Token | Class | Light | Dark | Use for |
|---|---|---|---|---|
| `--background` | `bg-background` | `#FFFFFF` | `#0C1020` | Page |
| `--background-subtle` | `bg-background-subtle` | `#F4F6FA` | `#11172B` | Card headers, caption bands, sidebar |
| `--card` | `bg-card` | `#FFFFFF` | `#141B33` | Cards |
| `--muted-surface` | `bg-muted` | `#EEF1F8` | `#1B2440` | Hover, selected rows |
| `--foreground` | `text-foreground` | `#161C2E` | `#F4F6FA` | Main text |
| `--foreground-secondary` | `text-foreground-secondary` | `#475467` | `#B4BCD0` | Supporting text; small text on a tinted panel |
| `--foreground-muted` | `text-muted-foreground` | `#646E83` | `#8D97B0` | Hints, captions |
| `--primary` | `bg-primary` | `#F97316` | `#F97316` | Main action |
| `--primary-foreground` | `text-primary-foreground` | `#161C2E` | `#161C2E` | Label on orange |
| `--secondary` | `bg-secondary` | `#161C2E` | `#232C47` | Navy fill, active filter |
| `--accent-text` | `text-accent-text` | `#C2410C` | `#FB923C` | Links and orange text |
| `--accent-text-large` | `text-accent-text-large` | `#EA580C` | `#FB923C` | Orange text of 24px, or 19px bold, and up |
| `--border` | `border` | `#E3E7EF` | `#2A3558` | Dividers and card edges (decorative) |
| `--border-input` | `border-input` | `#818B9F` | `#616E94` | Edges of form controls |
| `--disabled` | `bg-disabled` | `#E4E7EC` | `#1E2748` | Filled buttons that are off; label in `text-disabled-foreground` |
| `--overlay` | `bg-overlay/60` | `#0C1020` | `#0C1020` | Behind dialogs and sheets |
| `--ring` | automatic | `#EA580C` | `#FB923C` | Focus outline |

Status colours come in pairs, `success`, `warning`, `danger` and `info`, each with a `-subtle` background. Use them through `StatusBadge`. Destructive buttons use `--danger-solid`.

Shadows are tokens too: `shadow-sm` for cards, `shadow-md` for menus, `shadow-lg` for dialogs and toasts. In dark mode only `shadow-lg` is visible; lighter surfaces and borders show the rest.

### Changing or adding a token

1. Set the value in `tokens.css`, for both light and dark.
2. For a new token, map it in the `@theme inline` block of `index.css`.
3. If the token is one of the branding colours, make the same change in `backend/utils/brandingHelpers.js`. The API sends those values as defaults, and a mismatch is treated as a colour the client chose.
4. Check contrast in both themes (see below).

Clients can override some colours in **Settings → General**. Those overrides are written on `<html>` at runtime, so a component that uses a fixed colour will ignore the client's branding. Contrast is verified for the default colours only.

JavaScript that cannot use a CSS variable, such as a colour picker's default, reads `LIGHT_TOKENS` or `DARK_TOKENS` from `@/styles/tokens`.

## Using the components

### Buttons

| Variant | Use for |
|---|---|
| `default` (orange) | The one main action of the view |
| `secondary` (navy) | A strong second action |
| `outline` | Toolbars, Back, Cancel, Print, Columns |
| `ghost` | Icon buttons and menu rows |
| `destructive` (red) | Delete, Reject, Revoke |
| `link` | Navigation inside text |

While an action runs, put a `Spinner` before the label and keep the label. The button then hides the label behind the spinner, keeps its width and sets `aria-busy`:

```jsx
<Button disabled={saving}>
  {saving ? <Spinner /> : null}
  Save
</Button>
```

A destructive action asks first:

```jsx
const ok = await confirmAction({
  title: "Reject this property?",
  description: "The landlord will see the new status.",
  action: "Reject",
});
if (!ok) return;
```

Import it from `@/lib/confirm`. Do not use `window.confirm`.

### Shared pieces

| Need | Use |
|---|---|
| Status pill | `StatusBadge` with `status`, or with `label` and `tone` |
| Role or verification mark | `RoleBadge`, `VerifiedBadge` |
| Page frame and title | `PageContainer` |
| Titled panel | `ContentPanel`, or the `surface-card` class for a plain box |
| Table | `DataTable`; add `collapseOnMobile` to show cards on phones |
| Dense admin table | `DataTable` with `density="compact"` |
| Three-dot menu of a table row | `RowMenuTrigger` inside `DropdownMenu`; it has the tooltip and the name |
| Sections of one page | `Tabs`, with an orange line under the open tab |
| Filter or range switch in a toolbar | `FilterPills` |
| Form | `SchemaForm` |
| KPI cards | `SectionCards` |
| Empty chart, range pills | `ChartEmpty`, `FilterPills` from `ChartParts` |
| Property photo | `ListingImage`, which has a fallback |
| Logo | `BrandLogo`, `BrandName`, `BrandLockup` |

A new status value needs an entry in `STATUS_TONE` in `StatusBadge.jsx`. Without one it shows as neutral grey.

### Dialogs, sidebar and toasts

- `Dialog` and `AlertDialog` share their look through `lib/dialogStyles.js`. Below 640px they open as a sheet at the bottom of the screen. Put Cancel first and the main action last in the footer.
- The sidebar is a sheet below 640px, an icon rail from 640 to 1023px, and full width from 1024px. The user can open the rail. Its menu pictures are the colour images in `src/assets/nav` (Microsoft Fluent Emoji, MIT licence); a new menu item needs one there, 96 x 96px WebP. Everywhere else, icons come from lucide.
- Call `toast.success`, `toast.error`, `toast.warning` or `toast.info`. Each adds its own icon and left edge colour.

### Print and email

- The Print button of `DataTable` puts the logo at the top of the page, or the client's own logo and name when they are set.
- Emails use `backend/assets/logo-lockup.png`, sent inside the message. If the logo changes, change `frontend/src/lib/logoMark.js` and this picture together.

### Text

Use `text-h1`, `text-h2`, `text-h3`, `text-stat` and `text-price`. Each sets size, line height and weight together. The landing page also has `text-hero` and `text-hero-mobile`.

### KPI cards and charts

- Show a trend arrow only when there is a real earlier period to compare with. Otherwise use a count chip.
- Use `--chart-1` to `--chart-5` in order, and keep a series' colour when filters change.
- Two or more series need a legend. Offer the numbers as a table where you can, because the orange series are pale on white.
- When there is nothing to draw, show `ChartEmpty`.

### Focus

One `:focus-visible` rule in `index.css` draws the outline for the whole app. Do not remove it with `outline-none` unless another element shows the focus.

### Motion

Motion is short and plays once. These classes live in `index.css` and do nothing when the user asks for reduced motion:

| Class | Use for |
|---|---|
| `enter-fade` | A page opening (already in `PageContainer`) |
| `enter-rise` | One panel |
| `enter-stagger` | A grid whose items appear one after another |
| `reveal-on-scroll` | A landing page section below the fold |

## Accessibility and layout

The target is WCAG 2.2 AA:

| What | Minimum contrast |
|---|---|
| Normal text | 4.5:1 |
| Large text (24px, or 19px bold) | 3:1 |
| Edges of form controls, focus outline, icons that carry meaning | 3:1 |

Avoid opacity on text, such as `text-foreground/60`. It lowers contrast in a way the token names hide.

**Known exceptions**

- The orange "Rent" in the logo is 2.8:1 on white. WCAG exempts logos.
- In light mode, `--chart-2` (2.8:1) and `--chart-4` (1.7:1) are below 3:1 on a white card. This is why those charts need a legend or a table.

Pages must not scroll sideways at 360, 768, 1024 or 1440px. Wide tables scroll inside their own container.

## Lint

Run these from `frontend/`:

| Command | Checks |
|---|---|
| `npm run lint:brand` | Colour rules only, in JS, JSX and CSS |
| `npm run lint:css` | Stylelint on the CSS files |
| `npm run lint` | All ESLint rules, then the CSS |

`lint:brand` must pass. `npm run lint` still reports older React and unused-variable errors that have nothing to do with colour.

The rule `brand/no-raw-colors` (`frontend/eslint-rules/no-raw-colors.js`) rejects:

- hex, `rgb()`, `hsl()`, `oklch()`, `color-mix()` and similar values
- Tailwind palette classes such as `bg-indigo-500` or `text-white`
- arbitrary colour classes such as `bg-[#fff]` or `bg-[red]`

When a raw value is unavoidable, disable the rule for that line and say why. The code has two such places: the selectors in `ui/chart.jsx` that match Recharts' own defaults, and the shades mixed from a client's colour in `settings/utils/branding.js`.

## Pull request checklist

- [ ] `npm run lint:brand` and `npm run build` pass
- [ ] No new colour value outside `tokens.css`
- [ ] A changed branding colour is also changed in `backend/utils/brandingHelpers.js`
- [ ] The view has at most one orange button, and its label is navy
- [ ] Destructive actions use `destructive` and `confirmAction`
- [ ] Statuses use `StatusBadge`; new values are in `STATUS_TONE`
- [ ] Viewed in light and dark mode
- [ ] No sideways scroll at 360, 768, 1024 and 1440px
- [ ] New text and control colours meet the contrast table
- [ ] Every control works by keyboard, shows the focus outline and has a name (a label or `aria-label`)
- [ ] Charts with several series have a legend, and an empty state

# Design tokens

Edit [dLite](https://github.com/hopetambala/style-dictionary-dlite) at `tokens/brands/operation-santa.tokens.json`. The catalog and desktop app both use `operation-santa/default`. The app has no editable brand JSON. Use the generated `--tk-dlite-*` custom properties for layout, type, color, spacing, corners, elevation and motion.

## Refresh the app

Run these commands from the repository root.

```sh
npm ci
npm run tokens
git diff -- apps/desktop/src/brand/generated
```

`scripts/build-tokens.mjs` reads the following public exports of the locked development dependency `style-dictionary-dlite-tokens`. It copies them unchanged into `apps/desktop/src/brand/generated/`. It also extracts the ten ordered route swatches into `route-colors.json` for canvas and PDF rendering, checking that both modes agree before writing any files.

| Package export | Desktop use |
| --- | --- |
| `web/operation-santa/default/variables.css` | Light appearance and print |
| `web/operation-santa/default/variables.dark.css` | Dark appearance on screen. Maps and children's letters keep their light colors. |
| `web/custom-media.css` | Reference for named media queries |
| `web/breakpoints.json` | Vite reads the numeric breakpoints through `apps/desktop/dlite-breakpoints.ts` |

Commit the generated files. Normal builds use them offline without running Style Dictionary, fetching a Git repository or contacting npm. The macOS CI job runs `npm run tokens` and checks the generated directory for drift.

## Package handoff

The published version 0.6.0 predates this brand. The local migration branch uses `vendor/dlite-preview.tgz` from dLite revision `b8a05bc29baa6e97457e8f031cd4961a88fc0e84`. The SHA-512 integrity in `package-lock.json` pins its bytes. This temporary npm pack archive has the same version label as 0.6.0. Its contents differ from the registry package.

Before merging, verify that the published tarball contains the four exports above. Set `DLITE_VERSION` to its exact release number and run the following commands.

```sh
npm install --save-dev --save-exact "style-dictionary-dlite-tokens@${DLITE_VERSION:?Set the verified release number}"
npm ci
npm run tokens
git diff -- apps/desktop/src/brand/generated
npm test
npm run build
```

Review the generated diff. Remove the temporary archive and commit both npm manifests with any generated changes. The app keeps its own variable font.

## Names the screens use

The dictionary uses `tk-dlite-{primitive|semantic}-{path}`. The following names appear in the generated CSS.

- `--tk-dlite-semantic-color-action-primary`
- `--tk-dlite-semantic-spacing-400`
- `--tk-dlite-semantic-typography-size-400`
- `--tk-dlite-semantic-border-radius-lg`
- `--tk-dlite-semantic-elevation-low`
- `--tk-dlite-semantic-motion-duration-quick`
- `--tk-dlite-semantic-sizing-target-min` (24px) and `-target-comfortable` (44px)
- `--tk-dlite-semantic-focus-ring-width` (3px on this brand; the shared default is 2px)
- `--tk-dlite-primitive-fontWeight-semibold` (the transform does not kebab `fontWeight`)

Route swatches are `--tk-dlite-semantic-color-route-1` through `-route-10`. `model.ts` exports the generated array as `colors`. Tests check both modes and the contrast of white route numbers.

## Breakpoints

`semantic.breakpoint` is sm 640, md 768, lg 1024, xl 1280. The app uses three bands of that scale, everywhere, via `--tk-dlite-bp-*`:

| Band | Query | Window |
|---|---|---|
| compact | `--tk-dlite-bp-md-down` | phone, under 768 |
| regular | `--tk-dlite-bp-md-up` and `--tk-dlite-bp-lg-down` | tablet, 768–1023 |
| expanded | base styles, which match `--tk-dlite-bp-lg-up` | desktop, 1024 and up |

xl is not a fourth layout. The content max-width is the brand's own `--tk-dlite-semantic-sizing-content-width` (1440px), not a breakpoint. Equal card grids use `repeat(auto-fit, minmax(min(100%, …), 1fr))` so they reflow without a private query.

## What this brand overrides, and why

- **Color** is the Operation Santa guide (paper, forest, crimson, gold, the ten route colors), stored as DTCG colors on the `operation-santa` brand. The brand overrides dLite’s shared colors.
- **font-body** is Plus Jakarta Sans. The shared token is Source Serif 4. The product brand uses Plus Jakarta for every UI string. `font-letter` is Georgia for a child's letter; the shared faces have no letter slot. The app still serves `public/fonts/PlusJakartaSans.ttf`.
- **Focus ring width** is 3px. The shared token is 2px. The brand guide asks for 3px so the gold ring stays obvious on warm paper.
- **Sizes** follow the brand book, not dLite's shared scale: `typography.size-600/700/800/900` are 19/22/32/34px (letter, title, stat, page-title), `border.radius-sm/md/lg` are 8/12/16px and a brand `radius-xl` (24px) rounds dialogs, `elevation.low/high` are the brand's ink-tinted shadow-card and shadow-overlay, and `sizing.content-width` is 1440px. The scale stays in increasing order. `model.test.ts` checks the generated values.
- **Unrouted map pin** is `#5f5c55` and **danger** is crimson-800 `#8b1c22`, darker than the brand book's `#77756e` and crimson-700. Both read better (the pin is 5.8:1 on the map ground instead of 4.0:1); the brand book is to be updated to match.
- **color-scheme** is `light dark` on `:root` (light for print), so the webview's own form controls follow the Mac's appearance. Until 2026-12-03 the brand guide had the app light only; Hope asked for both appearances. `theme-color` in `index.html` is `#1f4d38` (action-primary) because a meta tag cannot read a custom property.
- **Motion** tokens time color changes and the busy spinner only. The brand guide forbids decorative motion, so buttons do not scale on hover.

## Spacing roles

The scale (`--tk-dlite-semantic-spacing-*`) says which sizes exist. Four aliases at the top of `components.css` say what each is for. Use a role where one fits, so screens line up; use a scale step inside a component. No literal lengths.

| Role | Size | Where |
|---|---|---|
| `--inset-panel` | 24px (16px on a phone) | Left and right of everything in a panel: headings, table edges, rows, toolbars, the map key |
| `--inset-bar` | 12px | Above and below a control bar's content |
| `--gap-panels` | 20px | Between panels, across and down |
| `--gap-bar` | 12px | From tabs or a control bar to what it controls |

`visual-qa.test.tsx` checks both.

## Contrast

Compared with desktop 0.4.26, dLite changes the dark primary and action green from `#2f7a5a` to `#32805e`, hover from `#296b4f` to `#20865a` and pressed from `#235c44` to `#428051`. The resting fill now measures 3.03:1 on raised panels, up from 2.80:1. White labels clear 4.5:1 in all three states. The new `text-on-feedback` token supplies white labels in light mode and dark ink in dark mode for dLite’s success and danger buttons. Existing light colors are unchanged. Gold `#9a7a2e` is reserved for the light focus ring.

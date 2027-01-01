# Operation Santa design tokens

Maintain the brand in [dLite](https://github.com/hopetambala/style-dictionary-dlite) at `tokens/brands/operation-santa.tokens.json`. The app, website and catalog share `operation-santa/default`. Use the generated `--tk-dlite-*` properties in components. Mac-specific layout rules stay in `kit.css`. The platform token values belong to dLite.

## Refresh the app and website

Run from the repository root.

```sh
npm ci
npm run tokens
npm run tokens:check
git diff -- apps/desktop/src/brand site
```

Commit the generated files for offline builds. The check compares every output against freshly computed bytes without rewriting anything. It scans app and site sources for literal colors and local dLite overrides. Tests can use known values as regression expectations. The macOS CI job and Pages run the check.

| Package export under `web/` | Use |
| --- | --- |
| `operation-santa/default/variables.css` | Desktop light mode, print, guide and homepage |
| `operation-santa/default/variables.dark.css` | Desktop dark mode including streets |
| `operation-santa/default/macos.css` | Load after both mode styles. Scopes 14 overrides and the 81.25% root size to `html.mac` |
| `custom-media.css` | Reference for named media queries |
| `breakpoints.json` | Numeric breakpoints for Vite |

`scripts/build-tokens.mjs` copies those exports unchanged. It derives `route-colors.json` and `print-colors.json` for PDF and canvas rendering. Routes, assignment markers and print colors must match in both modes. Printed streets always use the light palette. Vite reads `theme.json` to supply the HTML theme color.

Edit SVG geometry in `scripts/brand/*.svg.in` and reference semantic color names inside double braces. The generator renders standalone SVG files for both projects. Platform icon binaries remain separate build assets. The site uses [generated Sass, CSS and Liquid data](../../../../site/PUBLISHING.md). The font file and license are maintained in `apps/desktop/public/fonts` and copied to the site.

## Upgrade dLite

The app pins an exact release of [style-dictionary-dlite-tokens](https://www.npmjs.com/package/style-dictionary-dlite-tokens) in `package.json`. The lockfile records its registry URL and integrity hash. No separate dLite checkout is needed.

Verify that the published package contains all five exports above. Set `DLITE_VERSION` to the release number and run the following from the repository root.

```sh
npm install --save-dev --save-exact "style-dictionary-dlite-tokens@${DLITE_VERSION:?Set the verified release number}"
npm ci
npm run tokens
npm run tokens:check
npm test
npm run build
```

Review changes to both modes, the Mac stylesheet and site outputs. Commit both npm manifests and the generated changes together.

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

## Appearance

- Desktop and web use the Plus Jakarta Sans stack for the default UI. Letter previews use the Georgia stack. The guide keeps a larger reading size and the volunteer homepage has its own responsive scale. Packet fonts are bundled separately.
- The Mac variant uses the system stack, tighter tracking and native radii and shadows. It sets a 28px comfortable target and uses the primary action color for the focus ring. Both platforms keep the 3px ring width.
- The default desktop scale uses a 44px comfortable target and a gold focus ring. The native controls and street map follow the system appearance. Letter paper and printed materials stay light.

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

Compared with desktop 0.4.26, dLite changes the dark primary and action green from `#2f7a5a` to `#32805e`, hover from `#296b4f` to `#20865a` and pressed from `#235c44` to `#428051`. The resting fill now measures 3.03:1 on raised panels, up from 2.80:1. White labels clear 4.5:1 in all three states. The new `text-on-feedback` token supplies white labels in light mode and dark ink in dark mode for dLite’s success and danger buttons. Existing light colors are unchanged. The default light focus ring uses gold.

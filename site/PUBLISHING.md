# Publishing the guides (maintainers)

This folder is the GitHub Pages site for `hopetambala/operation-santa`, live at https://hopetambala.github.io/operation-santa/ since 2026-11-05 (Hope's go). Every push to `main` that changes `site/` republishes it. This file and `FEATURE-INVENTORY.md` are excluded from the site build.

## Brand and typography

Use the [shared dLite package](../apps/desktop/src/brand/TOKENS.md) for brand changes. From the repository root run `npm ci`, `npm run tokens` and `npm run tokens:check`. Commit the generated assets with the app changes. Pages checks them before building the sample season.

- The guide theme maps Just the Docs variables to dLite roles in `_sass/color_schemes/opsanta.scss`. The generator supplies Sass values in `_sass/_santa.scss` so the theme can compute color variations.
- The volunteer homepage loads `assets/home/brand.css` before `home.css`. The generated file includes the light roles used by the homepage and the local font face.
- Use `site.data.santa` in the brand reference. Its swatches, hex labels and typeface names come from the generated `_data/santa.json`. The guide keeps its larger reading size and the homepage keeps its responsive headings.

## What's here

```text
site/
  _config.yml            Jekyll config: Just the Docs theme, baseurl, callouts, excludes
  _sass/custom/custom.scss  slightly larger body text for older readers
  Gemfile                local preview only
  index.md, roles.md     home page and "Guides by role"
  start-here/            install and update, season files, tour
  sign-ups/              November: import, Airtable sync, families, address review, letter review, cleanup packets
  routing/               December: teams, route planner, late changes and the freeze
  mail-merge/            3. Mail merge section page (its pages live in sign-ups/ and printing/, so old links keep working)
  printing/              Dec 20–23 toy sorting, pickup, route packets, labels, reprints, holds and MyRouteOnline fallback
  letters/, printing/index.md  'moved' stubs for the old 3. Letters and 4. Print pages
  christmas-eve/         team lead packet guide, the North Pole
  after-the-season/      purge
  reference/             settings, change log, files, privacy, troubleshooting, glossary
  FEATURE-INVENTORY.md   maintainers: every feature, its code, its users, its test, its guide
  PUBLISHING.md          this file
```

Screenshot spots are HTML comments: `<!-- screenshot: … -->`. Take them from the **demo season** only (fictional families), never from a real season. Put them in `site/assets/images/` and replace each comment with `![alt text]({{ '/assets/images/name.png' | relative_url }})`. Check each screenshot against the current app. Crop dialogs to the controls the guide describes, and keep version numbers out of screenshots unless the version is the point. Resolve draft notes before publishing.

## Theme: Just the Docs

[Just the Docs](https://just-the-docs.com/) v0.12.0 (January 2026), loaded as a remote theme, because it gives:

- a left-hand navigation that mirrors the season's order (`nav_order`, `parent`, `has_children` in each page's front matter);
- built-in search, so a volunteer can type "labels" or "passphrase";
- callouts for notes, tips and warnings;
- a clean, high-contrast default that reads well for older volunteers.

It works with GitHub's own Pages build (`jekyll-remote-theme` is on GitHub's plugin allowlist).

## Turning on Pages

GitHub Pages can only serve a branch's root or a `/docs` folder directly, and `/docs` already holds the internal engineering notes. So the site needs a small workflow that builds `site/` and deploys it. **Each step below needs Hope's go.**

1. **Decide what's public.** The repository ignores the maintainers’ local `docs/` folder. Pages publishes the guide from `site/`.
2. **Add the workflow** `.github/workflows/pages.yml` (proposed below), commit it with `site/`, and push to `main`.
3. **Turn on Pages:** on GitHub, open the repo ▸ **Settings** ▸ **Pages**. Under "Build and deployment" ▸ "Source", choose **GitHub Actions**. Or from a terminal:
   ```bash
   gh api -X POST repos/hopetambala/operation-santa/pages -f build_type=workflow
   ```
4. Run the workflow (it runs on each push that touches `site/`, or from **Actions ▸ Pages ▸ Run workflow**).
5. The site appears at **https://hopetambala.github.io/operation-santa/**. Optionally set it as the repo's website: `gh repo edit hopetambala/operation-santa --homepage https://hopetambala.github.io/operation-santa/`.

### Proposed `.github/workflows/pages.yml`

Actions are pinned to commit SHAs, like `release.yml`. All were released more than two weeks before 2026-11-04.

```yaml
name: Pages

on:
  push:
    branches: [main]
    paths: ["site/**", ".github/workflows/pages.yml"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/configure-pages@45bfe0192ca1faeb007ade9deae92b16b8254a0d # v6.0.0
      - uses: actions/jekyll-build-pages@44a6e6beabd48582f863aeeb6cb2151cc1716697 # v1.0.13
        with:
          source: ./site
          destination: ./_site
      - uses: actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9 # v5.0.0

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346 # v5.0.1
```

## Preview locally

The home layout lives in `_layouts/volunteer-home.html`. Its live sample imports the desktop import, planner, map, sorting and PDF functions from a separate browser entry point. The Pages workflow generates `assets/home/live/` before Jekyll runs. Rebuild it after changing those functions. The demo uses only fictional sign-ups. Its browser adapter replaces the native bridge. The PDF renderer and Latin sample font load only when requested. Check the demo from import to the final packed gift and test each preview shortcut before publishing.

From the repository root with Node.js, Ruby and Bundler installed, run the following commands.

```bash
npm ci --ignore-scripts
npx tsc -p site/_demo
npx vite build --config site/_demo/vite.config.ts
cd site
bundle install
bundle exec jekyll serve --baseurl /operation-santa
```

Then open http://127.0.0.1:4000/operation-santa/.

## Keeping the guides true

- Button labels in the guides are copied from the app's source. When a label changes in `apps/desktop/src/`, search `site/` for the old label.
- `FEATURE-INVENTORY.md` maps every feature to its guide. Update it when a feature is added or cut.
- Features cut on 2026-10-30 (Dispatch, sweep route, scenarios, route split, next season, post-season report, Circuit export, team-count sweep, Outreach) must not appear in the guides.
- Examples use fictional families only (the demo season's names, Entry IDs 26001 and up). Never real 2025 or 2026 data, and never volunteers' real names.

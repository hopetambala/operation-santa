<a id="readme-top"></a>

<div align="center">
  <img src="apps/desktop/src-tauri/icons/icon.png" alt="" width="96" height="96">
  <h1>Operation Santa</h1>
  <p>The Pasadena Jaycees desktop app for reviewing family sign-ups, packing gifts and planning Christmas Eve deliveries.</p>
  <p>
    <a href="https://github.com/hopetambala/operation-santa/releases/tag/v0.4.26"><strong>Download Operation Santa 0.4.26</strong></a>
    &middot; <a href="https://hopetambala.github.io/operation-santa/">Volunteer guide</a>
    &middot; <a href="https://hopetambala.github.io/operation-santa/#sorting">Practice toy sorting</a>
  </p>
  <p>
    <a href="https://github.com/hopetambala/operation-santa/actions/workflows/ci.yml"><img src="https://github.com/hopetambala/operation-santa/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI on main"></a>
    <a href="https://github.com/hopetambala/operation-santa/releases/latest"><img src="https://img.shields.io/github/v/release/hopetambala/operation-santa" alt="Latest release"></a>
  </p>
</div>

**Planning the next season?** Start with the [2026 lessons and 2027 handoff](NEXT-SEASON.md). Version 0.4.26 starts with 2026 defaults. Confirm the year, dates and first-visit timing before importing a new roster.

<details>
<summary>Table of contents</summary>

- [About the project](#about-the-project)
  - [Built with](#built-with)
- [Getting started](#getting-started)
- [Usage](#usage)
  - [Print only](#print-only)
  - [How routes are planned](#how-routes-are-planned)
  - [Packing and dispatch](#packing-and-dispatch)
  - [Video guides](#video-guides)
- [Family data](#family-data)
- [Development](#development)
  - [Run locally](#run-locally)
  - [Verify](#verify)
  - [Build and release](#build-and-release)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License and acknowledgments](#license-and-acknowledgments)

</details>

## About the project

Operation Santa helps coordinators follow each family from a sign-up to a pickup bag or a delivery stop. Teams can review letters and drawings, check addresses, plan routes on a local street map and print the pages each volunteer needs.

[![Watch From letters to delivery, a 2-minute walkthrough with fictional families](site/assets/videos/walkthrough-0.4.25-dev-poster.jpg)](https://hopetambala.github.io/operation-santa/#watch)

### Built with

[Tauri](https://tauri.app/) runs the [React](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/) interface on macOS and Windows. [Rust](https://www.rust-lang.org/) handles native features such as encrypted season storage. The desktop route planner runs in a TypeScript worker.

## Getting started

| Your role | Start here |
| --- | --- |
| Coordinator | [Install the app](https://hopetambala.github.io/operation-santa/start-here/install/) using the universal Mac DMG or the Windows x64 installer. The Windows installer is unsigned. Follow the release page’s checksum instructions before opening it. |
| Packing or QA volunteer | [Practice with a fictional family](https://hopetambala.github.io/operation-santa/#sorting) and read the [toy sorting guide](https://hopetambala.github.io/operation-santa/printing/toy-sorting/). |
| Delivery team lead | Use the printed team packet and the [Christmas Eve guide](https://hopetambala.github.io/operation-santa/christmas-eve/team-lead/). No installation needed. |
| Developer | [Run Operation Santa Dev](#run-locally) with synthetic data. |

## Usage

Use the installed production app for [real family data](#family-data). For a one-time PDF, choose **Print only…** on the welcome screen. For ongoing work, [create an encrypted season](https://hopetambala.github.io/operation-santa/start-here/season-file/) and [import the roster](https://hopetambala.github.io/operation-santa/sign-ups/import-csv/). A season keeps review decisions, route assignments and print history, with automatic saves and backups.

### Print only

1. Open the current Airtable CSV or Excel export. Compare pickup, delivery and child totals with the source. If **Status** or **Flags** is missing, check Airtable before proceeding.
2. To skip earlier batches, choose **Add printed PDFs…**. Review matches and unmatched IDs. Uncheck families that need a reprint before applying exclusions.
3. Choose **Pickup** or **Delivery** and select families by name, Entry ID or priority. Switching between pickup and delivery clears the selection.
4. Choose the output, select **Preview**, resolve warnings and choose **Save PDF…**. **End session** discards the roster, edits and selections. Keep saved PDFs private.

Pickup packets need no routes. Both groups support private letters and extra ID stickers. Delivery packets, stop labels and delivery sorting require a season with planned routes.

**A PDF match only shows that a family appeared in a file.** The app reads Entry IDs from supported letter headers and bag labels. It skips scans and unsupported pages. Review ambiguous matches manually. See the [Print only guide](https://hopetambala.github.io/operation-santa/printing/print-only/) for comparison limits and reprints.

### How routes are planned

Set the number of **Standard routes** and **Short routes**. The planner keeps each building together and aims for half the standard round-trip time on short routes. It counts driving, parking, visits, waiting and the return to the North Pole. Review overtime warnings and unresolved pins before dispatch.

Use **Split route…** or **Combine routes…** to adjust trips. In **Routes → Assignment map**, select a route number to review the trip and assign a team. **Save assignment sheet…** includes every route, even when a filter is active. Use that sheet for dispatch and team packets for navigation.

[Route planning guide](https://hopetambala.github.io/operation-santa/routing/how-routes-are-planned/) · [Offline driving profile](apps/desktop/src/roads/README.md) · [Planner source](apps/desktop/src/solver.ts)

<details>
<summary>Planner checks and historical benchmarks</summary>

The planner reserves a standard trip for a building that takes at least 90% of the target time when the fleet and pins allow. It moves and swaps whole buildings between nearby routes. For up to 15 buildings, Held–Karp finds the fastest round trip under the directed travel estimates. Larger routes use local search.

For an on-target trip with unchanged families, a new order must save at least 15 seconds and 5% of driving time on the changed legs. If two road approaches are plausible, the savings must hold for both. A draft that loses or duplicates a family or child, splits a building or dispatches a held family cannot replace the previous plan.

In 0.4.6, the team compared the original radial grouping with neighborhood grouping on synthetic seasons. These historical results use straight-line estimates. The current planner uses the bundled Pasadena road network.

| Families / teams | Total miles, old → new | Stops inside another route’s outline, old → new | Unrouted, old → new |
| --- | --- | --- | --- |
| 265 / 22 | 173 → 170 | 9% → 9% | 2 → 0 |
| 265 / 26 | 224 → 187 | 70% → 14% | 0 → 0 |
| 740 / 59 | 443 → 394 | 30% → 12% | 30 → 19 |
| 740 / 66 | 488 → 452 | 38% → 18% | 0 → 0 |

The gap between the longest and shortest trips grew from roughly 8–20 to 15–34 minutes. The [neighborhood regression test](apps/desktop/src/model.test.ts) checks how often stops fall inside another route’s outline.

</details>

### Packing and dispatch

Open **Mail merge → Production Run** to review folders, recipients, paper stock and copies. Start with the **Print and Distribution Guide** in the Committee folder. Give the **Master Packing Control List** to one Jaycee lead and keep private committee pages separate from volunteer packets.

Before handing off any export, including a partial run or reprint, have an [independent verifier](NEXT-SEASON.md#release-a-print-job-only-after-independent-verification) compare the final PDFs with the authorized roster. Resolve discrepancies and repeat the check after changes. The [Production Run guide](https://hopetambala.github.io/operation-santa/printing/production-run/) lists each station’s files.

### Video guides

These walkthroughs use fictional families in Operation Santa 0.4.25 Dev. [Read transcripts and timestamps](walkthroughs/CUE-SHEET.md).

| Watch | Duration | Files |
| --- | --- | --- |
| [From letters to delivery](https://hopetambala.github.io/operation-santa/#watch) | 2:22 | [MP4](site/assets/videos/walkthrough-0.4.25-dev.mp4) · [English captions](site/assets/videos/walkthrough-0.4.25-dev.vtt) |
| [Print only](https://hopetambala.github.io/operation-santa/printing/print-only/) | 1:10 | [MP4](site/assets/videos/print-only-0.4.25-dev.mp4) · [English captions](site/assets/videos/print-only-0.4.25-dev.vtt) |
| [Packing and QA](https://hopetambala.github.io/operation-santa/printing/toy-sorting/#packing-and-qa-video) | 1:34 | [MP4](site/assets/videos/packing-0.4.25-dev.mp4) · [English captions](site/assets/videos/packing-0.4.25-dev.vtt) |

<p align="right"><a href="#readme-top">Back to top</a></p>

## Family data

> [!IMPORTANT]
> **Exported PDFs and CSVs are unencrypted.** Use the installed production app for real families. Keep sign-ups, attachments, seasons and exports outside checkouts and test folders. Never copy `../letters/` into the project or share real records in issues, screenshots or pull requests.

Route planning runs locally. Address lookups, Airtable sync, attachment downloads and opening navigation links can send information to external services. Review [what leaves the computer](https://hopetambala.github.io/operation-santa/reference/privacy/) and the [season-end cleanup guide](https://hopetambala.github.io/operation-santa/after-the-season/purge/).

## Development

### Run locally

Install Git, Node.js 22 or later with npm, Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. macOS needs Xcode Command Line Tools. Windows needs Visual Studio C++ Build Tools and WebView2.

```sh
git clone https://github.com/hopetambala/operation-santa.git
cd operation-santa
npm ci
npm run desktop
```

Use **synthetic data only**. **Operation Santa Dev** (`org.pasadenajaycees.opsanta.dev`) has a slate icon, a yellow Dev ribbon and separate app data and keychain entries. See [AGENTS.md](AGENTS.md) for isolation rules.

For an in-memory browser preview, run `npm run dev` and open [localhost:1420](http://127.0.0.1:1420). Both development commands need port 1420, so stop one before starting the other. File imports and encrypted seasons require the desktop app.

[dLite](https://github.com/hopetambala/style-dictionary-dlite) owns the Operation Santa brand. The desktop app, volunteer website and catalog use `operation-santa/default`. Run `npm run tokens` after a dependency update and `npm run tokens:check` to verify generated assets and check for hardcoded colors. The [brand maintenance guide](apps/desktop/src/brand/TOKENS.md) explains how to upgrade the pinned npm package. Normal app builds use the committed files offline.

### Verify

```sh
npm test
cargo test --workspace --locked
npm run build
```

For routing changes, run `npx tsx scripts/check-short-routes.ts` to check synthetic trips and packets. The [native end-to-end suite](e2e/README.md) uses isolated app data and a test-only WebDriver server.

### Build and release

On macOS, `npm run desktop:dev-app` creates a local Dev bundle. Launch it by its full path under `target/debug/bundle/macos/`. Keep development builds out of `/Applications`.

Build the production identity (`org.pasadenajaycees.opsanta`) only through the guarded scripts used by the [release workflow](.github/workflows/release.yml). Never enable the `e2e` feature in a release.

| Distribution | Packaging command |
| --- | --- |
| macOS Developer ID | `npm run release:mac` |
| Mac App Store | `npm run release:mas` |
| Windows x64 | `npm run release:windows` on Windows |

Release checks also cover installation, live integrations with public addresses and a dedicated test Airtable base, season-scale rehearsal and coordinator approval of physical print samples. PDF output uses jsPDF and strips unsupported emoji. HEIC support depends on the webview decoder.

## Roadmap

The [engineering backlog](NEXT-SEASON.md#engineering-backlog-and-release-lessons) covers rollover tests, offline recovery and a proposed shared dispatch pilot. Route assignments currently stay in the local season file.

## Contributing

[Report a bug or request a feature](https://github.com/hopetambala/operation-santa/issues/new). Include the app version, operating system and steps to reproduce with fictional data. For code changes, work on a branch, run the [checks](#verify) and open a pull request. Follow the [UI principles](apps/desktop/UI-PRINCIPLES.md) for interface changes.

## License and acknowledgments

This repository has no project-wide license file. The bundled assets have their own licenses.

- [Pasadena road data](apps/desktop/src/roads/README.md) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under ODbL 1.0.
- [Noto packet fonts](apps/desktop/public/fonts/README.md), available under the SIL Open Font License.

README structure adapted from [Best-README-Template](https://github.com/othneildrew/Best-README-Template).

<p align="right"><a href="#readme-top">Back to top</a></p>

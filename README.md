# Operation Santa

Local desktop season and Christmas Eve delivery planning for the Pasadena Jaycees. Built with Tauri, React, TypeScript, and Rust. Start with the [2026 lessons and next-season handoff](NEXT-SEASON.md). Releases use the production build identity; agents use Dev for development and the installed production app for live jobs.

[Download Operation Santa 0.4.26](https://github.com/hopetambala/operation-santa/releases/tag/v0.4.26) · [Volunteer guide](https://hopetambala.github.io/operation-santa/) · [Practice toy sorting](https://hopetambala.github.io/operation-santa/#sorting)

## Video guides · 0.4.25 Dev

[![From letters to delivery](site/assets/videos/walkthrough-0.4.25-dev-poster.jpg)](https://hopetambala.github.io/operation-santa/#watch)

- **[From letters to delivery](https://hopetambala.github.io/operation-santa/#watch)** · 2:22 · Review fictional sign-ups, check addresses, plan routes and print packets. [MP4](site/assets/videos/walkthrough-0.4.25-dev.mp4) · [English captions](site/assets/videos/walkthrough-0.4.25-dev.vtt)
- **[Print only](https://hopetambala.github.io/operation-santa/printing/print-only/)** · 1:10 · Compare previous PDFs, save selected letters and labels, and print extra ID stickers. [MP4](site/assets/videos/print-only-0.4.25-dev.mp4) · [English captions](site/assets/videos/print-only-0.4.25-dev.vtt)
- **[Packing and QA](https://hopetambala.github.io/operation-santa/printing/toy-sorting/#packing-and-qa-video)** · 1:34 · Pack by priority, choose sticker quantities, print extras and initial one row per family. [MP4](site/assets/videos/packing-0.4.25-dev.mp4) · [English captions](site/assets/videos/packing-0.4.25-dev.vtt)

[Transcripts and timestamps](walkthroughs/CUE-SHEET.md)

## Run locally

Requires Node.js 22 or later, Rust, and the platform's Tauri build prerequisites (Xcode command-line tools on macOS; Visual Studio C++ Build Tools and WebView2 on Windows).

```sh
npm ci
npm run desktop
```

`npm run desktop` (and `desktop:dev-app`, `e2e:build`, the guide screenshots) builds **Operation Santa Dev**: bundle ID `org.pasadenajaycees.opsanta.dev`, a slate icon with a hazard band, and a "Dev build" ribbon. It has its own app data and keychain entries, so it never touches a real install. Only the `release:*` scripts build the production identity, and the release gate refuses a Dev build. The rules for agents are in `AGENTS.md`.

For an in-memory preview with synthetic families:

```sh
npm run dev
```

The development server uses port 1420. If another development server already occupies that port, close that server before starting the desktop development command. Real imports and encrypted season files require the desktop app.

Screen color, type, space, and breakpoints come from the [style-dictionary-dlite](https://github.com/hopetambala/style-dictionary-dlite) `opsanta` brand. The generated files are committed, so building and running the app needs nothing extra. After editing `apps/desktop/src/brand/opsanta.tokens.json`, regenerate them (this fetches the pinned dLite commit, so it needs git and network access):

```sh
npm run tokens
```

The contract, including how the app follows the Mac’s Light or Dark appearance (print stays light), is in `apps/desktop/src/brand/TOKENS.md`.

## Build

For a local macOS bundle, run `npm run desktop:dev-app`. Launch the Dev app by its full path under `target/debug/bundle/macos/`.

Production packaging uses the guarded scripts. Use `npm run release:mac` for the Developer ID macOS distribution, `npm run release:mas` for the Mac App Store channel, and `npm run release:windows` on Windows for the installer. The tag workflow builds the notarized universal Mac distribution and the unsigned Windows installer. Installation on the coordinator’s device, packet checks, and physical print acceptance are separate from packaging. [Release workflows](https://github.com/hopetambala/operation-santa/actions/workflows/release.yml)

## Verify

```sh
npm test
cargo test --workspace --locked
npm run build
```

The optional native end-to-end harness and its isolation rules are described in `e2e/README.md`. Its WebDriver server is included only with the explicit `e2e` Cargo feature; do not use an E2E build for live family data.

## Current workflow

- Encrypted season files, automatic saves/backups, exclusive file locks, and optional OS keychain storage.
- CSV/XLSX import with the 2025 mapping profile, idempotent updates, field overrides, and proposed flags.
- Family review, address review, geocoding providers, Airtable integration, encrypted attachment storage and conversion.
- Building-aware routing, manual adjustments, locks, offline road travel estimates, and route validation.
- **Routes → Assignment map** shows approximate route centers. Pick a number to inspect the saved road trip, including the return, and assign its team in the season. **Save assignment sheet…** produces a one-page master map with every route and blank team spaces, even with a filter active. Use the printed map for dispatch and the team packets for navigation. Assignments stay local to this season.
- A mail merge preview of every family's letter page in route and stop order, printed from the same screen; letter review and encrypted volunteer packets with merge conflict review.
- [Production Run](site/printing/production-run.md) previews a configurable five-folder export with a master packing control list, includes a one-page print and distribution guide, reconciles packing control lists and separates Avery stock from plain paper.
- [Toy sorting](https://hopetambala.github.io/operation-santa/printing/toy-sorting/) with a one-page reference for all 15 Airtable toy choices plus Infant and Teen, toy demand counts, Day 1 pickup and Day 2 delivery batches, optional Airtable Priority groups 1–3 and private letters. Volunteer PDFs put parent notes, letters, translations and included uploads in Step 1, show gender in the Step 2 packing table and end with two identical Entry ID stickers per family by default. **Print extra stickers…** saves a separate Avery PDF with individually chosen quantities. A separate QA team checklist includes a master list in Entry ID order with one initials line per family.
- Team packets, pickup packets available before route planning, short Entry IDs on paper, manifests, letters, labels, navigation links, print snapshots, and replacement-page exports.
- Change history, reprint call lists and post-season cleanup.

## Print only (desktop)

1. From the welcome screen choose **Print only…**, then choose an Airtable CSV or Excel export. Check the pickup and delivery totals and import warnings. If Status or Flags is missing, verify the families in Airtable before continuing. A blank field in an incomplete export cannot establish clearance.
2. Optionally choose **Add printed PDFs…** and select one or more previous Operation Santa PDFs. Review each file, unmatched IDs and checked families. Uncheck anyone you want to print again. Apply the exclusions. **Review excluded families** lets you reverse them or remove a file. Removing the last match makes a family available for selection again.
3. Pick pickup or delivery, search by name or Entry ID, and narrow by priority. Select individual rows or all available matches. Search and priority changes retain selections. Changing between pickup and delivery clears them.
4. Choose the PDF and **Preview**. Resolve letter warnings or deselect the family. Check the pages, then **Save PDF…**. You can save another format with the same selection. Only open the PDFs with the intended team. They are unencrypted.
5. **End session** discards the roster, selection, exclusions, letter edits and drawings. The app creates no season, backup, Keychain item, recent season or print history. Keep any saved PDFs you need for a later comparison.

Pickup needs no routes. Choose a complete packet, family letters, bag labels, volunteer wish lists with stickers, QA checklist or private coordinator letters. Keep coordinator material separate from volunteer sheets. Review uploaded images for personal details before sharing. Delivery families can have private letters before routing. **Extra ID stickers** works for both pickup and delivery, with a separate quantity for each selected family. For route packets, stop labels or delivery sorting, plan actual routes in a season.

**Matching limits.** Comparison runs locally on text in Operation Santa packet letter headers and Avery bag label fields. Separate letters or labels in the same layouts work too. The app compares full and paper Entry IDs across the entire CSV and preserves leading zeros. It counts a family once across files, labels and continuation pages. Check-in lists, “Not in this packet” rows, private proofs, QA, sorting sheets and free text do not identify printed families. Unsupported pages are ignored and counted. Scans have no OCR. Review ambiguous IDs, conflicts and unreadable files manually. A match identifies a family in a PDF and cannot confirm physical printing or which materials were handed out.

Only selected families’ uploads are fetched on preview. Refresh expired links by downloading a new export and starting again. There is no geocoding, Airtable sync or write-back in this mode.

## How routes are planned

Set **Standard routes** and **Short routes** independently of the roster. A fresh draft of 55 standard and 5 short routes uses 02–61. The planner aims for half the standard round-trip time on a short route. **Split route…** previews two shorter trips and **Combine routes…** joins two short trips without re-planning other routes. A team can take multiple trips. Check the later start time and allow time to reload. Run `npx tsx scripts/check-short-routes.ts` for the synthetic road and packet check.

Choose a route from the list or the route name menu in smaller windows. Select a stop to see it on the offline map. **Fit stops** shows the neighbourhood, **Round trip** includes the North Pole, and **Expand map** keeps the stop list beside the map. Choose **Done** or press Escape to return.

The desktop app uses a bundled Pasadena-area OpenStreetMap car network to estimate travel time and miles in each direction. A local worker computes the cost matrix, and a second worker plans the routes in `apps/desktop/src/solver.ts`. Route planning sends no addresses or pins to a routing service. The volunteer version, with the same numbers, is in the guide: [How routes are planned](https://hopetambala.github.io/operation-santa/routing/how-routes-are-planned/).

1. **Buildings become nodes.** Families at one building are one stop (`nodesFor`), so a building is never split or visited twice.
2. **Reserve large buildings and group neighbourhoods** (`build`, `cluster`). A multi-family building taking at least 90% of the target on its own gets a dedicated standard trip when the fleet and pins allow. The remaining routes start near widely separated buildings. A short trip gets half a standard share of work from the first assignment. Travel, parking, waiting and the trip back count toward that share.
3. **Initial order** (`Plan.sequence`). Nearest neighbour from the North Pole, then 2-opt and or-opt (segments of 1–3). For 2026, the first leg includes any time left until 4:30 PM after driving and parking. The map and driving total still show actual road estimates.
4. **Improvement** (`improve`, `workload`, `exchangeBuildings`). Move and swap whole buildings between neighbouring routes. Protect dedicated trips and aim for short routes that take half the average standard time. Overruns trigger a schedule warning. No building can be dropped to save time.
5. **Round trips and coverage** (`finishOrder`, `validatePlan`). For up to 15 buildings, Held–Karp finds the fastest order under the directed time estimates, including the return to the North Pole. Larger routes use local search. Reject a draft that loses or duplicates a family or child, splits a building or dispatches an Airtable hold. The previous plan stays intact if locks or pins prevent a valid draft.
6. **Shorter drives** (`exchangeBuildings`). Once all eligible buildings fit, neighbouring standard road routes can exchange runs of one or two buildings. The planner accepts savings within the draft’s existing duration range, without adding routes above target. It checks the order again for both teams.

When an existing route keeps the same families, both re-planning and **Optimize stop order** compare the new order with the old one under the current road profile. For an on-target route, a change must save at least 15 seconds and 5% of the driving time on the changed legs. When the closest road differs from the address street, the saving must hold using either approach. This stability check leaves the exact search for a new route and the capacity checks intact.

Locked and special routes, pinned families, route numbers and teams carry over a re-plan. New plans use directed road travel times plus parking and door time. The planner and packet maps draw the selected road legs, including the return to the North Pole. Older saved routes retain their original estimates until replanned. Pins that cannot reach the regional network require review. The [offline driving profile](apps/desktop/src/roads/README.md) uses the address street for nearby automatically placed pins and includes partial blocks, junction delays and slowing down at stops. For a pin near a private road with a single mapped public entrance, the planner can route to that entrance. It excludes live traffic and walking time inside a gated complex.

**Why (0.4.6, Dec 2026).** The earlier build cut the map into pie slices around the North Pole and weighted evenness at 0.4 instead of 0.05, so it traded several minutes of driving for a minute of evenness. Coordinators comparing it with MyRouteOnline said the routes "seem random". The following historical measurements compare the two neighbourhood-building strategies on synthetic seasons using the earlier straight-line travel estimates (old → new).

| Families / teams | Total miles | Stops inside another route's outline | Unrouted |
|---|---|---|---|
| 265 / 22 | 173 → 170 | 9% → 9% | 2 → 0 |
| 265 / 26 | 224 → 187 | 70% → 14% | 0 → 0 |
| 740 / 59 | 443 → 394 | 30% → 12% | 30 → 19 |
| 740 / 66 | 488 → 452 | 38% → 18% | 0 → 0 |

The longest-to-shortest gap grew from about 8–20 to 15–34 minutes, still under the 45-minute aim. `model.test.ts` ("keeps each route to its own neighbourhood…") fails if more than a quarter of stops sit inside another route's outline.

## Release limits

Passing local tests does not make this a production-approved release. The network integrations need a live contract check with public addresses and a dedicated test Airtable base. The custom routing heuristic is not the full ALNS/Rayon implementation described in the PRD; the standalone Rust solver is a baseline, while the desktop uses the TypeScript worker solver. PDFs currently use jsPDF instead of Typst, and unsupported emoji are removed. HEIC conversion depends on the webview's decoder. Candidate distribution, Windows installation, season-scale rehearsal, and coordinator approval of physical printed packets are tracked separately for each release.

Maintainers keep additional findings in the local-only `docs/PROBLEMS-AND-CHALLENGES.md`.

## Family data

Use synthetic fixtures for development and tests. Never copy the sibling `letters/` directory into this project or commit real sign-ups, attachments, exports, or season files. Encrypted season files do not encrypt exported PDF/CSV files; handle those separately. No real family records are bundled in the app.

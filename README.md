# Operation Santa

Local desktop season and Christmas Eve delivery planning for the Pasadena Jaycees. Built with Tauri, React, TypeScript, and Rust. This is an internal alpha; it is not a signed production release.

## Walkthrough (0.4.5, 8 minutes)

[![Operation Santa 0.4.5 walkthrough: click to watch](site/assets/videos/walkthrough-0.4.5-poster.jpg)](https://hopetambala.github.io/operation-santa/#walkthrough)

A silent, captioned tour of the whole season with made-up families: new season, Import, Routes, Mail merge, Settings and Lock. [Watch it on the guide site](https://hopetambala.github.io/operation-santa/#walkthrough) or [open the MP4](site/assets/videos/walkthrough-0.4.5.mp4).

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

macOS:

```sh
npm run desktop:build -- --bundles app,dmg
```

Outputs are under `target/release/bundle/macos/` and `target/release/bundle/dmg/`. This builds for the current machine's architecture. Developer ID signing/notarization and universal Intel/Apple Silicon packaging are not configured.

Windows (run on Windows):

```sh
npm run desktop:build -- --bundles nsis
```

Windows compilation and installation have not been verified on this Mac.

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
- Building-aware routing, manual adjustments, locks, scenarios, estimated travel, and route validation.
- A mail merge preview of every family's letter page in route and stop order, printed from the same screen; letter review and encrypted volunteer packets with merge conflict review.
- Team packets, pickup packets, manifests, letters, labels, navigation links, print snapshots, and replacement-page exports.
- Dispatch, outreach batches, change history, and post-season cleanup.

## How routes are planned

The desktop app plans routes in `apps/desktop/src/solver.ts`, on the user's computer, in a Web Worker. No addresses or pins leave the machine to plan. The volunteer version, with the same numbers, is in the guide: [How routes are planned](https://hopetambala.github.io/operation-santa/routing/how-routes-are-planned/).

1. **Buildings become nodes.** Families at one building are one stop (`nodesFor`), so a building is never split or visited twice.
2. **Neighbourhood build** (`build`). Seeds are chosen farthest-point first, starting from the stop farthest from the North Pole, one per team. Stops are assigned to the nearest seed in order of regret (gap between nearest and second-nearest seed), under a capacity of an equal share of work; a stop's work is its door time plus its share of the drive out and back, so far neighbourhoods take fewer stops. Seeds move to their stops' centroid; 12 rounds. This is capacity-limited k-means on planar miles.
3. **Sequencing** (`Plan.sequence`). Nearest neighbour from the North Pole, then 2-opt and or-opt (segments of 1–3) until no gain.
4. **Improvement** (`improve`). Relocate and swap moves between routes, limited to each stop's 12 nearest neighbours' routes. Per-route cost: `10000·over hard limit + 50·(over target)² + 0.05·(minutes from the mean)² + drive minutes`.
5. **Ejection** (`eject`, `verify`). Anything still over the hard limit is removed (most expensive stop first), re-inserted where it fits, or reported unserved.

Locked and special routes, pinned families, route numbers and teams carry over a re-plan. Times are straight-line miles × the road distance multiplier at the average speed, plus parking and door time; there's no road network.

**Why (0.4.6, Dec 2026).** The earlier build cut the map into pie slices around the North Pole and weighted evenness at 0.4 instead of 0.05, so it traded several minutes of driving for a minute of evenness. Coordinators comparing it with MyRouteOnline said the routes "seem random". Measured on synthetic seasons across Pasadena (old → new):

| Families / teams | Total miles | Stops inside another route's outline | Unrouted |
|---|---|---|---|
| 265 / 22 | 173 → 170 | 9% → 9% | 2 → 0 |
| 265 / 26 | 224 → 187 | 70% → 14% | 0 → 0 |
| 740 / 59 | 443 → 394 | 30% → 12% | 30 → 19 |
| 740 / 66 | 488 → 452 | 38% → 18% | 0 → 0 |

The longest-to-shortest gap grew from about 8–20 to 15–34 minutes, still under the 45-minute aim. `model.test.ts` ("keeps each route to its own neighbourhood…") fails if more than a quarter of stops sit inside another route's outline.

## Release limits

Passing local tests does not make this a production-approved release. The network integrations need a live contract check with public addresses and a dedicated test Airtable base. The custom routing heuristic is not the full ALNS/Rayon implementation described in the PRD; the standalone Rust solver is a baseline, while the desktop uses the TypeScript worker solver. PDFs currently use jsPDF instead of Typst, and unsupported emoji are removed. HEIC conversion depends on the webview's decoder. Signed distribution, Windows verification, full season-scale acceptance tests, and coordinator approval of physical printed packets remain release gates.

Detailed findings: `docs/PROBLEMS-AND-CHALLENGES.md`.

## Family data

Use synthetic fixtures for development and tests. Never copy the sibling `letters/` directory into this project or commit real sign-ups, attachments, exports, or season files. Encrypted season files do not encrypt exported PDF/CSV files; handle those separately. No real family records are bundled in the app.

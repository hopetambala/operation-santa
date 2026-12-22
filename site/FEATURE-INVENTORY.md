# Feature inventory

Every screen, button, setting, file format and flow a person can use in the Operation Santa desktop app, with Print only, pickup printing and toy sorting updated for 0.4.23. It's for maintainers: it's excluded from the public site build (see `_config.yml`).

**How it was built:** by reading `apps/desktop/src/*.tsx|ts` and `apps/desktop/src-tauri/src/main.rs`, then checking each flow against the E2E specs in `e2e/specs/` and the unit tests in `apps/desktop/src/model.test.ts` and `updates.test.ts`.

**Columns**
- **Code** is the file where the feature lives. Line numbers aren't given because most files are long single lines.
- **Who**: C = coordinator, RP = route planner, LC = letter cleaner, PL = print lead, TL = Santa team lead. Team leads never run the app; they use what it prints.
- **Evidence**: the E2E spec (`*.e2e.ts`) or unit test (`unit`) that exercises the flow. "none" means the flow has no automated test, only the source.
- **Guide** is the page under `site/` that covers it.

Features cut on 2026-10-30 aren't listed and aren't documented anywhere on the site: Dispatch, sweep route, scenarios, route split, next season, the post-season report, the Circuit export, the team-count sweep and Outreach. `scope.e2e.ts` guards them.

## 1. Install, update and the app shell

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| Install from the macOS DMG, TestFlight or the Windows installer | outside the app | `docs/RELEASE.md`, `.github/workflows/release.yml` | C, RP, LC, PL | none (release checklist is manual) | `start-here/install.md` |
| Update offer at launch: **Install and restart** / **Later** | banner under the page title | `main.tsx`, `updates.ts`, `main.rs` `restart_app` | C | `updates.e2e.ts`, unit | `start-here/install.md` |
| **Check for updates** | Season menu | `more.tsx`, `main.tsx` `checkUpdates` | C | `updates.e2e.ts` | `start-here/install.md` |
| Updates paused Dec 20–26 | automatic | `updates.ts` `updateWindowOpen` | everyone | unit | `start-here/install.md`, `christmas-eve/north-pole.md` |
| Demo season with fictional families (test and guide builds only) | none in the app | `main.tsx`, `solver.ts` `demo`, `model.ts` `demoSeason` | everyone | `scope.e2e.ts` (runs on it) | `start-here/tour.md` |
| Sidebar with Import, Routes and Mail merge, remaining work, save state and season menu | every page | `main.tsx` | everyone | `scope.e2e.ts` (tab names) | `start-here/tour.md` |
| "Leave a note for the next person" reason prompt (8 reasons, "other" needs text) | appears only for a change to a printed route | `main.tsx` `withReason`, `model.ts` `needsReason` | C, RP, LC | `planning-and-pickup.e2e.ts`, unit | `routing/late-changes.md`, `start-here/tour.md` |
| Error banner and toasts | every page | `main.tsx` | everyone | none | `reference/troubleshooting.md` |

## 2. Season files and passphrases

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| **Print only…** · Import, check holds, compare earlier PDFs, review exclusions, select families, preview and save separate PDFs, discard session | welcome window | `PrintOnly.tsx` | C, print lead | `print-only.e2e.ts` | `printing/print-only.md` |
| **New season…**: name, passphrase twice (10+ characters), **Choose where to save it**, shared-passphrase explanation, show/hide eye on passphrase fields, synced-folder warning, `.opsanta` file | welcome window, File ▸ New Season…, avatar ▸ "Your season" | `main.tsx` `create`, `main.rs` `create_season` | C | `journey.e2e.ts` | `start-here/season-file.md` |
| **Open season…**, Recent seasons, the season menu's app name and "Version x.y.z", "Unlock your season", **Open season** | welcome window, File ▸ Open Season…, avatar menu | `main.tsx` `openSeason`/`unlock`, `main.rs` `open_season` | C | `journey.e2e.ts`, `season-security.e2e.ts` | `start-here/season-file.md` |
| "Remember on this computer (system keychain)" | create and unlock dialogs | `main.tsx`, `native.ts` `secretSet`, `main.rs` `secret_*` | C | `season-security.e2e.ts` | `start-here/season-file.md` |
| Wrong remembered passphrase falls back to asking | open | `main.tsx` | C | `season-security.e2e.ts` | `start-here/season-file.md` |
| Automatic save after every change ("Saving…" / "Encrypted · saved on this device") | sidebar | `main.tsx` `update`, `main.rs` `save_season` | everyone | `journey.e2e.ts` | `start-here/season-file.md` |
| One file, one user: file locked while open | automatic | `main.rs` (flock on the file) | C | Rust tests | `start-here/season-file.md` |
| **Lock now**; auto-lock after 30 minutes idle | avatar menu; automatic | `main.tsx` `lock`, `main.rs` `close_season` | C | `journey.e2e.ts` (Lock now) | `start-here/season-file.md` |
| Encrypted backups: every 15 minutes, before imports, geocoding, rebalancing, packet merges and the purge; last 20 kept | automatic | `main.tsx` `backup`, `main.rs` `backup_season` | C | `season-security.e2e.ts` (backup folder) | `start-here/season-file.md`, `reference/files.md` |
| Restore a backup (open the backup `.opsanta` file with the same passphrase) | outside the app, then **Open season…** | `main.rs` `backup_of`, `docs/RELEASE.md` | C | Rust test (restored backup wins) | `start-here/season-file.md` |
| Open a newer-version file: "created by a newer version" error | open | `main.rs` | C | none | `reference/troubleshooting.md` |

## 3. Sign-ups: import and Airtable sync

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| **Import families** (Airtable "Download CSV" `.csv`, or `.xlsx`) | Import ▸ Families | `main.tsx` `handleImport`, `importer.ts` `parseImport` | C | `journey.e2e.ts`, `airtable-export.e2e.ts`, unit | `sign-ups/import-csv.md` |
| 2025 form profile: Entry ID, address parts, up to 13 children, hardship (any year), poverty → "Rudolph Route", Spanish detection | import | `importer.ts` `parseRows` | C | unit, `airtable-export.e2e.ts` | `sign-ups/import-csv.md`, `reference/files.md` |
| "Review your import": badges (new families, changed, missing from this export, child’s uploads to download, families with proposed flags, pickup families), zero badges left out, "What happens next?" fold, flag checkbox columns set flags directly, field-by-field diff, warnings (missing columns, unknown hardship answers, child-count mismatch), **Cancel import** / **Accept import** | modal | `main.tsx` | C | `journey.e2e.ts`, `airtable-export.e2e.ts` | `sign-ups/import-csv.md` |
| Re-import is safe: in-app edits win, missing families flagged not deleted, changed addresses re-geocoded | Accept import | `importer.ts` `mergeImport` | C | `airtable-sync.e2e.ts`, unit | `sign-ups/import-csv.md` |
| Uploads (drawings, PDFs, Word files) download right after import; Google Docs links marked "by hand" | automatic | `attachments.ts`, `main.rs` `fetch_attachment` | C | `airtable-export.e2e.ts` | `sign-ups/import-csv.md`, `sign-ups/letter-cleanup.md` |
| Expired upload links (HTTP 410): message says to download a fresh CSV and import again | Letter review | `attachments.ts` | C | `airtable-export.e2e.ts` | `sign-ups/import-csv.md`, `reference/troubleshooting.md` |
| Airtable connection: personal access token, **Save token**, **Remove** (keychain only) | Settings ▸ "Airtable connection" (Advanced ▸ Airtable Sync on) | `more.tsx` | C | `airtable-sync.e2e.ts` (mocked keychain) | `sign-ups/airtable-sync.md` |
| Airtable base ID and table | Settings ▸ "Airtable (read-only)" | `more.tsx` | C | `airtable-sync.e2e.ts` | `sign-ups/airtable-sync.md` |
| **Sync Airtable**: paged read, same preview and merge as a CSV | Families toolbar (Advanced ▸ Airtable Sync on) | `main.tsx` `syncAirtable`, `importer.ts` `airtableImport`, `main.rs` `airtable_get` | C | `airtable-sync.e2e.ts` | `sign-ups/airtable-sync.md` |
| Expired drawing link refreshed through the Airtable record | automatic during downloads (Advanced ▸ Airtable Sync on) | `attachments.ts` `freshUrl` | C | `airtable-sync.e2e.ts` | `sign-ups/airtable-sync.md` |

## 4. Families

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| Search (name, address, email, Entry ID) | Families | `main.tsx` | C, RP | none | `sign-ups/families.md` |
| Filters: All families, Home delivery, Pickup, Special delivery, New, Verified, Not on a route, Proposed flags (Advanced switch on), Missing from latest import, Cancelled | Families | `main.tsx` | C, RP | none | `sign-ups/families.md` |
| Table columns; flags as words (Spanish, Extra toys, Adopt, Held, "?" proposed; Route column "Not ready: <Airtable reason>"); STATUS shows the map problem in place of the status (Map wasn't sure; No match found; Not looked up yet; Needs a ZIP code), footer "· N pickup", sticky header, "Import status" strip with one job button (**Confirm N addresses** / **Review N families**, then **Go to Routes**) | Families | `main.tsx` | C, RP | none | `sign-ups/families.md` |
| Bulk edit: **Set status…**, **Set delivery…**, **Add flag…**, **Remove flag…**, **Clear** | Families, after ticking rows | `main.tsx` `bulk` | C | none | `sign-ups/families.md` |
| **Add family** (manual Entry IDs from 90001; never flagged missing) | Families | `main.tsx`, `model.ts` `nextManualId` | C | `scope.e2e.ts` (button present) | `sign-ups/families.md` |
| Family editor, Details tab: contact and address, Delivery, Status, Pickup RSVP, printed notes, coordinator notes, folded "Family’s sign-up answers" (Rudolph Route, Hardship, Answer language, Jaycee Notes); no flag boxes (flags come from Airtable) | click a row | `main.tsx` `FamilyModal` | C, RP | `journey.e2e.ts` (Save family) | `sign-ups/families.md` |
| Children & letters tab: child fields, Letter to Santa, **Add child**, **Remove child**, drawings | family editor | `main.tsx` | C, LC | none | `sign-ups/families.md` |
| History tab | family editor | `main.tsx` | C | none | `sign-ups/families.md`, `reference/change-log.md` |
| Edits become overrides that later imports keep | Save family | `main.tsx` `saveFamily` | C | `airtable-sync.e2e.ts`, unit | `sign-ups/families.md` |
| Cancel or move to pickup takes the family off its route | Save family | `main.tsx` `saveFamily` | C | unit | `sign-ups/families.md`, `routing/late-changes.md` |

## 5. Address review

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| **Look up N addresses** (shown only while some are left): cache, then US Census batch, then OpenStreetMap; only street, city, state and ZIP are sent; tabs carry units ("Addresses (N to confirm)") | Address review title row | `review.tsx`, `geocode.ts`, `main.rs` `geocode_census`/`geocode_nominatim` | RP | `journey.e2e.ts`, `airtable-export.e2e.ts` | `sign-ups/address-review.md` |
| Addresses tab: queue, map, **Accept suggestion**, click map to drop a pin, Latitude/Longitude under **Type the coordinates**, **Edit address**, **Pin is right** | Address review | `review.tsx` | RP | `journey.e2e.ts`, `airtable-export.e2e.ts` | `sign-ups/address-review.md` |
| Duplicates tab: **Merge into #…**, **Cancel this one**, **Keep both (different families)** | Address review | `review.tsx`, `workflow.ts` `mergeFamilies` | C, RP | unit | `sign-ups/address-review.md` |
| Out of area tab: **Move to pickup**, **Special delivery**, **Include anyway** | Address review | `review.tsx`, `model.ts` `inArea` | C, RP | `journey.e2e.ts` (Move to pickup), unit | `sign-ups/address-review.md` |
| Proposed flags tab (off by default: Settings ▸ Advanced ▸ Proposed flags from Jaycee Notes): from Jaycee Notes and the hardship answer; accept or dismiss each, **Accept all…** ("Add these flags?" dialog), dismissed flags stay dismissed | Address review | `review.tsx`, `importer.ts` `proposals` | C | `journey.e2e.ts`, unit | `sign-ups/address-review.md` |
| Service area (cities + buffer miles) | Settings ▸ "Service area" | `more.tsx`, `model.ts` | C | unit | `sign-ups/address-review.md`, `reference/settings.md` |

## 6. Teams

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| **Add team**; "Santa team" editor: Team name, Team lead, Lead phone, Notes, "Must be back by" (BACK BY column), "Spanish-speaking team member", **Save team**, **Remove team** | Teams | `planner.tsx` `Teams` | C | `journey.e2e.ts` | `routing/teams.md` |
| **Import teams (.csv)** (Team, Lead, Phone, Spanish, Back by, Notes; `.csv` or `.xlsx`; updates teams with the same name) | Teams | `planner.tsx` `importTeams` | C | none | `routing/teams.md`, `reference/files.md` |
| Assign a team to a route (shows "(also Route N)" and "ES") | Route planner ▸ route detail ▸ Team | `planner.tsx` | C, RP | `journey.e2e.ts` | `routing/teams.md`, `routing/route-planner.md` |

## 7. Route planner

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| **Choose counts** for standard and short routes or **As few as fit** | planner controls | `planner.tsx`, `solver.ts` | RP | `airtable-export.e2e.ts`, unit | `routing/route-planner.md` |
| Read-outs: Aim for, Maximum, Back by (**Route timing**); coverage note ("N addresses to confirm…" + **Confirm addresses**, or the reasons + **Show them**); unrouted table holds only families you can add; main button by state (**Confirm N addresses**, **Re-plan** while families don't fit, **Give Route N a team** / **Assign teams to N routes**, **Go to Mail merge**, **Insert new families** when frozen); before the first draft, a setup screen ("Plan routes in three steps": addresses, teams going out, leave and back times) ending in **Draft N routes** | planner controls | `planner.tsx` | RP | `airtable-export.e2e.ts` | `routing/route-planner.md` |
| **Plan routes** / **Re-plan unlocked routes**, shown only before the freeze (keeps locked and special routes, pinned families, route numbers and teams) | planner | `planner.tsx` `rebalance`, `solver.ts` (neighbourhood build since 0.4.6), `solver.worker.ts` | RP | `journey.e2e.ts`, `planning-and-pickup.e2e.ts`, unit | `routing/how-routes-are-planned.md`, `routing/route-planner.md` |
| "Families don't fit" note | planner | `planner.tsx`, `model.ts` `seasonWarnings` | RP | `airtable-export.e2e.ts` | `routing/route-planner.md` |
| Route list and compact route picker (team, stops, duration and print issues) | planner | `planner.tsx` | RP | none | `routing/route-planner.md` |
| Route detail: blocking checks, notes ("No team yet" is a note, not a blocker, since 0.4.6), expandable offline map down to house level (Zoom in / Zoom out / Fit stops / Round trip, pinch, double-click), stop list with ETAs, Start time, back-by check | planner | `planner.tsx` | RP | `journey.e2e.ts` | `routing/route-planner.md` |
| Move a stop earlier/later (whole building moves together) | stop arrows | `planner.tsx`, `model.ts` `shiftStop` | RP | unit | `routing/route-planner.md` |
| Move a stop to another route / **Remove from route** | stop's route menu | `planner.tsx`, `model.ts` `moveGroup`/`removeStop` | RP | unit | `routing/route-planner.md` |
| Pin a family to its route | stop pin icon | `planner.tsx` | RP | unit | `routing/route-planner.md` |
| **Optimize stop order** on one route | route detail | `planner.tsx`, `solver.ts` `resequence` | RP | unit | `routing/route-planner.md` |
| **Lock** / **Unlock** a route | route detail | `planner.tsx` | RP | `planning-and-pickup.e2e.ts`, unit | `routing/route-planner.md` |
| **Delete** an empty route | route detail | `planner.tsx` | RP | none | `routing/route-planner.md` |
| **Split route…** and **Combine routes…**, with return times and team assignments | route detail | `RouteLengthSheet.tsx`, `route-length.ts` | RP | `short-routes.e2e.ts`, unit | `routing/route-planner.md` |
| **Special route** ("New special route", **Create route**) | planner | `planner.tsx` | RP | unit (special routes kept) | `routing/route-planner.md` |
| Unrouted table: **Add to route** ("Choose…"), out-of-area guard | planner, below the routes | `planner.tsx` | RP | none | `routing/route-planner.md`, `routing/late-changes.md` |
| **Insert new families**, shown only after the freeze (cheapest fit into unlocked routes; suggests adding a team) | planner | `planner.tsx`, `solver.ts` `insertNew` | RP | unit | `routing/late-changes.md` |
| **Freeze plan** / **Unfreeze plan** | planner controls | `planner.tsx` | C | `planning-and-pickup.e2e.ts` | `routing/late-changes.md` |
| **Route timing** (folded, above the routes): when teams go out (leave time, window end, target, overtime threshold), time at each stop (minutes at the door, parking), and folded Advanced timing (per extra child, apartment, gate, extra toys, same-building discount, speed, road multiplier), **Save route timing** | planner, above the routes | `planner.tsx`, `more.tsx` `SettingsForm` | C, RP | `scope.e2e.ts`, unit | `routing/route-planner.md` |

## 8. Letter review and cleanup packets

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| Upload counters, **Retry failed** (downloads start by themselves) | Letter review header | `cleanup.tsx`, `attachments.ts` | C, LC | `airtable-export.e2e.ts` | `sign-ups/letter-cleanup.md` |
| Conversion of uploads: photos to JPEG, PDFs to page images (first 4 pages), Word text appended to the letter; HEIC may fail | automatic | `attachments.ts` | C | unit (Word text) | `sign-ups/letter-cleanup.md` |
| Per-upload **Retry** and **Skip upload (print placeholder)** | letter view | `cleanup.tsx` | C, LC | none | `sign-ups/letter-cleanup.md` |
| Tabs: N to look at (only flagged letters: a warning, a failed or unsupported upload, or a flag; `model.ts` `needsLook`), Uploads to check, Looked at, Not printing, All letters | Letter review | `cleanup.tsx` | LC | `cleanup-packets.e2e.ts` | `sign-ups/letter-cleanup.md` |
| Letter view: original, gift wishes, uploads; "Cleaned letter" box; warnings (contact details, too long, emptied); **Previous**, **Next letter**, **Flag**, **Don't print**, **Looks good · next** | Letter review | `cleanup.tsx`, `model.ts` `letterChecks` | LC | `journey.e2e.ts`, `cleanup-packets.e2e.ts`, `airtable-export.e2e.ts` | `sign-ups/letter-cleanup.md` |
| **Cleanup packet** export: From/To Entry ID, Only route, passphrase, **Choose where to save** (`.opsanta-packet`) | Letter review (Advanced ▸ Send letters to helpers on) | `cleanup.tsx`, `workflow.ts` `buildPacket`, `main.rs` `export_packet` | C | `cleanup-packets.e2e.ts` | `sign-ups/cleanup-packets.md` |
| **Open a cleanup packet** (packet mode, only those families) | avatar menu or Settings | `main.tsx` `openPacket`, `main.rs` `open_packet` | LC | `cleanup-packets.e2e.ts` | `sign-ups/cleanup-packets.md` |
| **Save edited packet** (`Cleaned by <name>.opsanta-packet`) | Letter review in packet mode | `cleanup.tsx` | LC | `cleanup-packets.e2e.ts` | `sign-ups/cleanup-packets.md` |
| **Import returned packet**: field-by-field merge; conflicts dialog **Keep mine** / **Take theirs** | Letter review (Advanced ▸ Send letters to helpers on) | `cleanup.tsx`, `workflow.ts` `mergePacket` | C | `cleanup-packets.e2e.ts`, unit | `sign-ups/cleanup-packets.md` |
| Display name used on cleaned letters and packets | Settings ▸ "Your display name" | `more.tsx` | LC, C | `cleanup-packets.e2e.ts` | `sign-ups/cleanup-packets.md`, `reference/settings.md` |

## 9. Mail merge (Letter pages)

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| Configurable output folders, print guide, master packing control list, pickup, special and standard packing control lists, packet reconciliation and saved defaults | Mail merge → Production Run | `ProductionRun.tsx`, `production.ts` | C, PL | `production.test.tsx`, `production-run.e2e.ts` | `printing/production-run.md` |
| One-page toy categories reference, toy demand, Day 1 pickup and Day 2 priority batches, recorded ages, toy choices, parent notes, private letters, per-family uploaded pages, two Entry ID stickers per family by default (1–99 copies) and separate QA team checklist and master list | Mail merge → Toy sorting | `sorting.ts`, `ToySorting.tsx`, `sorting-print.ts`, `printing.ts` | C, PL | `sorting.test.ts` | `printing/toy-sorting.md` |
| Banner: "Ready to print N routes" or "Before printing: …", **Details**; job button (**Review N letters**, **Confirm N addresses**, …) | Mail merge | `mailmerge.tsx`, `printing.ts` `printCheck`, `model.ts` `checks` | PL | `airtable-export.e2e.ts`, unit | `printing/print-center.md` |
| **Print all routes…** / **One PDF per route…** (Print options) / **Print full route packet…** | Mail merge | `mailmerge.tsx`, `printing.ts` | PL | `airtable-export.e2e.ts`, `journey.e2e.ts` | `printing/print-center.md` |
| "Two-sided on plain paper (each family starts on a new sheet)" | Mail merge ▸ Print options | `mailmerge.tsx`, `printing.ts` `pad` | PL | none | `printing/print-center.md` |
| **Print extra stickers…** by name or Entry ID, separate quantities for each selected family, Avery 5163 or 5160. **Extra ID stickers** in Print only works for pickup and delivery without letter downloads. | Mail merge → Toy sorting or welcome → Print only | `ToySorting.tsx`, `PrintOnly.tsx`, `StickerQuantity.tsx`, `printing.ts` | C, PL | `print-only.e2e.ts`, unit | `printing/toy-sorting.md`, `printing/print-only.md` |
| Team packet contents: cover with map and QR codes, route sheet, bag labels, optional packing manifest, letters in stop order; version stamp and shred footer | the PDF | `printing.ts` | PL, TL | `journey.e2e.ts`, unit | `printing/print-center.md`, `christmas-eve/team-lead.md` |
| Print state per route: Not printed / Up to date / Needs reprint; each family's letter page in stop order (`MergePage`) | Mail merge route list and preview | `mailmerge.tsx`, `model.ts` `printState` | PL | `journey.e2e.ts`, unit | `printing/reprints.md` |
| **QR codes for phones** (Google Maps legs, addresses only), **Copy** | Mail merge route header | `mailmerge.tsx`, `printing.ts` `navigationText` | PL, TL | `scope.e2e.ts` (present), unit | `printing/print-center.md`, `christmas-eve/team-lead.md` |
| Labels: Avery 5163 or 5160, "Street address on labels" (each route starts on a fresh sheet) | Mail merge ▸ Print options | `mailmerge.tsx`, `printing.ts` `labels` | PL | `journey.e2e.ts` (5163 geometry) | `printing/labels.md` |
| **Alignment test page** | Mail merge ▸ Print options | `printing.ts` `labelTest` | PL | none | `printing/labels.md` |
| **Reprint changed routes (N)…** (one PDF of the stale packets) | Mail merge | `mailmerge.tsx` | PL | none | `printing/reprints.md` |
| **Print changed pages…** (sheet, manifest, labels and only changed letters) | Mail merge | `printing.ts` `replacement` | PL | `journey.e2e.ts`, unit | `printing/reprints.md` |
| "Call these teams" with **Copy call list** | Mail merge | `mailmerge.tsx` `diffText` | C, PL | none | `printing/reprints.md` |
| **Print pickup packet…** before or after routing, ready families, holds, short IDs, check-in sheet, letters and labels | Mail merge ▸ Letter pages ▸ Pickup event | `mailmerge.tsx`, `printing.ts` `pickupPacket` | C, PL | `season-run.e2e.ts`, `planning-and-pickup.e2e.ts` | `printing/pickup-event.md` |
| **Coordinator holds (N)** | Mail merge ▸ Extra printouts (Advanced) | `printing.ts` `letterProof` | C | none | `printing/pickup-event.md`, `sign-ups/letter-cleanup.md` |
| **MyRouteOnline CSV** (Entry ID + address, home families only) | Mail merge ▸ Extra printouts (Advanced) | `importer.ts` `fallbackCsv` | C, RP | `scope.e2e.ts` (present), unit | `printing/myrouteonline-fallback.md` |

## 10. Change log, Settings and the purge

| Feature | Where in the app | Code | Who | Evidence | Guide |
|---|---|---|---|---|---|
| Change log: search, newest 500, before/after, reason ("Before printing" when none) | Change log | `more.tsx` `ChangeLog`, `model.ts` `audit` | C | none | `reference/change-log.md` |
| Change log **Export change log (.csv)**; Change column shows before → after, search reads the values | Change log | `more.tsx` | C | none | `reference/change-log.md` |
| Settings: Season (with Airtable view), North Pole, Service area, Advanced, Airtable; **Save settings** with validation | Settings | `more.tsx` | C | `airtable-sync.e2e.ts`, `cleanup-packets.e2e.ts` | `reference/settings.md` |
| Settings ▸ Advanced switches, off by default: **Airtable Sync**, **Send letters to helpers**, **Assignment sheet for the volunteer lead**, **Extra printouts in Mail merge**, **Proposed flags from Jaycee Notes**. With a switch off, its buttons aren't rendered | Settings | `model.ts` `features`, `more.tsx` | C | `scope.e2e.ts`, `airtable-sync.e2e.ts`, `cleanup-packets.e2e.ts`, unit | `reference/settings.md` |
| **Purge sensitive records**: type PURGE CHILD DATA, **Purge now**; deletes backups; Jan 31 reminder | Settings ▸ "After the season" | `main.tsx`, `workflow.ts` `purge`, `main.rs` `vacuum_season`/`purge_backups` | C | `season-security.e2e.ts`, unit | `after-the-season/purge.md` |

## 11. In the code but with no guide

| Item | Why there's no guide |
|---|---|
| Browser preview (`npm run dev`) | Developer tool with synthetic data only. Covered by the repo README. |
| E2E build (`e2e` Cargo feature) | Must never reach volunteers. Covered by `e2e/README.md`. |
| ~~Family statuses "delivered" and "missed"~~ | Removed (Nov 5): older season files turn them back into routed or verified. |
| Overview page (stat cards, funnel, Route overview, Task list) and its season-menu and menu-bar items | Removed (Nov 20): the step bar, Routes and Print already show all of it. |
| `asset_*`, `vacuum_season`, `write_export` and other internal commands | No direct user action; they run behind the features above. |

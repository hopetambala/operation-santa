# Operation Santa — full feature walkthrough checklist

Audited 2026-12-03 from the working tree (`claude/s01-usability-fixes` @ `85904a9`)
against `site/FEATURE-INVENTORY.md`, `apps/desktop/src/*.tsx`,
`apps/desktop/src-tauri/src/main.rs` (macOS menu + 27 IPC commands), and `e2e/specs/`.

**This is not an Electron app.** It is Tauri 2 (Rust + macOS WKWebView).
Playwright `_electron` cannot drive it. The repo's driver is WebdriverIO's Tauri
service (`e2e/wdio.conf.ts`, embedded WebDriver on 127.0.0.1:4445), mocked at the
IPC layer (`e2e/support/app.ts: installMocks`). Recording is ffmpeg/AVFoundation
full-screen capture (device "Capture screen 0", verified working 2026-12-03).

Two videos are required:

| Video | Build | Identity | How driven |
|---|---|---|---|
| A — old | `/Applications/Operation Santa.app`, v0.4.3, installed 2026-12-01 (TestFlight), code = `main` @ `e868839` | `org.pasadenajaycees.opsanta` (production) | **Decision needed — see CUE-SHEET.md §Old build.** No WebDriver in a TestFlight build; either (a) rebuild `main` as the Dev E2E app in a git worktree and drive it with the same spec, or (b) drive the real `/Applications` binary by full path with Computer Use/keyboard. Never `open -a "Operation Santa"`. |
| B — new | `npm run e2e:build` from `85904a9` ("Fix every S01 usability finding…") | `org.pasadenajaycees.opsanta.dev` (Dev, slate/hazard icon) | `npm run walkthrough:record -- --variant new` |

Both use synthetic data only (`e2e/support/fixture.ts`, 10 invented families
26001–26010), a fresh `OPSANTA_DATA_DIR` per run, mocked Census/Nominatim/
Airtable/keychain/dialogs, and no real season file, keychain entry, or network call.

---

## 1. Launch / onboarding

- [ ] Cold launch → **Welcome window** (760×520, fixed): brand mark, "Operation Santa", version, **New season… / Open season… / Open the guide**, **Recent seasons** list (+ remove-from-recents ×)
- [ ] Help ▸ **How the Four Steps Work** overlay (also auto-shown once after first season open): Import → Routes → Letters → Print, "Got it"
- [ ] Top bar in workspace: step bar (number/check + what's-left per step, tooltips), tab icons/badges, bell (open tasks), save state ("Saving…" / "Encrypted · saved on this device"), **Import families / Plan routes** shortcuts, avatar/season menu, error banner + toasts
- [ ] Update offer at launch (**Install and restart / Later**) and updates paused Dec 20–26 — *E2E build has no updater; shown as narration cue only, covered by `updates.e2e.ts`*
- [ ] "Move Operation Santa to the Applications folder?" modal — *only when run outside /Applications; not in E2E identity, narration cue only (`e2e/install/move.e2e.ts`)*

## 2. Season files & passphrases (File menu / avatar ▸ Your season)

- [ ] **Start a new season** modal: season name, passphrase ×2 (≥10 chars, mismatch error), **show/hide eye** on every passphrase field (S01 A1), "everyone shares one passphrase, keep it in the club's password manager", **Remember on this computer (system keychain)**, "Choose where to save it" → native save panel (mocked in E2E)
- [ ] **That folder syncs to the cloud** warning modal (Save there anyway / Choose another folder)
- [ ] **Unlock your season** modal: passphrase, remember checkbox, wrong-keychain-passphrase falls back to asking
- [ ] **Your season** modal (avatar): season name, **Version x.y.z** (S01 protocol), New/Open season, Open a cleanup packet, Settings, Change log, Check for updates, **Lock now**
- [ ] Auto-save after every change; auto-lock after 30 min idle; file locked while open; encrypted backups every 15 min / before imports, geocoding, rebalancing, packet merges, purge (last 20) — *narrated, not waited out*
- [ ] **Lock now** → welcome window returns; reopen from Recent seasons

## 3. Step 1 · Import — Families

- [ ] **ImportStart** empty state: names the Airtable view from Settings (`Mail Merge Dev`, S01 A3), Letters table → ⋯ → **Download CSV**, drop-zone + **Choose the Airtable export…**, CSV/XLSX, import-soon warning
- [ ] **Review your import** modal (wide): count badges *with units* (new/changed/missing/uploads/flags/pickup, S01 A4), "What happens next?" fold (never deleted, in-app edits win, pickup never routed), flag checkbox columns, field-by-field diff, warnings, **Cancel import / Accept import**
- [ ] Uploads download after import; expired (410) links prompt a fresh export
- [ ] **Families** table: search (name/address/email/Entry ID), filter menu (All/Home/Pickup/Special/New/Verified/Not on a route/Proposed flags/Missing/Cancelled), flags as words, sticky header (S01 A6), "· N pickup" footer, floating lookup status (S01 A5)
- [ ] **ImportStatus** line: "N of M home deliveries are on the map… Step 1 is done", primary job button (**Confirm N addresses / Review N families**, then **Go to Routes**, S01 B9)
- [ ] Bulk edit after ticking rows: **Set status… / Set delivery… / Add flag… / Remove flag… / Clear**
- [ ] **Add family** (manual IDs from 90001)
- [ ] **Family editor** modal: Details tab (contact/address, Delivery, Status, Pickup RSVP, Rudolph Route, Hardship, language, flags incl. Add flag/Dismiss proposals in place + link to review item, printed + coordinator notes — "edits don't go back to Airtable", S01 B1–B3), **Children & letters** tab (child fields, Letter to Santa, Add/Remove child, drawings), **History** tab; Save family (edits become overrides; cancel/move-to-pickup un-routes)

## 4. Step 1 · Import — Address review (4 tabs)

- [ ] **Look up N addresses** (only while some remain): Census → OpenStreetMap, only street/city/state/ZIP sent
- [ ] **Addresses (N to confirm)**: queue, single-pin map, what-is-missing list (S01 B6), "You have / Map found" side-by-side, **See the suggestion in Google Maps**, **Accept suggestion**, click map to drop a pin, Type-the-coordinates fold, **Edit address**, **Pin is right**, map Zoom in/out/Fit
- [ ] **Duplicates (N groups)**: "Possible duplicates… two households share an address" rule, **Merge into #… / Cancel this one / Keep both**
- [ ] **Out of area**: **Move to pickup / Special delivery / Include anyway**
- [ ] **Proposed flags (N families)**: each names its source (Jaycee Notes / form language / hardship answer) and its effect, **Add flag / Dismiss** per flag, **Accept all…** → **Add these flags?** confirmation with per-flag counts + what stays open (S01 B1,B2,B5,B8); dismissed stays dismissed on re-import

## 5. Step 2 · Routes — Teams

- [ ] **Teams** table (TEAM/LEAD/PHONE/SPANISH/BACK BY/ROUTE): **Add team**, **Santa team** modal (name, lead, phone, notes, "Must be back by", Spanish-speaking member, Save/Remove team), empty-state "team count is enough for a draft"
- [ ] **Import teams (.csv)** (.csv/.xlsx, same-name updates) → **Remove teams that aren't in this sheet?** modal if the sheet drops teams
- [ ] Early-back-by team becomes a blocking route check (S01 H2)

## 6. Step 2 · Routes — Route planner

- [ ] Empty state: numbered order 1 Addresses → 2 Teams going out → 3 Timing → 4 Plan routes, **Open Teams**
- [ ] "How many routes": **One per team / As few as fit**; "Teams list has N… **Plan for N**" when the count disagrees (S01 C1–C3)
- [ ] Read-outs: **TARGET · LIMIT** + **Change timing**, **LONGEST ROUTE**, coverage note ("N addresses to confirm… **Confirm addresses / Show them**"), one state-driven primary button, "Families don't fit" note
- [ ] **Route timing** panel (above routes): leave time, window end, target, hard limit, minutes at door, parking; folded Advanced (per extra child, apartment, gate, extra toys, same-building discount, speed, road multiplier, each with help), **Save route timing** (guarded form, S01 C4–C5)
- [ ] **Plan routes / Re-plan unlocked routes** (worker solver, progress → toast with longest/shortest, S01 C3)
- [ ] Route cards: stops, children, miles, duration bar, team, finish, **area / Spanish / Rudolph / bags facts** (S01 H3)
- [ ] Route detail: named blocking checks ("Assign a team" etc., S01 C7–C9), team picker "(also Route N)" + ES, zoomable/pannable map (Zoom in/out/Fit route, numbered stops), stop list with ETAs, start time, back-by check
- [ ] Stop controls: move earlier/later (building moves together), move to another route, **Remove from route**, pin ("Pin: keep on this route when you re-plan"), **Re-sequence**, **Lock/Unlock** route, **Delete** empty route
- [ ] **New special route** modal → Create route; Unrouted table **Add to route** (out-of-area guard)
- [ ] **Freeze plan / Unfreeze plan**; after freeze: **Insert new families** (never both with re-plan)
- [ ] **Assignment sheet (.csv)** button (only with Settings ▸ Advanced ▸ Assignment sheet on, S01 H1)

## 7. Step 3 · Letters — Letter cleanup (+ packets)

- [ ] Upload counters ("Children's uploads (letters and drawings) N/M ready", S01 A5), **Retry failed**, per-upload **Retry / Skip upload (print placeholder)**; photo→JPEG, PDF→page images, Word→text conversion
- [ ] Tabs: **N to look at / Uploads to check / Looked at / Not printing / All letters** (only flagged letters queue: warning, failed upload, or flag)
- [ ] Letter view: original + English translation, gift wishes, uploads, "Cleaned letter" box, warnings (contact details, too long, emptied), **Previous / Next letter / Flag / Don't print / Looks good · next**
- [ ] Advanced ▸ Send letters to helpers on: **Export a cleanup packet** modal (From/To Entry ID, Only route, passphrase), **Open a cleanup packet** → packet mode (only those families), **Save the edited packet** modal, **Import a returned packet** → field-by-field merge, **N conflicts** modal (**Keep mine / Take theirs** per conflict)

## 8. Step 4 · Print — Print center

- [ ] **Check before printing**: blocking problems + warnings, **Show details**; "Everything checks out."
- [ ] **All routes, one PDF / One PDF per route / Export PDF** (one route); Duplex toggle; team packet contents (cover + map + QR, route sheet, packing manifest, letters in stop order, bag labels, version stamp, shred footer) — *exported PDF opened briefly if time permits*
- [ ] Print state per route: Not printed / Up to date / Needs reprint, **Review**
- [ ] **QR codes for phones** (Google Maps legs) + **Copy**; **Call these teams** + **Copy call list**
- [ ] Labels: Avery 5163 / 5160, "Street address on labels", **Alignment test page**
- [ ] **Needs reprint (N)**, **Replacement pages** (after a late change)
- [ ] Other printouts: **Pickup event packet (N)**, **Coordinator holds (N)**, **MyRouteOnline CSV**

## 9. Late change (cross-cutting, after printing)

- [ ] Edit a printed route's family/stop → **Leave a note for the next person** modal (8 reasons; "other" requires text) → route marked Needs reprint → replacement pages only

## 10. Change log, Settings, purge

- [ ] **Change log**: search, newest 500, before → after, reason, **Export change log (.csv)**
- [ ] **Settings** groups: Season (display name, year, Airtable view), North Pole (address, phone), Service area (ZIPs), Printing (children per bag), Advanced (North Pole lat/lon, Maps link size, letter-length flag, switches: **Airtable Sync / Send letters to helpers / Assignment sheet**), Airtable (read-only) base+table, **Airtable connection** token Save/Remove (keychain; mocked in E2E), **Save settings** with validation, **Leave without saving?** guard (Keep editing / Discard changes)
- [ ] **Check for updates** (Settings / season menu) — *no updater in E2E/MAS builds; narration cue*
- [ ] **Purge sensitive records** modal: type `PURGE CHILD DATA`, **Purge now** — **opened and cancelled only in the recording; never completed** (deletes backups, Jan 31 reminder)

## 11. Keyboard shortcuts & native macOS menus (`main.rs` app_menu)

| Shortcut | Action | Shortcut | Action |
|---|---|---|---|
| ⌘, | Settings… | ⌘1–⌘4 | Steps 1 Import / 2 Routes / 3 Letters / 4 Print |
| ⌘N | New Season… | ⌘P | Print Center |
| ⌘O | Open Season… | ⌘L | Lock Season |
| ⌘I | Import Airtable Export… | ⌘? | Operation Santa Guide |
| Esc | Close modal (focus returns) | Tab / ⇧Tab | Trapped inside modal |
| ⌃/⌘+scroll, pinch | Map zoom | — | Edit (Undo/Redo/Cut/Copy/Paste/Select All), Window (Minimize/Maximize), App (About/Services/Hide/Quit), View ▸ Change Log, Toggle Full Screen — native, shown in the menu-bar pan at the start of each video |

## 12. Clean shutdown

- [ ] **Lock now** → toast → welcome window; ⌘Q / Quit from the app menu; relaunch shows the season under Recent seasons (new video only; old video ends at Quit to avoid touching its real recents/keychain)

## Deliberately not demonstrated live (narrated on the cue sheet)

Real Airtable/Census/Nominatim calls, real keychain writes, updater install,
Move-to-Applications, purge completion, 30-minute auto-lock, 740-family scale run
(`airtable-export.e2e.ts`, 15–25 min), Windows build. Each is covered by an
existing E2E spec named above; the walkthrough stays on synthetic data.

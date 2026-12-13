# Walkthrough cue sheet / narration script

## 0.4.8 Dev candidate recording

This 1:11 silent tour uses the native Dev app and synthetic sign-ups. The map shows regional road times. The cover frame comes from the PDF saved by Mail merge. Captions use the encoded screenshot durations. Coordinator acceptance is pending.

| Time in the video | Screen or action |
|---|---|
| 00:00.000 | Open Operation Santa Dev |
| 00:04.320 | Create an encrypted season |
| 00:08.000 | Check the import before accepting it |
| 00:11.840 | Check the imported families |
| 00:16.960 | Review the family list |
| 00:18.960 | Review address matches |
| 00:20.960 | Confirm the remaining pins |
| 00:24.600 | Add Santa teams |
| 00:26.600 | Plan the routes |
| 00:31.800 | Select a route |
| 00:33.800 | Zoom in to house level and keep a numbered stop in view |
| 00:35.800 | Zoom out one level |
| 00:37.800 | Fit the selected route |
| 00:39.800 | Review flagged letters |
| 00:41.800 | Export a cleanup packet |
| 00:46.160 | Review letters in Mail merge |
| 00:52.720 | Save the route packet as a PDF |
| 00:54.720 | Read the saved route packet cover |
| 00:56.720 | Check the printed route |
| 00:58.720 | Review season changes |
| 01:02.880 | Check season settings |
| 01:08.040 | Lock the season |

## Recorded runs (2026-12-03, both on ~/Desktop)

| Video | File | Length | Capture |
|---|---|---|---|
| A — old, TestFlight 0.4.3 code (`main@e868839`, Dev E2E worktree build) | `~/Desktop/old-testflight-0.4.3.mp4` (+ `-cropped.mp4`, 1440 wide) | 116 s | Fronted full-screen ffmpeg, cropped to the window. 8/8 sections passed. |
| B — new, S01 fixes + follow-ups (`85904a9`→`e204220`, v0.4.4, Dev E2E) | `~/Desktop/new-s01-fixes.mp4` | 70 s | **Background**: app never focused (Desktop-2 etiquette); 18 WebDriver screenshots held 2–12 s each and assembled. 8/8 passed. The print-PDF minute compresses to ~12 s here, so B's cue offsets below are tour-clock, not frame-exact. Tour-clock cues: `node scripts/record-walkthrough.mjs --cues-only e2e/.artifacts/2026-12-04T00-51-24-119Z` |

Re-record either with `npm run walkthrough:record -- --variant old|new`
(add `--capture screen` only with permission to front the app).



The table below is the full **planned** tour. The spec films a subset today: it
skips the late-change reason (cue 15) and never opens the purge (cue 16); both
are covered by `journey.e2e.ts` and `season-security.e2e.ts`.
Times are **planned** (pacing: ~1.2 s pause per step, slow typing, smooth scroll).
The recorder writes the *actual* times to `cues.json` next to each MP4
(`e2e/support/app.ts` RUN_DIR pattern); regenerate this table from that file
after a run with `node scripts/record-walkthrough.mjs --cues-only <run-dir>`.

## Video B — new (S01 fixes, `85904a9`, Dev identity) · target ≈ 14 min

| # | Time (plan) | Feature (checklist §) | How it's triggered | Seed / reset |
|---|---|---|---|---|
| 1 | 00:00–00:40 | Menu bar + About (§11, §1) | ffmpeg starts; AppleScript-free: app fronted via Tauri window API, menus opened by ⌘, ⌘N… accelerators during the tour | Fresh `OPSANTA_DATA_DIR`, localStorage cleared by `e2e.ts` |
| 2 | 00:40–01:20 | Welcome + Four Steps (§1) | Cold launch; Help tour overlay auto-shows after first open — shown on welcome via season open later; here: recents empty state | — |
| 3 | 01:20–02:20 | New season modal (§2) | ⌘N; type name; passphrase eye toggle; deliberate mismatch → error; fix; Remember checkbox on | Mock save dialog → `RUN_DIR/Operation Santa 2026.opsanta`, mocked keychain |
| 4 | 02:20–03:20 | ImportStart + Review import (§3) | Choose export → fixture CSV injected into the file input (native picker is mocked); scroll badges/diff; open "What happens next?" | 10 synthetic families 26001–26010 |
| 5 | 03:20–04:00 | Accept import + uploads (§3) | Accept; toast counts; uploads convert (mocked PNG) | Mock Census/Nominatim/Airtable hosts |
| 6 | 04:00–05:00 | Families table + family editor (§3) | Search, each filter, tick rows → bulk bar, Add family (open/cancel), open Alder Test → Details/Children & letters/History tabs, Esc | No save on the demo edit |
| 7 | 05:00–06:30 | Address review ×4 tabs (§4) | Look up (mocked); Addresses: side-by-side, Google Maps link, Accept suggestion, zoom buttons; Duplicates copy; Out of area → Special delivery; Proposed flags → Accept all… → Add these flags? | Fixture has 1 miss (26006), 1 out-of-area (26007), proposals from notes |
| 8 | 06:30–07:00 | Import done → Routes (§3, §6) | ImportStatus "Step 1 is done" → Go to Routes; empty-planner 4-step order | — |
| 9 | 07:00–08:00 | Teams (§5) | Add Team Rudolph + Team Comet (Spanish, back-by) via Santa team modal; Import teams button shown | 2 teams from `support/season.ts` |
| 10 | 08:00–09:30 | Route timing + Plan (§6) | Open Route timing, Advanced fold, Save; One per team; Plan routes; read TARGET·LIMIT/LONGEST; route cards (Spanish/Rudolph/bags) | Solver worker, deterministic fixture |
| 11 | 09:30–10:30 | Route detail (§6) | Open Route 1: blocking checks, team assign, map Zoom/Fit, pin tooltip, move-stop menu, Re-sequence, Lock route; New special route modal (create, then Delete empty route); Freeze plan | Reason modal not needed pre-print |
| 12 | 10:30–11:30 | Letter cleanup (§7) | Tabs; flagged letter (phone warning); edit cleaned text; Looks good · next; Flag; Don't print shown; uploads Retry/Skip shown | — |
| 13 | 11:30–12:00 | Cleanup packets (§7) | Settings: Send letters to helpers on → Export packet modal (range+passphrase, save mocked); Import returned packet + conflicts shown from `cleanup-packets` flow if time, else modal tour only | Advanced switch reset at §15 |
| 14 | 12:00–13:00 | Print center (§8) | Check before printing; QR codes + Copy; Avery 5163; Export PDF (all routes); Review; Needs reprint state | PDFs land in RUN_DIR |
| 15 | 13:00–13:40 | Late change + reason (§9) | Move a stop on the printed route → Leave a note… (other + text) → Needs reprint → Replacement pages | — |
| 16 | 13:40–14:20 | Change log + Settings + purge (§10) | ⌘? no — avatar → Change log: search, Export; ⌘, Settings: scroll groups, Advanced switches, Leave-without-saving guard (Keep editing), Save; Purge modal opened, typed phrase shown, **Cancel** | Purge never completed |
| 17 | 14:20–14:50 | Shortcuts recap + shutdown (§11, §12) | ⌘1–⌘4 step hop, ⌘P, Esc; avatar → Lock now → welcome; ⌘Q | — |

## Video A — old (TestFlight 0.4.3, `main` @ `e868839`) · same script, ≈ 14 min

Identical cues 1–17 so the two videos diff cleanly. Differences the viewer will
see (pre-S01 wording/states, per `s01-findings.test.tsx`): passphrase fields
without the shared-passphrase explanation, import preview without per-kind
consequences, "Check pin"-style terse states, planner "Fleet"-era labels and
`TARGET/SPREAD`-era read-outs, timing partly in Settings, route checks as counts,
no in-dialog proposal actions. Any cue whose control was renamed is driven by
the old spec's own helpers when built from that worktree.

## Old build

Option A1 (chosen 2026-12-03): the 0.4.3 code at `e868839`, rebuilt in a detached
worktree as the Dev E2E app and driven by the same spec. The real
`/Applications/Operation Santa.app` is never launched, so no real season,
recents or keychain entry can appear on camera.

## Permissions / tools verified 2026-12-03

- ✅ `ffmpeg` 8.1.1, AVFoundation "Capture screen 0" — 1 s test capture succeeded (`/tmp/screen-test.mp4`), so Screen Recording is granted to the terminal.
- ✅ WebdriverIO + Tauri service installed (`node_modules/.bin/wdio`); ❌ Playwright absent — and not usable for Tauri/WKWebView anyway.
- ⚠️ Accessibility (System Settings → Privacy & Security) is only needed for option A2 (Computer Use clicks on native menus/dialogs).
- ⚠️ Only one app on WebDriver port 4445 at a time; keep the Mac awake (`caffeinate` is in the record command).
- ⚠️ E2E builds open `always_on_bottom`/unfocused by design (`main.rs stay_behind`, `wdio.conf.ts` fails a run if the app takes focus). The walkthrough config (`e2e/wdio.walkthrough.conf.ts`) drops that guard and the spec fronts the window via the Tauri window API before capture starts.

# Walkthrough cue sheet

## From wish lists to packed bags · 0.4.11 Dev

This [silent walkthrough](../site/assets/videos/walkthrough-0.4.11-dev.mp4) runs for 1:50. It uses the Dev app, nine fictional families and the PDFs saved by Mail merge. The page numbers apply to these examples. For each print job, read the ranges on its cover or first check-in sheet.

[English captions](../site/assets/videos/walkthrough-0.4.11-dev.vtt)

| Time | What to do |
|---|---|
| 00:00 | Operation Santa, from wish lists to packed bags. Fictional families in 0.4.11 Dev. |
| 00:04 | Review the import totals before you accept. One of these nine families chose pickup. |
| 00:09 | Confirm addresses. In Letter review, resolve flags before printing wish lists. |
| 00:14 | In Mail merge, open Toy sorting. Choose the committee counts and save the toy demand PDF. |
| 00:20 | Read each toy row by age. Three children aged 6–8 picked art supplies first. Second choices are counted separately. |
| 00:27 | Choose Volunteers · Wish lists, then Pickup families · Day 1. Save the wish lists for the sorting tables. |
| 00:33 | Write Pickup #26005 on both bags. Bag 1 of 2 holds gifts for three children. Bag 2 of 2 holds gifts for one. |
| 00:41 | Pickup labels need a draft route. Check the team count and times, then draft the routes. |
| 00:46 | Open Mail merge → Print options. Print the alignment test on plain US Letter at 100% and compare it with a label sheet. |
| 00:53 | Choose Pickup event, then Print pickup packet. Save the PDF for the December 21 check-in team. |
| 00:59 | Read the first check-in page. In this packet, pages 1–2 go on plain paper and page 3 goes on label stock. |
| 01:05 | The committee matches each label to the pickup number and bag number. Keep labels and private letters off volunteer tables. |
| 01:11 | After the final import, check every stop. In Routes, freeze the plan and open Mail merge. |
| 01:16 | Clear any blockers. Select Route 01 and choose Print full route packet to save its PDF. |
| 01:22 | Follow the cover. Print page 3 on Avery 5163 labels at 100%, single-sided. Print pages 1–2 and 4–8 on plain paper. |
| 01:29 | Return to Toy sorting. Save one volunteer PDF in priority order, with unassigned families last. Print it single-sided. |
| 01:36 | Write “R1 S1 · Bag 1 of 1” on the bag. Tick each child as you pack. At QA, check the contents and initial the sheet. |
| 01:44 | Match Route 1, Stop 1 and Bag 1 of 1. Apply the label and place the bag with the rest of Route 1. |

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

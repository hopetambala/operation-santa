# Synthetic rehearsal, website and videos

## Check real output using synthetic inputs

Read `e2e/README.md` and run the current fixture journeys. Inspect PDFs with a text extractor and rendered pages. Check for clipped content, page breaks, continuations, drawings, duplex ranges, label geometry, private details and totals. Derive expectations from the fixtures for this release. Keep a small evidence table of expected and observed results.

- Exercise normal season creation, import, save, lock, reopen, backup, conflict handling and purge. Include the isolated Mac sandbox and Dev move-and-restart tests. Record any checks that require interactive panels or physical printing separately.
- Reconcile each delivery letter to the route, stop and paper Entry ID on every bag label. Verify complete bag sequences, cover totals, held families and pickup separation. Include the large synthetic export, `npx tsx scripts/check-road-plan.ts --synthetic` and `npx tsx scripts/check-short-routes.ts`. Check for duplicates, unserved families and time limits.
- Compare sorting stickers and the QA roster to the same batch by ID, route and stop. Check priority quantities and volunteer privacy. Keep private letters, QA records and detailed labels separate from volunteer sheets.
- Exercise `e2e/specs/print-only.e2e.ts`. The original regression uses 43 pickup families and 101 children, plus unrelated delivery records. Two PDFs contain 37 and 3 distinct families, one missing from the roster. Check 39 matches and four remaining families with six children and two drawings. Verify the actual selected letters, labels and packet. Include duplicate pages, leading zeros, held or ambiguous entries, missing Status and Flags, undoing exclusions, cancellation, ending the session and reopening a normal season without saved print-only data.
- Use synthetic fixtures for Airtable. Never run ignored live tests against real data or production service credentials. Report skips and any untested device, service or physical output.

## Refresh the volunteer materials

Read `site/PUBLISHING.md`, `site/FEATURE-INVENTORY.md` and `walkthroughs/CUE-SHEET.md`. Check the actual candidate in Dev for screen names, controls, prerequisites and privacy. Update the landing page, navigation, search descriptions, install and start pages, affected roles, feature pages, cross-links, privacy guidance, feature inventory and README. Retain historical version references where accurate. Keep guide-only changes separate from the tagged source.

- Capture fresh synthetic Dev screenshots via the isolated WDIO guide flows or a dedicated synthetic spec. Use the actual app or demo UI at legible sizes. Inspect each frame. Avoid recording an entire desktop with other work visible. The existing walkthrough recorder can capture the full screen, so prefer app-only captures and chapter slides on a shared machine.
- Refresh the current volunteer tour, Print only and Packing and QA videos for the release. Add focused coverage for substantial new workflows. Follow `site/assets/videos/` naming and the existing brand. Keep Dev and fictional data visible. Export browser-compatible 1920×1080 H.264 MP4 with fast start, poster JPEG, timed English WebVTT captions, and matching transcripts and timestamps. Update duration labels, captions, poster and video references together. Preserve older public assets when linked.
- Use `ffprobe` to inspect duration and codecs, `ffmpeg -v error -xerror -i FILE -f null -` to decode each video fully, and a contact sheet to review crops, copy, readability and privacy. Test that captions cover the full timeline without gaps or overlaps, including the last cue.

## Test locally and live

1. Mirror `.github/workflows/pages.yml` in an isolated preview. Type-check `npx tsc -p site/_demo`, bundle `npx vite build --config site/_demo/vite.config.ts` and build Jekyll with the configured `/operation-santa` base URL. Serve on loopback. Keep preview-only dependencies and generated assets out of the commit.
2. Check every internal link, fragment, image, poster, caption and source. Test desktop Chromium and narrow WebKit with Playwright. Verify the guide can be reached from navigation, direct links and search, the version and download targets agree, playback and captions actually start, mobile pages fit, and there are no browser errors.
3. Exercise import and letter review, priority changes, the sorting demo through completion and reset, and all six sample downloads. Open wish lists, QA checklist, toy categories, toy demand, route packet and pickup packet. Check page counts and representative text from the fixtures.
4. Review the guide diff for sensitive data. Open the guide PR, attach it, wait for required checks, and merge only once the release links are live. Compare app code and manifests with the tag again. Verify `pages.yml` for the merged SHA. Download its `github-pages` artifact, unpack safely, check internal references again, and compare every served file with `https://hopetambala.github.io/operation-santa/`. Allow for cache propagation, then repeat the browser and PDF checks against the public site. Record counts and failures in the archive.

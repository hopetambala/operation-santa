# Operation Santa · 2026 lessons and 2027 handoff

**Every eligible family gets served. Every child has a recorded plan.** If a route needs extra time, flag it and find support. Never remove a household to make an estimate look better. A printed packet proves neither packing nor delivery.

Start with the [volunteer guide](https://hopetambala.github.io/operation-santa/) and [2026 closing release, 0.4.26](https://github.com/hopetambala/operation-santa/releases/tag/v0.4.26). This handoff describes the workflow and the failures that shaped it. It contains no live roster, access credentials or claim that all gifts were delivered.

## First committee meeting

| Owner | Decision to record before rehearsal |
| --- | --- |
| Season coordinator | Name the official roster, cutoff, backup operator, approved exceptions and who can release a hold. Confirm pickup and delivery dates and record retention. |
| Import and letter leads | Agree on an all-records export, required fields, language coverage, privacy checks and who can approve edits. |
| Route lead | Confirm the depot, departure, first visit, return deadline, buffer, driver availability, languages and second trips. Measure visit time at large buildings. |
| Packing and QA leads | Confirm toys per priority, special handling, backfill policy, label stock, sticker counts and separate packing and inspection responsibilities. Name one Jaycee to maintain the master. |
| Print and dispatch leads | Reserve printers, paper and spare stock. Name one assignment recorder, an outage backup and the person who recalls superseded packets. |
| Independent verifier | Agree on the original source, evidence location and who can withhold a failed export. Rehearse the check before families rely on it. |

**Reset the year before importing.** Version 0.4.26 starts with 2026 defaults. The wait until 4:30 PM for the first visit is explicitly conditional on 2026 in [model.ts](apps/desktop/src/model.ts). Confirm the new year's rules and test the actual year, including an early arrival. Changing the season name alone cannot establish correct timing. Refresh all dates in guides, sample files and print instructions.

## What went wrong and how to catch it

| 2026 observation | Check next season |
| --- | --- |
| A filtered mail merge view lost 39 records because it required an address. | Compare the full set of IDs with the source before filtering. Keep pickup families, holds and unresolved addresses visible for reconciliation. Unhiding fields cannot restore filtered rows. |
| An early import put every ordinary delivery in Priority 3. | Read both **Priority** and **Priority Level**, including labels such as **Priority 1**. Compare counts by priority with the source before estimating toys. A missing or blank priority defaults to 3. Investigate invalid or unexpectedly uniform results. |
| A time-based planner left 86 families out. Dropping one building at a time penalized apartments. | Assert complete coverage before comparing travel times. Keep buildings intact, protect large stops early and give an unusually large building a dedicated standard trip when feasible. Reconcile every family and child within it. |
| Short routes approached standard duration. | Allocate the smaller workload from the start. Compare actual round-trip estimates and team deadlines. Travel and a large stop can dominate even a low stop count. |
| Combined PDFs led volunteers to mix check-in, packing, inspection and label stock. | Give each station one clearly owned record. Separate plain paper and Avery sheets in Production Run. Track who received each stack. |
| A map assembled from printed pages could lose parts of a trip. | Use the saved season's road legs. Check the outbound drive, each connection and the return. Match the plan revision, trip numbers and stop order to the actual packets. |

These are historical failure cases. Derive all counts anew from the approved season. Keep detailed rosters and exception evidence private.

## Import and review

1. Use a fresh, authorized source. Record the export time, view, file hash, row count, unique family IDs and child count privately. Verify filters and hidden fields separately. Confirm any ambiguously named export for this run.
2. Require stable Entry IDs, status, flags, pickup or delivery, address and unit, priority, Toy Tag, Special Purchase, No Toys, child details, both choices, letters, translations, parent notes and intended uploads. Preserve leading zeros. Check every populated child slot and repeated imports. Investigate duplicate or ambiguous IDs.
3. Reconcile all source families and children to eligible groups, holds, cancellations and other documented exceptions. Give each unresolved case an owner. Resolve holds at the source and reimport. Missing addresses need review. Never invent a pin or quietly omit a family.
4. Review flagged letters, translations, handwritten uploads, parent notes and contact details privately. Get approval for edits. Preserve a long letter across pages when appropriate. Recheck child-specific instructions if the family record changes.
5. A blank choice is **not** a No Toys instruction. Resolve it privately or use approved **Ask lead** guidance. Confirm donor and special gifts for each affected child. Resolve conflicting checkboxes before export. Demand counts exclude some groups and cannot prove fulfillment.

## Production Run and station handoffs

Use the verified installed production app and **Mail merge → Production Run**. Confirm the requested scope, output folder, active groups, priority order, instructions, upload option, sticker stock, copies and saved defaults. A previous partial selection can narrow the next run. Use a fresh private output folder. See the [print guide](site/printing/production-run.md).

| Output | Recipient and action |
| --- | --- |
| **Master Packing Control List.pdf** at the root | One Jaycee lead tracks the union of selected packing lists in numeric Entry ID order and follows up on gaps. Copy packing status without adding a third signature. |
| **Committee** | Print lead starts with **00 Print and Distribution Guide.pdf**. Mark printed and delivered separately. Keep coverage, exceptions, demand, private letters and inspection records restricted. Each stage's QA file combines instructions and its matching master. |
| **Pickup Packets** | Day 1 packing gets its own control list, packets and ID stickers. Eligible pickup always wins, even with a special flag. Preserve handling instructions. Give the event desk its separate collection signatures, Santa the letters and staging the bag labels. |
| **Special Packing Packets** | Day 2 pulls share one control list. Separate Special Purchase, Toy Tag and No Toys packets. Jaycees start Special Purchase bags with the designated item. Check the child, age and both choices before adding anything else. Account for each No Toys child. |
| **Standard Packing Packets** | Day 2 ordinary deliveries get a control list, priority stacks, numeric stickers and a category reference including Infant and Teen. Step 1 covers notes and letters, Step 2 covers each child's choices, and Step 3 directs volunteers to QA for stickers. |
| **Santa Routing Packets** | Give each captain the correct cover, map, route sheet and letters in stop order. Match separate Entry ID and family columns. Give staging the separate delivery bag labels with a fresh sheet per route. |

**Two sign-offs.** The packing lead initials the family row when complete. A separate inspector checks the contents and initials the private QA roster. Pickup collection signatures document a different event. Return a failed bag for correction and reinspection.

**Stock and ordering.** In 2026, ordinary pickup and Priority 1 used both choices, with one toy for Priority 2 and 3 plus the applicable book and stocking stuffer. Confirm the new policy before ordering. Print ordinary delivery packets by priority, stickers in numeric Entry ID order. Check route and stop below the ID on routed stickers and the circled priority on standard stickers. Backfill Priority 2 only on the lead's direction. Verify extras explicitly. Proof one sheet on the actual printer, single-sided US Letter at 100% on the selected Avery stock. Check alignment at all four corners.

## Routes and dispatch

- Rehearse **55 standard and 5 short** trips. A fresh 2026 plan used 02–56 and 57–61. Route 01 was retired. Confirm fleet availability each season. Count teams and trips separately.
- Measure travel, parking, waiting, time at doors and the drive back. The starting assumptions were 12 minutes per family and 4 minutes per building for parking. The 2026 event used a 4 PM departure, 4:30 PM first visits and 7:30 PM return with a 15-minute buffer. The resulting 195-minute warning and half-duration short target were planning aids. Validate them against observed times.
- Confirm pins, group apartments and review locks. The bundled road network works offline. Verify known closures and investigate odd legs. Check coverage before accepting a plan. Escalate overtime to dispatch. A team's hard deadline or overlapping trips still requires reassignment, a different start or extra support.
- Freeze before printing. For late additions use **Insert new families**. Record the reason for changes, rerun reconciliation, replace affected sheets and labels, retire stale copies and confirm the handoff with every affected captain. See [late changes](site/routing/late-changes.md).
- In **Routes → Assignment map**, inspect the saved trip for each route. **Save assignment sheet…** includes the full fleet even while filtered. The 60-route sheet is one landscape 17 × 11 inch page with approximate centers and blank team spaces. Use the route packets for navigation. Restrict detailed road lines because they can reveal destinations.
- Name one official assignment record per shift. The desktop season and separate hosted board do **not** sync in 0.4.26. Keep a dated snapshot and blank paper sheet. If the network fails, one lead takes paper control. Pause uncertain departures and reconcile competing edits before reopening. Allow time to return and reload before a second trip.

## Release a print job only after independent verification

After **every** export, partial run or reprint, have a separate read-only verifier compare the authorized source to the actual final PDFs. In Codex, delegate to a separate subagent as described in [AGENTS.md](AGENTS.md). Supply the source, scope, approved exceptions, route mix, installed app version and final output location privately.

- [ ] Every source ID has exactly one disposition. Each eligible family appears in exactly one applicable packing group. Every child has the correct fulfillment path. Check individual identities as well as totals.
- [ ] The root master equals the union of the selected control lists with no duplicates. Each list matches its packets and QA rows. Check special handling, pickup signatures and expected exclusions separately.
- [ ] Every eligible home delivery appears exactly once on a route. Each building stays together. Match every family, child, route, stop, letter, label and sticker quantity. Inspect continuations, page order, privacy and physical stock.
- [ ] For a partial run, reconcile the requested subset and document the remainder. A previous PDF match cannot establish that a page was printed, collected or delivered.
- [ ] Record a result for every check. Withhold failed, incomplete or unverifiable output. Correct the source or plan, export again and repeat the independent check on the final files. Keep evidence private and share aggregate results.

## After the last trip

Reconcile delivered, attempted and unresolved outcomes by family, including multiple families at one address. Assign every follow-up to a person. Collect and secure paper, expire access, and apply committee retention rules to exports, backups and printed material. Record actual route times, packing shortages, printer problems and recovery steps before next year's planning. Keep the release archive separate from operational records.

**By January 31**, the coordinator should follow the [season-end purge guide](site/after-the-season/purge.md) once missed stops and committee follow-ups are resolved. The purge is irreversible. It removes the season’s sensitive records and backups. Exported PDFs, downloaded CSVs, cleanup packets, shared copies, paper and event access require separate cleanup. Remove the Airtable connection on each computer. Keep the remaining season file private because Entry IDs and saved road paths can remain.

## Engineering backlog and release lessons

1. **Prove the next season with synthetic data.** Write failing regression tests first. Include a multi-family building, incomplete pin, overtime, pickup with a donor flag, missing choices, all priority formats, duplicate imports, late moves, a partial reprint and an incomplete road path. Test compact Windows and Mac layouts. Run the macOS UX review on Dev before merging UI changes.
2. **Keep distribution channels distinct.** Verify the installed identity, signature, channel and build. Test upgrade and clean install, real updater signatures and all seven GitHub assets. If a hosted Mac packaging job needs a retry, use the verified local Mac build from identical release inputs. Keep the Apple package private. Check internal availability and external beta review separately. Plan around the December 20–26 update pause.
3. **Review dependencies and rollover dates.** Address the existing PDF and import library advisories, test the new year and rehearse offline restore and reprint before using real data. Follow the [release instructions](.agents/skills/santa-app-release/SKILL.md). Keep real seasons, temporary exports, passcodes and production evidence outside Git.
4. **Pilot shared dispatch first.** The proposed portal is future work. Keep import, sensitive review, optimization and print recovery on desktop while the committee needs offline access. Publish a restricted, versioned route extract. Give leads individual expiring access. Keep names, contact information, letters and home pins out of the assignment board.
5. **Prove concurrency before expanding.** Have two leads claim Route 57. Only one succeeds and both see the confirmed team. Retry after a lost response, reject stale revisions, recover from an outage and reconcile all 60 trips back to the same desktop plan. Then consider registration, separate packing and QA updates, dispatch and family-level delivery outcomes. Continuous GPS is unnecessary for recording a delivery.

---
title: Check and print team packets
parent: "3. Mail merge"
nav_order: 1
description: "Fix what blocks printing, then print one complete packet per Santa team."
---

# Check and print team packets
{: .no_toc }

**Who:** print lead, with the coordinator for anything that blocks printing.
**When:** on Routing Day, December 22, after finalizing route sheets and freezing the plan.

For a complete set of print folders, open [Production Run]({{ '/printing/production-run/' | relative_url }}).

For the toy reference, wish lists, Entry ID stickers or the separate QA checklist, go to [Toy sorting]({{ '/printing/toy-sorting/' | relative_url }}).

1. TOC
{:toc}

## What's in a team packet

Each route's packet runs in this order. Every page carries the route, its version and print time, the page number, and "Confidential family information. Shred after December 26."

1. **Cover**: route name, team, lead and phone, the North Pole's address and phone, stop and child counts, leave and return times, a regional street map with numbered stops when covered, and QR codes that open the route in Google Maps on a phone.
2. The **route sheet** shows arrival time, separate Entry ID and Family columns, address with unit, gate or access notes, phone, child count and a delivery checkbox.
3. **Bag labels**, one per family. See [Bag labels]({{ '/printing/labels/' | relative_url }}).
4. **Optional packing manifest**: one row per family, with each child’s first choice. Load from the last stop to the first so the first stop’s gifts end up on top.
5. **Letters**, one family after another in stop order, in the same layout as the 2025 letters: Rudolph Route, Eaton status, family name, address, gate code, phone, a gift table with one row per child, notes, then each child's letter and drawings. Each route letter shows **Additional Information** as **Notes from the parent**, and **Notes for Santa** when provided. Notes for Santa comes from its own Airtable column and only goes to the delivery team. Each family's first page is headed "Route 3 · Stop 5".

See [Your team packet]({{ '/christmas-eve/team-lead/' | relative_url }}) for how a team lead uses it.

![The cover page of a demo route packet: route, team lead, map and phone-navigation QR codes]({{ '/assets/images/route-packet-cover.png' | relative_url }})

## 1. Check before printing

1. Open **3 Mail merge** (or choose **File** ▸ **Mail Merge and Print…**, ⌘P). It opens on **Letter pages**.
2. Read the banner at the top. It says **Ready to print 8 routes**, or names what's left in one line, for example "Before printing: 26 letters, 5 addresses, 1 route to fix". Below it: how many families are on routes and how many come to the pickup event.
3. Click **Details** to see each problem, with its route and Entry ID, and the warnings.
4. Click the button at the top right to go to the first job, for example **Review 26 letters** or **Confirm 5 addresses**. Come back to Mail merge when it's done; the button moves on to the next job.

On the left, every route has a row with its number and colour, how many families it has, and how many problems ("1 problem"). Click a route to see its pages on the right. A route's header shows its team, families and time, the problems on that route, and a button for each fix, such as **Review 2 letters**.

Below the header, each family's letter page appears in stop order, the way it will print, under a green bar saying "Route 02 · Stop 1a". If one of a family's letters still needs a look, a note above the page says so. The note doesn't print.

### Problems that block printing


| Problem | Fix it in |
|---|---|
| Home deliveries have no route | Check addresses and out-of-area deliveries, then re-plan. The complete packet set must include each eligible family exactly once. |
| Route has no stops. | Route planner: add stops or **Delete** the route |
| A team must return earlier or has overlapping trips | Choose another team, change the trip time or move a building to another route. |
| #26014: review the address. | Address review |
| #26014: placeholder text in the address or name. | Families: remove "None", "N/A" or similar |
| #26014: cancelled family is still routed. / pickup family is still routed. | Route planner: **Remove from route** |
| #26014: child 2's letter needs a look. | Letter review |
| #26014: child 1's letter is empty and has no upload. (someone emptied a letter that came in; a child who sent nothing doesn't block) | Letter review, or Families ▸ Children & letters |
| #26014: child 1's upload is still downloading. / … failed to download | Letter review: **Retry**, or **Skip upload (print placeholder)** |
| #26014: building is split across routes. | Route planner: move the rest of the building onto one route |

### Warnings (print anyway, but look)

- The route runs over the target or planned limit. Check the estimated return with the team. Routes with fewer than six visits may be candidates to merge.
- A drive between two stops is over 3 miles (a likely misplaced pin).
- No North Pole phone is set, so packets print without the number teams call (Settings).
- A family isn't verified, or was missing from the latest import.
- A letter contains a phone number, email or link, or the family's letters will run past 3 pages.
- A Spanish-speaking family is on a team without a Spanish speaker.
- Families not ready in Airtable (Status "Issue, Investigating" or something in Flags), each with Airtable's reason. A new plan leaves these families off routes and pickup lists. If a hold arrives after planning, remove the family from its old route before printing that packet. Clear the hold in Airtable and import again before adding the family back.

## 2. Print

Open **Print options** under the banner to set how the packets print:

- **Include packing manifest** adds the load checklist after the labels. It starts unchecked.
- "Two-sided on plain paper (each family starts on a new sheet)": tick it if you'll print double-sided. The app adds blank backs where needed, so no family's letter shares a sheet with another family's.
- "Bag labels" and "Street address on labels": see [Bag labels]({{ '/printing/labels/' | relative_url }}).

Then choose one:

- **Print all routes…** (top right): every route in a single PDF, named like `ALL ROUTES - 2026-12-22 1430.pdf`. Easiest for one big print run.
- **One PDF per route…** (in Print options): choose a folder, and the app saves one file per route, named like `Route 3 - v1 - 2026-12-22 1430.pdf`.
- **Print full route packet…** in a route's header: just that route.

**Print all routes…** and **One PDF per route…** stay greyed out while anything blocks printing. **Print full route packet…** is greyed out only while that route has a problem of its own.

Each print is recorded. The route's row gets an **Up to date** badge, and the version number goes up by one each time it's printed.

If no North Pole phone is set, a note above the routes says so, with **Open Settings**. Packets print without the number teams call until it's set.

{: .warning }
Once a route is printed, any change that touches it asks for a reason and marks the packet "Needs reprint". See [Reprints and the call list]({{ '/printing/reprints/' | relative_url }}).

## QR codes for phones

Each route's header has a **QR codes for phones** button. It opens the route as a short text message: one Google Maps link per leg of up to 9 stops, the last leg ending back at the North Pole. Click **Copy** and paste it into a text to the team lead.

The links contain addresses only, never names. They work best in the Google Maps app: phone web browsers only show a few stops of a long route. The same links are the QR codes on the packet's cover.

Change how many stops go in each link in Settings ▸ Advanced ▸ "Stops per Google Maps link (max 9)".

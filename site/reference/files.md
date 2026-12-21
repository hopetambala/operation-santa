---
title: Files and formats
parent: Reference
nav_order: 3
description: "The files Operation Santa opens and saves, and the columns it expects."
---

# Files and formats
{: .no_toc }

1. TOC
{:toc}

## Files the app keeps encrypted

| File | What it is | Made by |
|---|---|---|
| `Operation Santa 2026.opsanta` | The season: every family, child, letter, drawing, route, team, setting and change. Encrypted with the season passphrase. | **New season…** |
| `<time>-<code>.opsanta` in the app's backups folder | A backup of the season, same passphrase. The latest 20 are kept. See [Backups]({{ '/start-here/season-file/' | relative_url }}#backups). | automatic |
| `Cleanup 26001-26199.opsanta-packet` | A cleanup packet: some families' letters, wishes and drawings. Encrypted with its own passphrase. | Letter review ▸ **Cleanup packet** |
| `Cleaned by Ana.opsanta-packet` | A cleaner's returned packet. | **Save edited packet** |

## Files the app reads

### The sign-up export (CSV or Excel)

The Airtable sign-ups table, downloaded with the view's **Download CSV**, or an `.xlsx` with the same columns. The only required column is **Entry ID**. The app also reads these, by their exact names:

| Area | Columns |
|---|---|
| Family | Entry ID, Entry ID (No Prefix) for printed materials, Family Name, Contact Phone Number, Contact Email, Created On |
| Address | House Number, Ordinal, Street Name, Suffix, Apartment/Unit, City & State, Zip Code, Gate Code / Additional Address Info (or a single Full Address column) |
| Readiness | Status, Flags. Clear any Airtable issues before routing or printing the family. |
| [Toy sorting]({{ '/printing/toy-sorting/' | relative_url }}) (optional) | Priority orders the Day 2 sorting sheets. Blank priorities count as 3. Invalid entries print last as Unassigned. Toy Tag and Special Purchase exclude a family from demand counts and sorting sheets. |
| Map position (optional) | Latitude, Longitude |
| Questions | Below the Poverty Level? (printed as Rudolph Route), Pick-Up Event? and Eaton Fire Impact (2025: the hardship question ending in "Eaton Fire / Hardship", any year; Eaton Fire Impact prints as Eaton Status), Previous Participation, How did you hear about us?, Other Open Answer |
| Notes | Jaycee Notes, Additional Information, Special Requests Notes, Notes for Santa (delivery packets only) |
| Children | Number of Children (#), and for each child 1 to 13: Child #1: Name, Child #1: Age, Child #1: Age Grouping, Child #1: Gender, Child #1: First Choice, Child #1: Second Choice, Child #1: Letter to Santa, Child #1: Upload Letter to Santa |

For English translations, include **Gate Code / Additional Address Info (Spanish to English translation)**, **Additional Information (Spanish to English translation)** and **Child #1: Letter to Santa (Spanish to English translation)**. Repeat the child column for each child through #13.

Blank address parts, and values like "None" or "N/A", are left out, so they never print.

### The teams spreadsheet (CSV or Excel)

Columns **Team**, **Lead**, **Phone**, **Spanish**, **Notes** and optionally **Back by**. See [Santa teams]({{ '/routing/teams/' | relative_url }}#import-teams-from-a-spreadsheet).

## Files the app saves (not encrypted)

| File | Contents | From |
|---|---|---|
| `Route 3 - v1 - 2026-12-22 1430.pdf` | One team packet | Mail merge ▸ **Print full route packet…** or **One PDF per route…** |
| `ALL ROUTES - 2026-12-22 1430.pdf` | Every team packet | Mail merge ▸ **Print all routes…** |
| `NEEDS REPRINT - 2026-12-22 1430.pdf` | Every out-of-date packet | Mail merge ▸ **Reprint changed routes (N)…** |
| `Route 3 - v2 replacement pages - ….pdf` | Replacement pages | Mail merge ▸ **Print changed pages…** |
| `Pickup event - v1.pdf` | Check-in sheet, letters and labels for pickup families | Mail merge ▸ Pickup event ▸ **Print pickup packet…** |
| `Coordinator holds - ….pdf` | Letters held back from the teams | Mail merge ▸ Extra printouts ▸ **Coordinator holds (N)** |
| `Label alignment test 5163.pdf` | Outlines of every label | Mail merge ▸ Print options ▸ **Alignment test page** |
| `Toy demand - ….pdf` | Counts by toy and age band for the committee | Toy sorting ▸ **Save toy demand** |
| `Wish lists - Pickup families - ….pdf` | Day 1 wish lists and uploaded letters in pickup order, then Entry ID stickers | Toy sorting ▸ **Save wish lists** |
| `Wish lists - ….pdf` | Day 2 wish lists and uploaded letters in priority order, then Entry ID stickers | Toy sorting ▸ **Save wish lists** |
| `QA checklist - ….pdf` | QA instructions and a private master list by Entry ID with family name, route, stop and initials | Toy sorting ▸ **Save QA checklist** |
| `Private letters - ….pdf` | Full family letters for the coordinator | Toy sorting ▸ **Save private letters** |
| `Route assignment sheet.csv` | Route summaries for the volunteer lead | Route planner ▸ **Assignment sheet (.csv)** |
| `MyRouteOnline.csv` | Entry ID, address and planned stop minutes for every home-delivery family the app would route | Mail merge ▸ Extra printouts ▸ **MyRouteOnline CSV** |
| `Operation Santa change log.csv` | Every recorded change | Change log ▸ **Export change log (.csv)** |

{: .warning }
These files aren't protected by the season passphrase. Keep them on the print computer, and delete them after December 26. The purge doesn't reach them.

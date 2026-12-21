---
title: Purge at season end
parent: After the season
nav_order: 1
description: "Permanently delete children's and families' personal details from the season, its backups and your exports."
---

# Purge at season end
{: .no_toc }

**Who:** coordinator.
**When:** after December 26, and by January 31.

1. TOC
{:toc}

Purge the season after deliveries to remove family records and the season’s encrypted backups. Delete exported copies separately.

## What the purge deletes, and what it keeps

**Deleted:**

- children's names (they become "Child 1", "Child 2"…), letters, drawings and uploads;
- families' names (they become "Family 26014"), phone numbers, emails, gate codes, notes, printed notes and the original form data;
- families' street addresses, apartment units, cities, ZIP codes and map pins, the list of geocoded addresses, and the hardship and Rudolph Route answers;
- team leads' names, phone numbers and notes;
- the names of the export files you imported;
- the change log and the snapshots of what was printed;
- every backup of this season.

**Kept:**

- counts of families, children and routes;
- children's ages;
- route order, Entry IDs and any saved road paths, so keep the file private.
- each family's delivery type (home, pickup, special) and status, and the team names.

## Before you purge

1. Make sure the committee is finished with the season: thank-you notes sent, questions about missed stops answered.
2. Note any numbers you want for the wrap-up report (families, children, routes) from Families, Routes and Mail merge. They'll still be there afterwards, but it's easier now.

## Purge

1. Open the season.
2. Click your initial at the bottom of the sidebar, then **Purge sensitive records**.
3. Read the box. In "Type PURGE CHILD DATA to continue", type `PURGE CHILD DATA` exactly, in capitals.
4. Click **Purge now**.

The app takes one last backup in case something goes wrong, purges, then deletes all of this season's backups. A message confirms the counts. Settings shows "Purged" with the date and time.

{: .warning }
The purge can't be undone. That's the point.

![The "Purge sensitive records" box with the confirmation field (demo season)]({{ '/assets/images/purge-dialog.png' | relative_url }})

After January 31, every page reminds you: "The January 31 retention deadline has passed." The button beside it opens the purge.

## Delete everything outside the app

The purge only reaches the season file and its backups. Delete these yourself, and empty the Trash or Recycle Bin:

- every exported PDF, including team packets, replacement pages, the pickup packet, coordinator holds, label tests, toy demand counts, private letters, wish lists with stickers and QA checklists and master lists
- `Route assignment sheet.csv`, `MyRouteOnline.csv` and `Operation Santa change log.csv`;
- the Airtable CSV downloads;
- cleanup packets (`.opsanta-packet`), on your computer and on each cleaner's;
- printed packets: shred them.

Then remove the Airtable token from each computer: Settings ▸ "Airtable connection" ▸ **Remove**.

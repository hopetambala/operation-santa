---
title: Import the Airtable CSV
parent: "1. Import"
nav_order: 1
description: "Download the sign-ups from Airtable and import them, as often as you like."
---

# Import the Airtable CSV
{: .no_toc }

**Who:** coordinator.
**When:** as soon as sign-ups start, then every few days until the form closes, and once more after it closes.

1. TOC
{:toc}

For a one-time print run, open the export in [Print only]({{ '/printing/print-only/' | relative_url }}). Follow the steps below to import into a saved season.

You can import again as sign-ups come in. The app matches families by Entry ID and keeps edits you made in the app.

## 1. Download the CSV from Airtable

The empty Import page lists these steps:

1. In Airtable, open the Letters table of the Operation Santa base.
2. Pick the view. The default is "Mail Merge Dev". To use another, set "Airtable view" in Settings ▸ Season.
3. Open the view's menu (the small arrow next to the view's name) and choose **Download CSV**.
4. Choose the file here.

Import it into the app **within a few hours**. The links to children's drawings in the file stop working after a few hours.

{: .tip }
Use a view that shows **every** field. If the view hides a column, the app imports that field blank and warns you about it.

Include these fields when the team uses them in Airtable.

- **Spanish to English translations** of the letters (children 1 to 13), the gate code and the additional information. The English translation comes first for Additional Information and Day 2 letters.
- **Additional Information** for all family packets, including sorting sheets. Include **Notes for Santa** for delivery teams. This is a separate column from **Jaycee Notes** and **Special Requests Notes**.
- **Status** and **Flags**. A family whose Status is "Issue, Investigating", or whose Flags field has anything in it (Address problem, Maybe out of area, Possible duplicate, Home visit or pick-up?, No longer available), is **not ready in Airtable**. It still comes in, and the import preview, Address review ▸ **Not ready in Airtable** and Families list it with Airtable's reason. No route or pickup packet takes it, so it never holds up anyone else's route.
- **Priority**, **Toy Tag** and **Special Purchase** for [toy sorting]({{ '/printing/toy-sorting/' | relative_url }}). Check the view includes both checkboxes so gifts covered by donors or the committee are left off volunteer lists.

When the team sets Status to Checked and clears Flags, import again. The family can then be routed: **Plan routes** places it, or after the freeze **Insert new families** adds it as added late.

## 2. Import it

1. Open your season and select **1 Import**.
2. For the first import, drag in the file or click **Choose the Airtable export…**. For a later import, click **Import Airtable export (.csv)**.
3. Choose your CSV or Excel (`.xlsx`) file.

## 3. Review the import {#review-the-import}

In **Review your import**, check the counts and open any changed family to compare the old and new values. Read the yellow warnings before you accept.

- **new families**: Entry IDs the season hasn't seen.
- **changed**: families whose sign-up changed since the last import. Click one to see each field as old → new. "2 in-app edits kept" means you'd fixed two things by hand; those stay as you left them. Everything else follows Airtable, including children added there after a letter was looked at.
- **missing from this export**: families in the season that aren't in this file (for example, someone deleted a duplicate in Airtable). They're marked, never deleted.
- **child’s upload to download**: drawings and uploaded letters, such as "1 child’s upload to download".
- **letters changed in Airtable after you looked at them**: shown only when there are some. Those letters go back to "to look at" in Mail merge ▸ Letter review, with the new text.
- **family with proposed flags**: shown only with **Settings ▸ Advanced ▸ Proposed flags from Jaycee Notes** on. Families whose notes suggest a flag, confirmed in [Address review]({{ '/sign-ups/address-review/' | relative_url }}#proposed-flags-off-by-default).
- **pickup family**: families whose "Pick-Up Event?" answer says Santa can't visit come in as pickup straight away.

An Airtable checkbox column named like a flag ("Spanish Speaker", "Adopt a family", "Extra toys", "Eaton impacted") sets that flag directly on import. This is how flags reach the app. If you uncheck it in Airtable and import again, the flag is removed, unless you changed it in the app.

Read the yellow warnings, if any. They name the problem and what to do. For example:

- "This export has no column for …": the Airtable view is hiding fields. Download again from a view that shows them.
- "… gave a hardship answer the app doesn't recognize, so none … proposed for pickup": none of them came in as pickup. Check those families in Families and set their delivery yourself.
- "This export has no column for the pickup question …": the view is hiding "Pick-Up Event?". Without it no family comes in as pickup, and families who can't take a home visit wait in Address review with no address. Download again from a view that shows it.
- "#26014: form says 3 children but 2 were filled in": open the family and check.

Click **Accept import** to bring in the sign-ups. Address lookup and drawing downloads start automatically. Open **Import** → **Address review** for addresses that need a decision. On **Families**, the "Import status" strip names the job left, such as **Confirm 5 addresses**, and says "Step 1 is done" when nothing is.

![Import preview with one new family, one changed family, and the What happens next panel open]({{ '/assets/images/import-review.png' | relative_url }})

## 4. Let the uploads download

Right after you accept, the app downloads every drawing and uploaded letter and turns it into a print-ready picture. A message says "Imported 12 new and 3 updated families. 0 missing from this export were flagged. Downloading uploads…" and later starts "Children’s uploads (letters and drawings): …" with how many converted.

You can keep working while this happens. Progress shows at the top of [Letter review]({{ '/sign-ups/letter-cleanup/' | relative_url }}).

{: .note }
If an upload says "Link expired. Download a fresh CSV from Airtable and import it again; drawings download right after.", that's what to do. The fresh import replaces the dead links and the drawings download.

## What a re-import does

If you imported before 0.4.18 and translations are missing for children 7–13, import the same full CSV again in the current version. Use a fresh export if any drawing links have expired. Check the translations in [Letter review]({{ '/sign-ups/letter-cleanup/' | relative_url }}). Reviewed edits stay in place when the original letter is unchanged.

- Edits in the app take precedence. If you corrected a street name in the app and Airtable later adds a gate code, the new gate code comes in and your street correction stays.
- If Airtable changes a letter you already reviewed, review it again in Mail merge ▸ **Letter review**.
- A new address goes back into lookup unless you pinned it by hand.

Families you added by hand with **Add family** (Entry IDs from 90001) are never marked missing.

## If the import is refused

| Message | What to do |
|---|---|
| No "Entry ID" column … Columns found: … | This isn't the sign-up export. Download it again from the sign-ups table. |
| Duplicate Entry ID … in this file | Two rows share an Entry ID. Fix it in Airtable and download again. |
| Row … has no Entry ID | A row is missing its Entry ID. Fix it in Airtable and download again. |
| An unclosed quoted CSV field needs correction before importing | The file was edited and saved badly. Download a fresh copy instead of editing it. |

If the import changes a family on a route that has been printed, the app also asks for a reason before accepting it.

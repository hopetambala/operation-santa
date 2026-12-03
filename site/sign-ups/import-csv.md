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

{: .why }
In 2025 the export needed a custom cleanup script before anything could use it (curly quotes, line breaks inside letters, rows with the wrong number of columns), and the list was only exported once, near the end. The app reads the export exactly as Airtable gives it, and you can import it again and again: new families are added, changed ones updated, and nothing you fixed by hand is lost.

## 1. Download the CSV from Airtable

The empty Import page lists these steps:

1. In Airtable, open the Letters table of the Operation Santa base.
2. Pick the view. The default is "Mail Merge Dev". To use another, set "Airtable view" in Settings ▸ Season.
3. Open the view's menu (the small arrow next to the view's name) and choose **Download CSV**.
4. Choose the file here.

Import it into the app **within a few hours**. The links to children's drawings in the file stop working after a few hours.

{: .tip }
Use a view that shows **every** field. If the view hides a column, the app imports that field blank and warns you about it.

The app also reads two things the team adds in Airtable:

- **Spanish to English translations** of the letters (children 1 to 6), the gate code and the additional information. They print under the original.
- **Status**. A family marked "Issue, Investigating" stays on its route, but its route can't print until the team sets the Status to Checked and you import again.

## 2. Import it

1. Open your encrypted season.
2. Open **Import** and click **Import Airtable export (.csv)**.
3. Choose the CSV file you downloaded. Excel files (`.xlsx`) work too.

## 3. Review the import {#review-the-import}

The "Review your import" box shows what will change before anything does:

Each count is a badge, such as "2 new families", "0 changed" and "0 missing from this export".

Badges with a count of 0 are left out, except new families.

- **new families**: Entry IDs the season hasn't seen.
- **changed**: families whose sign-up changed since the last import. Click one to see each field as old → new. "2 in-app edits kept" means you'd fixed two things by hand; those stay as you left them. Everything else follows Airtable, including children added there after a letter was looked at.
- **missing from this export**: families in the season that aren't in this file (for example, someone deleted a duplicate in Airtable). They're marked, never deleted.
- **child’s upload to download**: drawings and uploaded letters, such as "1 child’s upload to download".
- **letters changed in Airtable after you looked at them**: shown only when there are some. Those letters go back to "to look at" in step 3, with the new text.
- **family with proposed flags**: families whose notes suggest a flag, such as Spanish speaker or extra toys. Nothing is applied until you confirm it in [Address review]({{ '/sign-ups/address-review/' | relative_url }}). A flag you dismiss stays dismissed on later imports.
- **pickup family**: families whose "Pick-Up Event?" answer says Santa can't visit come in as pickup straight away.

Under the badges: "Nothing is deleted, and fields you edited in this app keep your edit." **What happens next?** opens the rest, for example that pickup families get letters and the pickup packet but are never routed, and that addresses are looked up with the Census geocoder.

An Airtable checkbox column named like a flag ("Spanish Speaker", "Adopt a family", "Extra toys", "Eaton impacted") sets that flag directly on import, instead of becoming a proposal. If you uncheck it in Airtable and import again, the flag is removed, unless you changed it in the app.

Read the yellow warnings, if any. They name the problem and what to do. For example:

- "This export has no column for …": the Airtable view is hiding fields. Download again from a view that shows them.
- "… gave a hardship answer the app doesn't recognize, so none … proposed for pickup": none of them came in as pickup. Check those families in Families and set their delivery yourself.
- "This export has no column for the pickup question …": the view is hiding "Pick-Up Event?". Without it no family comes in as pickup, and families who can't take a home visit wait in Address review with no address. Download again from a view that shows it.
- "#26014: form says 3 children but 2 were filled in": open the family and check.

Click **Accept import** to bring in the sign-ups. Address lookup and drawing downloads start automatically. Open **Import** → **Address review** for addresses that need a decision. On **Families**, the "Import status" strip names the job left, such as **Confirm 5 addresses**, and says "Step 1 is done" when nothing is.

!["Review your import" with its counts and one changed demo family expanded]({{ '/assets/images/import-review.png' | relative_url }})

## 4. Let the uploads download

Right after you accept, the app downloads every drawing and uploaded letter and turns it into a print-ready picture. A message says "Imported 12 new and 3 updated families. 0 missing from this export were flagged. Downloading uploads…" and later starts "Children’s uploads (letters and drawings): …" with how many converted.

You can keep working while this happens. Progress shows at the top of [Letter cleanup]({{ '/sign-ups/letter-cleanup/' | relative_url }}).

{: .note }
If an upload says "Link expired. Download a fresh CSV from Airtable and import it again; drawings download right after.", that's what to do. The fresh import replaces the dead links and the drawings download.

## What a re-import does

A story: the Bennett family (Entry ID 26014) signs up on November 3. You import them, and in Address review you fix their street name, which was misspelled. On November 20 they edit their sign-up in Airtable to add a gate code. At your next import:

- They show under **changed**, with the new gate code.
- The gate code is updated, because you never edited it in the app.
- The street name stays as **you** fixed it, because in-app edits win.
- If a child's letter changed, the new text replaces the old one and is checked again: it goes into Letter cleanup's "to look at" list only if the app flags it.
- If the address changed (and you hadn't pinned it by hand), the family goes back into the address lookup.

Families you added by hand with **Add family** (Entry IDs from 90001) are never marked missing.

## If the import is refused

| Message | What to do |
|---|---|
| No "Entry ID" column … Columns found: … | This isn't the sign-up export. Download it again from the sign-ups table. |
| Duplicate Entry ID … in this file | Two rows share an Entry ID. Fix it in Airtable and download again. |
| Row … has no Entry ID | A row is missing its Entry ID. Fix it in Airtable and download again. |
| An unclosed quoted CSV field needs correction before importing | The file was edited and saved badly. Download a fresh copy instead of editing it. |

If the import changes a family on a route that has been printed, the app also asks for a reason before accepting it.

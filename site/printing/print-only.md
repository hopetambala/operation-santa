---
title: Print only
parent: "3. Mail merge"
nav_order: 7
description: "Select pickup families from a CSV, compare earlier PDFs and save letters or labels. Print extra ID stickers for pickup or delivery."
---

# Print only

If a few families signed up after you printed, start with the **current export**. You can leave the full roster intact. Operation Santa can compare earlier PDFs and show you who still needs pages.

## Watch a second pickup run

This 1:10 walkthrough uses fictional families in Operation Santa 0.4.25 Dev. Of 43 pickup families, 39 appear in earlier PDFs. The remaining four families have six children and two uploaded drawings. The delivery family stays out of the pickup run.

<video controls playsinline preload="none" style="width:100%;height:auto" aria-label="Compare previous PDFs and save letters and labels for four pickup families" poster="{{ '/assets/videos/print-only-0.4.25-dev-poster.jpg' | relative_url }}" src="{{ '/assets/videos/print-only-0.4.25-dev.mp4' | relative_url }}">
  <track kind="captions" srclang="en" label="English" src="{{ '/assets/videos/print-only-0.4.25-dev.vtt' | relative_url }}">
</video>

[Read the transcript](https://github.com/hopetambala/operation-santa/blob/main/walkthroughs/CUE-SHEET.md#print-only)

## Check the roster

1. In the desktop app’s welcome window, choose **Print only…** and open the [Airtable export]({{ '/sign-ups/import-csv/' | relative_url }}) in CSV or Excel format. You can skip the season file and passphrase.
2. Compare pickup, delivery and child counts with the export. Read all warnings. If **Status** or **Flags** is missing, check those fields in Airtable for the families you will print before you confirm. Families on hold stay unavailable.
3. Click **Choose families**, then **Pickup** or **Delivery**. Pickup needs no routes. Delivery allows private coordinator letters and extra ID stickers here. Use a [planned season]({{ '/routing/' | relative_url }}) for delivery packets, stop labels and delivery sorting.

## Skip families you printed earlier

Skip this step if you’re selecting everyone by hand.

1. Click **Add printed PDFs…** and select one or more earlier Operation Santa packets, family letters or bag label sheets from this run. Choose the files that cover the material you need. A letter match alone cannot tell you whether a label was printed.
2. Review each file’s matches, missing IDs and ignored pages. Uncheck families that need another copy. Confirm the count with **Exclude**.
3. To undo a choice, open **Review excluded families**, uncheck the family or choose **Remove PDF**, then apply the changes. If another file still matches the family, check its exclusion too.

The app reads the files on this computer. It compares printed IDs with **Entry ID** and **Entry ID (No Prefix)**, keeping leading zeros. It counts each family once across files, labels and continuation pages. A check-in list, an omitted family, a QA sheet or a number in letter text does not establish a match.

{: .warning }
Check scans, unreadable files, conflicting or ambiguous IDs and unsupported pages by hand. The app cannot read a scan without selectable text. A PDF records who was included. Confirm what actually came off the printer with your team.

## Print stickers by themselves

For either pickup or delivery, choose **Extra ID stickers** under **PDF**. Select families and set the quantity in each **Stickers** field. Each selected family starts with one extra sticker. Preview and save the combined sheet. This choice skips letter downloads.

For example, if you used both original stickers and need one more, enter **1**. Match the printed ID to the wish list, including leading zeros. In a saved season, use [Toy sorting → Print extra stickers…]({{ '/printing/toy-sorting/' | relative_url }}#print-extra-stickers).

## Save the pages you need

1. Search by name or Entry ID, or filter by priority. Tick individual families or select all available matches. Search and priority changes keep earlier selections. Switching between pickup and delivery clears them.
2. Choose the PDF. For pickup, choose a complete [pickup packet]({{ '/printing/pickup-event/' | relative_url }}), family letters, [bag labels]({{ '/printing/labels/' | relative_url }}), volunteer wish lists with stickers, a QA checklist or private letters. Wish lists default to two stickers per family.
3. Choose **Review letter** where needed. Check translations and uploaded pages for private details. Fix unavailable uploads or incorrect translations at the source and start again, or leave that family out.
4. Choose **Preview**, check the count and page through the result. Click **Save PDF…**. For a second format, keep the selection, change the PDF choice and preview again.
5. Choose **End session** and **Discard session**. The app forgets the import, edits, drawings, selections and exclusions. It creates no season, backup, Keychain item, recent season or print history. Your original files and saved PDFs remain.

{: .warning }
On volunteer wish lists, check the parent notes, letters and uploads in Step 1 before sharing. Match the child’s age and gender to the toy choices in Step 2.

Saved PDFs are unencrypted. Give [sorting volunteers]({{ '/printing/toy-sorting/' | relative_url }}) only their reviewed wish lists and stickers. Keep the QA list at the QA table, private letters with the coordinator and detailed labels with the pickup team. Follow the [privacy guide]({{ '/reference/privacy/' | relative_url }}) when you finish.

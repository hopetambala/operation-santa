---
title: Priority letters and toy sorting
parent: "3. Mail merge"
nav_order: 3
description: "Count toy demand, pack pickup families on Day 1, and give Day 2 sorters wish lists named by route and stop."
---

# Priority letters and toy sorting

Open **Mail merge → Toy sorting** after importing sign-ups. Each bag is named the same way as its label, so a packed bag matches its label without a lookup:

- **Deliveries:** `Route 12 – Stop 5`, the heading on the route packet's bag labels. Volunteers write **R12 S5** on the bag.
- **Pickup families:** `Pickup – #1`, the heading on the pickup packet's bag labels. The committee writes **Pickup #1** on the bag.

## The week at a glance

- **December 18** — Receive the bulk toy delivery.
- **December 20** — Set up and [count toys](#count-toy-demand-day-1) at 8 AM. Volunteers [pack pickup bags](#pack-pickup-families-day-1) from 1 to 5 PM.
- **December 21** — Bring the [pickup packet]({{ '/printing/pickup-event/' | relative_url }}). Setup starts at 4:30 PM, check-in at 5 PM and visits run from 5:30 to 7:30 PM.
- **December 22** — Check the final import, [freeze the routes]({{ '/routing/late-changes/' | relative_url }}#freeze-the-plan) and [print team packets]({{ '/printing/print-center/' | relative_url }}).
- **December 23** — Set up at 12:30 PM. Volunteers pack, label and check delivery bags from 1 to 7 PM, starting with Priority 1.

## Count toy demand (Day 1)

Before routes exist, Toy sorting opens on **Committee · Toy demand counts**. If you have a draft, select that option under **Print for**. Click **Save toy demand**. The page counts children by toy and age band, using the same words as the wish lists. First and second choices are separate tables. Use it to label the sorting tables, check the inventory and plan the Dec 23 supply run. It counts every family that needs toys, routed or not, including families still in Letter review, because review doesn't change a child's choices. Families on hold, not ready in Airtable, with a toy tag or with a special purchase are not counted, and the page says how many.

A choice that names two toys counts in both rows. **Ask lead** means the app could not recognize the toy or the age.

## Pack pickup families (Day 1)

Pickup families come to the Dec 21 pickup event, before Day 2, so their bags are packed on Dec 20. Under **Print for**, choose **Volunteers · Wish lists** or **Coordinator · Private letters** to enable the **Batch** menu. Choose **Pickup families · Day 1**. The batch is sorted by family name, the same order as the pickup packet's check-in sheet. Click **Save wish lists** for volunteers or **Save private letters** for the committee. To get the matching labels, print the [pickup packet]({{ '/printing/pickup-event/' | relative_url }}).

## Print the highest priority first (Day 2)

Delivery wish lists can print once routes are planned. Finalize and print the routes on Dec 22, ready for the Dec 23 sorting shift.

1. In Airtable, add **Priority** to the Letters table as a single select with options **1**, **2** and **3**, or use a number field with those values. Include the column in the export view, then import or sync again.
2. Choose **Priority 1 → 2 → 3, then unassigned** for one PDF. To print in stages, choose **Priority 1**, **Priority 2**, **Priority 3** and **Unassigned** in turn. Within each group the app sorts by Entry ID. Pick one approach so no family prints twice.
3. Choose **Volunteers · Wish lists**. Each child gets both choices, a book and a stocking stuffer. A family with three children gets **6 toys · 3 books · 3 stocking stuffers**, regardless of priority.
4. Check the letters and translations for personal details, then click **Save wish lists**. Print single-sided on plain US Letter paper. Check which end of the stack your printer delivers first, so priority 1 reaches the tables first.
5. Families without a valid Priority go into **Unassigned**, last in the full stack. To assign a group, update Airtable and import again. The app never guesses priority from a family's answers.

{: .warning }
Give volunteers **wish lists** only. Keep **Coordinator · Private letters** and delivery labels with the committee.

## At the tables (Day 2)

1. Match pages by **Entry ID** and **Page 1 of 2**, **Page 2 of 2**, and so on. Page numbers restart for each family. Check the toy total and extras at the top. Read the letters before the wish list. Match each child’s first name to the same row on the wish list. Where available, the English translation comes first.
2. Volunteers write the bag's name and number on each bag, for example **R12 S5 · Bag 1 of 2**. They pack from the first and second choices and check off each child.
3. At a QA table, check each bag against its wish list and initial the **QA initials** line.
4. QA puts on the label with the same heading and bag number from the route packet, then moves the bag to its route's pile for Christmas Eve loading.

**Letter mentions** are words the app recognized in English or Spanish, including translations. A mention may be something the child already has, so check with the lead when in doubt. A dash means no choice or no further match.

Day 1 and Day 2 sheets include **Additional Information** when provided. Day 2 sheets also show the children’s first names and the household’s income and Eaton Fire answers. They omit the family surname, contact and address fields, priority, internal notes, Notes for Santa and uploads. The app masks known contact details in letters, but free text can still identify a family. Check it before sharing. Day 1 sheets still use numbered children and toy categories. Treat every sheet as confidential. Shred them after December 26 and delete the PDFs.

## When a family isn't in a batch

- **Not on a route yet:** the delivery family waits until it is placed on a route. The page says how many are waiting.
- **Stop moved since a route printed:** the route changed after its packet printed, so its labels have old stop numbers. [Reprint the route]({{ '/printing/reprints/' | relative_url }}), then print the wish list.
- **Toy tag or special purchase:** the family's **Toy Tag** or **Special Purchase** box is checked in Airtable, so a donor or the committee covers the gifts. These families are left out of the volunteer stacks so no one fills them twice.
- **Can't print yet:** a hold, a letter that needs review, an upload that is pending or failed, not ready in Airtable, missing from the latest import, or no children listed. Fix it in Families, [Letter review]({{ '/sign-ups/letter-cleanup/' | relative_url }}) or Airtable. Cancelled families are left out.

Saving these files never marks a route or pickup packet printed, and it leaves [delivery packets]({{ '/printing/print-center/' | relative_url }}) in stop order.

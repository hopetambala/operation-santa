---
title: Priority letters and toy sorting
parent: "3. Mail merge"
nav_order: 2
description: "Count toy demand, pack pickup families on Day 1, and give Day 2 sorters wish lists named by route and stop."
---

# Priority letters and toy sorting

Open **Mail merge → Toy sorting** after importing sign-ups. Each bag is named the same way as its label, so a packed bag matches its label without a lookup:

- **Deliveries:** `Route 12 – Stop 5`, the heading on the route packet's bag labels. Volunteers write **R12 S5** on the bag.
- **Pickup families:** `Pickup – #26001`, the heading on the pickup packet's bag labels. The committee writes **Pickup #26001** on the bag.

## The week at a glance

| When | What | Print for · Batch |
|---|---|---|
| Dec 18 | Receive the bulk toy delivery | — |
| Dec 20, 8 AM | Set up sorting tables and take toy inventory | **Committee · Toy demand counts** |
| Dec 20, 1–5 PM | Sort toys and pack bags for pickup families before the Dec 21 pickup event | **Volunteers · Wish lists** or **Coordinator · Private letters** · **Pickup families · Day 1** |
| Dec 21 | Set up at 4:30 PM. Families check in at 5 PM for visits from 5:30 to 7:30 PM | [Pickup packet]({{ '/printing/pickup-event/' | relative_url }}) |
| Dec 22, Routing Day | Check the final import, finalize routes and route sheets, [freeze]({{ '/routing/late-changes/' | relative_url }}#freeze-the-plan) and [print route packets]({{ '/printing/print-center/' | relative_url }}) | Mail merge → Letter pages |
| Dec 23, 12:30–7 PM | Day 2 committee setup at 12:30 PM. Volunteers pack, label and check delivery bags from 1 to 7 PM, priority 1 first | **Volunteers · Wish lists** · **Priority 1 → 2 → 3, then unassigned** |

## Count toy demand (Day 1)

Before routes exist, Toy sorting opens on **Committee · Toy demand counts**. Click **Save toy demand**. The page counts children by toy and age band, using the same words as the wish lists. First and second choices are separate tables. Use it to label the sorting tables, check the inventory and plan the Dec 23 supply run. It counts every family that needs toys, routed or not, including families still in Letter review, because review doesn't change a child's choices. Families on hold, not ready in Airtable, with a toy tag or with a special purchase are not counted, and the page says how many.

A choice that names two toys counts in both rows. **Ask lead** means the app could not recognize the toy or the age.

## Pack pickup families (Day 1)

Pickup families come to the Dec 21 pickup event, before Day 2, so their bags are packed on Dec 20. Choose **Pickup families · Day 1**. The batch is sorted by family name, the same order as the pickup packet's check-in sheet. Save wish lists for volunteers, or private letters for the committee. When a bag is done, put on its label from the [pickup packet]({{ '/printing/pickup-event/' | relative_url }}).

## Print the highest priority first (Day 2)

Delivery wish lists can print once routes are planned. Finalize and print the routes on Dec 22, ready for the Dec 23 sorting shift.

1. In Airtable, add **Priority** to the Letters table as a single select with options **1**, **2** and **3**, or use a number field with those values. Include the column in the export view, then import or sync again.
2. Choose **Priority 1 → 2 → 3, then unassigned** for one PDF. To print in stages, choose **Priority 1**, **Priority 2**, **Priority 3** and **Unassigned** in turn. Within each group the app sorts by Entry ID. Pick one approach so no family prints twice.
3. Print single-sided on plain US Letter paper. Check which end of the stack your printer delivers first, so priority 1 reaches the tables first.
4. Families without a valid Priority go into **Unassigned**, last in the full stack. To assign a group, update Airtable and import again. The app never guesses priority from a family's answers.

{: .warning }
Give volunteers **wish lists** only. Keep full letters and delivery labels with the committee.

## At the tables (Day 2)

1. Volunteers write the bag's name and number on each bag, for example **R12 S5 · Bag 1 of 2**. They pack from the first and second choices and check off each child.
2. At a QA table, check each bag against its wish list and initial the **QA initials** line.
3. QA puts on the label with the same heading and bag number from the route packet, then moves the bag to its route's pile for Christmas Eve loading.

![Sample Day 2 wish list for Route 12, Stop 1: a fictional family with four children split across two bags, with QA initials lines]({{ '/assets/images/toy-sorting.png' | relative_url }})

**Letter mentions** are words the app recognized in English or Spanish, including translations. A mention may be something the child already has, so check with the lead when in doubt. A dash means no choice or no further match.

The wish list leaves out names, Entry IDs (except on pickup lists), contact details, addresses, priority, notes, original text, drawings and attachments. Treat every sheet as confidential. Shred them after December 26 and delete the PDFs.

## When a family isn't in a batch

- **Not on a route yet:** the delivery family waits until it is placed on a route. The page says how many are waiting.
- **Stop moved since a route printed:** the route changed after its packet printed, so its labels have old stop numbers. [Reprint the route]({{ '/printing/reprints/' | relative_url }}), then print the wish list.
- **Toy tag or special purchase:** the family's **Toy Tag** or **Special Purchase** box is checked in Airtable, so a donor or the committee covers the gifts. These families are left out of the volunteer stacks so no one fills them twice.
- **Can't print yet:** a hold, a letter that needs review, an upload that is pending or failed, not ready in Airtable, missing from the latest import, or no children listed. Fix it in Families, [Letter review]({{ '/sign-ups/letter-cleanup/' | relative_url }}) or Airtable. Cancelled families are left out.

Saving these files never marks a route or pickup packet printed, and it leaves [delivery packets]({{ '/printing/print-center/' | relative_url }}) in stop order.

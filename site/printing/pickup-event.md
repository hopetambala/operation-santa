---
title: Pickup event packet and coordinator holds
parent: "3. Mail merge"
nav_order: 6
description: "Print the check-in sheet, letters and labels for pickup families, and the letters the coordinator is holding back."
---

# Pickup event packet and coordinator holds
{: .no_toc }

**Who:** coordinator, print lead.
**When:** print the pickup packet before December 21 check-in. Setup starts at 4:30 PM, families check in at 5 PM and visits with Santa run from 5:30 to 7:30 PM. Print coordinator holds with the main route packets on December 22.

1. TOC
{:toc}

For late sign-ups, use [Print only]({{ '/printing/print-only/' | relative_url }}) to compare earlier pickup PDFs and save a second batch without creating a season.

## Pickup event packet

A family is on the pickup list when their "Delivery" is **Pickup**. The import sets it from their own answer to "Pick-Up Event?" (Santa can't visit their home), and you can change it in [Families]({{ '/sign-ups/families/' | relative_url }}). Pickup families skip Address review and the routes; they only need their letters looked at and this packet. Track each family's "Pickup RSVP" (**Waiting**, **Confirmed** or **Confirmed no kids**) on their card.

For [Day 1 wish lists]({{ '/printing/toy-sorting/' | relative_url }}#pack-pickup-families-day-1), open **Mail merge ▸ Toy sorting** immediately after import. The pickup packet and labels are available before route planning.

1. Look at any of their letters the app flags in [Letter review]({{ '/sign-ups/letter-cleanup/' | relative_url }}).
2. Open **3 Mail merge ▸ Letter pages**. Before you plan routes, **Pickup event** opens automatically. If you already have routes, select **Pickup event** below the route list.
3. Check the number of families ready to print. Before routing, use **Print pickup packet** at the top right. After routing, use **Print pickup packet…** beside the pickup summary. Save the PDF (`Pickup event - v1.pdf`).

Families who aren't ready yet (a letter still to look at, an upload still downloading, a hold in Airtable) are left out of the packet. They're listed on the check-in sheet under "Not in this packet", with the reason, and in the preview. If nobody is ready, resolve the holds first. Print the packet again when more families are ready.

The packet holds, sorted by family name:

1. A **check-in sheet**: Entry ID, family, RSVP, children, and a line for a signature.
2. Each family's **letter**, in the same layout as the team packets.
3. **Bag labels**, titled "Pickup – #14". The check-in sheet, letters, labels and pickup wish lists use **Entry ID (No Prefix)** from Airtable. The original Entry ID still identifies the family in the app.

Check each family in once. If a family needs more stickers, [print extra copies of its Entry ID]({{ '/printing/toy-sorting/' | relative_url }}#print-extra-stickers). Keep the check-in sheet at the desk.

Read the page ranges on the check-in sheet. Print the [labels]({{ '/printing/labels/' | relative_url }}) single-sided on US Letter at **Actual Size (100%)**. Use plain paper for the other pages. Match every bag by Entry ID, keeping any leading zeros. Each new export gets a new version number.

## Coordinator holds

Some letters shouldn't go out with the Santa teams: a single letter marked **Don't print**, or a whole family flagged **Do not share with volunteers**. The team packet only says "Letter held by coordinator. Ask the North Pole before delivering this family's gifts."

The coordinator keeps the full letters in a separate PDF. It is one of the extra printouts.

1. Turn on **Settings** ▸ **Advanced** ▸ **Extra printouts in Mail merge** and click **Save settings**. An "Extra printouts" section then appears at the bottom of **Mail merge ▸ Letter pages** once you have a draft route.
2. Under "Extra printouts", click **Coordinator holds (N)**. Save the PDF (`Coordinator holds - 2026-12-22 1430.pdf`).

It has one letter page per held family, by Entry ID. Keep it with the coordinator at the North Pole.

{: .note }
For a family flagged **Do not share with volunteers**, and for a single letter marked **Don't print**, this PDF has the full letter. A child who sent no letter isn't a hold, even if someone clicked **Don't print**.

---
title: Pickup event packet and coordinator holds
parent: "4. Print"
nav_order: 4
description: "Print the check-in sheet, letters and labels for pickup families, and the letters the coordinator is holding back."
---

# Pickup event packet and coordinator holds
{: .no_toc }

**Who:** coordinator, print lead.
**When:** before the pickup event, and with the main print run.

1. TOC
{:toc}

## Pickup event packet

{: .note }
The committee is still deciding whether the pickup packet stays for 2026; it's part of the usability study. It works today.

{: .why }
In 2025, families who had relocated after the Eaton fire, or couldn't give a home address, came to a pickup event instead of a home visit: 44 families, plus 7 switched later. Their RSVPs lived in the free-text notes, and their letters and labels were a separate merge. The app keeps pickup families out of the routes and prints their packet from the same data.

A family is on the pickup list when their "Delivery" is **pickup**. The import sets it from their own answer to "Pick-Up Event?" (Santa can't visit their home), and you can change it in [Families]({{ '/sign-ups/families/' | relative_url }}). Pickup families skip Address review and the routes; they only need their letters looked at and this packet. Track each family's "Pickup RSVP" (waiting, confirmed, confirmed no kids) on their card.

To print:

1. Look at any of their letters the app flags in [Letter cleanup]({{ '/sign-ups/letter-cleanup/' | relative_url }}).
2. Open **4 Print** ▸ "Other printouts and exports".
3. Click **Pickup event packet (N)**, where N is the number of pickup families. Save the PDF (`Pickup event - v1.pdf`).

Families who aren't ready yet (a letter still to look at, an upload still downloading, a hold in Airtable) are left out of the packet. They're listed on the check-in sheet under "Not in this packet", with the reason, and next to the button. Print the packet again once they're sorted out.

The packet holds, sorted by family name:

1. A **check-in sheet**: Entry ID, family, RSVP, children, bags, and a line for a signature.
2. Each family's **letter**, in the same layout as the team packets.
3. **Bag labels**, titled "Pickup – #26014".

Print it again after changes; the version number goes up each time.

## Coordinator holds

Some letters shouldn't go out with the Santa teams: a single letter marked **Don't print**, or a whole family flagged **do not share with volunteers**. The team packet only says "Letter held by coordinator. Ask the North Pole before delivering this family's gifts."

The coordinator keeps the full letters in a separate PDF:

1. Open **4 Print** ▸ "Other printouts and exports".
2. Click **Coordinator holds (N)**. Save the PDF (`Coordinator holds - 2026-12-19 1430.pdf`).

It has one letter page per held family, by Entry ID. Keep it with the coordinator at the North Pole.

{: .note }
For a family flagged **do not share with volunteers**, this PDF has their full letters. A single letter marked **Don't print** still shows only "Letter held by coordinator." here too; read it on the **Not printing** tab in Letter cleanup.

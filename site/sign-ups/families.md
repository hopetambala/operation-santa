---
title: Families
parent: "1. Import"
nav_order: 3
description: "Find, filter and edit families, add a family by hand, and change many at once."
---

# Families
{: .no_toc }

**Who:** coordinator; route planners for addresses.
**When:** all season.

1. TOC
{:toc}

## Find a family

- **Search**: type any part of a name, address, email or Entry ID in "Search name, address, email or Entry ID…".
- **Filter**: the menu next to it shows All families, Home delivery, Pickup, Special delivery, New, Verified, Not on a route, Not ready in Airtable, Missing from latest import, or Cancelled. **Proposed flags** appears when enabled in Advanced settings.

The list shows every match, and its header stays in view while you scroll. The footer counts families, children and pickup families ("· 6 pickup").

### Reading the table

| Column | Shows |
|---|---|
| Entry ID | The form's Entry ID. Families added by hand start at #90001. |
| Family | Name and city, plus "missing from latest import" if the last import didn't include them. |
| Kids | Number of children. |
| Delivery | Home, Pickup or Special. Pickup families also show their RSVP. |
| Address | **Confirmed** when the address is on the map, **Not needed** for pickup families. Otherwise what the map needs: "Map wasn't sure (40%)", "No match found", "Not looked up yet" or "Needs a ZIP code". Fix those in Address review. |
| Route | The route they're on, or —. |
| Flags | Short words: Spanish, Extra toys, Adopt, Held (held by the coordinator: "Do not share with volunteers"). Flags come from Airtable. |

![The Families list on the demo season, with the filter next to the search box]({{ '/assets/images/families-filter.png' | relative_url }})

## Edit a family

1. Click the family's row. Its card opens on **Details**.
2. Change what you need. The main fields:
   - Contact and address: "Family name", "Street address", "Apartment / unit", "City & state", "ZIP code", "Phone", "Email", "Gate code / access notes".
   - "Delivery": **Home**, **Pickup** or **Special**. For pickup, also set "Pickup RSVP".
   - "Status".
   - "Additional information · family’s answer · printed" and "Special requests · written by a Jaycee in Airtable · printed" appear on the family's letter.
   - "Coordinator notes · this app only, never printed or used for routing" are for the committee only.
   - **Family’s sign-up answers** (folded): "Rudolph Route" (the form's poverty-level answer; it prints on the letter under this quiet name so the sheet never says "poverty"), "Hardship", "Answer language", and the Jaycee Notes, "written in Airtable by a Jaycee, not the family".
3. Click **Save family**.

Each label says where the field comes from, so you know whether the family or a Jaycee wrote it.

Flags (Spanish speaker, Extra toys, Adopt a family, Do not share with volunteers) come from Airtable, so the card has no flag boxes. Fix a flag in Airtable and import again. For a one-off, use **Add flag…** or **Remove flag…** in [Change many families at once](#change-many-families-at-once).

**Pickup families** are never routed and never sent to the address check. Check any flagged letters in [Letter review]({{ '/sign-ups/letter-cleanup/' | relative_url }}). Ready families appear in the [pickup packet]({{ '/printing/pickup-event/' | relative_url }}) regardless of RSVP.

**Not ready in Airtable**: a family whose Status in Airtable is "Issue, Investigating", or whose Flags field has anything in it, stays off routes and out of the pickup packet. Their Route column says **Not ready** with Airtable's reason (for example "Not ready: Possible duplicate"). Choose **Not ready in Airtable** in the filter to see them all. Once the team clears it in Airtable (Status Checked, Flags empty) and you import again, it can be routed as added late. The print check lists these families as a note, so none is forgotten.

The **Children & letters** tab holds each child's name, age, gender, first and second choice and letter, plus their drawings. **Add child** and **Remove child** are at the bottom. The **History** tab, shown once there is something in it, lists every recorded change to this family.

{: .note }
Edits here stay in the season file. They don't go back to Airtable. For a fix everyone should see, change it in Airtable and import again.

Anything you edit here is kept through later imports, even if the family changes that field in Airtable. If you change the street, city or ZIP, the address goes back into the lookup queue, even if its pin was set by hand. Pins are set in [Address review]({{ '/sign-ups/address-review/' | relative_url }}), not here.

### Cancelling a family, or moving them to pickup

Set "Status" to **Cancelled**, or "Delivery" to **Pickup**, and save. The family comes off their route automatically. If that route has already been printed, the app asks for a reason, and the route shows "Needs reprint" in Mail merge.

## Add a family by hand

For a family who called or mailed a paper letter instead of using the form.

1. Click **Add family**. A new card opens with the next free Entry ID from #90001.
2. Fill in **Details**. "Family name" is required.
3. Open **Children & letters** and fill in each child. Click **Add child** for more.
4. Click **Add family**.

The new family goes into the address lookup like everyone else.

{: .tip }
For a mailed paper letter, type the letter into "Letter to Santa", then tick the family in the table and choose **Add flag…** ▸ **Paper letter**.

## Change many families at once

1. Tick the box at the left of each family, or the box in the header to tick everyone currently shown.
2. A bar appears: "12 selected". Choose one of:
   - **Set status…**
   - **Set delivery…** (setting pickup also sets the RSVP to "Waiting")
   - **Add flag…**
   - **Remove flag…**
3. The change applies straight away. Click **Clear** to untick everyone.

To flag families at the same apartment complex, search for its street address, select the matching rows, and choose **Add flag…** ▸ **Extra toys**.

## Other buttons

- **Sync Airtable** (only with Settings ▸ Advanced ▸ "Airtable Sync" on): see [Sync from Airtable]({{ '/sign-ups/airtable-sync/' | relative_url }}).

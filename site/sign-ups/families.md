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

{: .why }
In 2025 everything about a family's situation lived in one free-text notes column: "confirmed attendance at the pickup event", "duplicate address is fine", "Spanish speaker", "do not give to volunteers". Nothing could filter or route on it. In the app, delivery type, status, RSVP and flags are proper fields, and every edit is recorded with who made it and, after printing, why.

## Find a family

- **Search**: type any part of a name, address, email or Entry ID in "Search name, address, email or Entry ID…".
- **Filter**: the menu next to it shows All families, Home delivery, Pickup, Special delivery, New, Verified, Not on a route, Proposed flags, Missing from latest import, or Cancelled.

The list shows every match, and its header stays in view while you scroll. The footer counts families, children and pickup families ("· 6 pickup").

### Reading the table

| Column | Shows |
|---|---|
| ENTRY ID | The form's Entry ID. Families added by hand start at #90001. |
| FAMILY | Name and city, plus "missing from latest import" if the last import didn't include them. |
| KIDS | Number of children. |
| DELIVERY | Home, Pickup or Special. Pickup families also show their RSVP. |
| STATUS | New, Verified, Routed or Cancelled. A home delivery that isn't on the map yet shows why instead: "Map wasn't sure (40%)", "No match found", "Not looked up yet" or "Needs a ZIP code". Fix those in Address review. |
| ROUTE | The route they're on, or —. |
| FLAGS | Short words: Spanish, Extra toys, Adopt, Held (held by the coordinator: "Do not share with volunteers"). **Airtable hold** means the team marked the family "Issue, Investigating" in Airtable. A **?** means proposed flags are waiting. |

![The Families list on the demo season, with the filter next to the search box]({{ '/assets/images/families-filter.png' | relative_url }})

## Edit a family

1. Click the family's row. Its card opens on **Details**.
2. Change what you need. The main fields:
   - Contact and address: "Family name", "Street address", "Apartment / unit", "City & state", "ZIP code", "Phone", "Email", "Gate code / access notes".
   - "Delivery": **Home**, **Pickup** or **Special**. For pickup, also set "Pickup RSVP".
   - "Status".
   - "Rudolph Route · family’s answer": the form's poverty-level answer. It prints on the letter under this quiet name so the sheet never says "poverty".
   - "Hardship · family’s answer" and "Answer language".
   - Flags: tick **Spanish speaker**, **Extra toys**, **Adopt a family** or **Do not share with volunteers**. **Duplicate address ok**, **Eaton impacted**, **Paper letter** and **Include out of area** show only when set; the rest are under **More flags**.
   - "Additional information · family’s answer · printed" and "Special requests · written by a Jaycee in Airtable · printed" appear on the family's letter.
   - "Coordinator notes · this app only, never printed or used for routing" are for the committee only.
   - Jaycee Notes are "written in Airtable by a Jaycee, not the family".
3. Click **Save family**.

Each label says where the field comes from, so you know whether the family or a Jaycee wrote it.

**Proposed flags** show in the dialog too. Each says where it came from and what it does. Click **Add flag** to accept it or **Dismiss** to drop it.

**Pickup families** are never routed and never sent to the address check. Their letters still go through [Letters]({{ '/letters/' | relative_url }}), and they print on the pickup packet whatever their RSVP.

**Airtable holds**: a family whose Status in Airtable is "Issue, Investigating" can still be routed, but their route won't print until the hold is cleared in Airtable and you import again.

The **Children & letters** tab holds each child's name, age, gender, first and second choice and letter, plus their drawings. **Add child** and **Remove child** are at the bottom. The **History** tab lists every recorded change to this family.

{: .note }
Edits here stay in the season file. They don't go back to Airtable. For a fix everyone should see, change it in Airtable and import again.

Anything you edit here is kept through later imports, even if the family changes that field in Airtable. If you change the street, city or ZIP, the address goes back into the lookup queue, even if its pin was set by hand. Pins are set in [Address review]({{ '/sign-ups/address-review/' | relative_url }}), not here.

### Cancelling a family, or moving them to pickup

Set "Status" to **Cancelled**, or "Delivery" to **Pickup**, and save. The family comes off their route automatically. If that route has already been printed, the app asks for a reason, and the route shows "Needs reprint" in the Print center.

## Add a family by hand

For a family who called or mailed a paper letter instead of using the form.

1. Click **Add family**. A new card opens with the next free Entry ID from #90001.
2. Fill in **Details**. "Family name" is required.
3. Open **Children & letters** and fill in each child. Click **Add child** for more.
4. Click **Add family**.

The new family goes into the address lookup like everyone else.

{: .tip }
For a mailed paper letter, open **More flags**, tick **Paper letter**, and type the letter into "Letter to Santa".

## Change many families at once

1. Tick the box at the left of each family, or the box in the header to tick everyone currently shown.
2. A bar appears: "12 selected". Choose one of:
   - **Set status…**
   - **Set delivery…** (setting pickup also sets the RSVP to "Waiting")
   - **Add flag…**
   - **Remove flag…**
3. The change applies straight away. Click **Clear** to untick everyone.

A story: the committee decides that every family in a named apartment complex gets extra toys. Search for the complex's street address, tick the box in the header, and choose **Add flag…** ▸ **Extra toys**.

## Other buttons

- **Sync Airtable** (only with Settings ▸ Advanced ▸ "Airtable Sync" on): see [Sync from Airtable]({{ '/sign-ups/airtable-sync/' | relative_url }}).

---
title: Address review
parent: "1. Import"
nav_order: 4
description: "Check the automatic address lookup, fix the ones the map can't find, and sort out duplicates and out-of-area families."
---

# Address review
{: .no_toc }

**Who:** route planner for addresses and pins; coordinator for duplicates and out of area.
**When:** after each import.

1. TOC
{:toc}

After an import, open **1 Import** ▸ **Address review**. Work through **Addresses**, **Duplicates** and **Out of area**. If **Not ready in Airtable** appears, check those reasons with the coordinator. Clear the issues in Airtable and import again. Those families stay off routes while you work.

{: .note }
What you decide here stays in this season file. It doesn't go back to Airtable. For a fix everyone should see, change it in Airtable and import again.

On **Families**, an "Import status" strip says how many home deliveries are on the map, with one button for the job left, such as **Confirm 5 addresses**. When step 1 is done it says "Step 1 is done", and **Go to Routes** becomes the main button.

## Look up addresses

Address lookup starts when you accept the import. The app checks its cache, asks the US Census geocoder for the remaining addresses, then tries OpenStreetMap for any the Census missed.

Open **Import** and choose **Address review** to see the results. If you correct an address or a provider is unavailable, click **Look up N addresses**, at the right of the title row, to try the remaining ones: addresses never tried, plus ones that failed and will be retried. The button shows only while there's something to look up. Each tab carries its count, such as "Addresses (2 to confirm)" and "Out of area (1 family)".

Confident matches with a valid ZIP are accepted automatically. Low-confidence matches, misses and missing ZIPs stay on the **Addresses** tab.

{: .note }
Only the street, city, state and ZIP leave the computer, never names, unit numbers, phone numbers or letters. Hover over **Look up N addresses** for a reminder.

## Confirm or correct an address

The **Addresses** tab lists misses, low-confidence matches and addresses that need a valid ZIP code. Each row says why it's there: "Map wasn't sure (40%)" (the percentage shows when the map was less than 70% sure), "No match found", "New since last import" or "Needs a ZIP code". A family with no ZIP code stays on the tab even after **Pin is right**: click **Fix the address** and add the ZIP.

1. Click a family on the left. The detail says what's wrong with the address, such as "The address has no house number." or "…a ZIP code that isn’t 5 digits". Without a ZIP, it adds that the app can't tell whether the family is in your delivery area. The map on the right shows the streets (from OpenStreetMap, when the computer is online), that family's pin and the North Pole. To check the place more closely, click **Open in Google Maps**: it searches the family's address in your web browser. When the map found a different place, **See the suggestion in Google Maps** opens that place instead.
2. Compare "You have" with "Map found (72% sure)". If the map found the right place, click **Accept suggestion**.
3. If the address itself is wrong (a typo, the unit in the street field), click **Fix the address**, fix it, and click **Save family**. The family is looked up again next time you look up addresses.
4. If the address is right but the pin is wrong, put the pin where the front door is:
   - click that spot on the map, or
   - open **Type the coordinates** and type or paste them into "Latitude" and "Longitude".
5. Click **Pin is right**. The button stays in view at the bottom while the rest scrolls.

When the map found nothing ("No match found"), there's no pin to confirm, so **Pin is right** doesn't show. Click **Fix the address**, or type the coordinates from Google Maps; **Pin is right** appears once there are coordinates.

A row that also says "possible duplicate: check Duplicates first" is one of a pair at the same address. Sort out [Duplicates](#duplicates) first: merging removes one of them from this list.

**Pin is right** marks the address as checked by a person. Later imports never move that pin, and a "new" family becomes "verified". When nothing is left, the tab says "Every address confirmed".

![The Addresses tab with one demo family selected, the map, and the Pin is right button]({{ '/assets/images/address-review.png' | relative_url }})

{: .tip }
To get coordinates from Google Maps: right-click the house, then click the two numbers at the top of the menu to copy them. Paste the first number into "Latitude" and the second into "Longitude".

### Can't fix an address?

Under the explanation, click **Can’t fix it? Leave off routes** for one family, or **Leave N families off routes…** above the list for all of them. They leave this tab and stop counting on Import, but they aren't dropped: Routes and the print check still list them as "left off routes", by Entry ID. They don't stop **Print all routes**: they get no packet, so plan to deliver to them another way. To bring one back, click **Put back in Address review** in Routes' list of home deliveries without a route, or select it in Families and choose **Remove flag… ▸ Off routes**.

## Duplicates

The **Duplicates** tab is headed "Possible duplicates". It groups sign-ups that share the same address and unit. Two households can share an address: keep both. The same family can also sign up twice: merge them. For each group, decide:

- **Merge into #…**: it's the same family twice. The second sign-up's children who aren't already on the first are added to the first, and the second is cancelled.
- **Cancel this one**: cancel this sign-up without moving anything.
- **Keep both (different families)**: two households at one address. The change log records who kept the pair. They're marked "Duplicate address ok" and stop appearing here.

Nothing on this tab asks for a reason until the family's route has been printed. Every merge, cancellation and Keep both still goes into the change log and the family's History.

## Out of area

The **Out of area** tab lists home deliveries outside the ZIP codes under **Settings** ▸ **Service area**. For each family, choose:
- **Special delivery**: they'll be handled outside the routes. They won't appear on any route or on the pickup packet.
- **Include anyway**: treat them as in the area. Rebalancing may put them on any route.

A family you leave on this tab can still be delivered: create a [special route]({{ '/routing/route-planner/' | relative_url }}#special-routes) for them, such as an out-of-area run. Rebalancing never puts them on an ordinary route.

{: .note }
The [Operation Santa FAQ](https://pasadenajaycees.org/operation-santa/) lists the ZIP codes served, including parts of San Gabriel and Arcadia. If a family's ZIP code is wrong, open the family and correct the address.

## Proposed flags (off by default)

Flags come from Airtable, so this tab is off. To have the app guess flags from Jaycee Notes and the Eaton fire answer for you to confirm, turn on **Settings ▸ Advanced ▸ Proposed flags from Jaycee Notes**. With it off, nothing below appears and guessed flags never count toward step 1.

Pickup isn't proposed. A family whose "Pick-Up Event?" answer says Santa can't visit their home comes in as **Pickup**: they skip this page and the routes, and only need their letters and the [pickup packet]({{ '/printing/pickup-event/' | relative_url }}).

The **Proposed flags** tab lists each family with their proposals. Each one shows where it came from (a quote from the Jaycee Notes, "answered the form in Spanish", or "Eaton Fire answer: “Yes”") and what it does. For example, Spanish puts "ES" on the route sheet; Held means only the coordinator sees the family's details; Eaton impacted isn't printed. The proposals are:

| Proposal | Comes from |
|---|---|
| spanish speaker | "Spanish" or "español" in the notes, or form answers given in Spanish |
| extra toys | "extra toy" in the notes |
| adopt a family | "adopt a family" in the notes |
| do not share with volunteers | "do not give … volunteer" in the notes |
| duplicate address ok | "duplicate address is fine" in the notes |
| RSVP confirmed | "confirmed attendance" in the notes |
| eaton impacted | "Yes" or "Sí" to "Eaton Fire Impact" (2025: a hardship answer mentioning the Eaton fire) |

For each proposal, click **✓** to accept it or **×** to dismiss it. A flag you dismiss stays dismissed on later imports.

**Accept all…** opens "Add these flags?", which lists how many families get each flag and what's still open. Click **Add flags to N families** to confirm.

{: .note }
Accepting flags never moves a family off the routes: delivery comes from the family's own answer, not from a proposal.

An Airtable checkbox column named like a flag ("Spanish Speaker", "Adopt a family", "Extra toys", "Eaton impacted") isn't proposed. It sets that flag directly on import. See [Import the Airtable CSV]({{ '/sign-ups/import-csv/' | relative_url }}).

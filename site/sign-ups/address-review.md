---
title: Address review
parent: "1. Import"
nav_order: 4
description: "Check the automatic address lookup, fix the ones the map can't find, and sort out duplicates, out-of-area families and proposed flags."
---

# Address review
{: .no_toc }

**Who:** route planner for addresses and pins; coordinator for duplicates, out of area and proposed flags.
**When:** after each import.

1. TOC
{:toc}

The page has four tabs. Each carries its count and unit: **Addresses (N to confirm)**, **Duplicates (N groups)**, **Out of area (N)** and **Proposed flags (N families)**.

{: .note }
What you decide here stays in this season file. It doesn't go back to Airtable. For a fix everyone should see, change it in Airtable and import again.

On **Families**, an "Import status" strip says how many home deliveries are on the map, with one button for the job left, such as **Confirm 5 addresses**. When step 1 is done it says "Step 1 is done", and **Go to Routes** becomes the main button.

## Looking up addresses: putting every family on the map

{: .why }
Routes can only be planned for families the app can place on a map. In 2025 MyRouteOnline did this inside three separate accounts, and blank address parts printed as "None" in about 212 addresses. The app looks addresses up itself, accepts the confident matches, and puts only the doubtful ones in front of a person.

Address lookup starts when you accept the import. The app checks its cache, asks the US Census geocoder for the remaining addresses, then tries OpenStreetMap for any the Census missed.

Open **Import** and choose **Address review** to see the results. If you correct an address or a provider is unavailable, click **Look up N addresses**, at the right of the title row, to try the remaining ones: addresses never tried, plus ones that failed and will be retried. The button shows only while there's something to look up. Each tab carries its count, such as "Addresses (2 to confirm)" and "Out of area (1 family)".

Confident matches with a valid ZIP are accepted automatically. Low-confidence matches, misses and missing ZIPs stay on the **Addresses** tab.

{: .note }
Only the street, city, state and ZIP leave the computer, never names, unit numbers, phone numbers or letters. Hover over **Look up N addresses** for a reminder.

## Fix the addresses that need a person

The **Addresses** tab lists misses, low-confidence matches and addresses that need a valid ZIP code. Each row says why it's there: "Map wasn't sure (40%)" (the percentage shows when the map was less than 70% sure), "No match found", "New since last import" or "Needs a ZIP code". A family with no ZIP code stays on the tab even after **Pin is right**: click **Fix the address** and add the ZIP.

1. Click a family on the left. The detail says what's wrong with the address, such as "The address has no house number." or "…a ZIP code that isn’t 5 digits". Without a ZIP, it adds that the app can't tell whether the family is in your delivery area. The map on the right has no streets, only a grid, with that family's pin and the North Pole. To see the street, click **Open in Google Maps**: it searches the family's address in your web browser. When the map found a different place, **See the suggestion in Google Maps** opens that place instead.
2. Compare "You have" with "Map found (72% sure)". If the map found the right place, click **Accept suggestion**.
3. If the address itself is wrong (a typo, the unit in the street field), click **Fix the address**, fix it, and click **Save family**. The family is looked up again next time you look up addresses.
4. If the address is right but the pin is wrong, put the pin where the front door is:
   - click that spot on the map, or
   - open **Type the coordinates** and type or paste them into "Latitude" and "Longitude".
5. Click **Pin is right**. The button stays in view at the bottom while the rest scrolls.

**Pin is right** marks the address as checked by a person. Later imports never move that pin, and a "new" family becomes "verified". When nothing is left, the tab says "Every address confirmed".

![The Addresses tab with one demo family selected, the map, and the Pin is right button]({{ '/assets/images/address-review.png' | relative_url }})

{: .tip }
To get coordinates from Google Maps: right-click the house, then click the two numbers at the top of the menu to copy them. Paste the first number into "Latitude" and the second into "Longitude".

## Duplicates

{: .why }
In 2025 at least one family signed up twice, and the notes column had to say "duplicate address is fine" for different families who share a house. Without a check, a family can get two visits, or one of two households gets missed.

The **Duplicates** tab is headed "Possible duplicates". It groups sign-ups that share the same address and unit. Two households can share an address: keep both. The same family can also sign up twice: merge them. For each group, decide:

- **Merge into #…**: it's the same family twice. The second sign-up's children who aren't already on the first are added to the first, and the second is cancelled.
- **Cancel this one**: cancel this sign-up without moving anything.
- **Keep both (different families)**: two households at one address. The change log records who kept the pair. They're marked "Duplicate address ok" and stop appearing here.

Nothing on this tab asks for a reason until the family's route has been printed. Every merge, cancellation and Keep both still goes into the change log and the family's History.

A story: the Santos family signs up on November 4 with two children, then again on November 18 with three, because they forgot their youngest. Click **Merge into #26031** on the second sign-up. The third child moves onto the first sign-up, and the second sign-up is cancelled.

## Out of area

{: .why }
In 2025, a few routes drove a long way for just one or two families outside Pasadena. Those routes cost a team a whole evening for very few visits.

The **Out of area** tab lists home deliveries outside the ZIP codes under **Settings → ZIP codes served**. For each family, choose:
- **Special delivery**: they'll be handled outside the routes. They won't appear on any route or on the pickup packet.
- **Include anyway**: treat them as in the area. Rebalancing may put them on any route.

A family you leave on this tab can still be delivered: create a [special route]({{ '/routing/route-planner/' | relative_url }}#special-routes) for them, such as an out-of-area run. Rebalancing never puts them on an ordinary route.

{: .note }
The [Operation Santa FAQ](https://pasadenajaycees.org/operation-santa/) lists the ZIP codes served, including parts of San Gabriel and Arcadia. If a family's ZIP code is wrong, open the family and correct the address.

## Proposed flags

{: .why }
In 2025 a family's situation lived in a free-text notes column, and nothing could act on it. The app reads the "Jaycee Notes" and the "Eaton Fire Impact" answer (in a 2025 export, the hardship answer) and **proposes** flags. Nothing changes until a person confirms.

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

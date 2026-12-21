---
title: Settings
parent: Reference
nav_order: 1
description: "Every setting in the Settings page, its default, and what it changes."
---

# Settings
{: .no_toc }

**Who:** coordinator.

1. TOC
{:toc}

Change any value under "Season settings", then click **Save** in the "Unsaved changes" bar (or **Save settings** at the bottom). Settings is the one page that doesn't save by itself, because these values change every route. **Discard** puts the saved values back, and opening another page with unsaved changes asks first. If the change alters a printed packet (North Pole address, children per bag, street address on labels), the app asks for a reason, and every changed setting is recorded in the [Change log]({{ '/reference/change-log/' | relative_url }}).

![The Settings page on the demo season]({{ '/assets/images/settings.png' | relative_url }})

## Season

| Setting | Default | What it does |
|---|---|---|
| Your display name | Coordinator | Your name on every change you make, on letters you review, and on cleanup packets you send. Set it on each computer. |
| Season year | 2026 | Used for the purge reminder. |
| Airtable view | Mail Merge Dev | The view the Import page tells you to download the CSV from. |

## North Pole

| Setting | Default | What it does |
|---|---|---|
| North Pole address | 150 N Madison Ave, Pasadena, CA 91101 | Where every route starts and ends. Printed on covers and used in the QR codes for phones. If you change it, change "North Pole latitude" and "North Pole longitude" under Advanced too. |
| North Pole phone (printed on packets) | blank | The number team leads call on the night. Printed on each packet cover and at the bottom of every route page. Fill it in. |

The departure time, the end of the delivery window and the two route limits aren't here any more. This section points to **Route timing**. Standard and short route counts are set in the [Route planner]({{ '/routing/route-planner/' | relative_url }}), and so are all the times, in its [Route timing]({{ '/routing/route-planner/' | relative_url }}#route-timing) panel. The label sheet and "Street address on labels" are set in Mail merge ▸ [Print options]({{ '/printing/labels/' | relative_url }}). Each setting has one home.

## Service area

| Setting | Default | What it does |
|---|---|---|
| ZIP codes served | The 22 ZIP codes in the [Operation Santa FAQ](https://pasadenajaycees.org/operation-santa/) | Enter five-digit ZIP codes separated by commas. A home delivery outside the list appears in Address review ▸ **Out of area**. A missing or incomplete ZIP stays in **Addresses**. |

## Printing

| Setting | Default | What it does |
|---|---|---|
| Children per bag | 3 | How many children's gifts go in one bag; sets the bag count on manifests and labels. |

## Advanced

Leave these as they are unless you know why.

| Setting | Default | What it does |
|---|---|---|
| North Pole latitude / North Pole longitude | 34.148518524641 / -118.138339182749 | The North Pole on the map. Existing route plans retain their saved pin. Verify the entrance before replanning. **If you change the North Pole address, change these too.** |
| Stops per Google Maps link (max 9) | 9 | How many stops each phone link and QR code covers. |
| Flag letters longer than (characters) | 1500 | Letters longer than this need a look in Letter review. |

The five optional features below start **off**. Tick a switch and click **Save settings** to show its controls.

| Switch | Default | What it adds |
|---|---|---|
| Airtable Sync | off | **Sync Airtable** on Families, the "Airtable (read-only)" settings below, the "Airtable connection" token panel, and fresh links for expired drawings. See [Sync from Airtable]({{ '/sign-ups/airtable-sync/' | relative_url }}). |
| Send letters to helpers | off | **Cleanup packet** and **Import returned packet** on Letter review. See [Cleanup packets]({{ '/sign-ups/cleanup-packets/' | relative_url }}). |
| Assignment sheet for the volunteer lead | off | A team assignment CSV you can download from the [Route planner]({{ '/routing/route-planner/' | relative_url }}). It has Route, Area, Stops, Families, Children, Bags, Spanish-speaking families, Rudolph families, Leaves, Back, Team and Team lead, and no street names. |
| Extra printouts in Mail merge | off | [Coordinator holds]({{ '/printing/pickup-event/' | relative_url }}#coordinator-holds) and the [MyRouteOnline CSV]({{ '/printing/myrouteonline-fallback/' | relative_url }}) under Letter pages. |
| Proposed flags from Jaycee Notes | off | Suggestions from sign-up notes and answers to review in [Address review]({{ '/sign-ups/address-review/' | relative_url }}#proposed-flags-off-by-default). |

## Airtable (read-only)

Shown only with Advanced ▸ "Airtable Sync" on.

| Setting | What it is |
|---|---|
| Base ID (app…) | The part of the Airtable address starting with `app`. |
| Table ID or name | The part starting with `tbl`, or the table's name. |

The Airtable token isn't a season setting; it's saved on the right under "Airtable connection". See [Sync from Airtable]({{ '/sign-ups/airtable-sync/' | relative_url }}).

## Other panels on the Settings page

- **Your season, on your device**: where the season is kept. Create, open and lock seasons from the menu under your initial. Downloaded copies also offer **Check for updates** there. See [Season files and passphrases]({{ '/start-here/season-file/' | relative_url }}) and [Install and update]({{ '/start-here/install/' | relative_url }}).
- **Airtable connection** (with Advanced ▸ "Airtable Sync" on): the read-only token.
- Open the menu under your initial for **Purge sensitive records**. See [Purge at season end]({{ '/after-the-season/purge/' | relative_url }}).

## If Save settings is refused

| Message | Fix |
|---|---|
| Target must be below the hard limit, and the limit must leave 15 minutes before the window ends. | Lower the target or the limit, or move the window's end later. Both are in the Route planner's **Route timing**. |
| Google Maps links hold 1 to 9 stops. | Set Advanced ▸ "Stops per Google Maps link" between 1 and 9. |
| Minutes at the door, speed, multiplier and children per bag must be above zero. | Fix whichever is 0 or blank (minutes at the door, speed and multiplier are in the Route planner's **Route timing**). |

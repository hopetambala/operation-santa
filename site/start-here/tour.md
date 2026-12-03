---
title: A tour of the app
parent: Start here
nav_order: 3
description: "The four steps along the top, and the reason prompt you'll see after printing."
---

# A tour of the app
{: .no_toc }

**Who:** everyone who runs the app.

1. TOC
{:toc}

![The whole app window on the demo season, with the four steps along the top]({{ '/assets/images/workspace.png' | relative_url }})

## The top bar

The four numbered steps are the app's task list. Each says how much work is left in the open season and gets a check mark once it had work and none is left.

| Step | What you can do | What its count means |
|---|---|---|
| **1 Import** | Import a sign-up export, search Families, and open Address review. | "N families to check". Point at it to see the breakdown: addresses to confirm, duplicate groups, out of area, and families with proposed flags. A family can be on more than one list. While there are any, clicking the step opens Address review. |
| **2 Routes** | Plan deliveries, assign Teams, and adjust Route timing. | "N routes" when every family without a route is only waiting on an address (step 1's work, so not counted twice; the step isn't checked off until they're routed). Otherwise "N without a route". |
| **3 Letters** | Review the letters the app flags. | Letters that need a look. |
| **4 Print** | Check route packets, export PDFs, and reprint changed routes. | Before steps 1–3 are done: "After steps 1–3". Then the problems to fix, or "Ready to print". After printing: the routes to reprint, then the routes not printed yet. |

The steps, the save indicator and your initial share one row. Under it, each page's title is on one row with its tabs and its main buttons; the line above the title is the season's name. In a narrow window the season's name is hidden, and the save indicator is only a shield until it has something to say: point at it to read the rest. The indicator shows when a change reaches the encrypted file. Click your initial for **Your season**. The menu shows the app's name and "Version x.y.z". It holds **Settings**, **Change log**, and the commands to open, create or lock a season. It also holds the purge command and, on builds with automatic updates, **Check for updates**.

## Messages

- **Messages with a green check mark** at the bottom left of the window (the top left while a box is open) confirm something worked. They disappear after a few seconds; click **×** to close one sooner.
- **Red banners** at the top of the page say something went wrong and what to do. They stay until you close them or go to another page; a failed save stays until it's dealt with. See [Troubleshooting]({{ '/reference/troubleshooting/' | relative_url }}).

## "Leave a note for the next person"

Once a route's packet has been printed, the app asks why before it accepts a change that touches that route. Changes to routes that haven't been printed yet never ask, even when the plan is frozen.

1. Choose a reason: **Cancelled by family**, **No response**, **Duplicate**, **Moved to pickup**, **Address fix**, **Added late**, **Rebalanced**, or **Other**.
2. For **Other**, describe the change in a few words.
3. Click **Record & continue**.

The reason goes into the [Change log]({{ '/reference/change-log/' | relative_url }}) and the family's History, so whoever picks up the work later knows what happened.

{: .why }
In 2025, twelve stops were dropped, two added and one moved after the route sheets were printed, and none of the reasons were written down. On Christmas Eve, nobody could tell a team lead why a family was missing from their sheet.

## Menus and shortcuts

Every main job is also in the menu bar:

| Menu | Commands |
|---|---|
| **File** | New Season… (⌘N), Open Season… (⌘O), Import Airtable Export… (⌘I), Print Center (⌘P), Lock Season (⌘L) |
| **Edit** | Find Families… (⌘F) opens Families with the search box ready |
| **View** | the four steps (⌘1–⌘4), Families, Address Review, Route Planner, Teams, Change Log, Enter Full Screen |
| **Season** | Look Up Addresses, Plan Routes (⌘R) |
| **Window** | Minimize, Zoom, Bring All to Front |
| **Help** | Operation Santa Guide (⌘?), How the Four Steps Work |

Settings is under the app menu (⌘,).

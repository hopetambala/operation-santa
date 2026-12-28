---
title: Route planner
parent: "2. Routes"
nav_order: 2
description: "Plan balanced routes that fit the evening, then adjust them with local knowledge."
---

# Route planner
{: .no_toc }

**Who:** route planner.
**When:** draft when sign-ups are ready, revise as needed and finalize routes on December 22.

1. TOC
{:toc}

## Before you start

For **December 24, 2026**, teams leave at **4 PM**, begin deliveries at **4:30 PM** and return at **7:30 PM**. Check [Route timing](#route-timing) before planning. Set the departure to 4 PM and the window end to 7:30 PM. The app reserves a 15-minute buffer, so the overtime warning starts at 195 minutes or earlier. Set the target below that limit. The planner counts driving and parking before 4:30 PM, then adds any remaining wait before the first visit. A later trip that starts after 4:30 PM has no wait.

- Click **Look up N addresses**, and clear the **Addresses** tab in [Address review]({{ '/sign-ups/address-review/' | relative_url }}). Families without a confirmed address can't be routed.
- Check the North Pole address in [Settings]({{ '/reference/settings/' | relative_url }}), and the times in [Route timing](#route-timing).
- Choose how many standard and short routes to draft. Add names and phone numbers in **Teams** before assigning routes.

## How the app times a route

A new season starts with **12 minutes per family** and **4 minutes for parking per building visit**, plus estimated driving time. Families in the same building share a parking allowance. Check an existing season’s values in [Route timing](#route-timing).

Every route leaves the North Pole at the time teams leave (4:30 PM by default) and comes back there. Two limits matter:

- **Target** (3h 15m by default): routes should come in under this. Over it is a warning.
- **Overtime after** (3h 45m by default, capped at 15 minutes before the window ends) tells you when a route needs extra time. The warning shows the expected return and lets you print.

Newly planned routes use estimated driving times on the bundled regional road network. They include the return trip. Traffic and event-night closures can change those times.

## Plan the routes

1. Open **2 Routes**. Before the first draft, it shows "Plan routes in three steps":
   - **Addresses**: how many home deliveries are on the map, with a link to confirm the rest in Import.
   - **How many routes** lets you enter separate counts for **Standard routes** and **Short routes**. Leave short routes at zero for an all-standard draft.
   - **When teams leave and get back**: "Teams leave at" and "Delivery window ends".
2. Click **Draft N routes**. The Route planner opens with the draft.
3. After the first draft, use **Choose counts** to change the mix, or **As few as fit** to let the app estimate how many routes fit the time limit. The automatic option sets aside the requested mix and keeps locked routes.
4. Compare the draft with the teams available. The roster can be smaller than the route count. A team can take a short route alone or take a second trip if time allows.
5. To update a draft, click **Re-plan unlocked routes**. After the [freeze]({{ '/routing/late-changes/' | relative_url }}#freeze-the-plan), use **Insert new families**.
6. Read the message: for example "44 routes planned. Longest 2h 31m, shortest 2h 20m. 322 families routed." If some home deliveries are still waiting on an address, the message says how many.

Compare the duration of each route with **Aim for** and **Overtime after** at the top. If families are still waiting for a route, the top of the list tells you why. Use **Confirm addresses** to fix pins, or **Show them** to see the home deliveries you can assign by hand. Resolve these before printing all routes.

After you change the counts, click **Re-plan** to apply the new mix. Re-plan again after confirming more addresses. You can assign teams once you have a draft, or go directly to Mail merge.

![The planner shows Route 41 in the route list and highlights stop 8 on the offline map]({{ '/assets/images/route-planner.png' | relative_url }})

### Standard and short routes

For **55 standard routes and 5 short routes**, enter **55** and **5**, then click **Draft 60 routes**. A fresh plan numbers the standard routes 02–56 and the short routes 57–61. Use these same numbers for bags, letters and team packets. Route 01 stays retired.

A short route aims for half the **time** of a standard route, including the drive out and back, parking and time at doors. Click the short route count at the top of the list to jump to the first unassigned short route. Check the actual estimate beside each route. A long drive or several families in one building can make an exact half impossible. New routes in a mixed draft start without teams. [Assign teams]({{ '/routing/teams/' | relative_url }}#give-each-route-a-team) after you review the estimates.

### Assign teams from one map

Open **Routes → Assignment map**. Filter for short trips or routes needing a team. Select a route number to check the saved drive from the North Pole and back. A team change here also appears in Route planner in this season.

Choose **Save assignment sheet…** for a one-page map and blank write-in roster. All routes appear even while filtered. For 60 trips, use landscape 17 × 11 inch paper. The dots indicate approximate areas. Give drivers their individual team packets for navigation. Resolve unassigned families and incomplete road paths before saving.

The desktop season and a separate volunteer website do not sync. Choose one assignment record for the shift and have one lead reconcile paper changes.

### Split or combine without re-planning

- Select an unlocked standard route with at least two buildings. Click **Split route…** and review both trips. The recommended split keeps the longer trip as short as possible. Use **Split after** to choose another stop. The first trip keeps its number and team. The second gets its own number and needs a team. Both become short routes.
- To make one standard route, select the short route whose number and team you want to keep. Click **Combine routes…**, choose the short route to append and check the return time. The app removes the second route when you confirm. A printed route cannot be removed this way.
- Each change keeps buildings together and leaves the other routes alone. Locked routes and pinned stops cannot be moved. If the retained route has printed, enter a reason and check the reprint list.

### When routes run long

Every eligible home delivery gets a route, even if the team needs more time. Before drafting, the app estimates the workload from visits, parking, driving, waiting and the return trip. If overtime looks likely, it estimates how many extra standard routes may help. Your chosen counts stay in place. After planning, check the actual estimates and confirm each team can cover the overtime. A team’s own return deadline or overlapping trips still require a change of team, timing or stops.

### What re-planning keeps

**Re-plan unlocked routes** rebuilds every ordinary, unlocked route from scratch, but it keeps:

- **locked routes** exactly as they are;
- **special routes** and their families;
- **pinned families** on the route they're pinned to;
- **buildings together**: every family at one address stays on one route, one after another, with labels like 3a, 3b and 3c. Navigation uses one stop for the building.
- **route numbers** start at 02. For example, 22 routes run from 02–23. Stop numbers start at 1 on each route. Re-planning closes gaps unless a route has printed, a family is pinned, or a route is locked or special. In those cases, routes keep their numbers when they keep most of their families. A printed, pinned, locked or special Route 01 from an older season keeps its number.
- each route's **team**, on the same terms.

Out-of-area families are never put on ordinary routes; they wait for a special route or pickup.

## Look at one route

Choose a route from the list on the left. In a smaller window, click the route name above the stops to choose from all routes. The heading shows the total time, driving, parking, time at doors and estimated return. Check **Team** and **Start** for this route.

Open the **stops and families** summary above the list for the child count, miles and any Spanish-speaking or Rudolph Route families. A building with several families counts as one stop.

The map opens on the round trip from the North Pole. Follow the arrows on the blue line. Each white dot is a stop. **Fit stops** brings the delivery neighbourhood into view. **Round trip** includes the return drive. The app uses local OpenStreetMap streets. Older routes with straight-line estimates need a new plan to show driving directions.

Click a dot or a family in the list to locate the stop. A red pin marks the selection. Zoom in to see stop numbers. A dashed line connects a displaced marker to its location. Choose **View family** for the full address and family card.

**Expand map** fills the window with the map and stop list. Use **Done** or Escape to return with the same stop and zoom.

## Adjust by hand

Local knowledge beats the map. Select a family to show its controls. Moving a stop moves the whole building.

| To… | Do this |
|---|---|
| Visit a stop earlier or later | Click the **↑** or **↓** arrow next to it. |
| Move a stop to another route | Choose the route from the menu at the right of the stop. |
| Remove an ineligible stop | Choose **Remove from route**. For an eligible family, move the whole building to another route instead. |
| Put an unrouted family on a route | In the "home deliveries without a route" table below the routes, choose a route under "Add to route". |
| Check for a faster round trip | Click **Optimize stop order**. Only this route can change. The app reports the estimated time saved or keeps the current order when the saving is too small to rely on. |
| Keep a family on this route through re-plans | Click the **pin** icon next to the stop. Click again to unpin. |
| Keep a whole route exactly as it is | Click **Lock**. **Unlock** to allow changes again. |
| Remove a route with no stops | Click **Delete**. Only empty routes show this button. |

{: .note }
A locked route can't be changed at all: no moves in or out, no reordering. Unlock it first. A pinned family can't be moved either until you unpin them.

## Special routes

A special route keeps its families through every re-plan. Use one for:

- a named apartment complex or site that one team covers;
- an out-of-area run for families outside the service area;
- a manually assembled route that should stay together when you re-plan.

To make one:

1. Click **Special route**, at the right of the title row.
2. Type a "Route name", for example "Maple Court Apts".
3. Click **Create route**. The new, empty route opens.
4. Add families from the unrouted table ("Add to route"), or move them from other routes with each stop's route menu.

Out-of-area families can only go on special routes, unless they're marked **Include anyway** in Address review.

## Route timing

Open **Route timing** beside the route counts. **Aim for** is the preferred length. **Overtime after** includes the 15-minute check-in buffer. Compare **Return goal** with **Est. return** for the selected route.

After editing, click **Save** to update the estimates. Individual start times stay in place. Re-plan to change how the planner groups stops.

**App defaults**

Use the [2026 schedule](#before-you-start) for this season. Older seasons and screenshots may show different times.

| Setting | Default | What it does |
|---|---|---|
| Teams leave at | 4:30 PM | When routes leave the North Pole. |
| Delivery window ends | 8:30 PM | The end of the visiting window. |
| Target route (minutes) | 195 | Routes should come in under this; over it is a warning. |
| Overtime after (minutes) | 225 | The app warns when a route runs longer or uses the 15-minute return buffer. |

**Time at each stop**

| Setting | Default | What it does |
|---|---|---|
| Minutes at the door | 12 | Minutes per family. |
| Parking per stop (min) | 4 | Added once per building visit. |

A folded **Advanced timing** panel holds the rest. Each has help text beside it.

| Setting | Default | What it does |
|---|---|---|
| Per extra child | 0 | Added for each child after the first. |
| Apartment | 0 | Added when the family has a unit number. |
| Gate code | 0 | Added when the family has gate or access notes. |
| Extra toys | 0 | Added for families flagged extra toys. |
| Same-building discount | 0 | Taken off for a second family in the same building. |
| Estimated speed (mph) | 18 | Legacy estimate for a route saved before road-aware planning. |
| Road distance multiplier | 1.35 | Legacy distance estimate for a route saved before road-aware planning. |

Set the North Pole address and phone under **Settings** ▸ **North Pole**.

Change these only to match what teams really saw, for example after a dry run. Every change goes into the [Change log]({{ '/reference/change-log/' | relative_url }}).

## Teams that must be back early

A team can have a "Back by" time, in [Santa teams]({{ '/routing/teams/' | relative_url }}). If a route gets back later than its team's time, that's a blocking check on the route: "<Team> must be back by 4:45 PM, but this route gets back at …". Give the route to another team, or shorten the route.

## Assignment sheet (optional)

Turn on **Assignment sheet for the volunteer lead** in Settings ▸ Advanced. After planning, choose **Assignment sheet (.csv)** in Route planner. For mixed drafts, the file includes a Route length column. The other columns include Route, Area, Stops, Families, Children, Spanish-speaking families, Rudolph families, Leaves, Back, Team and Team lead. It has no street names.

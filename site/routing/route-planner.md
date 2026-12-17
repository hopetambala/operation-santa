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

For **December 24, 2026**, teams leave at **4 PM**, begin deliveries at **4:30 PM** and return at **7:30 PM**. Check [Route timing](#route-timing) before planning. Set the departure to 4 PM and the window end to 7:30 PM. The app reserves a 15-minute buffer, so the hard limit is at most 195 minutes. Set the target below that limit. Check early stops separately because the app estimates travel from departure and does not wait for the first delivery time.

- Click **Look up N addresses**, and clear the **Addresses** tab in [Address review]({{ '/sign-ups/address-review/' | relative_url }}). Families without a confirmed address can't be routed.
- Check the North Pole address in [Settings]({{ '/reference/settings/' | relative_url }}), and the times in [Route timing](#route-timing).
- Enter a team count for the first draft. Add names and phone numbers in **Teams** before assigning routes.

## How the app times a route

A new season starts with **12 minutes per family** and **4 minutes for parking per building visit**, plus estimated driving time. Families in the same building share a parking allowance. Check an existing season’s values in [Route timing](#route-timing).

Every route leaves the North Pole at the time teams leave (4:30 PM by default) and comes back there. Two limits matter:

- **Target** (3h 15m by default): routes should come in under this. Over it is a warning.
- **Hard limit** (3h 45m by default, and never later than 15 minutes before the window ends): a route over this can't print.

Newly planned routes use estimated driving times on the bundled regional road network. They include the return trip. Traffic and event-night closures can change those times.

## Plan the routes

1. Open **2 Routes**. Before the first draft, it shows "Plan routes in three steps":
   - **Addresses**: how many home deliveries are on the map, with a link to confirm the rest in Import.
   - **Teams going out**: type the number of teams. A rough count is fine; the Teams list can wait.
   - **When teams leave and get back**: "Teams leave at" and "Delivery window ends".
2. Click **Draft N routes**. The Route planner opens with the draft.
3. At the top of the Route planner, "How many routes" chooses how to plan from then on:
   - **One per team**: the app plans one route for each team. Change the number in "Teams going out".
   - **As few as fit**: the app works out the smallest number of teams that gets every family home within the hard limit.
4. If the Teams list has a different number of teams, the top of the route list says so and offers a **Plan for N** button. With **As few as fit**, it says how many teams the draft needs.
5. To update a draft, click **Re-plan unlocked routes**. After the [freeze]({{ '/routing/late-changes/' | relative_url }}#freeze-the-plan), use **Insert new families**.
6. Read the message: for example "44 routes planned. Longest 2h 31m, shortest 2h 20m. 322 families routed." If some home deliveries are still waiting on an address, the message says how many.

Each route in the list shows its time; compare it with **Target · limit** at the top. If families are still waiting for a route, the top of the list tells you why. Use **Confirm addresses** to fix pins, or **Show them** to see the home deliveries you can assign by hand. Resolve these before printing all routes.

Once routes exist, the main button at the right of the title row is the next job: **Confirm N addresses** while families wait on an address, then **Re-plan** while families don't fit, then **Give Route N a team** (or **Assign teams to N routes**) while routes have no team and a team is still free, then **Go to Mail merge**. **Go to Mail merge** is always there once routes exist: Mail merge doesn't wait for teams.

![The Route planner on the demo season: the route list, and Route 01 selected on the map]({{ '/assets/images/route-planner.png' | relative_url }})

### When families don't fit

If there aren't enough teams, a yellow note stays under the controls: "12 families don't fit on 45 teams within the 3h 45m limit." You can:

- choose **As few as fit** and plan again to see how many teams you need, then recruit to that number;
- add teams and re-plan; or
- if more teams are unavailable, review the stop assignments with the coordinator before finalizing the plan.

### What re-planning keeps

**Re-plan unlocked routes** rebuilds every ordinary, unlocked route from scratch, but it keeps:

- **locked routes** exactly as they are;
- **special routes** and their families;
- **pinned families** on the route they're pinned to;
- **buildings together**: every family at one address stays on one route, one after another, with labels like 3a, 3b and 3c. Navigation uses one stop for the building.
- **route numbers**: until any route is printed, each plan numbers the routes 1, 2, 3… with no gaps (a 22-route plan made from a 45-route draft runs 1–22), and each team stays with its route. Once a route is printed, a route keeps its number when it keeps most of its families, because the packets say it;
- each route's **team**, on the same terms.

Out-of-area families are never put on ordinary routes; they wait for a special route or pickup.

## Look at one route

Click a route on the left. The card shows its duration, return time, team, and bag count. Check the Spanish-speaking and Rudolph Route family counts when assigning a team. A building with several families counts as one stop.

The right side shows, from the top:

- the route name, minutes for travel and parking, minutes at doors, and estimated return time. Any checks that block printing appear here too.
- the **Team** dropdown and **Start** time for this route;
- the route on a map, with one numbered marker per stop;
- the stops in order, each with its family, address, gate code and estimated arrival time.

The map opens on the selected route’s stops. Use **Fit round trip** to see the drive out from the North Pole and back. **Fit stops** brings the neighbourhood back into view. You can also pinch, double-click to zoom, use the zoom buttons or drag to pan. Choose another route from the list.

Click a numbered marker to jump to that stop. When nearby numbers would overlap, a dashed line connects a number to its pin. Hover over a stop's pin to see what it does: a pinned family stays on this route when you re-plan. Families in the same building move together.

Click a family's name to open their card.

## Adjust by hand

Local knowledge beats the map. All of these work on a whole building at a time.

| To… | Do this |
|---|---|
| Visit a stop earlier or later | Click the **↑** or **↓** arrow next to it. |
| Move a stop to another route | Choose the route from the menu at the right of the stop. |
| Take a stop off its route | Choose **Remove from route** from that menu. |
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
- a second, short route for a team that finishes early.

To make one:

1. Click **Special route**, at the right of the title row.
2. Type a "Route name", for example "Maple Court Apts".
3. Click **Create route**. The new, empty route opens.
4. Add families from the unrouted table ("Add to route"), or move them from other routes with each stop's route menu.

Out-of-area families can only go on special routes, unless they're marked **Include anyway** in Address review.

## Route timing

**Route timing** is a folded panel below the routes; **Change timing**, under TARGET · LIMIT, opens it. Its summary line says what's set, for example "Teams leave at 4:30 PM and must be back by 8:15 PM. Each stop counts 12 min at the door plus 4 min parking." Open it to change the times, then click **Save route timing**; every route's times update at once. A stop is never counted as less than 5 or more than 25 minutes.

**App defaults**

Use the [2026 schedule](#before-you-start) for this season. Older seasons and screenshots may show different times.

| Setting | Default | What it does |
|---|---|---|
| Teams leave at | 4:30 PM | When routes leave the North Pole. |
| Delivery window ends | 8:30 PM | The end of the visiting window. |
| Target route (minutes) | 195 | Routes should come in under this; over it is a warning. |
| Hard limit (minutes) | 225 | Routes over this can't print. It must leave 15 minutes before the window ends. |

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

Turn on **Assignment sheet for the volunteer lead** in Settings ▸ Advanced. After planning, choose **Assignment sheet (.csv)** in Route planner. The file includes Route, Area, Stops, Families, Children, Bags, Spanish-speaking families, Rudolph families, Leaves, Back, Team and Team lead. It has no street names.

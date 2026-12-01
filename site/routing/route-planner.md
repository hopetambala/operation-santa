---
title: Route planner
parent: "2. Routes"
nav_order: 2
description: "Plan balanced routes that fit the evening, then adjust them with local knowledge."
---

# Route planner
{: .no_toc }

**Who:** route planner.
**When:** first draft from about December 1, again whenever sign-ups change, and a final re-plan before the freeze.

1. TOC
{:toc}

{: .why }
In 2025 three people planned routes in three separate MyRouteOnline accounts, so no one could balance the whole city: routes ranged from 2 to 23 families. Every stop was planned at a flat 10 minutes, which ignored apartments (almost half of all stops) and big families. One route was planned past the 8:30 PM end of the window, and twelve more ran over three and a half hours. The app plans every route together, times each stop by what it really takes, and refuses to print a route that can't finish in time.

## Before you start

- Geocode, and clear the **Addresses** tab in [Address review]({{ '/sign-ups/address-review/' | relative_url }}). Families without a confirmed address can't be routed.
- Check the North Pole address, departure time and route limits in [Settings]({{ '/reference/settings/' | relative_url }}).

## How the app times a route

A new season starts with **12 minutes per family** and **4 minutes for parking per building visit**, plus estimated driving time. Families in the same building share a parking allowance. Check an existing season’s values in [Route settings](#route-settings).

Every route leaves the North Pole at the departure time (4:30 PM by default) and comes back there. Two limits matter:

- **Target** (3h 15m by default): routes should come in under this. Over it is a warning.
- **Hard maximum** (3h 45m by default, and never later than 15 minutes before the window ends): a route over this can't print.

"Drive times are estimates" is a reminder that times come from straight-line distance, not live traffic.

## Plan the routes

1. Open **2 Routes**.
2. Choose how many teams to plan for, under "Fleet":
   - **Fixed count**: type the number of teams you have in "Teams".
   - **Fewest that fit**: the app works out the smallest number of teams that gets every family home within the hard maximum.
3. Click **Plan routes**, at the right of the title row (once routes exist it says **Re-plan unlocked routes**). It shows "Planning…" for a few seconds. (Once the plan is frozen, this button is replaced by **Insert new families**; see [Late changes]({{ '/routing/late-changes/' | relative_url }}).)
4. Read the message: for example "38 routes planned. Longest 3h 12m, spread 41 min."

The read-outs above the routes show:

- "TARGET · LIMIT": your two time limits.
- "LONGEST · SPREAD": the longest route, and the gap between the longest and shortest. Aim for a spread of 45 minutes or less.
- "LATEST BACK": when the last team is expected back at the North Pole.
- "UNROUTED": home-delivery families that could go on a route but aren't on one, with out-of-area families counted separately. While this isn't 0, the Print center won't print every route at once.
- "WAITING ON ADDRESS": shown instead when every family off a route is still waiting on an address. Those are step 1's work: confirm them in **Import** → **Address review**.

Each route card reads "N stops · M families": an apartment building with three families is one stop.

![The Route planner on the demo season: the route list, and Route 01 selected on the map]({{ '/assets/images/route-planner.png' | relative_url }})

### When families don't fit

If there aren't enough teams, a yellow note stays under the controls: "12 families don't fit on 45 teams within the 3h 45m limit." You can:

- switch "Fleet" to **Fewest that fit** and re-plan, to see how many teams it really takes, then recruit to that number;
- add teams and re-plan; or
- if more teams are unavailable, extend the delivery window only as needed, up to 8:45 PM. Update both **Delivery window ends** and **Hard maximum (minutes)** in Settings.

{: .note }
Because the app counts real stop times, it may need more teams than 2025's 45 for the same number of families. That's the honest number: in 2025 the shortfall showed up as routes running late.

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

Click a route in the list on the left. Each card shows the route's number and name, duration (with a bar that turns amber over the target and red over the limit), families, children, miles, team and finish time.

The right side shows the route on a map, with one numbered marker per stop, then:

- the title, like "Route 3 · 16 stops · 3h 5m · back 7:35 PM", and how many blocking checks it has;
- **Team** and **Start** (to start one route earlier or later than everyone else);
- the stops in order, each with its family, address, gate code and estimated arrival time.

Click a family's name to open their card.

## Adjust by hand

Local knowledge beats the map. All of these work on a whole building at a time.

| To… | Do this |
|---|---|
| Visit a stop earlier or later | Click the **↑** or **↓** arrow next to it. |
| Move a stop to another route | Choose the route from the menu at the right of the stop. |
| Take a stop off its route | Choose **Remove from route** from that menu. |
| Put an unrouted family on a route | In the "home deliveries without a route" table below the routes, choose a route under "ADD TO ROUTE". |
| Re-order one route for the shortest drive | Click **Re-sequence**. Only that route changes. |
| Keep a family on this route through re-plans | Click the **pin** icon next to the stop. Click again to unpin. |
| Keep a whole route exactly as it is | Click **Lock**. **Unlock** to allow changes again. |
| Remove a route with no stops | Click **Delete**. Only empty routes show this button. |

A story: Team 4's lead has delivered to the same senior apartment complex for years and knows which door to use. After the first plan, the planner moves the complex's families onto Route 4, re-orders the stops so the complex comes first, and clicks **Lock**. Later re-plans move other routes around Route 4 but never touch it.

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
4. Add families from the unrouted table ("ADD TO ROUTE"), or move them from other routes with each stop's route menu.

Out-of-area families can only go on special routes, unless they're marked **Include anyway** in Address review.

## Route settings

At the bottom of the Route planner, **Route settings** holds the 9 numbers that time every stop and drive, in minutes unless it says otherwise. A stop is never counted as less than 5 or more than 25 minutes. Change a number, then click **Save route settings**; every route's times update at once.

| Setting | Default | What it does |
|---|---|---|
| Base stop time | 12 | Minutes per family. |
| Per extra child | 0 | Added for each child after the first. |
| Apartment | 0 | Added when the family has a unit number. |
| Gate code | 0 | Added when the family has gate or access notes. |
| Extra toys | 0 | Added for families flagged extra toys. |
| Same-building discount | 0 | Taken off for a second family in the same building. |
| Estimated speed (mph) | 18 | Average driving speed between stops. |
| Road distance multiplier | 1.35 | Roads are longer than a straight line; this stretches the straight-line distance. |
| Parking per stop (min) | 4 | Added once per building visit. |

{: .why }
2025 planned a flat 10 minutes for every stop, whether it was a house with one child or an apartment with six behind a gate. That's how twelve routes ran past three and a half hours.

Change these only to match what teams really saw, for example after a dry run. Every change goes into the [Change log]({{ '/reference/change-log/' | relative_url }}).

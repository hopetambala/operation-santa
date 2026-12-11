---
title: How routes are planned
parent: "2. Routes"
nav_order: 4
description: "What the route planner does when you press Plan routes, and why it works that way."
---

# How routes are planned
{: .no_toc }

**Who:** anyone who wants to know why a family landed on a route.

1. TOC
{:toc}

## In short

The planner builds each route as **one neighbourhood**, then puts that neighbourhood's stops in a sensible driving order. Only after that does it even out how long the routes take, and it won't send a team across town to save another team a few minutes.

Everything runs on your computer. No addresses or map pins are sent anywhere to plan routes.

## The steps

1. **Buildings, not families.** Families at the same address (an apartment building, say) become one stop, so a team never visits a building twice and a building is never split across routes.
2. **Pick neighbourhood centres.** The planner starts with the stop farthest from the North Pole, then keeps adding the stop farthest from every centre so far, until there is one centre per team. This spreads the centres across the whole map.
3. **Give each stop to its nearest neighbourhood.** Stops with the clearest choice go first. Each neighbourhood can only take about an equal share of the evening's work. A far-off neighbourhood takes fewer stops, because its team spends longer driving out and back. When a neighbourhood is full, a stop goes to the next closest one.
4. **Move the centres and repeat.** Each centre moves to the middle of its stops, and step 3 runs again. After 12 rounds the neighbourhoods have settled.
5. **Put each route in order.** From the North Pole, the planner drives to the nearest stop, then the next nearest. Then it undoes any place where the route crosses itself and tries moving short runs of stops to better spots, until nothing saves more driving.
6. **Tidy the borders.** The planner tries moving or swapping stops with neighbouring routes. A move is kept only if it helps. In order of importance, it must:
   1. keep every route inside the hard limit (for example 3h 45m);
   2. bring routes that run past the target (for example 3h 15m) back under it;
   3. even out route lengths a little;
   4. cut driving.
7. **Leave out what can't fit.** If a route is still over the hard limit, the stop that costs it the most is taken off and tried on every other route. A stop that fits nowhere is listed as unrouted, with a note to add teams.

Locked routes, special routes and pinned families stay where you put them.

## Why it works this way

Until version 0.4.6 the planner worked differently. It cut the map into pie slices around the North Pole, one per team, and then worked hard to make every route the same length. To shave a minute or two off one route, it would add several minutes of driving to another. Routes ended up running through each other, and coordinators comparing them with MyRouteOnline said they "seem random".

We changed it because a team lead works one area at a time, and because a route that stays in its own neighbourhood is easier to check, explain and fix by hand. On synthetic seasons scattered across Pasadena, the new planner did this:

| Families and teams | Total miles, old → new | Stops sitting inside another route's area, old → new | Families that didn't fit, old → new |
|---|---|---|---|
| 265 families, 22 teams | 173 → 170 | 9% → 9% | 2 → 0 |
| 265 families, 26 teams | 224 → 187 | 70% → 14% | 0 → 0 |
| 740 families, 59 teams | 443 → 394 | 30% → 12% | 30 → 19 |
| 740 families, 66 teams | 488 → 452 | 38% → 18% | 0 → 0 |

The cost: the longest and shortest route now differ by about 15 to 34 minutes instead of about 8 to 20. That is still within the 45 minutes the planner aims for. When there are spare teams the difference matters most; when routes are full, both planners pack them about as tightly.

## What it doesn't know

- **Roads.** Drive times are estimates from the straight-line distance between stops, multiplied by the **Road distance multiplier** (in Route timing ▸ Advanced) and driven at an average speed. The planner doesn't know about freeways, one-way streets or a bridge being out. The lines on the map join stops in order; they aren't driving directions. Each packet's QR codes open Google Maps for the real directions.
- **Local knowledge.** A coordinator who knows that two streets are close as the crow flies but far apart by car should move those stops by hand. See [Adjust by hand]({{ '/routing/route-planner/#adjust-by-hand' | relative_url }}).

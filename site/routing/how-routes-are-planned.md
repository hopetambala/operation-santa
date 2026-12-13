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

The app carries a Pasadena-area road map on your computer. It estimates travel separately in each direction, including the drive back to the North Pole. Distances, times and route lines use the same selected road legs. Planning sends no addresses or pins to a routing service. Viewing the street background can request map tiles. [Privacy and what leaves the computer]({{ '/reference/privacy/' | relative_url }})

## The steps

1. **Buildings, not families.** Families at the same address (an apartment building, say) become one stop, so a team never visits a building twice and a building is never split across routes.
2. **Pick neighbourhood centres.** The planner starts with the stop farthest from the North Pole, then keeps adding the stop farthest from every centre so far, until there is one centre per team. The planner measures how long it takes to drive there and back, so a bridge or one-way street can affect which stops belong together.
3. **Give each stop to its nearest neighbourhood.** Stops with the clearest choice go first. Each neighbourhood can only take about an equal share of the evening's work. A far-off neighbourhood takes fewer stops, because its team spends longer driving out and back. When a neighbourhood is full, a stop goes to the next closest one.
4. **Move the centres and repeat.** Each centre moves to the stop with the shortest combined round-trip driving time to the other stops in its group. Step 3 runs again until centres stay put or 12 rounds finish.
5. **Put each route in order.** From the North Pole, the planner drives to the nearest stop, then the next nearest. It tries reversing a run of stops or moving up to three together. It checks the driving time in the new direction, including the return trip.
6. **Tidy the borders.** The planner tries moving or swapping stops with neighbouring routes. A move is kept only if it helps. In order of importance, it must:
   1. keep every route inside the hard limit (for example 3h 45m);
   2. bring routes that run past the target (for example 3h 15m) back under it;
   3. even out route lengths a little;
   4. cut driving.
7. **Leave out what can't fit.** If a route is still over the hard limit, the stop that costs it the most is taken off and tried on every other route. A stop that fits nowhere is listed as unrouted, with a note to add teams.

Locked routes, special routes and pinned families stay where you put them.

## Why it works this way

Until version 0.4.6 the planner worked differently. It cut the map into pie slices around the North Pole, one per team, and then worked hard to make every route the same length. To shave a minute or two off one route, it would add several minutes of driving to another. Routes ended up running through each other, and coordinators comparing them with MyRouteOnline said they "seem random".

We changed it because a team lead works one area at a time, and because a route that stays in its own neighbourhood is easier to check, explain and fix by hand. These historical synthetic tests compared the neighbourhood planners with the straight-line travel estimates used in version 0.4.6.

| Families and teams | Total miles, old → new | Stops sitting inside another route's area, old → new | Families that didn't fit, old → new |
|---|---|---|---|
| 265 families, 22 teams | 173 → 170 | 9% → 9% | 2 → 0 |
| 265 families, 26 teams | 224 → 187 | 70% → 14% | 0 → 0 |
| 740 families, 59 teams | 443 → 394 | 30% → 12% | 30 → 19 |
| 740 families, 66 teams | 488 → 452 | 38% → 18% | 0 → 0 |

In those tests the longest and shortest routes differed by about 15 to 34 minutes instead of about 8 to 20. That is still within the 45 minutes the planner aims for. When there are spare teams the difference matters most; when routes are full, both planners pack them about as tightly.

## What it doesn't know

- **Street conditions.** Estimated driving times use the bundled road data and its speed profile. Traffic, roadworks and closures can change travel on Christmas Eve. Open a packet’s navigation QR code for current directions.
- **Coverage.** If a pin is more than 300 metres from a connected mapped street or has no driving route, review the address and pin before planning. Existing plans keep their earlier estimates until you plan again.
- **Local knowledge.** Move a stop by hand when a coordinator has better information about access or the evening’s schedule. [Adjust by hand]({{ '/routing/route-planner/#adjust-by-hand' | relative_url }})

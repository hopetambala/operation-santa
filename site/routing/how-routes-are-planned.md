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

The app carries a Pasadena-area road map on your computer. It estimates travel separately in each direction, including the drive back to the North Pole. Distances, times and route lines use the same selected road legs. Planning sends no addresses or pins to a routing service. The route planner draws its own street map offline. Address review can request map tiles. [Privacy and what leaves the computer]({{ '/reference/privacy/' | relative_url }})

## The steps

1. **Group families by building.** All units at a shared address stay together. The planner budgets a visit for each family, half a minute between doors and one parking allowance per building. When a building alone takes at least 90% of a standard trip’s target time, the planner reserves a standard trip for it if the fleet and pins allow.
2. **Pick neighbourhood centres.** The planner starts with the stop farthest from the North Pole, then keeps adding the stop farthest from every centre so far, until there is one centre per route. The planner measures how long it takes to drive there and back, so a bridge or one-way street can affect which stops belong together.
3. **Assign neighbourhoods.** The planner places buildings that take a large share of a trip first, then the stops with the clearest neighbourhood choice. When a neighbourhood fills up, the planner tries the next closest one. It prefers standard routes for buildings that take longer than the short-route goal on their own.
4. **Move the centres and repeat.** Each centre moves to the stop with the shortest combined round-trip driving time to the other stops in its group. Step 3 runs again until centres stay put or 12 rounds finish.
5. **Put each route in order.** From the North Pole, the planner drives to the nearest stop, then the next nearest. It tries reversing a run of stops or moving up to three together. It checks the driving time in the new direction, including the return trip. For 2026, the first visit starts at 4:30 PM or later. The planner counts any wait after driving and parking.
6. **Balance the work.** The planner moves or swaps entire buildings between neighbouring routes. It aims to
   1. keep every eligible family on exactly one route,
   2. reduce overtime and share it across teams,
   3. balance estimated round-trip times, aiming for half the standard time on short routes,
   4. cut driving.
7. **Check the round trip.** Neighbouring routes can trade up to three buildings at a time. For up to 15 buildings, the planner finds the fastest estimated order. For larger routes it tries improving both the current order and a fresh order. If the work still needs extra time, every family keeps its visit. Check the overtime warnings before dispatch.
8. **Check coverage.** The planner checks the final routes against the eligible roster. A duplicate, split building or missing family stops the new draft from replacing your existing plan.

Locked routes, special routes and pinned families stay where you put them.

For an existing route with the same stops, the planner keeps the order unless the change saves at least 15 seconds and 5% of the driving on the legs that change. If the existing order runs past the target or a deadline, even a small saving counts. This check keeps a route from flipping direction over a few seconds.

A pin on a rooftop can sit closer to a back alley than to the front door. The planner prefers a nearby road with the street name on the address. When two roads are plausible, the planner checks that a change to an on-target route saves time from either approach. If you set a pin by hand, the nearest mapped road takes priority.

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

- **Street conditions.** The planner counts partial blocks and allows time for junctions and slowing down. If two stops share a road access point, check both pins in the route notes. Traffic, roadworks and closures can change travel on Christmas Eve. Open a packet’s navigation QR code for current directions.
- **Coverage.** If a pin is more than 300 metres from a connected mapped street or has no driving route, review the address and pin before planning. Existing plans keep their earlier estimates until you plan again.
- **Local knowledge.** Move a stop by hand when a coordinator has better information about access or the evening’s schedule. [Adjust by hand]({{ '/routing/route-planner/#adjust-by-hand' | relative_url }})

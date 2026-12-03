---
title: Late changes and the freeze
parent: "2. Routes"
nav_order: 3
description: "Fit late sign-ups into the plan without starting over, freeze it before printing, and record why anything changes."
---

# Late changes and the freeze
{: .no_toc }

**Who:** coordinator decides; route planner makes the change.
**When:** from the first draft routes to the morning of December 24.

1. TOC
{:toc}

{: .why }
In 2025, after the route sheets were printed, 12 stops were dropped, 2 added and 1 moved. Those changes lived only in a spreadsheet: the printed packets and the phone-app links were already out of date, teams had to be told separately, and nobody recorded why. In the app, late families slot into the existing plan without reshuffling everyone, a frozen plan can't be rebalanced by accident, every change after the freeze or printing carries a reason, and the Print center shows which packets changed.

## Add late families without starting over

A story: on December 21, after the plan is frozen, the Park family calls the hotline. They missed the form, and the committee agrees to visit them.

1. Add them: **Families** ▸ **Add family** for a phone call, or import or sync again for late form sign-ups.
2. After the automatic lookup, open **Import** → **Address review** and fix the pin if needed. For a family added by hand, click **Look up N addresses** there.
3. Open **2 Routes** and click **Insert new families**. (It's there once the plan is frozen. Before the freeze, use **Re-plan unlocked routes** instead.)
4. If a route has been printed, choose a reason, such as **Added late**, and click **Record & continue**.
5. Read the message, for example "1 family inserted."

**Insert new families** puts each waiting family into the unlocked ordinary route where it adds the least time, as long as that route stays within the hard maximum. Every other route stays as it is. A family whose building is already on a route joins that route.

If a family doesn't fit anywhere, the message says so and suggests what to do: "No route has room; the closest, Route 12, already runs 3h 40m. Add a team and rebalance." You can also put them on a route by hand from the unrouted table, or on a special route.

## Take a family off

When a family cancels, or switches to the pickup event:

1. Open the family in **Families**.
2. Set "Status" to **Cancelled**, or "Delivery" to **Pickup**.
3. Click **Save family**. If their route has been printed, choose a reason, such as **Cancelled by family** or **Moved to pickup**.

They come off their route at once. The route's packet shows "Needs reprint" in the Print center, and the team lead goes on the [call list]({{ '/printing/reprints/' | relative_url }}).

## Freeze the plan

Freeze the plan when the routes are final, just before printing (about December 19).

1. Open **2 Routes**.
2. Click **Freeze plan**, at the right of the title row. The badge above the route list changes from a gray "Draft" to a green "Frozen" with a lock.

While the plan is frozen:

- **Re-plan unlocked routes** is replaced by **Insert new families**, so nobody can reshuffle every route by mistake.
- You can still insert late families, move single stops, and edit families.

To unfreeze, click **Unfreeze plan**. Once any route has been printed, the app asks for a reason.

Freezing doesn't by itself ask for reasons. A change asks for a reason once it touches a route whose packet has been printed: changes to families, routes, teams, letters and settings. (Pinning a stop, importing a team CSV and the Print center's label options don't.)

## Reasons

Once a route has been printed, the "Leave a note for the next person" box asks why before each change:

| Reason | Use it when |
|---|---|
| Cancelled by family | the family called to cancel |
| No response | the family couldn't be reached to confirm |
| Duplicate | it's a second sign-up for the same family |
| Moved to pickup | they'll come to the pickup event instead |
| Address fix | the address or pin was wrong |
| Added late | a family signed up or was approved late |
| Rebalanced | routes changed to even out times or teams |
| Other | anything else; describe it in a few words |

Reasons appear in the [Change log]({{ '/reference/change-log/' | relative_url }}), in the family's History tab, and, through the reprint list, in what you tell the team lead.

## Then reprint

Any change to a printed route marks it "Needs reprint". See [Reprints and the call list]({{ '/printing/reprints/' | relative_url }}).

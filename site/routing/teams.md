---
title: Santa teams
parent: "2. Routes"
nav_order: 1
description: "Add Santa teams one by one or from a spreadsheet, and give each route a team."
---

# Santa teams
{: .no_toc }

**Who:** coordinator.
**When:** as volunteers sign up. A route can print without a team: its cover then has blank lines to write the team on.

1. TOC
{:toc}

Enter a phone number the coordinator can reach on Christmas Eve. It goes on the packet cover and the call list for route changes.

## Add a team

1. Open **2 Routes**, choose **Teams** and click **Add team**, at the right of the title row.
2. Fill in the "Santa team" box:
   - "Team name" (required), for example "Team 7"
   - "Team lead"
   - "Lead phone"
   - "Notes"
   - "Must be back by (only if earlier than everyone)", for a team that has to be home early, for example 6:30 PM. Leave it empty for no limit.
   - tick "Spanish-speaking team member" if someone on the team speaks Spanish
3. Click **Save team**.

Teams are one table: team, lead, phone, Spanish speaker and route. A **Back by** column appears only when a team must be back earlier than everyone else. To change a team, click the **⋯** button at the end of its row. **Remove team** is at the bottom of that box; it also takes the team off its route. With many teams the table scrolls on its own, under its headings.

![The Teams table on the demo season with eight teams]({{ '/assets/images/teams.png' | relative_url }})

If a route gets back later than its team's back-by time, that's a blocking check on the route: "<Team> must be back by 4:45 PM, but this route gets back at …". Choose another team for the route, or shorten it.

You can plan before adding teams. Enter each team's lead and phone when you're ready to assign routes. Hover over **Import teams (.csv)** to see the columns it reads.

## Import teams from a spreadsheet

If the volunteer sign-up sheet is a spreadsheet, save it as CSV or Excel with these column headings. Column order doesn’t matter. Use the headings below so the app can match each field.

| Team | Lead | Phone | Spanish | Notes |
|---|---|---|---|---|
| Team 1 | Jamie | (626) 555-0100 | yes | Has a van |
| Team 2 | Casey | (626) 555-0101 | no | |

- "Spanish" counts as yes for `yes`, `y`, `sí`, `si`, `true` or `1`.
- A row whose team name matches an existing team updates that team. New names add new teams.
- If the sheet leaves out teams the season already has (a 22-team sheet after a 45-team one, say), the app asks "Remove teams that aren't in this sheet?". **Remove** takes them off their routes, and leaves those routes available for reassignment. **Keep them** leaves everything as it was.
- An optional **Back by** column (also read from "Must be back by" or "Return by") sets a time that team must be back, such as `6:30 PM`, when it's earlier than everyone else. Leave it empty for teams that stay out with everyone.
- Other columns, such as seats in the car, are ignored.

Click **Import teams (.csv)**, beside **Add team**, and choose the file. The message says how many teams were imported.

## Give each route a team

1. Open **2 Routes** and click a route in the list.
2. Under **Team**, choose a team. Each choice shows the lead's name, "ES" if the team has a Spanish speaker, and "(also Route 5)" if the team already has a route.
3. If the route has been printed, the app asks for a reason, and the route will need a reprint, because the team is on the cover.

A team can take a short route by itself. To give a team a standard route and a short route, assign the standard route first. Then select the same team on the short route. The planner suggests a start after the team's last return, rounded up to the next minute. Adjust **Start** to allow time for reloading bags. Check **Est. return** against the team's deadline.

The start time stays in place if an earlier trip changes. Overlapping trips or a late return block printing. Adjust the time or team before printing both packets.

A route without a team still prints. Its note says "No team yet", and the packet cover has blank lines for the team, lead and phone, so you can write them in with a marker. While a team is still free, the main button on Routes (**Give Route N a team**, or **Assign teams to N routes**) takes you to each route without one. In the **Team** dropdown, routes without a team show "No team yet".

Rebalancing keeps each route's team when the route keeps most of its families.

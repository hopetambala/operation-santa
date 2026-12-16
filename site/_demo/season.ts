import { demoSeason, retainRoadRoute, shiftStop, type Season } from "../../apps/desktop/src/model";
import { prepareRoadCosts } from "../../apps/desktop/src/roads/planning";
import { installCosts } from "../../apps/desktop/src/roads/network";
import { solve } from "../../apps/desktop/src/solver";

export function sample() {
  const s = demoSeason(46);
  // One fictional family per stop, with previously reviewed pins and letters.
  s.families = s.families.filter((f, i) => i % 3 === 1 && f.mode === "home");
  for (const f of s.families) {
    f.geo = "ok";
    for (const child of f.children) child.state = "approved";
  }
  Object.assign(s.settings, { start: "16:00", end: "19:30", max: 195, target: 165, travelMode: "roads" });
  installCosts(prepareRoadCosts(s));
  return plan(s, 3);
}

export function plan(season: Season, fleet: number) {
  const next = { ...season, settings: { ...season.settings, fleet } };
  const result = solve(next);
  if (!result.feasible || result.unserved.length) throw Error("Try more teams for this sample.");
  return { ...next, routes: result.routes };
}

export function reorder(season: Season, route: number, id: string, direction: -1 | 1) {
  const next = structuredClone(season);
  shiftStop(next, id, direction, "Sample stop order");
  retainRoadRoute(next.routes[route], next);
  return next;
}

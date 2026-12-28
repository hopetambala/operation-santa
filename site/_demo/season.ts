import {
  demoSeason,
  retainRoadRoute,
  reviewQueue,
  shiftStop,
  type Season,
} from "../../apps/desktop/src/model";
import { mergeImport } from "../../apps/desktop/src/importer";
import { prepareRoadCosts } from "../../apps/desktop/src/roads/planning";
import { installCosts } from "../../apps/desktop/src/roads/network";
import { solve } from "../../apps/desktop/src/solver";

// One delivery per building, two pickups, one uncertain address and one flagged letter.
// The preview is the only source for import. No file picker or address lookup.
export function sample() {
  const s = demoSeason(46);
  s.families = s.families.filter((f, i) => i % 3 === 1 || i === 17);
  for (const [i, f] of s.families.entries()) {
    f.raw.Priority = ["1", "2", "3", ""][i % 4];
    if (i === 0 || f.mode === "pickup") f.additional = "The children enjoy making art together.";
    f.geo = "ok";
    for (const [j, child] of f.children.entries()) {
      child.state = "approved";
      child.gender = ["Girl", "Boy", "", "Girl"][(i + j) % 4];
    }
  }
  const first = s.families[0];
  first.geo = "review";
  first.geoConfidence = 0.62;
  first.suggestion = {
    lat: first.lat!,
    lon: first.lon!,
    confidence: 0.62,
    label: first.street.replace("Ave", "Avenue") + ", " + first.city + " " + first.zip,
  };
  const child = first.children[0];
  child.state = "pending";
  child.clean = "Dear Santa, I’d love a set of paints to make cards for my family. Thank you!";
  child.letter = child.clean + " Call me at (626) 555-0100.";
  Object.assign(s.settings, {
    start: "16:00",
    end: "19:30",
    max: 195,
    target: 165,
    fleet: 3,
    travelMode: "roads",
  });
  return s;
}

export function acceptImport(preview: Season) {
  const season: Season = { ...preview, families: [], changes: [], imports: [] };
  mergeImport(
    season,
    { families: preview.families, warnings: [], name: "Sample sign-ups", hash: "sample" },
    "Practice",
  );
  // mergeImport appends to the array it indexed before importing. Give the map
  // a fresh array so the model rebuilds its family lookup with the new rows.
  return { ...season, families: [...season.families] };
}

export function confirmAddress(season: Season) {
  const next = structuredClone(season);
  const f = reviewQueue(next)[0];
  if (f?.suggestion) {
    f.lat = f.suggestion.lat;
    f.lon = f.suggestion.lon;
    f.geo = "manual";
    f.suggestion = null;
  }
  return next;
}

export function approveLetter(season: Season, id: string) {
  const next = structuredClone(season);
  const letter = next.families.flatMap((f) => f.children).find((c) => c.id === id);
  if (!letter) throw Error("Sample letter not found.");
  letter.state = "approved";
  return next;
}

export function plan(season: Season, fleet: number) {
  if (reviewQueue(season).length) throw Error("Confirm the address before planning.");
  const next = { ...season, settings: { ...season.settings, fleet } };
  if (!season.routes.length) installCosts(prepareRoadCosts(next));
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

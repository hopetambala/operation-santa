import {currentRoadRoute, plural, unrouted, routeStats, type Season} from './model';
import type {Point} from './roads/network';

export type Assignment = {
  number: number;
  kind: 'short' | 'standard' | 'special';
  team: string;
  stops: number;
  minutes: number;
  line: Point[];
  center?: Point;
  problem?: string;
};
export type Filter = 'all' | 'open' | 'assigned' | 'short';
export type Position = [number, number];
export const routeNumber = (n: number) => String(n).padStart(2, '0');

export function routeMatches(r: Assignment, filter: Filter, query: string) {
  const matches =
    filter === 'all' ||
    (filter === 'short' ? r.kind === 'short' : filter === 'assigned' ? !!r.team : !r.team);
  return matches && (routeNumber(r.number) + ' ' + r.team).toLowerCase().includes(query.trim().toLowerCase());
}

function median(values: number[]) {
  values.sort((a, b) => a - b);
  return (values[Math.floor(values.length / 2)] + values[Math.floor((values.length - 1) / 2)]) / 2;
}
const same = (a: Point, b: Point) => a.lat === b.lat && a.lon === b.lon;
const valid = (p: Point) =>
  !!p && Number.isFinite(p.lat) && Math.abs(p.lat) <= 85 && Number.isFinite(p.lon) && Math.abs(p.lon) <= 180;

// Each leg ends at a street access point. Do not add the planner's connectors to doors.
// Reject the complete line on any mismatch. A partial route would understate the team's trip.
export function assignmentRoutes(s: Season): Assignment[] {
  const teams = new Map(s.teams.map((t) => [t.id, t.name]));
  return [...s.routes]
    .sort((a, b) => a.number - b.number)
    .map((r): Assignment => {
      const row: Assignment = {
        number: r.number,
        kind: r.kind === 'special' ? 'special' : r.short ? 'short' : 'standard',
        team: teams.get(r.team) || '',
        line: [],
        stops: 0,
        minutes: 0,
      };
      if (!r.ids.length) return {...row, problem: 'No stops'};
      const road = currentRoadRoute(r, s);
      const unavailable = {...row, problem: 'Check the saved path in Route planner'};
      if (!road || !Array.isArray(road.legs) || road.legs.length < 2) return unavailable;
      const legs = road.legs;
      for (const leg of legs) {
        if (
          !Array.isArray(leg?.geometry) ||
          !leg.geometry.length ||
          !leg.geometry.every(valid) ||
          !Number.isFinite(leg.minutes) ||
          !Number.isFinite(leg.miles)
        )
          return unavailable;
      }
      if (!legs.every((leg, i) => same(leg.geometry.at(-1)!, legs[(i + 1) % legs.length].geometry[0])))
        return unavailable;
      const stats = routeStats(r, s);
      if (
        legs.length !== stats.places + 1 ||
        stats.stops.length !== r.ids.length ||
        stats.roadError ||
        !Number.isFinite(stats.total)
      )
        return unavailable;
      const stops = legs.slice(0, -1).map((leg) => leg.geometry.at(-1)!);
      // One vote per building, excluding the return to the North Pole. Round to a neighbourhood grid.
      const center = {
        lat: Math.round(median(stops.map((p) => p.lat)) * 400) / 400,
        lon: Math.round(median(stops.map((p) => p.lon)) * 320) / 320,
      };
      return {
        ...row,
        minutes: stats.total,
        stops: stats.places,
        center,
        line: legs.flatMap((leg) => leg.geometry.map(({lat, lon}) => ({lat, lon}))),
      };
    });
}

// Find the nearest free square, leaving space for the depot. The grid is shared by
// screen and paper, so coincident downtown routes always get separate targets.
export function placeMarkers(
  pins: Position[],
  depot: Position,
  w: number,
  h: number,
  size: number
): Position[] {
  const cols = Math.floor(w / size),
    rows = Math.floor(h / size);
  const free: Position[] = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = (w - (cols - 1) * size) / 2 + i * size,
        y = (h - (rows - 1) * size) / 2 + j * size;
      if (Math.max(Math.abs(depot[0] - x), Math.abs(depot[1] - y)) >= size) free.push([x, y]);
    }
  if (free.length < pins.length) throw Error('More space is needed to show every route number.');
  return pins.map(([x, y]) => {
    let index = 0,
      best = Infinity;
    free.forEach(([a, b], i) => {
      const d = (x - a) ** 2 + (y - b) ** 2;
      if (d < best) {
        index = i;
        best = d;
      }
    });
    return free.splice(index, 1)[0];
  });
}

export function assignmentIssue(s: Season, rows: Assignment[]) {
  if (!rows.length) return 'Plan routes before saving a master map.';
  if (new Set(rows.map((r) => r.number)).size !== rows.length) return 'Each route number must be unique.';
  const missing = rows.filter((r) => r.problem);
  if (missing.length)
    return 'Check the saved paths for routes ' + missing.map((r) => routeNumber(r.number)).join(', ') + '.';
  const ids = s.routes.flatMap((r) => r.ids);
  if (new Set(ids).size !== ids.length) return 'A family is included more than once.';
  const off = unrouted(s);
  const count = off.all.length - off.leftOff.length - off.notReady.length;
  if (count) return plural(count, 'family', 'families') + ' without a route. Resolve coverage before saving.';
}

export function routeMix(rows: Assignment[]) {
  return (
    ['standard', 'short', 'special']
      .flatMap((kind) => {
        const n = rows.filter((r) => r.kind === kind).length;
        return n ? [plural(n, kind + ' route')] : [];
      })
      .join(' · ') || '0 routes'
  );
}

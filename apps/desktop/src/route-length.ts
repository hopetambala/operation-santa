import {
  audit, auditSetting, building, mins, needsReason, reasonRequired, retainRoadRoute, routeStats,
  type Route, type Season,
} from './model';
import {nextRouteNumber, routeLabel} from './solver';

export type RouteEdit = {first: Route; second: Route; combined: Route};

function fits(route: Route, s: Season) {
  const stats = routeStats(route, s);
  const deadline = s.teams.find(t => t.id === route.team)?.backBy;
  return !stats.roadError && stats.total <= s.settings.max &&
    stats.finish <= mins(s.settings.end) - 15 && (!deadline || stats.finish <= mins(deadline));
}

// Only evaluate cuts between buildings. Independent return trips can make a
// halfway split by stop count very uneven, especially with apartment buildings.
export function splitOptions(s: Season, r: Route): RouteEdit[] {
  if (r.kind !== 'normal' || r.short || r.locked || s.routes.filter(x => x.kind === 'normal').length >= 150) return [];
  const {stops, total, roadError} = routeStats(r, s);
  if (roadError || stops.length !== r.ids.length) return [];
  if (stops.some(({f, firstAtBuilding}, i) =>
    !firstAtBuilding && building(f) !== building(stops[i - 1].f))) return [];
  const used = new Set([...s.routes.map(x => x.number), ...s.prints.map(p => p.route)]);
  const number = nextRouteNumber(used);
  const cuts = [];
  for (let i = 1; i < stops.length; i++) {
    if (!stops[i].firstAtBuilding) continue;
    const ids = r.ids.slice(i);
    if (ids.some(id => r.pinned.includes(id))) continue;
    const first = {...r, ids: r.ids.slice(0, i), road: undefined, short: true};
    const second: Route = {
      number, label: routeLabel(number), kind: 'normal', short: true, locked: false,
      team: '', ids, pinned: [], start: r.start,
    };
    const a = routeStats(first, s), b = routeStats(second, s);
    if (Math.max(a.total, b.total) >= total || !fits(first, s) || !fits(second, s)) continue;
    cuts.push({first, second, combined: r, longest: Math.max(a.total, b.total)});
  }
  return cuts.sort((a, b) => a.longest - b.longest);
}

// Keep the selected route's team, start, pins and number. Never orphan a
// printed packet or move a pinned building away from its original number.
export function combineOptions(s: Season, first: Route): RouteEdit[] {
  if (first.kind !== 'normal' || !first.short || first.locked || !first.ids.length) return [];
  const choices = [];
  for (const second of s.routes) {
    if (second.kind !== 'normal' || second.number === first.number || !second.short || second.locked || second.pinned.length ||
        !second.ids.length || needsReason(s, [second.number])) continue;
    const combined = {...first, ids: [...first.ids, ...second.ids], short: false, road: undefined};
    if (fits(combined, s)) choices.push({first, second, combined});
  }
  return choices.sort((a, b) => routeStats(a.combined, s).total - routeStats(b.combined, s).total);
}

export function changeLength(s: Season, number: number, choice: number, reason: string) {
  const active = s.routes.find(r => r.number === number);
  if (!active) throw Error('Choose a route.');
  const joining = !!active.short;
  const options = joining ? combineOptions(s, active) : splitOptions(s, active);
  const edit = options.find(o => (joining ? o.second.number : o.first.ids.length) === choice);
  if (!edit) throw Error('The route changed. Review the stops and try again.');
  if (needsReason(s, [number]) && !reason.trim()) throw Error(reasonRequired);
  const {first, second, combined} = edit;
  const replacements = joining ? [combined] : [first, second];
  for (const route of replacements) retainRoadRoute(route, s);
  s.routes = s.routes.filter(r => r.number !== number && r.number !== second.number)
    .concat(replacements).sort((a, b) => a.number - b.number);
  const normal = s.routes.filter(r => r.kind === 'normal');
  auditSetting(s, 'fleetMode', 'fixed');
  auditSetting(s, 'fleet', normal.length);
  auditSetting(s, 'shortRoutes', normal.filter(r => r.short).length);
  const both = [first, second].map(r => ({route: r.label, team: r.team, ids: r.ids}));
  const one = {route: combined.label, team: combined.team, ids: combined.ids};
  audit(s, active.label, joining ? 'routes combined' : 'route split', joining ? both : one, joining ? one : both, reason);
  return joining ? combined : second;
}

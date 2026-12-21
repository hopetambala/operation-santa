import {describe, expect, it} from 'vitest';
import {
  assignTeam, checks, demoSeason, mins, printState, routeStats, seasonWarnings, snapshot,
  type Route, type Season,
} from './model';
import {solve} from './solver';
import {changeLength, combineOptions, splitOptions} from './route-length';
import {assignmentRows} from './workflow';

function fixture(count = 24) {
  const s = demoSeason(count);
  s.families.forEach((f, i) => {
    f.mode = 'home';
    f.geo = 'manual';
    f.street = (i + 1) + ' Example Lane';
    f.city = 'Pasadena';
    f.lat = s.settings.lat + i * 0.0005;
    f.lon = s.settings.lon;
    f.children.forEach(child => child.state = 'approved');
  });
  s.settings.fleet = 5;
  s.settings.shortRoutes = 2;
  s.routes = solve(s).routes;
  return s;
}

function printed(s: Season, r: Route) {
  s.prints.push({id: String(r.number), route: r.number, version: 1, at: 'now', snapshot: snapshot(r, s)});
}

describe('Standard and short routes', () => {
  it('balances time independently of team count and leaves mixed assignments open', () => {
    const s = fixture();
    expect(s.routes.map(r => r.number)).toEqual([2, 3, 4, 5, 6]);
    expect(s.routes.every(r => !r.team)).toBe(true);
    const times = s.routes.map(r => routeStats(r, s).total);
    expect(Math.max(...times.slice(3))).toBeLessThan(Math.min(...times.slice(0, 3)));
    expect(assignmentRows(s).map(row => row['Route length'])).toEqual(['Standard', 'Standard', 'Standard', 'Short', 'Short']);
    expect(seasonWarnings(s)).toEqual([]);
    expect(checks(s.routes[4], s).warnings.join(' ')).not.toContain('candidate to merge');
    const original = s.routes.map(r => r.ids);
    s.teams = [];
    expect(solve(s).routes.map(r => r.ids)).toEqual(original);
  });

  it('keeps locks, shared teams and later starts on a re-plan', () => {
    const s = fixture();
    const [first, , , trip] = s.routes;
    const team = s.teams[0].id;
    assignTeam(s, first, team, '');
    assignTeam(s, trip, team, '');
    expect(mins(trip.start!)).toEqual(Math.ceil(routeStats(first, s).finish));
    expect(checks(trip, s).errors).toEqual([]);
    const replanned = solve(s).routes;
    expect(replanned.filter(r => r.team === team)).toHaveLength(2);
    expect(replanned.find(r => r.number === trip.number)?.start).toBe(trip.start);
    trip.locked = true;
    expect(solve(s).routes).toContainEqual(trip);
    s.settings.shortRoutes = 0;
    expect(() => solve(s)).toThrow(/locked/);
  });

  it('checks overlapping trips and the return deadline, including manual changes', () => {
    const s = fixture();
    const [first, , , trip] = s.routes;
    const team = s.teams[0];
    assignTeam(s, first, team.id, '');
    assignTeam(s, trip, team.id, '');
    team.backBy = trip.start!;
    expect(checks(trip, s).errors.join()).toContain('must be back by');
    trip.start = s.settings.start;
    expect(checks(first, s).errors.join()).toContain(trip.label);
    expect(checks(trip, s).errors.join()).toContain(first.label);
  });

  it('splits only between buildings, preserves order and restores one continuous route', () => {
    const s = fixture();
    const first = s.routes[0];
    const homes = first.ids.map(id => s.families.find(f => f.id === id)!);
    homes[2].street = homes[1].street;
    const original = structuredClone(s.routes);
    const cuts = splitOptions(s, first);
    expect(cuts.length).toBeGreaterThan(0);
    expect(cuts.some(c => c.first.ids.length === 2)).toBe(false);
    const added = changeLength(s, first.number, cuts[0].first.ids.length, '');
    expect(added.number).toBe(7);
    expect(s.settings).toMatchObject({fleet: 6, shortRoutes: 4});
    expect(s.routes.slice(1, -1)).toEqual(original.slice(1));
    expect([...s.routes[0].ids, ...added.ids]).toEqual(first.ids);
    changeLength(s, first.number, added.number, '');
    expect(s.routes.map(r => r.ids)).toEqual(original.map(r => r.ids));
    expect(s.settings).toMatchObject({fleet: 5, shortRoutes: 2});
  });

  it('protects pinned stops, locked routes, print history and reprints', () => {
    const s = fixture();
    const first = s.routes[0];
    first.locked = true;
    expect(splitOptions(s, first)).toEqual([]);
    first.locked = false;
    first.pinned = [first.ids.at(-1)!];
    expect(splitOptions(s, first)).toEqual([]);
    first.pinned = [first.ids[0]];
    printed(s, first);
    const cut = splitOptions(s, first)[0].first.ids.length;
    expect(() => changeLength(s, first.number, cut, '')).toThrow();
    const second = changeLength(s, first.number, cut, 'Extra help');
    expect(s.routes[0].pinned).toEqual(first.pinned);
    expect(printState(s.routes[0], s)).toBe('Needs reprint');
    expect(printState(second, s)).toBe('Not printed');
    printed(s, second);
    expect(combineOptions(s, s.routes[0]).some(o => o.second.number === second.number)).toBe(false);
  });
});

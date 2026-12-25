import {describe, expect, it} from 'vitest';
import {currentRoadRoute, demoSeason, retainRoadRoute, type Route} from './model';
import {assignmentRoutes, placeMarkers, routeMatches} from './assignment-map';

import {renderToStaticMarkup} from 'react-dom/server';
import type {Ctx} from './ui';
import {AssignmentMap} from './AssignmentMap';
import {masterMapPdf} from './master-map-pdf';

function fleet(count = 60) {
  const s = demoSeason(count + 1);
  s.settings.travelMode = 'roads';
  s.families.forEach((f, i) =>
    Object.assign(f, {
      lat: 34.148 + Math.floor(i / 10) * 0.001,
      lon: -118.148 + (i % 10) * 0.001,
      street: i + 100 + ' Fictional Drive',
      name: 'Private household ' + i,
      city: 'Pasadena',
      geo: 'manual',
      mode: 'home',
      status: 'verified',
    })
  );
  s.routes = s.families.slice(0, count).map((f, i) => {
    const r: Route = {
      number: i + 2,
      label: 'Route ' + (i + 2),
      short: i >= 55,
      ids: [f.id],
      team: i === 0 ? s.teams[0].id : '',
      kind: 'normal',
      locked: false,
      pinned: [],
    };
    retainRoadRoute(r, s);
    return r;
  });
  return s;
}
describe('Assignment map', () => {
  it('keeps all 55 standard and 5 short trips in numeric order, independent of teams and route duration', () => {
    const s = fleet();
    s.routes.reverse();
    const before = JSON.stringify(s);
    const rows = assignmentRoutes(s);
    expect(rows.map((r) => r.number)).toEqual(Array.from({length: 60}, (_, i) => i + 2));
    expect(rows.filter((r) => r.kind === 'short').map((r) => r.number)).toEqual([57, 58, 59, 60, 61]);
    expect(rows.filter((r) => routeMatches(r, 'open', ''))).toHaveLength(59);
    expect(rows.filter((r) => routeMatches(r, 'assigned', s.teams[0].name.toUpperCase()))).toHaveLength(1);
    expect(rows.filter((r) => routeMatches(r, 'short', '61'))).toHaveLength(1);
    expect(rows.every((r) => r.line.length > 1)).toBe(true);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('draws only the saved street geometry, including the return, without private doorstep connectors', () => {
    const s = fleet(2),
      r = s.routes[0];
    s.families[2].street = s.families[0].street;
    r.ids.push(s.families[2].id);
    r.kind = 'special';
    r.label = 'Private household';
    const road = currentRoadRoute(r, s)!;
    const row = assignmentRoutes(s)[0];
    expect(row.kind).toBe('special');
    expect(row.stops).toBe(1);
    expect(row.line).toEqual(road.legs.flatMap((l) => l.geometry.map(({lat, lon}) => ({lat, lon}))));
    expect(row.line[0]).toEqual(row.line.at(-1));
    expect(JSON.stringify(row)).not.toMatch(/Private household|Fictional Drive|streetHint|phone|children/);
  });
  it('lists missing, stale, disjoint and incomplete trips without drawing invented segments', () => {
    const s = structuredClone(fleet(6)); // Fault injection must leave the shared road cache intact.
    delete s.routes[0].road;
    s.families[1].lon! += 0.003;
    s.routes[2].road!.legs[1].geometry[0] = {lat: 34.12, lon: -118.11};
    s.routes[3].road!.legs.pop();
    s.routes[4].road!.legs[0].geometry[0].lat = NaN;
    s.routes[5].ids = [];
    const rows = assignmentRoutes(s);
    expect(rows).toHaveLength(6);
    expect(rows.every((r) => r.line.length === 0 && r.problem)).toBe(true);
    expect(rows[5].problem).toMatch(/no stops/i);
  });
  it('separates 60 coincident markers within the map, away from the depot and one another', () => {
    const pins = Array.from({length: 60}, () => [280, 240] as [number, number]);
    const marks = placeMarkers(pins, [280, 240], 560, 480, 30);
    expect(marks).toHaveLength(60);
    marks.forEach(([x, y], i) => {
      expect(Math.min(x, 560 - x, y, 480 - y)).toBeGreaterThanOrEqual(15);
      for (const [a, b] of [[280, 240], ...marks.slice(0, i)])
        expect(Math.max(Math.abs(x - a), Math.abs(y - b))).toBeGreaterThanOrEqual(30);
    });
  });
});

describe('Assignment workspace', () => {
  it('shows only assignment information with a recoverable missing-path state', () => {
    const s = fleet(3);
    delete s.routes[1].road;
    const html = renderToStaticMarkup(<AssignmentMap ctx={{s} as Ctx} />);
    expect(html).toContain('data-list-route="3"');
    expect(html).not.toContain('data-map-route="3"');
    expect(html).toContain('data-map-route="2"');
    expect(html).toContain('Route planner');
    expect(html).not.toMatch(/Private household|Fictional Drive|example.invalid|Demo gate|555-01/);
  });
  it('names units, distinguishes short routes, and counts open routes separately', () => {
    const html = renderToStaticMarkup(<AssignmentMap ctx={{s: fleet()} as Ctx} />);
    expect(html).toContain('55 standard routes · 5 short routes');
    expect(html).toContain('59 routes need teams');
  });
  it('blocks a sheet with missing eligible families or duplicate membership or numbers', async () => {
    const s = fleet(3);
    await expect(masterMapPdf(s)).rejects.toThrow(/family without a route/);
    s.routes[1].ids = [...s.routes[0].ids];
    retainRoadRoute(s.routes[1], s);
    await expect(masterMapPdf(s)).rejects.toThrow(/more than once/);
    s.routes[1].number = s.routes[0].number;
    await expect(masterMapPdf(s)).rejects.toThrow(/route number/i);
  });
  it('directs an unplanned season back to the planner', () => {
    const s = demoSeason(2);
    expect(renderToStaticMarkup(<AssignmentMap ctx={{s} as Ctx} />)).toContain('Route planner');
  });
  it('rejects a partial or empty overview instead of omitting routes from the PDF', async () => {
    const s = fleet(3);
    delete s.routes[2].road;
    await expect(masterMapPdf(s)).rejects.toThrow(/04/);
    await expect(masterMapPdf(demoSeason(3))).rejects.toThrow(/plan/i);
  });
});

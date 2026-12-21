// Run with npx tsx scripts/check-ab-routes.ts. Synthetic inputs only. Writes no files.
// Can five of 55 round trips become two shorter trips independently of each other?
import assert from 'node:assert/strict';
import {
  demoSeason, moveGroup, printCheck, retainRoadRoute, routeStats, type Route, type Season,
} from '../apps/desktop/src/model';
import {installCosts} from '../apps/desktop/src/roads/network';
import {prepareRoadCosts} from '../apps/desktop/src/roads/planning';
import {packet} from '../apps/desktop/src/printing';
import {nextRouteNumber, planChanges, solve} from '../apps/desktop/src/solver';
import {sortingPlan} from '../apps/desktop/src/sorting';

const fleet = 55;
const pairs = 5;

function fixture() {
  // 450 buildings on the check-road-plan grid, with a second family at every tenth.
  const s = demoSeason(495);
  Object.assign(s.settings, {fleet, start: '16:00', end: '19:30', target: 180, max: 195});
  s.teams = Array.from({length: fleet + pairs}, (_, i) => ({
    ...s.teams[0], id: 'team-' + (i + 1), name: 'Team ' + (i + 1), spanish: true,
  }));
  s.families.forEach((f, i) => {
    // Every group of 11 families uses 10 pins. The last two share a building.
    const place = 10 * Math.floor(i / 11) + Math.min(i % 11, 9);
    f.street = (place + 1) + ' Synthetic Lane';
    f.unit = i % 11 === 10 ? '2' : i % 11 === 9 ? '1' : '';
    f.city = 'Pasadena';
    f.lat = 34.135 + Math.floor(place / 25) * .0016;
    f.lon = -118.158 + (place % 25) * .0014;
    f.geo = 'manual';
    f.mode = 'home';
    f.rsvp = 'none';
    f.status = 'verified';
    for (const child of f.children) child.state = 'approved';
  });
  installCosts(prepareRoadCosts(s));
  s.settings.travelMode = 'roads';
  return s;
}

// Preserve stop order. Compare independent depot round trips, including the extra
// drive back for A and out for B. Minimize the longer half at a building boundary.
function bestCut(r: Route, s: Season) {
  const {stops, total} = routeStats(r, s);
  const minutes = (ids: string[]) => routeStats({...r, ids, road: undefined}, s).total;
  const cuts = [];
  for (let i = 1; i < stops.length; i++) {
    if (!stops[i].firstAtBuilding) continue;
    const a = minutes(r.ids.slice(0, i));
    const b = minutes(r.ids.slice(i));
    if (Math.max(a, b) < total) cuts.push({r, i, total, a, b});
  }
  return cuts.sort((x, y) => Math.max(x.a, x.b) - Math.max(y.a, y.b))[0];
}

const s = fixture();
const plan = solve(s);
assert.deepEqual(plan.unserved, []);
assert.deepEqual(plan.outOfArea, []);
s.routes = plan.routes;
assert.deepEqual(s.routes.map(r => r.number), Array.from({length: fleet}, (_, i) => i + 2));
const replan = solve(s, {fleet: fleet + pairs});
const changes = planChanges(plan.routes, replan.routes);
console.log('Full re-plan for 60 teams', {
  routes: replan.routes.length, movedFamilies: changes.moved.length, unserved: replan.unserved.length,
});

const candidates = s.routes.flatMap(r => bestCut(r, s) ?? [])
  .sort((x, y) => y.total - x.total).slice(0, pairs);
assert.equal(candidates.length, pairs);
console.table(candidates.map(({r, i, total, a, b}) => ({
  route: r.label, familiesA: i, familiesB: r.ids.length - i,
  wholeMin: Math.round(total), aMin: Math.round(a), bMin: Math.round(b),
  extraDriveMin: Math.round(a + b - total),
})));

// Read the first sticker and letter in one actual packet, independently of toy sorting.
async function inspectPacket(r: Route, draft: Season) {
  const {bytes, stickers} = await packet(r, draft);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: false}).promise;
  try {
    for (const page of [stickers.first, stickers.last + 1]) {
      const content = await (await doc.getPage(page)).getTextContent();
      const text = content.items.map(item => 'str' in item ? item.str : '').join(' ').replace(/\s+/g, ' ');
      const heading = text.match(/Route \d+[A-Z]? . Stop \d+[a-z]*/)?.[0];
      assert.ok(heading, 'Missing route and stop heading on packet page ' + page);
      console.log(page === stickers.first ? 'Packet sticker' : 'Packet letter', heading);
    }
  } finally {
    await doc.destroy();
  }
}

const expected = s.families.map(f => f.id).sort();
const counts = new Map<number, number>();
for (let mask = 0; mask < 2 ** pairs; mask++) {
  const draft: Season = {...s, routes: structuredClone(s.routes), changes: []};
  // Model the existing special-route workaround. A keeps the original number and
  // label. B gets the next available number, even when given a custom name.
  for (const [bit, {r, i}] of candidates.entries()) {
    if (!(mask & (1 << bit))) continue;
    const a = draft.routes.find(route => route.number === r.number)!;
    const number = nextRouteNumber(new Set(draft.routes.map(route => route.number)));
    const b: Route = {
      number, label: r.label + 'B', kind: 'special', ids: [], pinned: [], locked: false,
      team: s.teams[fleet + bit].id,
    };
    draft.routes.push(b);
    while (a.ids.length > i) moveGroup(draft, a.ids[i], number, 'Synthetic split');
    assert.equal(a.ids.length, i);
    assert.deepEqual([...a.ids, ...b.ids], r.ids);
    retainRoadRoute(a, draft);
    retainRoadRoute(b, draft);
  }
  const routes = draft.routes;
  assert.deepEqual(routes.flatMap(r => r.ids).sort(), expected);
  assert.equal(new Set(routes.map(r => r.team).filter(Boolean)).size, routes.length);
  assert.deepEqual(printCheck(routes, draft, {season: true}).errors, []);
  counts.set(routes.length, (counts.get(routes.length) ?? 0) + 1);
  if (routes.length === fleet + pairs) {
    console.log('Families moved to B routes', planChanges(plan.routes, routes).moved.length);
    await inspectPacket(routes[fleet], draft);
    const bags = sortingPlan(draft).bags;
    console.table(routes.slice(fleet).map(r => {
      const bag = bags.get(r.ids[0])!;
      return {letter: bag.letter, sticker: bag.title, bag: bag.mark};
    }));
  }
}
assert.deepEqual([...counts.values()], [1, 5, 10, 10, 5, 1]);
console.log('Combinations passing coverage and print checks by team count', counts);

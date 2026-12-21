// Run with npx tsx scripts/check-short-routes.ts. Synthetic inputs only. Writes no files.
import assert from 'node:assert/strict';
import {
  demoSeason, printCheck, routeStats, type Route, type Season,
} from '../apps/desktop/src/model';
import {installCosts} from '../apps/desktop/src/roads/network';
import {prepareRoadCosts} from '../apps/desktop/src/roads/planning';
import {packet} from '../apps/desktop/src/printing';
import {solve} from '../apps/desktop/src/solver';
import {sortingPlan} from '../apps/desktop/src/sorting';

const standard = 55;
const short = 5;
const fleet = standard + short;

function fixture() {
  // 450 buildings on the check-road-plan grid, with a second family at every tenth.
  const s = demoSeason(495);
  Object.assign(s.settings, {fleet, shortRoutes: short, start: '16:00', end: '19:30', target: 180, max: 195});
  s.teams = Array.from({length: 55}, (_, i) => ({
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
      const bag = sortingPlan(draft).bags.get(r.ids[0])!;
      assert.equal(heading, page === stickers.first ? bag.title : bag.letter);
      assert.ok(heading.startsWith(r.label + ' '));
      console.log(heading);
    }
  } finally {
    await doc.destroy();
  }
}


const s = fixture();
const plan = solve(s);
s.routes = plan.routes;
assert.deepEqual(plan.unserved, []);
assert.deepEqual(plan.outOfArea, []);
assert.deepEqual(s.routes.map(r => r.number), Array.from({length: fleet}, (_, i) => i + 2));
assert.deepEqual(s.routes.flatMap(r => r.ids).sort(), s.families.map(f => f.id).sort());
assert.deepEqual(printCheck(s.routes, s, {season: true}).errors, []);
const regular = s.routes.filter(r => !r.short);
const shorter = s.routes.filter(r => r.short);
assert.equal(regular.length, standard);
assert.equal(shorter.length, short);
function report(routes: Route[]) {
  const times = routes.map(r => routeStats(r, s).total);
  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  return {routes: routes.length, min: Math.round(Math.min(...times)), mean: Math.round(mean), max: Math.round(Math.max(...times))};
}
const times = {standard: report(regular), short: report(shorter)};
console.table(times);
assert.ok(times.short.max < times.standard.min);
assert.ok(Math.abs(times.short.mean / times.standard.mean - 0.5) < 0.1);
await inspectPacket(shorter[0], s);

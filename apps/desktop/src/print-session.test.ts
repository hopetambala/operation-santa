import {expect, it} from 'vitest';
import {emptySeason, blankChild, paperEntryId} from './model';
import {parseRows} from './importer';
import {pickupPacket, letterProof, sortingPdf, packet} from './printing';
import {demo} from './solver';
import {readPrior, rosterIndex, openPdf} from './prior-print';
import {PrintSession, blocked, missingChecks, type Job} from './print-session';
import {Doc, loadFont} from './print-document';

function roster() {
  return parseRows(
    ['001', '002', '003'].map((n) => ({
      'Entry ID': '26' + n,
      'Entry ID (No Prefix)': n,
      'Family Name': 'Test ' + n,
      'Pick-Up Event?': 'Pickup',
      'Child #1: Name': 'Synthetic Child',
      'Child #1: Letter to Santa': 'Free text #002 · Pickup – #003',
      'Child #1: Letter to Santa (Spanish to English translation)': 'Translated wishes'
    })),
    'test.csv',
    ''
  ).families;
}
const file = (bytes: ArrayBuffer) => new File([bytes], 'synthetic.pdf');
const scan = (bytes: ArrayBuffer, f = roster()) => readPrior(file(bytes), rosterIndex(f));
const options = (job: Job) => ({job, labelAddress: false, labelFormat: '5163' as const, duplex: false});
const prepare = (s: PrintSession, f = roster(), job: Job = 'letters', excluded = new Set<string>()) =>
  s.prepare(f, new Set([f[0].id]), excluded, options(job), () => {});
async function text(bytes: ArrayBuffer) {
  const task = await openPdf(bytes);
  try {
    const doc = await task.promise;
    const result = [];
    for (let n = 1; n <= doc.numPages; n++)
      result.push((await (await doc.getPage(n)).getTextContent()).items.map((t) => ('str' in t ? t.str : '')).join(' '));
    return result.join(' ').replace(/\s+/g, ' ');
  } finally {
    await task.destroy();
  }
}

it('reads real packets, separate labels and letters, counting each family once', async () => {
  const s = emptySeason();
  s.families = roster();
  const [one, two, three] = s.families;
  two.airtableFlags = 'Issue';
  three.airtableStatus = 'Issue, Investigating';
  one.children.push(...Array.from({length: 6}, (_, i) => ({...blankChild('child' + i), name: 'Test', first: 'Blocks or Construction Toys', letter: 'Toy '.repeat(310)})));
  for (const part of [undefined, 'letters', 'labels'] as const) {
    for (const fmt of ['5160', '5163'] as const) {
      s.settings.labelFormat = fmt;
      const pdf = await pickupPacket(s, {part, duplex: true});
      if (part !== 'labels') expect(pdf.pages).toBeGreaterThan(1);
      const contents = await text(pdf.bytes.slice(0));
      expect(contents).not.toMatch(/\bBAGS\b|Bag \d+ of \d+/);
      if (part !== 'letters') {
        expect(contents).toContain('See family letter for all children');
        expect(contents.match(/Pickup – #001/g)).toHaveLength(1);
      }
      const report = await scan(pdf.bytes);
      expect(report.issues).toEqual([]);
      expect([...report.matches]).toEqual([['26001', '001']]);
    }
  }
}, 30000);

it('keeps leading zeros, checks aliases against the whole file and refuses name conflicts', async () => {
  const f = roster(),
    s = new PrintSession();
  const pdf = await prepare(s, f);
  f[0].id = 'ABC-1';
  expect((await scan(pdf.bytes, f)).matches.get('ABC-1')).toBe('001');
  f[1].id = '001';
  expect((await scan(pdf.bytes, f)).issues.join()).toContain('ambiguous');
  await expect(prepare(s, f)).rejects.toThrow(/ambiguous/);
  f[1].id = '1';
  f[0].name = 'Different';
  expect((await scan(pdf.bytes, f)).issues.join()).toContain('different name');
  f[0].raw['Entry ID (No Prefix)'] = '1';
  expect((await scan(pdf.bytes, f)).matches.size).toBe(0);
  f[0].id = '001';
  expect((await scan(pdf.bytes, f)).issues.join()).toContain('different name');
});

it('rejects conflicting headers, unreadable data, scans, coordinator proofs, wish lists and QA pages', async () => {
  const s = emptySeason();
  s.families = roster();
  const d = new Doc(await loadFont());
  d.stamp = 'Pickup event · v1 · printed Dec 1';
  d.newPage();
  d.pdf.setFontSize(20).text('Pickup · Test 001', 72, 93);
  d.pdf.setFontSize(10).text('#001', 515, 91).text('#002', 515, 91).text('Rudolph Route: No', 72, 129);
  expect((await scan(d.finish())).issues.join()).toMatch(/Conflicting/);
  const blank = new Doc(await loadFont());
  blank.newPage();
  for (const bytes of [
    new ArrayBuffer(0),
    blank.finish(),
    (await letterProof(s.families, s, 'Coordinator hold')).bytes,
    (await sortingPdf(s, 'pickup', 'qa')).bytes,
    (await sortingPdf(s, 'pickup', 'volunteers')).bytes
  ]) {
    const result = await scan(bytes);
    expect(result.matches.size).toBe(0);
    expect(result.issues.length).toBeGreaterThan(0);
  }
}, 15000);

it('matches real routed packet headers and bag labels without relying on stop numbers', async () => {
  const s = demo();
  for (const f of s.families) for (const c of f.children) c.state = 'approved';
  const r = s.routes[0];
  const report = await scan((await packet(r, s)).bytes, s.families);
  expect(report.issues).toEqual([]);
  expect([...report.matches.keys()].sort()).toEqual([...r.ids].sort());
}, 15000);

it('keeps review gates and selects exactly one family in every output', async () => {
  const s = new PrintSession(),
    f = roster();
  expect(missingChecks(f)).toEqual(['Status', 'Flags']);
  for (const job of ['packet', 'letters', 'labels', 'volunteers', 'stickers', 'qa', 'private'] as Job[]) {
    const pdf = await prepare(s, f, job);
    const pages = await text(pdf.bytes);
    expect(pages).toContain(paperEntryId(f[0]));
    expect(pages).not.toMatch(/Test 002|Test 003/);
    if (job === 'letters') {
      expect(pages).toContain('Translated wishes');
      expect(pages).not.toMatch(/Check-in|Bag labels/);
    }
    if (job === 'private') expect(pages).toContain('Coordinator only');
    if (job === 'labels') expect(pages).not.toMatch(/Check-in|Translated wishes|Address:/);
    if (job === 'volunteers') expect(pages).not.toContain('Test 001');
  }
  await expect(prepare(s, f, 'labels', new Set(['26001']))).rejects.toThrow(/excluded/);
  f[0].mode = 'home';
  await expect(prepare(s, f, 'packet')).rejects.toThrow(/routes/);
  expect(await text((await prepare(s, f, 'private')).bytes)).toContain('Coordinator only');
  f[0].mode = 'pickup';
  f[0].children[0].translation = 'contact@example.invalid';
  await expect(prepare(s, f)).rejects.toThrow(/look/);
  f[0].children[0].translation = '';
  f[0].raw['Toy Tag'] = 'checked';
  await expect(prepare(s, f, 'volunteers')).rejects.toThrow(/donor/);
  f[0].airtableFlags = 'Possible duplicate';
  await expect(prepare(s, f, 'labels')).rejects.toThrow(/duplicate/);
  f[0].airtableFlags = '';
  f[0].airtableStatus = 'Issue, Investigating';
  await expect(prepare(s, f, 'qa')).rejects.toThrow(/Investigating/);
  f[0].airtableStatus = '';
  f[0].flags = ['do_not_share_with_volunteers'];
  expect(blocked(f[0])).toMatch(/hold/);
  await expect(prepare(s, f)).rejects.toThrow(/hold/);
  s.dispose();
  await expect(prepare(s)).rejects.toThrow();
}, 20000);

it.each(['5163', '5160'] as const)('rejects a reused ID with a different name on Avery %s labels', async labelFormat => {
  const previous = emptySeason();
  previous.settings.labelFormat = labelFormat;
  previous.families = [roster()[0]];
  const labels = await pickupPacket(previous, {part: 'labels'});
  const current = roster();
  current[0].name = 'Other Test Family';
  const report = await scan(labels.bytes, current);
  expect(report.matches.size).toBe(0);
  expect(report.issues.join()).toContain('different name');
});

it.each(['5163','5160'] as const)('checks the full wrapped family name on Avery %s labels', async labelFormat => {
  const previous = emptySeason();
  previous.settings.labelFormat = labelFormat;
  previous.families = [roster()[0]];
  previous.families[0].name = 'Synthetic Long Name for a Test Household with Many Words';
  const labels = await pickupPacket(previous, {part:'labels'});
  const current = structuredClone(previous.families);
  expect((await scan(labels.bytes, current)).matches.size).toBe(1);
  current[0].name += ' Changed';
  expect((await scan(labels.bytes, current)).matches.size).toBe(0);
});

it.each(['5160', '5163'])('recognizes earlier numbered Avery %s labels once per family', async (fmt) => {
  const d = new Doc(await loadFont());
  d.stamp = 'Pickup event · v1 · printed Dec 1';
  d.newPage();
  d.bare.add(d.pages);
  d.pdf.setFontSize(10).text(`Bag labels · Avery ${fmt} · US Letter · Actual Size (100%) · Single-sided`, 306, 25, {align: 'center'});
  for (const i of [0, 1]) {
    if (fmt === '5160') {
      const x = 25.5 + 198 * i;
      d.pdf.setFontSize(11).text('Pickup – #001', x, 54);
      d.pdf.setFontSize(7).text(i ? '#001 · Test 001 · Bag 2' : '#001 · Test 001 · Bag 1 of 2', x, 66);
      if (i) d.pdf.text('of 2', x, 74.5);
    } else {
      const x = 23.2 + 301.5 * i;
      d.pdf.setFontSize(18).text('Pickup – #001', x, 62);
      d.pdf.setFontSize(10).text(`Entry ID: 001 · Bag ${i + 1} of 2`, x, 82).text('Family Name: Test 001', x, 94.5);
    }
  }
  const report = await scan(d.finish());
  expect(report.issues).toEqual([]);
  expect([...report.matches]).toEqual([['26001', '001']]);
});

it('prints selected ID stickers independently of letters, never including excluded families', async () => {
  const session = new PrintSession(), families = roster();
  const selected = new Set(['26001', '26003']);
  const optionsForExtras = {...options('stickers'), extras: new Map([['26001', 3], ['26002', 7]])};
  const run = () => session.prepare(families, selected, new Set(['26002']), optionsForExtras, () => {});
  const page = await text((await run()).bytes);
  expect(page).toContain('Single-sided 001 001 001 003');
  expect(page).not.toMatch(/\b002\b|Test |Wish list|bag|Check-in/i);
  families[0].mode = families[2].mode = 'home';
  expect(await text((await run()).bytes)).toContain('Single-sided 001 001 001 003');
  families[0].airtableFlags = 'Issue';
  await expect(run()).rejects.toThrow(/Issue/);
  session.dispose();
});

it('uses two stickers per family by default and applies print-only overrides without duplicating wishes', async () => {
  const session = new PrintSession(), families = roster();
  const selected = new Set(['26001', '26003']);
  for (const stickerCopies of [undefined, 1, 6]) {
    const pdf = await session.prepare(families, selected, new Set(), {...options('volunteers'), stickerCopies}, () => {});
    expect(pdf.paperPages).toBe('1-2');
    expect(pdf.stickerPages).toBe(stickerCopies === 6 ? '3-4' : '3');
    const pages = await text(pdf.bytes);
    const ids = pages.split('ID stickers · Avery').slice(1).flatMap(sheet =>
      sheet.split('Single-sided')[1].split('Day 1')[0].trim().split(/\s+/));
    expect(ids).toEqual(['001', '003'].flatMap(id => Array(stickerCopies ?? 2).fill(id)));
  }
  session.dispose();
});

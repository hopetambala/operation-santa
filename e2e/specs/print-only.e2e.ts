import {browser, $} from '@wdio/globals';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
import {join} from 'node:path';
import Papa from 'papaparse';
import {
  welcomeAction,
  installMocks,
  shot,
  click,
  field,
  choose,
  importCsv,
  pageText,
  button,
  newestPdf,
  dialogText,
  newPassphrase,
  queueOpen,
  SEASON_PATH,
  PASSPHRASE,
  toast,
  setInput
} from '../support/app';
import {createSeason} from '../support/season';
import {readPdf} from '../support/pdf';
import {UPLOAD_URL} from '../support/fixture';

const range = (from: number, to: number) => Array.from({length: to - from + 1}, (_, i) => i + from);
const id = (n: number) => String(n).padStart(3, '0');
const childCount = (n: number) => (n <= 17 ? 3 : n <= 41 ? 2 : 1);
function roster(numbers: number[]) {
  return Papa.unparse(
    numbers.map((n) => {
      const kids = childCount(n);
      return {
        'Entry ID': '26' + id(n),
        'Entry ID (No Prefix)': id(n),
        'Family Name': 'Synthetic ' + id(n),
        'Pick-Up Event?': n === 99 ? 'Home' : 'Pickup',
        Priority: (n % 3) + 1,
        'Child #1: Name': 'Test One',
        'Child #1: Letter to Santa': 'Test wishes',
        'Child #1: Upload Letter to Santa': [40, 42, 99].includes(n) ? `drawing.png (${UPLOAD_URL})` : '',
        'Child #2: Name': kids >= 2 ? 'Test Two' : '',
        'Child #3: Name': kids === 3 ? 'Test Three' : ''
      };
    })
  );
}
async function start(numbers: number[]) {
  await welcomeAction('Print only…').click();
  await button('Choose Airtable export…').waitForDisplayed();
  await importCsv(roster(numbers));
  await $('.print-start input[type=checkbox]').waitForDisplayed();
  assert.match(await pageText(), /Missing Status and Flags/);
  assert.equal(await button('Choose families').isEnabled(), false);
  await shot('import');
  await $('.print-start input[type=checkbox]').click();
  await click('Choose families');
}
async function addPrinted(paths: string[]) {
  await browser.execute(
    (files: string[]) => {
      const input = document.querySelector<HTMLInputElement>('input[accept=".pdf"]')!;
      const dt = new DataTransfer();
      files.forEach((b, i) =>
        dt.items.add(new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], i + '.pdf', {type: 'application/pdf'}))
      );
      input.files = dt.files;
      input.dispatchEvent(new Event('change', {bubbles: true}));
    },
    paths.map((path) => readFileSync(path).toString('base64'))
  );
}
async function end() {
  await click('End session');
  await click('Discard session');
  await welcomeAction('Print only…').waitForDisplayed();
}
async function exportPdf(n: number, job: string, preview = `Preview ${n} families`) {
  await choose(field('PDF'), job);
  await click(preview);
  await button('Save PDF…').waitForEnabled({timeout: 60000, timeoutMsg: 'Preview unavailable'});
  if (n === 4) await shot(job);
  await click('Save PDF…');
  await $('[role=dialog]').waitForExist({reverse: true, timeout: 30000});
  return newestPdf();
}
// WDIO shares one isolated data directory across specs in the same run.
// Detect new or modified files even when a previous spec saved a season.
function appFiles() {
  const dir = process.env.OPSANTA_DATA_DIR;
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir, {recursive: true, encoding: 'utf8'})
    .filter(name => name !== 'window.json')
    .sort()
    .map(name => {
      const {size, mtimeMs} = statSync(join(dir, name));
      return [name, size, mtimeMs];
    });
}
const recents = () => browser.execute(() => localStorage.getItem('opsanta.recents'));
describe('Print only', () => {
  it('subtracts two earlier PDFs, saves only the selection, then opens a clean season', async () => {
    const mocks = await installMocks();
    const before = await recents();
    const filesBefore = appFiles();
    assert.equal(
      range(1, 43).reduce((n, i) => n + childCount(i), 0),
      101
    );
    await shot('welcome');
    await start([...range(1, 36), 88]);
    await click('Select 37 families');
    const packet = await exportPdf(37, 'packet');
    await end();
    await start(range(37, 39));
    await click('Select 3 families');
    const letters = await exportPdf(3, 'letters');
    await end();
    await start([...range(1, 43), 99]);
    await shot('select');
    await addPrinted([packet, letters]);
    const text = await dialogText('Review printed families');
    await shot('matched');
    assert.match(text, /#088 is absent/, text);
    await click('Exclude 39 families');
    await click('Review 39 excluded families');
    await $('.prior-matches input').click();
    await click('Exclude 38 families');
    await button('Select 5 families').waitForDisplayed();
    await click('Review 38 excluded families');
    await $('.prior-matches input').click();
    await click('Exclude 39 families');
    await setInput(field('Search families'), '040');
    await click('Select 1 family');
    await button('Preview 1 family').waitForDisplayed();
    await setInput(field('Search families'), '');
    await click('Select 4 families');
    assert.match(await pageText(), /6 children/);
    await shot('selected');
    await choose(field('PDF'), 'volunteers');
    assert.equal(await field('Stickers per family').getValue(), '2');
    await choose(field('PDF'), 'stickers');
    await setInput($('input[aria-label="Stickers for 040"]'), '3');
    assert.match(await pageText(), /4 families selected/);
    await shot('choose-extra-stickers');
    const stickers = await readPdf(await exportPdf(4, 'stickers', 'Preview 6 stickers'));
    assert.equal(stickers.length, 1);
    assert.match(stickers[0].text, /Single-sided 040 040 040 041 042 043/);
    await mocks.fetch.update();
    assert.equal(mocks.fetch.mock.calls.length, 0);
    const pages = await readPdf(await exportPdf(4, 'packet'));
    const all = pages.map((p) => p.text).join(' ');
    assert.equal(
      pages.reduce((a, p) => a + p.images, 0),
      2
    );
    for (const n of range(40, 43)) assert.ok(all.includes('Pickup · Synthetic ' + id(n)));
    for (const n of [...range(1, 39), 88, 99]) assert.ok(!all.includes('Synthetic ' + id(n)));
    const labels = await readPdf(await exportPdf(4, 'labels'));
    assert.equal(labels.length, 1);
    assert.equal(labels[0].text.match(/Pickup – #/g)?.length, 4);
    await mocks.fetch.update();
    assert.equal(mocks.fetch.mock.calls.length, 2);
    // The same families in a second copy of the letters still count once.
    await addPrinted([letters]);
    await click('Exclude 39 families');
    await click('Review 39 excluded families');
    await $('.prior-file button').click();
    await click('Exclude 3 families');
    await button('Select 40 families').waitForDisplayed();
    await click('End session');
    await click('Cancel');
    await end();
    assert.equal(await recents(), before);
    for (const mock of [mocks.secretSet, mocks.secretGet, mocks.airtable, mocks.census, mocks.nominatim]) {
      await mock.update();
      assert.equal(mock.mock.calls.length, 0);
    }
    assert.deepEqual(appFiles(), filesBefore);
    await welcomeAction('Print only…').click();
    await button('Choose Airtable export…').waitForDisplayed();
    assert.doesNotMatch(await pageText(), /Synthetic 040/);
    await click('End session');
    await createSeason();
    await $('button.avatar').click();
    await click('Lock now');
    await toast(/Season locked/);
    const original = readFileSync(SEASON_PATH);
    await start([40]);
    await click('Select 1 family');
    await click('Preview 1 family');
    await button('Save PDF…').waitForEnabled();
    await mocks.save.mockImplementation(() => null);
    await click('Save PDF…');
    await button('Save PDF…').waitForEnabled();
    await $('button[aria-label="Close dialog"]').click();
    await button('Preview 1 family').waitForDisplayed();
    await browser.execute(() => {
      void (window as any).__TAURI__.event.emit('menu', 'print_exit');
    });
    await dialogText('End print-only session?');
    await click('Cancel');
    await button('Preview 1 family').waitForDisplayed();
    await queueOpen(SEASON_PATH);
    await browser.execute(() => {
      void (window as any).__TAURI__.event.emit('menu', 'open_season');
    });
    await click('Discard session');
    assert.deepEqual(readFileSync(SEASON_PATH), original);
    await dialogText('Unlock your season');
    await newPassphrase(PASSPHRASE);
    await click('Open season');
    await toast(/Encrypted season open/);
    assert.doesNotMatch(await pageText(), /Synthetic 040/);
  });
});

import assert from 'node:assert/strict';
import {readPdf} from '../support/pdf';
import {browser, $} from '@wdio/globals';
import {choose, click, installMocks, nav, newestPdf, noError, plan, setInput, shot, toast} from '../support/app';

describe('Assignment map in Operation Santa Dev', () => {
  it('uses the real planner, follows each saved trip, assigns teams and exports every route', async () => {
    await $('h1').waitForDisplayed({timeout: 60000});
    await installMocks();
    await browser.execute(() =>
      window.dispatchEvent(new CustomEvent('opsanta:practice', {detail: 'planner-41'}))
    );
    await $('nav.step-bar').waitForDisplayed();
    await nav('Route planner');
    await setInput($('input[aria-label="Standard routes"]'), '55');
    await setInput($('input[aria-label="Short routes"]'), '5');
    await plan();
    await $('.planner-grid').waitForDisplayed({timeout: 120000});
    await click('Assignment map');
    await $('.assignment-board').waitForDisplayed({timeout: 4000});
    // The chart's toolbar and legend need the same surface as the sidebar in either appearance.
    const [chart, sidebar] = await browser.execute(() =>
      ['.assignment-chart', '.assignment-side'].map(selector =>
        getComputedStyle(document.querySelector(selector)!).backgroundColor
      )
    );
    assert.equal(chart, sidebar, 'The street background must stay inside the map viewport');
    await shot('map-overview');
    const count = () => browser.execute(() => document.querySelectorAll('button[data-map-route]').length);
    assert.equal(await count(), 60);
    await browser.setWindowSize(1000, 800);
    const fits = () =>
      browser.execute(() => {
        const panel = document.querySelector<HTMLElement>('.assignment-side')!;
        return panel.scrollWidth <= panel.clientWidth + 1 && panel.scrollLeft === 0;
      });
    await shot('map-compact');
    assert.ok(await fits(), 'All filters must fit in the compact sidebar');
    await click('Short');
    assert.equal(await count(), 5);
    await $('button[data-map-route="57"]').click();
    await $('.saved-drive').waitForDisplayed();
    await browser.waitUntil(() =>
      browser.execute(() => {
        const frame = document.querySelector<HTMLElement>('.assignment-scroll')!;
        return frame.scrollWidth <= frame.clientWidth + 1 && frame.scrollHeight <= frame.clientHeight + 1;
      })
    );
    assert.ok(await fits(), 'Selecting Short must keep every team control visible');
    await shot('short-detail');
    await $('button[aria-label="Zoom in"]').click();
    await $('button[aria-label="Fit route"]').click();
    await click('All routes');
    await click('All');
    await browser.setTimeout({script: 90000});
    const issues = await browser.executeAsync((done: (v: string[]) => void) => {
      const errors: string[] = [];
      const wait = () => new Promise((resolve) => setTimeout(resolve, 45));
      (async () => {
        for (let i = 2; i <= 61; i++) {
          document.querySelector<HTMLButtonElement>('[data-list-route="' + i + '"]')!.click();
          await wait();
          const p = document.querySelector<SVGPolylineElement>('.saved-drive');
          if (!p || p.points.length < 2 || p.dataset.route !== String(i)) {
            errors.push('missing ' + i);
            continue;
          }
          const a = p.points.getItem(0),
            b = p.points.getItem(p.points.length - 1);
          const rect = p.getBoundingClientRect(),
            frame = p.ownerSVGElement!.getBoundingClientRect();
          if (
            a.x !== b.x ||
            a.y !== b.y ||
            rect.left < frame.left - 1 ||
            rect.top < frame.top - 1 ||
            rect.right > frame.right + 1 ||
            rect.bottom > frame.bottom + 1
          )
            errors.push('open or cropped ' + i);
        }
        done(errors);
      })().catch((e) => done([String(e)]));
    });
    assert.deepEqual(issues, []);
    const team = () => $('select[aria-label="Assign team"]');
    await choose(team(), 'team-0');
    await click('All routes');
    await click('Assigned');
    assert.equal(await count(), 1);
    await click('Open');
    assert.equal(await count(), 59);
    await click('All');
    await setInput($('input[aria-label="Search routes or teams"]'), '61');
    await $('[data-list-route="61"]').click();
    assert.equal(await team().getValue(), 'team-0');
    await click('Save assignment sheet…');
    await browser.waitUntil(() => !!newestPdf(), {timeout: 20000});
    await toast(/Saved the assignment sheet for 60 routes\./, 2000);
    const pages = await readPdf(newestPdf());
    assert.equal(pages.length, 1);
    const [page] = pages;
    assert.equal(page.images, 1);
    assert.match(page.text, /60 routes.*55 standard.*5 short/);
    assert.doesNotMatch(page.text, /Team 1|555-|Rivera|Bennett|Gate code/i);
    const numbers = Array.from({length: 60}, (_, i) => String(i + 2).padStart(2, '0'));
    for (const [left, right] of [
      [24, 748],
      [772, 800],
      [992, 1020],
    ]) {
      const labels = page.lines
        .filter((l) => l.x >= left && l.x < right && /^\d{2}$/.test(l.str))
        .map((l) => l.str);
      assert.deepEqual(
        labels,
        left === 24 ? numbers : left === 772 ? numbers.slice(0, 30) : numbers.slice(30)
      );
    }
    await choose(team(), '');
    await click('All routes');
    await click('Assigned');
    assert.equal(await count(), 0);
    await click('All');
    await $('[data-list-route="61"]').click();
    await choose(team(), 'team-0');
    assert.equal(await team().getValue(), 'team-0');
    await shot('reassigned');
    await noError();
    await nav('Route planner');
    await $('select[aria-label="Choose route"]').waitForExist();
    assert.equal(await $('#route-team').getValue(), 'team-0');
  });
});

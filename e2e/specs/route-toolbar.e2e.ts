import {browser, $} from '@wdio/globals';
import assert from 'node:assert/strict';
import {installMocks, nav, practiceSeason, shot} from '../support/app';

describe('Routes toolbar with the larger Windows controls', () => {
  it('keeps planner, assignment map and team controls on one row', async () => {
    await $('h1').waitForDisplayed({timeout: 60000});
    await installMocks();
    await practiceSeason();
    await nav('Route planner');
    await browser.execute(() => document.documentElement.classList.remove('mac'));
    const available = await browser.execute(() => screen.availWidth);
    const failures: unknown[] = [];
    for (const width of [1000, 1024, 1100, 1280]) {
      if (available < width + 16) continue;
      await browser.setWindowSize(width, 600);
      await browser.pause(250);
      const delta = width - (await browser.execute(() => window.innerWidth));
      if (delta) await browser.setWindowSize(width + delta, 600);
      await browser.pause(250);
      await shot('routes-' + width);
      const bar = await browser.execute(() => {
        const header = document.querySelector('.topbar')!;
        const tabs = [...header.querySelectorAll('.workspace-sections button')];
        const controls = [...header.querySelectorAll('button')].map((b) => {
          const {left, top, width, height} = b.getBoundingClientRect();
          return [b.textContent, left, top, width, height];
        });
        const plan = header.querySelector('.stable-label > span')!;
        const button = plan.closest('button')!;
        const rect = button.getBoundingClientRect();
        const inset = Math.min(
          ...[...button.children].map((child) => {
            const edge = child.getBoundingClientRect();
            return edge.width ? Math.min(edge.left - rect.left, rect.right - edge.right) : Infinity;
          })
        );
        const range = document.createRange();
        range.selectNodeContents(plan);
        const planRows = new Set(
          [...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))
        ).size;
        return {
          planRows,
          inset,
          w: innerWidth,
          h: header.clientHeight,
          tabs: tabs.length,
          rows: new Set(tabs.map((t) => t.getBoundingClientRect().top)).size,
          overflow: header.scrollWidth - header.clientWidth,
          controls,
        };
      });
      if (
        bar.inset < 4 ||
        bar.planRows > 1 ||
        bar.h > 80 ||
        bar.rows !== 1 ||
        bar.tabs !== 3 ||
        bar.overflow > 1
      )
        failures.push(bar);
    }
    assert.deepEqual(failures, []);
  });
});

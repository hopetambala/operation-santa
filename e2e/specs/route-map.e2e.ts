import assert from 'node:assert/strict';
import { browser, $ } from '@wdio/globals';
import { installMocks, nav, plan, noError, shot, RUN_DIR } from '../support/app';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

type RouteCheck = { name: string; buildings: number; families: number; vertices: number };

describe('41 synthetic road routes in the desktop planner', () => {
  before(async () => {
    await $('h1').waitForDisplayed({ timeout: 60000 });
    await installMocks();
    await browser.execute(() =>
      window.dispatchEvent(new CustomEvent('opsanta:practice', { detail: 'planner-41' })),
    );
    await $('nav.step-bar').waitForDisplayed();
    await nav('Route planner');
    await plan();
    try {
      await $('.planner-grid').waitForDisplayed({ timeout: 100000 });
    } catch (e) {
      await shot('planning-error');
      await noError();
      throw e;
    }
  });
  it('checks every itinerary, selection, maximum zoom, expansion and return to the planner', async () => {
    await noError();
    await shot('wide');
    await browser.setTimeout({ script: 120000 });
    await browser.setWindowSize(1000, 800);
    await $('.switch-label').waitForDisplayed();
    await shot('compact');
    const result = await browser.executeAsync(
      (done: (out: { failure?: string; rows: RouteCheck[] }) => void) => {
        const rows: RouteCheck[] = [];
        const frame = () => new Promise((resolve) => setTimeout(resolve, 20));
        const q = (sel: string) => document.querySelector<HTMLElement>(sel)!;
        const tap = async (sel: string) => {
          q(sel).click();
          await frame();
        };
        const check = (ok: boolean, msg: string) => {
          if (!ok) throw Error(msg);
        };
        (async () => {
          const count = (q('select[aria-label="Choose route"]') as HTMLSelectElement).options.length;
          check(count === 41, 'expected 41 routes, got ' + count);
          const names = new Set<string>(),
            families = new Set<string>();
          for (let i = 0; i < 41; i++) {
            const select = q('select[aria-label="Choose route"]') as HTMLSelectElement;
            const target = select.options[i].text.split(' · ')[0];
            select.value = select.options[i].value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            await frame();
            for (let j = 0; j < 8 && q('.switch-label span').textContent !== target; j++) await frame();
            const name = q('.switch-label span').textContent!;
            check(
              !names.has(name) && select.options[i].text.startsWith(name + ' ·'),
              name + ' selection at ' + i + ' expected ' + target + ' selected ' + select.value,
            );
            names.add(name);
            const map = q('.route-map > svg');
            const markers = [...map.querySelectorAll('.route-marker')];
            const stops = [...document.querySelectorAll<HTMLElement>('.stop-list .stop')];
            const pts = map.querySelector('polyline')!.points;
            check(
              !map.querySelector('image') &&
                !!q('canvas.street-layer') &&
                map.querySelectorAll('polyline').length === 1 &&
                pts.numberOfItems > markers.length + 2,
              name + ' offline road path',
            );
            const first = pts.getItem(0),
              last = pts.getItem(pts.numberOfItems - 1);
            check(first.x === last.x && first.y === last.y, name + ' return leg');
            check(
              new Set(stops.map((s) => parseInt(s.querySelector('.stop-index')!.textContent!))).size ===
                markers.length && markers.length > 0,
              name + ' building count',
            );
            const bounds = map.getBoundingClientRect();
            check(
              markers.every((m) => {
                const r = m.querySelector('circle')!.getBoundingClientRect();
                return (
                  r.x + r.width / 2 >= bounds.left - 1 &&
                  r.x + r.width / 2 <= bounds.right + 1 &&
                  r.y + r.height / 2 >= bounds.top - 1 &&
                  r.y + r.height / 2 <= bounds.bottom + 1
                );
              }),
              name + ' visible markers',
            );
            for (const row of stops) {
              check(!families.has(row.id), name + ' duplicate');
              families.add(row.id);
            }
            const lastRow = stops.at(-1)!;
            lastRow.querySelector<HTMLElement>('.stop-family')!.click();
            await frame();
            await frame();
            check(
              lastRow.classList.contains('selected') &&
                lastRow.querySelector('.move-stop')?.textContent?.startsWith('Move to') === true,
              name + ' stop selection',
            );
            const plus = q('.route-map [aria-label="Zoom in"]') as HTMLButtonElement;
            for (let z = 0; !plus.disabled && z < 18; z++) await tap('.route-map [aria-label="Zoom in"]');
            check(plus.disabled && map.querySelector('.route-marker text') !== null, name + ' maximum zoom');
            const zoom = map.getAttribute('viewBox');
            await tap('.expand-map');
            check(!!q('.big-map .return-planner'), name + ' expand');
            if (i % 2) await tap('.return-planner');
            else {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
              await frame();
            }
            await frame();
            check(
              !q('.big-map') &&
                q('.switch-label span').textContent === name &&
                map.getAttribute('viewBox') === zoom &&
                lastRow.classList.contains('selected'),
              name + ' restored zoom and selection',
            );
            await tap('.map-fit button:last-child');
            check(
              !q('.route-list')?.getBoundingClientRect().width &&
                document.documentElement.scrollWidth <= innerWidth,
              name + ' compact width',
            );
            rows.push({
              name,
              buildings: markers.length,
              families: stops.length,
              vertices: pts.numberOfItems,
            });
          }
          check(families.size === 329, 'routed ' + families.size + ' of 329 families');
          done({ rows });
        })().catch((e) => done({ failure: String(e), rows }));
      },
    );
    writeFileSync(path.join(RUN_DIR, 'route-checks.json'), JSON.stringify(result, null, 2));
    await shot('last-route');
    assert.ok(!result.failure, result.failure);
    assert.equal(result.rows.length, 41);
    assert.equal(
      result.rows.reduce((sum, row) => sum + row.buildings, 0),
      328,
      'one marker per building',
    );
    assert.ok(
      await browser.execute(() => document.activeElement?.classList.contains('expand-map')),
      'keyboard focus returns to Expand map',
    );
    await browser.waitUntil(
      () =>
        browser.execute(() => {
          const list = document.querySelector('.stop-list')!.getBoundingClientRect();
          const move = document.querySelector('.selected .move-stop')!.getBoundingClientRect();
          return move.height > 0 && move.bottom <= list.bottom + 1;
        }),
      { timeoutMsg: 'selected stop controls should be visible after restoring' },
    );

    await $('.expand-map').click();
    await shot('expanded');
    await $('.return-planner').click();
    await $('[aria-controls="fleet-timing"]').click();
    await shot('timing');
    await $('[aria-label="Close route timing"]').click();
    await noError();
    if (await browser.execute(() => screen.availWidth >= 1296)) {
      await browser.setWindowSize(1280, 800);
      await browser.waitUntil(
        () =>
          browser.execute(() => {
            const r = document.querySelector('.route-card.selected')!.getBoundingClientRect();
            const list = document.querySelector('.route-list')!.getBoundingClientRect();
            return r.width > 0 && r.bottom <= list.bottom + 1 && r.top >= list.top - 1;
          }),
        { timeoutMsg: 'selected route scrolled into view on resize' },
      );
      await shot('wide-last');
    }
  });
});

import {browser, $, $$} from '@wdio/globals';
import assert from 'node:assert/strict';
import {choose, click, installMocks, nav, noError, plan, setInput, shot, toast} from '../support/app';
import {addTeams, createSeason, importFixture, lockSeason, openSeason, readRoutes, resolveAddresses, selectRoute} from '../support/season';

describe('Standard and short trips', () => {
  it('plans independently of teams, splits and combines, then schedules a second trip', async () => {
    await $('h1').waitForDisplayed({timeout: 60000});
    await installMocks();
    await createSeason();
    await importFixture();
    await resolveAddresses();
    await addTeams();
    await nav('Route planner');
    const count = (label: string) => $('input[aria-label="' + label + ' routes"]');
    await setInput(count('Standard'), '1');
    await setInput(count('Short'), '1');
    await shot('route-mix');
    await plan();
    await toast(/2 routes planned/);
    const before = await readRoutes();
    assert.deepEqual(Object.keys(before), ['Route 02', 'Route 03']);
    await selectRoute('Route 02');
    await shot('standard-route');
    const jump = $('button[aria-label="Jump to a short route"]');
    if (await jump.isDisplayed()) {
      await jump.click();
      await browser.waitUntil(async () => await $('.wide-route-name').getText() === 'Route 03');
      await selectRoute('Route 02');
    }
    await click('Split route…');
    await $('.trip-preview').waitForExist();
    await shot('split-preview');
    await click('Split route');
    await toast(/now short routes/);
    const after = await readRoutes();
    assert.deepEqual([...after['Route 02'], ...after['Route 04']], before['Route 02']);
    assert.deepEqual(after['Route 03'], before['Route 03']);
    await selectRoute('Route 02');
    await click('Combine routes…');
    const options = await $$('[role="dialog"] select option');
    for (const option of options) {
      if ((await option.getText()).startsWith('Route 04')) await choose($('[role="dialog"] select'), await option.getValue());
    }
    await shot('combine-preview');
    await click('Combine routes');
    await toast(/combined with/);
    assert.deepEqual(await readRoutes(), before);
    await selectRoute('Route 02');
    const id = await $('#route-team option:nth-child(2)').getValue();
    await choose($('#route-team'), id);
    const start = await $('.route-team input').getValue();
    await selectRoute('Route 03');
    await choose($('#route-team'), id);
    await browser.waitUntil(async () => (await $('.route-team input').getValue()) > start);
    await shot('second-trip');
    await noError();
    await lockSeason();
    await openSeason();
    await nav('Route planner');
    await selectRoute('Route 03');
    assert.equal(await $('#route-team').getValue(), id);
    assert.equal(await count('Short').getValue(), '1');
    assert.ok((await $('.route-team input').getValue()) > start);
  });
});

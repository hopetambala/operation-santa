import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it} from 'vitest';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {Welcome} from './welcome';
import {demoSeason} from './model';
import {pickupPacket} from './printing';

it('offers Print only before a season is opened on desktop', () => {
  const noop = () => {};
  const actions = {onNew: noop, onOpen: noop, onPrint: noop, onOpenRecent: noop, onForget: noop, onGuide: noop};
  const welcome = (desktop: boolean) => renderToStaticMarkup(<Welcome {...actions} desktop={desktop} version="" recents={[]}/>);
  expect(welcome(true)).toContain('Print only');
  expect(welcome(false)).not.toContain('Print only');
});

it.each(['letters', 'labels'] as const)('renders standalone pickup %s without check-in or unrelated pages', async part => {
  const s = demoSeason(1);
  s.families[0].children[0].state = 'approved';
  const options = {part, duplex: false};
  const {bytes} = await pickupPacket(s, options);
  const pdf = await getDocument({data: bytes, useSystemFonts: false}).promise;
  try {
    expect(pdf.numPages).toBe(1);
    const page = await (await pdf.getPage(1)).getTextContent();
    const text = page.items.map(item => 'str' in item ? item.str : '').join(' ');
    expect(text).toContain(part === 'letters' ? 'Pickup · Rivera A' : 'Pickup – #001');
    expect(text).not.toContain('Check-in');
    expect(text).not.toContain(part === 'letters' ? 'Bag labels' : 'Letters:');
  } finally {
    await pdf.destroy();
  }
});

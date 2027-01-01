import {expect, it} from 'vitest';
import {violations} from './check-brand.mjs';

it.each([
  ['planner.css', '.pin { border: 1px solid #AbC; }'],
  ['kit.css', 'html.mac { --tk-dlite-semantic-color-background: var(--page); }'],
  ['map.tsx', '<path fill="rebeccapurple" />'],
  ['print.ts', "pdf.setFillColor('#214c3e');"],
  ['theme.json', '{"accent":"#12345678"}'],
  ['custom.scss', '$background: rgba(28, 25, 23, .1);'],
  ['home.css', '.logo { color: oklch(70% 0.1 130); }'],
  ['brand.md', '<span style="background:#abcd"></span>'],
  ['mark.svg.in', '<path stroke="#FF0000"/>'],
  ['index.html', '<meta name="theme-color" content="#1f4d38">'],
])('flags literal colors or local dLite overrides in %s', (path, source) => {
  expect(violations(path, '\n' + source)).toEqual([expect.stringContaining(path + ':2')]);
});

it('allows aliases, derived colors, fragment references and entry IDs', () => {
  expect(violations('kit.css', '/* #abc */ --control: color-mix(in srgb, var(--tk-dlite-semantic-color-brand) 50%, transparent);')).toEqual([]);
  expect(violations('theme.scss', 'color: rgba($santa-color-text-primary, .06);')).toEqual([]);
  expect(violations('mark.svg', '<path fill="url(#abc)" />')).toEqual([]);
  expect(violations('guide.md', 'Look for #012 and #26014.')).toEqual([]);
  expect(violations('print.ts', 'doc.text(label, 10, {color:GREEN})')).toEqual([]);
});

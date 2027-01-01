import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const read = name => readFileSync(new URL(`../apps/desktop/src/brand/generated/${name}`, import.meta.url), 'utf8');
const routes = JSON.parse(read('route-colors.json'));

describe.each(['variables.css', 'variables.dark.css'])('Operation Santa %s', file => {
  const values = new Map([...read(file).matchAll(/--tk-dlite-semantic-([\w-]+):\s*([^;]+);/g)]
    .map(([, name, value]) => [name, value]));

  it('keeps the desktop font stacks and gold keyboard focus ring', () => {
    const ui = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    expect(values.get('typography-font-heading')).toBe(ui);
    expect(values.get('typography-font-body')).toBe(ui);
    expect(values.get('typography-font-letter')).toBe('Georgia, "Times New Roman", serif');
    expect(values.get('typography-font-mono')).toBe('ui-monospace, SFMono-Regular, Menlo, Consolas, monospace');
    expect(values.get('focus-ring-width')).toBe('3px');
    expect(values.get('color-focus-ring')).toBe(file === 'variables.css' ? '#9a7a2e' : '#d4b26a');
  });

  it('keeps maps, letters and all ten printed route swatches light', () => {
    expect(values.get('color-map-ground')).toBe('#edf0e9');
    expect(values.get('color-map-street')).toBe('#dce2d8');
    expect(values.get('color-map-pin')).toBe('#5f5c55');
    expect(values.get('color-letter-paper')).toBe('#fbf8f0');
    expect(values.get('color-letter-ink')).toBe('#5d5541');
    expect(routes).toHaveLength(10);
    expect(new Set(routes).size).toBe(10);
    routes.forEach((hex, i) => expect(values.get(`color-route-${i + 1}`)).toBe(hex));
  });
});

it('uses the light streets for print and the same assignment colors on screen and paper', () => {
  const palette = JSON.parse(read('print-colors.json'));
  for (const file of ['variables.css', 'variables.dark.css']) {
    const css = read(file);
    for (const pin of ['standard', 'short', 'special', 'north-pole']) {
      const key = ('assignment-' + pin).replace(/-(\w)/g, (_, ch) => ch.toUpperCase());
      expect(css).toContain('--tk-dlite-semantic-color-assignment-' + pin + ': ' + palette[key] + ';');
    }
    expect(css).toContain('--tk-dlite-semantic-color-print-green: ' + palette.green + ';');
    expect(css).toContain('--tk-dlite-semantic-color-print-table-fill: ' + palette.tableFill + ';');
  }
  expect(Object.keys(palette.street)).toHaveLength(8);
  for (const [name, hex] of Object.entries(palette.street)) {
    expect(read('variables.css')).toContain('--tk-dlite-semantic-color-street-' + name + ': ' + hex + ';');
  }
  expect(read('variables.dark.css')).not.toContain('--tk-dlite-semantic-color-street-land: ' + palette.street.land);
});

it('keeps all 14 native overrides scoped to macOS and the shared focus thickness intact', () => {
  const mac = read('macos.css');
  const block = mac.match(/html\.mac\s*\{([^}]+)\}/)?.[1] ?? '';
  expect(block.match(/--tk-dlite-semantic-[\w-]+:/g)).toHaveLength(14);
  expect(block).toContain('font-size: 81.25%');
  expect(block).toContain('font-body: -apple-system');
  expect(block).toContain('color-focus-ring: var(--tk-dlite-semantic-color-action-primary)');
  expect(mac).not.toContain('focus-ring-width:');
  expect(mac).not.toContain('--kit-');
});

it('ships the same self-hosted variable font in the app and volunteer guide', () => {
  const asset = path => readFileSync(new URL('../' + path + '/fonts/PlusJakartaSans.ttf', import.meta.url));
  expect(asset('apps/desktop/public').equals(asset('site/assets'))).toBe(true);
});

import colorNames from 'color-name';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';

// Sources for the desktop UI, print renderers, guide, sample app and SVG templates.
// Match literal colors, including alpha, but allow Sass rgba($token, opacity),
// CSS color-mix(), SVG fragment references and sample entry IDs in guide prose.
const hex = /(?<!url\()#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b/i;
const functional = /\b(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch))\((?!\s*(?:var\(|\$santa-))|\bcolor\(\s*(?:srgb|display-p3|xyz|a98-rgb|prophoto-rgb|rec2020)/i;
const names = Object.keys(colorNames).join('|');
const property = String.raw`\b(?:[\w-]*color|background|fill|stroke|outline|border|fillStyle|strokeStyle)\s*[:=]\s*`;
const named = new RegExp(`(?:${property}['"]?|solid\\s+)(?:${names})\\b(?!-)`, 'i');
const quoted = new RegExp(`(?:${property}\\{?\\s*|\\bset(?:Fill|Text|Draw)Color\\(\\s*)['"](?:${names})['"]`, 'i');
const override = /--tk-dlite-[\w-]+\s*:/;

export function violations(path, source) {
  const errors = [];
  const literalName = /\.(?:s?css|html?|svg(?:\.in)?|md)$/.test(path) ? named : quoted;
  const lines = source.replace(/\/\*[\s\S]*?\*\//g, s => s.replace(/[^\n]/g, '')).split('\n');
  lines.forEach((line, i) => {
    if (path.endsWith('.md') && !/(?:style|fill|stroke)=|<style|class="swatch"/i.test(line)) return;
    const found = line.match(hex) ?? line.match(functional) ?? line.match(literalName) ?? line.match(override);
    if (found) errors.push(`${path}:${i + 1}  ${found[0]}`);
  });
  return errors;
}

export function checkSources(outputs) {
  const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--',
    'apps/desktop/src', 'apps/desktop/src-tauri/src', 'apps/desktop/public', 'apps/desktop/index.html',
    'site', 'scripts/brand'], {encoding: 'utf8'}).split('\0');
  const errors = [];
  for (const path of paths) {
    if (!/\.(?:[cm]?[jt]sx?|s?css|html?|svg(?:\.in)?|md|json|rs)$/.test(path) ||
        /\.(test|spec)\.[cm]?[jt]sx?$/.test(path) || outputs.has(path) || !existsSync(path)) continue;
    errors.push(...violations(path, readFileSync(path, 'utf8')));
  }
  if (errors.length) throw new Error('Use dLite roles instead of literal colors or local overrides:\n' + errors.join('\n'));
}

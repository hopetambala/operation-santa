// Copy the same web exports the dLite catalog serves. This is an explicit
// maintenance command. Normal desktop builds read the committed files offline.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {basename} from 'node:path';

const require = createRequire(import.meta.url);
const pkg = 'style-dictionary-dlite-tokens';
const pin = require('../package.json').devDependencies[pkg];
const installed = require(pkg + '/package.json').version;
const locked = require('../package-lock.json').packages['node_modules/' + pkg];
if (!locked?.integrity || locked.version !== installed || (pin !== installed && pin !== locked.resolved)) {
  throw new Error(`Expected an exact, locked ${pkg} dependency. Check the pin and run npm ci.`);
}
const out = new URL('../apps/desktop/src/brand/generated/', import.meta.url);
const paths = [
  'operation-santa/default/variables.css',
  'operation-santa/default/variables.dark.css',
  'custom-media.css',
  'breakpoints.json',
];

// Resolve all four exports before replacing any committed files.
const files = new Map(paths.map(path => [
  basename(path), readFileSync(require.resolve(`${pkg}/web/${path}`)),
]));

// Canvas and PDF fills need plain hex values, even outside a browser.
function routeColors(file) {
  const css = files.get(file).toString('utf8');
  return Array.from({length: 10}, (_, i) => {
    const name = `--tk-dlite-semantic-color-route-${i + 1}`;
    const hex = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, 'i'))?.[1];
    if (!hex) throw new Error(`Missing or invalid ${name} in ${file}`);
    return hex;
  });
}

const routes = routeColors('variables.css');
const darkRoutes = routeColors('variables.dark.css');
if (routes.some((hex, i) => hex !== darkRoutes[i])) {
  throw new Error('Route colors must match in both modes for the light map and printed packets.');
}
files.set('route-colors.json', JSON.stringify(routes, null, 2) + '\n');

mkdirSync(out, {recursive: true});
for (const [name, contents] of files) writeFileSync(new URL(name, out), contents);
console.log(`Copied operation-santa/default from ${pkg} (${pin})`);

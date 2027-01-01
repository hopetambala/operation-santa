/// <reference types="vitest/config" />
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {dliteBreakpoints} from './apps/desktop/dlite-breakpoints.ts';
import {themeColor} from './apps/desktop/src/brand/generated/theme.json';

// HTML meta tags cannot read CSS custom properties.
const theme = {
  name: 'santa-theme-color',
  transformIndexHtml: () => [{tag: 'meta', attrs: {name: 'theme-color', content: themeColor}}],
};
export default defineConfig({root:'apps/desktop',plugins:[react(),theme],css:{postcss:{plugins:[dliteBreakpoints()]}},server:{strictPort:true},build:{outDir:'dist',emptyOutDir:true},
 // Tests live next to the app, the release scripts and the sandbox proof's runner.
 test:{dir:'.',include:['apps/desktop/src/**/*.test.{ts,tsx}','scripts/**/*.test.mjs','e2e/sandbox/*.test.mjs'],
  // saving.test.ts forces garbage collection to prove old season copies are released.
  poolOptions:{forks:{execArgv:['--expose-gc']}}}});

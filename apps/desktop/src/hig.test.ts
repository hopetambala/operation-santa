import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
// Apple's "Designing for macOS": commands live in the menu bar, with shortcuts. Every app menu item the Rust menu builds
// must be handled by the webview, or choosing it does nothing.
const rust=readFileSync(new URL('../src-tauri/src/main.rs',import.meta.url),'utf8');
const main=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');
const ids=[...rust.matchAll(/item\("([a-z_0-9]+)","([^"]+)",(None|Some\("([^"]+)"\))\)/g)].map(m=>({id:m[1],label:m[2],key:m[4]}));
describe('menu bar',()=>{
 it('has the season’s main jobs, Find and the sub-pages',()=>{const have=ids.map(i=>i.id);for(const id of ['new_season','open_season','import','print','lock','find','families','address_review','route_planner','assignment_map','teams','look_up','plan_routes','settings','guide'])expect(have).toContain(id);});
 it('handles every item it builds',()=>{for(const {id} of ids){const handled=main.includes(`id==='${id}'`)||(/^step_\d$/.test(id)&&main.includes('step_1:0'));expect(handled,`menu item ${id} is not handled in main.tsx`).toBe(true);}});
 it('gives the main jobs standard shortcuts, none twice',()=>{const keys=ids.filter(i=>i.key).map(i=>i.key);expect(new Set(keys).size).toBe(keys.length);const key=(id:string)=>ids.find(i=>i.id===id)?.key;expect(key('find')).toBe('CmdOrCtrl+F');expect(key('plan_routes')).toBe('CmdOrCtrl+R');expect(key('settings')).toBe('CmdOrCtrl+,');});
 it('has Full Screen and Bring All to Front',()=>{expect(rust).toMatch(/\.fullscreen\(\)/);expect(rust).toMatch(/\.bring_all_to_front\(\)/);});
});
describe('appearance',()=>{
 it('follows macOS light and dark appearance, with print always light',()=>{const dark=readFileSync(new URL('./brand/generated/variables.dark.css',import.meta.url),'utf8');expect(dark).toMatch(/--tk-dlite-semantic-color-surface-base: #24221f/);const tokens=readFileSync(new URL('./brand/tokens.css',import.meta.url),'utf8');expect(tokens).toMatch(/@import "\.\/generated\/variables\.dark\.css" screen and \(prefers-color-scheme: dark\);/);expect(tokens).toMatch(/color-scheme: light dark;/);expect(tokens).toMatch(/@media print \{ :root \{ color-scheme: light; \} \}/);expect(readFileSync(new URL('../index.html',import.meta.url),'utf8')).toMatch(/name="color-scheme" content="light dark"/);});
});

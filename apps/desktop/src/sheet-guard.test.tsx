// Sheets don't lose edits (UX review of the Import page, Dec 3): Esc, the X, Cancel or a click outside used to drop
// everything typed in the family sheet, letters included.
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {modalLayers} from './ui';
import {blankFamily,blankChild,familyChanged} from './model';

const src=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');

describe('Modal',()=>{
 it('a click outside the sheet does nothing: macOS sheets close only from their own buttons and Esc',()=>{
  const modal=src('./ui.tsx').match(/export function Modal[\s\S]*?\n/)![0];
  expect(modal).toMatch(/className="overlay"/);expect(modal).not.toMatch(/onMouseDown/);
 });
 it('only the topmost sheet answers Esc and Tab, so Esc on "Discard changes?" doesn’t also close the sheet under it',()=>{
  const layers=modalLayers();const a=layers.open(),b=layers.open();
  expect(layers.isTop(a)).toBe(false);expect(layers.isTop(b)).toBe(true);
  layers.close(b);expect(layers.isTop(a)).toBe(true);layers.close(a);
 });
});

describe('Family sheet',()=>{
 const f=()=>({...blankFamily('26001'),name:'Synthetic',children:[{...blankChild('26001-1'),name:'Kid',letter:'Dear Santa'}]});
 it('knows when something changed, letter text and removed children included',()=>{
  const start=f();
  expect(familyChanged(start,structuredClone(start))).toBe(false);
  expect(familyChanged(start,{...start,notes:'call first'})).toBe(true);
  expect(familyChanged(start,{...start,children:[{...start.children[0],letter:'Dear Santa, a bike'}]})).toBe(true);
  expect(familyChanged(start,{...start,children:[]})).toBe(true);
 });
 it('Esc, the X and Cancel ask before discarding changes, with Keep editing first and Discard as the destructive choice',()=>{
  const main=src('./main.tsx');const sheet=main.slice(main.indexOf('function FamilyModal'));
  expect(sheet).toMatch(/onClose=\{requestClose\}/);
  expect(sheet).toMatch(/<Button onClick=\{requestClose\}>Cancel<\/Button>/);
  expect(sheet).toMatch(/Discard changes to \$\{/);
  expect(sheet).toMatch(/<Button primary onClick=\{\(\)=>setAsk\(false\)\}>Keep editing<\/Button>/);
  expect(sheet).toMatch(/<Button danger onClick=\{\(\)=>set\(null\)\}>Discard changes<\/Button>/);
 });
 it('starts fresh for each family it opens',()=>{
  expect(src('./main.tsx')).toMatch(/<FamilyModal key=\{`\$\{family\.isNew\?'new':'edit'\}-\$\{family\.f\.id\}`\}/);
 });
});

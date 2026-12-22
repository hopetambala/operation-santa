import {expect,it} from 'vitest';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {combined,replacement,labelTest} from './printing';
import {issues,snapshot} from './model';
import {demo} from './solver';

async function readPages(bytes:ArrayBuffer){
  const pdf=await getDocument({data:new Uint8Array(bytes),useSystemFonts:false}).promise;
  try {
    const pages=[];
    for(let n=1;n<=pdf.numPages;n++){
      const content=await (await pdf.getPage(n)).getTextContent();
      pages.push(content.items.map(i=>'str' in i?i.str:'').join(' '));
    }
    return pages;
  } finally {await pdf.destroy();}
}

function expandRanges(text:string){
  return text.split(', ').flatMap(range=>{
    const [first,last=first]=range.split('-').map(Number);
    return Array.from({length:last-first+1},(_,offset)=>first+offset);
  });
}

it.each([false,true])('gives the correct sticker pages across routes, duplex %s',async duplex=>{
  const s=demo();
  for(const family of s.families)for(const child of family.children)child.state='approved';
  const routes=s.routes.slice(0,2);
  expect(routes).toHaveLength(2);
  const result=await combined(routes,s,{duplex,includeManifest:duplex});
  const pages=await readPages(result.bytes);
  const stickerPages=expandRanges(result.stickerPages),paperPages=expandRanges(result.paperPages);
  expect(pages.join(' ')).not.toMatch(/\bBAGS\b|\bBAG\b|\d+ bags?\b|Bag \d+ of \d+/);
  const actual=pages.flatMap((page,i)=>page.includes('Bag labels · Avery 5163')?[i+1]:[]);
  expect(stickerPages).toEqual(actual);
  expect(paperPages.every(n=>!actual.includes(n))).toBe(true);
  for(const route of routes){
    const firstLabel=pages.findIndex(page=>page.includes(`Route ${route.number} – Stop`));
    const sheet=pages.findIndex(page=>page.includes(`${route.label} · Route sheet`));
    const manifest=pages.findIndex(page=>page.includes(`${route.label} · Packing manifest`));
    const letter=pages.findIndex(page=>page.includes(`${route.label} · Stop`));
    expect(sheet).toBeGreaterThanOrEqual(1);
    expect(firstLabel).toBeGreaterThan(sheet);
    expect(letter).toBeGreaterThan(firstLabel);
    const lastLabel=pages.findLastIndex(page=>page.includes(`Route ${route.number} – Stop`));
    const range=firstLabel===lastLabel?String(firstLabel+1):`${firstLabel+1}-${lastLabel+1}`;
    const cover=pages.find(page=>page.includes('OPERATION SANTA')&&page.includes(`${route.label} · v`));
    expect(cover).toContain(`stickers · ${firstLabel===lastLabel?'page':'pages'} ${range}`);
    expect(cover).toContain('US Letter · 100% · single-sided');
    expect(cover).toMatch(duplex?/Plain paper · [\d, -]+ · two-sided/:/Plain paper · [\d, -]+ · single-sided/);
    if(duplex){
      expect(manifest).toBeGreaterThan(lastLabel);
      expect(letter).toBeGreaterThan(manifest);
      expect(paperPages.indexOf(letter+1)%2).toBe(0);
    } else {
      expect(manifest).toBe(-1);
      expect(pages[firstLabel-1]).toContain('Route sheet');
      expect(letter).toBe(lastLabel+1);
    }
  }
});

it('keeps the sticker instructions usable for a replacement with no family letters',async()=>{
  const s=demo(),r=s.routes.find(r=>!issues(r,s).length)!;
  s.settings.labelFormat='5160';
  s.prints.push({id:'proof',route:r.number,version:1,at:'now',snapshot:snapshot(r,s)});
  const pages=await readPages((await replacement(r,s)).bytes);
  expect(pages[0]).toContain('Avery 5160 stickers');
  expect(pages.at(-1)).toContain('Bag labels · Avery 5160');
  expect(pages.some(p=>p.includes('Packing manifest')||p.includes('Rudolph Route:'))).toBe(false);
});

it('prints the blank alignment grid without a family-data footer',async()=>{
  const pages=await readPages(await labelTest(demo()));
  expect(pages).toHaveLength(1);
  expect(pages[0]).toContain('slot 10');
  expect(pages[0]).not.toContain('Confidential');
});

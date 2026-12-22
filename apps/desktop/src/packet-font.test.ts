import {expect,it} from 'vitest';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {demo} from './solver';
import {packet} from './printing';
import {issues} from './model';

it('preserves multilingual names, form values and letters on their printed pages', async()=>{
  const season=demo();
  const route=season.routes.find(r=>r.ids.length>1 && !issues(r,season).length)!;
  const family=season.families.find(f=>f.id===route.ids[0])!;
  family.name='López 林';
  const child=family.children[0];
  Object.assign(child,{name:'小雪',age:'Infant (婴儿)',gender:'女',
    clean:'谢谢，圣诞老人（雪）。メリー 크리스마스 José',state:'approved'});
  const {bytes}=await packet(route,season);
  const pdf=await getDocument({data:new Uint8Array(bytes),useSystemFonts:false}).promise;
  try {
    const pages:string[]=[];
    let renderedName=false,renderedLabel=false;
    for(let n=1;n<=pdf.numPages;n++){
      const page=await pdf.getPage(n);
      const content=await page.getTextContent();
      const text=content.items.map(item=>'str' in item?item.str:'').join(' ');
      pages.push(text);
      const isLabel=text.includes('Bag labels · Avery') && text.includes('小雪, Infant');
      const isLetter=text.includes('Family Name: López 林') && text.includes('Letters:');
      if(!isLabel && !isLetter)continue;
      const name=content.items.find(item=>'str' in item && item.str.startsWith('小雪'));
      if(!name || !('str' in name))throw Error('Missing synthetic child name');
      const viewport=page.getViewport({scale:4});
      const factory=pdf.canvasFactory as {create(w:number,h:number):{context:CanvasRenderingContext2D}};
      const {context}=factory.create(viewport.width,viewport.height);
      await page.render({canvasContext:context,viewport}).promise;
      // Each of the two characters has a 1 em advance. Compare the painted
      // silhouettes in their own cells: missing glyphs are blank or identical.
      const [x,baseline]=viewport.convertToViewportPoint(name.transform[4],name.transform[5]);
      const em=Math.round(Math.abs(name.transform[3])*4);
      const painted=(index:number)=>{
        const pixels=context.getImageData(Math.round(x)+index*em,Math.round(baseline-em),em,em).data;
        return Array.from({length:em*em},(_,i)=>pixels[4*i]<130);
      };
      const first=painted(0),second=painted(1);
      expect(first.filter(Boolean).length).toBeGreaterThan(em*em*.04);
      expect(second.filter(Boolean).length).toBeGreaterThan(em*em*.04);
      expect(first.filter((ink,i)=>ink!==second[i]).length).toBeGreaterThan(em*em*.08);
      if(isLabel)renderedLabel=true;
      if(isLetter)renderedName=true;
    }
    expect(renderedName && renderedLabel).toBe(true);
    const letter=pages.find(page=>page.includes('Family Name: López 林') && page.includes('Letters:'));
    expect(letter).toContain(child.clean);
    expect(letter).toContain('婴儿');
    expect(letter).toContain('女');
    expect(pages.some(page=>page.includes('Bag labels · Avery') && page.includes('小雪, Infant (婴儿)'))).toBe(true);
  } finally {await pdf.destroy();}
},30000);

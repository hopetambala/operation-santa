import palette from './brand/generated/print-colors.json';
import {PARENT_NOTES,pdfText} from './merge';
import {Doc,W,M,CW,BOTTOM,GREEN} from './print-document';
import {qaColumns,sortingCategories,type packingList,type qaRoster} from './sorting';

const ink=palette.sortInk,rule=palette.sortRule;
const right=W-M;
export const packingAgeX=148;
type List=ReturnType<typeof packingList>;

// Positions in points on US Letter. Keep every continuation identifiable when sheets get separated.
function write(doc:Doc,x:number,y:number,text:string,size:number,bold=false,color=ink,align:'left'|'right'|'center'='left'){
  const pdf=doc.pdf;
  pdf.setFontSize(size).setTextColor(color).setDrawColor(color).setLineWidth(size/37);
  pdf.text(pdfText(text),x,y,{align,renderingMode:bold?'fillThenStroke':'fill'});
  pdf.setDrawColor(palette.black).setTextColor(palette.black);
}
function line(doc:Doc,y:number,x=M,width=CW,color=rule){
  doc.pdf.setDrawColor(color).setLineWidth(.65).line(x,y,x+width,y).setDrawColor(palette.black);
}

// A shared reference sheet, independent of the season, batch and family packet footer.
export function printToyCategories(doc:Doc){
  doc.newPage();
  const {pdf}=doc;
  const red=palette.sortRed,green=palette.sortGreen,margin=48,top=118,rowHeight=(748-top)/sortingCategories.length;
  pdf.setProperties({title:'Toy categories | Operation Santa'});
  write(doc,margin,50,'OPERATION SANTA',11,true,red);
  write(doc,margin-2,97,'Toy categories',38,true,green);
  // Gift mark in the top right, drawn as vectors for printing.
  pdf.setDrawColor(red).setLineWidth(3).setLineJoin('round');
  pdf.roundedRect(516,65,44,29,2,2).roundedRect(513,55,50,10,2,2).line(538,55,538,94);
  for(const side of [-1,1]){
    pdf.lines([[side,-20,20*side,-16,16*side,-6],[-2*side,5,-8*side,6,-16*side,6]],538,55);
  }
  const border=(y:number)=>pdf.setDrawColor(green).setLineWidth(2).line(margin,y,W-margin,y);
  border(top);
  sortingCategories.forEach((name,i)=>{
    const y=top+i*rowHeight;
    if(i)line(doc,y,margin,W-2*margin);
    write(doc,margin+5,y+rowHeight/2+5,String(i+1).padStart(2,'0'),14,true,green);
    write(doc,margin+52,y+rowHeight/2+7,name,20,true);
  });
  border(top+sortingCategories.length*rowHeight);
  return pdf.output('arraybuffer');
}
function box(doc:Doc,x:number,y:number){
  doc.pdf.setDrawColor(palette.sortCheckbox).setLineWidth(.85).rect(x,y,12,12).setDrawColor(palette.black);
}
function columns(doc:Doc,labels:string[],xs:number[]){
  doc.pdf.setFillColor(palette.tableFill).rect(M,doc.y,CW,21,'F');
  labels.forEach((label,i)=>write(doc,xs[i],doc.y+14,label,10,true,GREEN));
  doc.y+=21;
}
function wrap(doc:Doc,text:string,width:number,size=11):string[]{
  return doc.pdf.setFontSize(size).splitTextToSize(pdfText(text),width);
}
// The packet font lacks pictographs. Wrap with a full-width character for each
// grapheme, then draw just those glyphs using the local system emoji font.
const pictograph=/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u;
function letterLines(doc:Doc,text:string,size=11){
  if(!pictograph.test(text))return wrap(doc,text,CW,size).map(line=>()=>write(doc,M,doc.y+size,line,size));
  const symbols:string[]=[];
  let marker=0x4e00;
  while(text.includes(String.fromCodePoint(marker)))marker++;
  const slot=String.fromCodePoint(marker);
  const segments=new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text);
  const encoded=Array.from(segments,({segment})=>{
    if(!pictograph.test(segment))return segment;
    symbols.push(segment);
    return slot;
  }).join('');
  const lines=wrap(doc,encoded,CW,size);
  let offset=0;
  return lines.map(line=>{
    const parts=line.split(slot);
    const glyphs=symbols.slice(offset,offset+parts.length-1);
    offset+=glyphs.length;
    return ()=>{
      let x=M;
      const pdf=doc.pdf.setFontSize(size);
      for(const [index,part] of parts.entries()){
        if(part)pdf.setTextColor(ink).text(part,x,doc.y+size);
        x+=pdf.getTextWidth(part);
        if(index>=glyphs.length)break;
        const glyph=glyphs[index];
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=72;
        const ctx=canvas.getContext('2d')!;
        ctx.font='56px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.fillText(glyph,36,36,68);
        pdf.addImage(canvas.toDataURL('image/png'),'PNG',x,doc.y+1,size,size,'packing-'+glyph);
        x+=pdf.getTextWidth(slot);
      }
    };
  });
}
function step(doc:Doc,n:number,title:string){
  const y=doc.y+12;
  doc.pdf.setFillColor(GREEN).circle(M+9,y-5,9,'F');
  write(doc,M+9,y-1,String(n),11,true,palette.paper,'center');
  write(doc,M+26,y,title,15,true,GREEN);
  doc.y=y+8;
}

export async function printWishList(doc:Doc,list:List,title:string,pickup:boolean,pull?:string,controlList=false){
  const {id,uploads}=list;
  const day=pickup?'DAY 1 / PICKUP FAMILIES':pull?'DAY 2 / SPECIAL PULL':'DAY 2 / TOY SORTING';
  function page(label:string,detail=list.summary){
    doc.newPage();
    doc.small('OPERATION SANTA / '+day);
    write(doc,right,M,label,11,true,GREEN,'right');
    write(doc,M,105,title,22,true,GREEN);
    write(doc,M,147,'Entry ID',22,true);
    const size=Math.min(40,40*205/doc.pdf.setFontSize(40).getTextWidth(id));
    write(doc,M+101,147,id,size,true);
    write(doc,right,145,detail,13,false,ink,'right');
    line(doc,161,M,CW,GREEN);
    doc.y=179;
  }
  const heading=pull?pull:list.priorityLabel?'Wish list · '+list.priorityLabel:'Wish list';
  function space(h:number){
    if(doc.y+h<=BOTTOM)return false;
    page(heading+' (continued)');
    return true;
  }
  page(heading);
  const first=doc.pages;
  step(doc,1,list.read);
  doc.y+=19;
  if(list.info.length){
    write(doc,M,doc.y+11,PARENT_NOTES,12,true,GREEN);
    doc.y+=20;
    for(const note of list.info)for(const ln of wrap(doc,note,CW)){
      space(16);
      write(doc,M,doc.y+11,ln,11);
      doc.y+=16;
    }
    doc.y+=12;
  }
  // Keep notes, reviewed letters and all of the child's uploaded pages inside Step 1.
  let sectionPage=0;
  for(const row of list.rows)for(const letter of row.letters){
    const lines=letterLines(doc,letter.text);
    const lead=14.3;
    let offset=0;
    while(offset<lines.length){
      const remaining=lines.length-offset;
      const name=row.name+(offset?' (continued)':'');
      const available=CW-doc.pdf.setFontSize(10).getTextWidth(letter.label)-10;
      const nameLines=wrap(doc,name,Math.max(100,available),12);
      if(available<100||nameLines.length>20)throw Error('Check the child name and gender for Entry ID '+id+' before printing.');
      const nameHeight=nameLines.length*18;
      const headingHeight=sectionPage===doc.pages?0:24;
      const whole=24+nameHeight+remaining*lead<=BOTTOM-179;
      if(doc.y+headingHeight+nameHeight+(whole?remaining:Math.min(3,remaining))*lead>BOTTOM)page(heading);
      if(sectionPage!==doc.pages){
        const label=doc.pages===first?'Letters to Santa':'Step 1 · Letters to Santa (continued)';
        write(doc,M,doc.y+11,label,13,true,GREEN);
        if(uploads.length)write(doc,right,doc.y+11,'Uploads follow the letters',10,true,GREEN,'right');
        doc.y+=24;
        sectionPage=doc.pages;
      }
      for(const [index,line] of nameLines.entries()){
        space(18);
        write(doc,M,doc.y+12,line,12,true,GREEN);
        if(index===0)write(doc,right,doc.y+12,letter.label,10,false,palette.sortNote,'right');
        doc.y+=18;
      }
      while(offset<lines.length&&doc.y+lead<=BOTTOM){
        lines[offset++]();
        doc.y+=lead;
      }
      doc.y+=10;
    }
  }
  for(const [i,upload] of uploads.entries()){
    function uploadPage(){
      page(heading);
      write(doc,M,doc.y,'Step 1 · Letters to Santa',11,true,GREEN);
      write(doc,right,doc.y,`Upload ${i+1} of ${uploads.length}`,11,true,GREEN,'right');
      doc.y+=6;
      for(const line of wrap(doc,upload.child+' / '+upload.label,CW,12)){
        space(18);
        write(doc,M,doc.y+12,line,12,true,GREEN);
        doc.y+=18;
      }
      doc.y+=6;
    }
    uploadPage();
    if('hash' in upload)await doc.image(upload.hash,'Entry ID '+id,BOTTOM-doc.y-1);
    else for(const draw of letterLines(doc,upload.text,12)){
      if(doc.y+18>BOTTOM)uploadPage();
      draw();
      doc.y+=18;
    }
  }

  const xs=list.toysPerChild===2?[78,packingAgeX,210,272,385,501]:[78,packingAgeX,210,272,501];
  function familyHeading(){
    write(doc,M,doc.y+12,list.total,11,true);
    doc.y+=21;
    columns(doc,list.columns,xs);
  }
  const rows=list.rows.map(r=>{
    const cells=[r.name,r.age,r.gender,...r.choices].map((text,i)=>wrap(doc,text,xs[i+1]-xs[i]-6));
    const h=Math.max(32,Math.max(...cells.map(c=>c.length))*14+9);
    if(h>BOTTOM-179-42)throw Error('Check the child row for Entry ID '+id+'. It is too tall for one sheet.');
    return {cells,h};
  });
  const questions=list.questions.flatMap(q=>wrap(doc,q,CW,10));
  const qaHeight=controlList?0:30;
  const qaBlock=24+20+wrap(doc,list.stick,CW,12).length*16.2+3+
    wrap(doc,list.bring,CW,11).length*14.85+12+questions.length*15+qaHeight+8;
  const instructions=wrap(doc,list.packing,CW,12);
  const packingHeight=20+instructions.length*16.2+18;
  const block=packingHeight+42+rows.reduce((sum,r)=>sum+r.h,0)+qaBlock;
  if(uploads.length||doc.y+block>BOTTOM)page(heading);
  step(doc,2,pull&&pull!=='Special Purchase'?'Check every child':'Pack the toys');
  for(const ln of instructions){
    space(16.2);
    write(doc,M,doc.y+10.8,ln,12);
    doc.y+=16.2;
  }
  doc.y+=18;
  space(42+(rows[0]?.h??0));
  familyHeading();
  for(const {cells,h} of rows){
    if(space(h))familyHeading();
    cells.forEach((lines,i)=>lines.forEach((ln,j)=>{
      write(doc,xs[i],doc.y+(h-lines.length*14)/2+11+j*14,ln,11,i===0);
    }));
    box(doc,508,doc.y+h/2-6);
    doc.y+=h;
    line(doc,doc.y);
  }
  doc.y+=24;
  space(Math.min(BOTTOM-179,qaBlock-24));
  step(doc,3,list.label);
  doc.text(list.stick,12,{gap:3});
  doc.text(list.bring,11,{gap:12});
  if(questions.length*15+qaHeight+8<=BOTTOM-179){
    space(questions.length*15+qaHeight+8);
    doc.y=Math.max(doc.y,BOTTOM-qaHeight-questions.length*15-20);
  }
  for(const ln of questions){
    space(15);
    write(doc,M,doc.y+10,ln,10,false,palette.sortNote);
    doc.y+=15;
  }
  if(!controlList){
    doc.y+=8;
    space(qaHeight);
    line(doc,doc.y);
    write(doc,M,doc.y+20,'QA initials',11,true,GREEN);
    line(doc,doc.y+22,M+84,110,ink);
    doc.y+=qaHeight;
  }

  doc.numberFamily(first,'Entry ID: '+id);
}

export function printQA(doc:Doc,{sections,rows}:ReturnType<typeof qaRoster>){
  const {pdf}=doc;
  const margin=60,width=W-2*margin;
  function page(title:string){
    doc.newPage();
    write(doc,margin,50,'OPERATION SANTA / TOY SORTING',10,true,GREEN);
    write(doc,W-margin,50,'QA table only',10,true,GREEN,'right');
    line(doc,60,margin,width,GREEN);
    write(doc,margin,95,title,26,true,GREEN);
    line(doc,735,margin,width);
  }
  page('QA Team Checklist');
  doc.y=121;
  for(const {title,items} of sections){
    pdf.setFillColor(palette.sortHeader).rect(margin,doc.y,width,34,'F');
    write(doc,margin+13,doc.y+23,title,16,true,GREEN);
    doc.y+=60;
    for(const item of items){
      pdf.setFillColor(GREEN).circle(margin+18,doc.y-5,2.5,'F');
      for(const ln of wrap(doc,item,width-36,13)){
        write(doc,margin+34,doc.y,ln,13);
        doc.y+=19;
      }
      doc.y+=15;
    }
  }

  // Twenty ordinary rows per sheet. Keep a wrapped name and its initials line together.
  const xs=[70,144,358,425,504],widths=[66,174,60,58];
  const top=159,bottom=719;
  const measured=rows.map(row=>{
    const cells=['#'+row.id,row.name,row.route,row.stop].map((v,i)=>wrap(doc,v,widths[i],12));
    const height=Math.max(...cells.map(cell=>cell.length))*15+13;
    if(height>bottom-top)throw Error('Check the family name and Entry ID. A QA row is too long to fit on one page.');
    return {cells,height};
  });
  let first=0;
  while(first<measured.length){
    let end=first,remaining=bottom-top;
    while(end<measured.length&&measured[end].height<=remaining){
      remaining-=measured[end].height;
      end++;
    }
    page('Master List for QA Info');
    write(doc,margin,122,`Families ${first+1}–${end} of ${rows.length}`,11,true,GREEN);
    write(doc,W-margin,122,'Sorted by Entry ID',10.5,false,GREEN,'right');
    pdf.setFillColor(palette.sortHeader).rect(margin,133,width,26,'F');
    qaColumns.forEach((label,i)=>write(doc,xs[i],150,label.toUpperCase(),10,true,GREEN,i<2?'left':'center'));
    doc.y=top;
    for(const {cells,height} of measured.slice(first,end)){
      const mid=doc.y+height/2;
      cells.forEach((cell,i)=>cell.forEach((ln,j)=>{
        write(doc,xs[i],mid+4+(j-(cell.length-1)/2)*15,ln,12,i===0,i===0?GREEN:ink,i<2?'left':'center');
      }));
      line(doc,mid+6,xs[4]-32,64,palette.sortLine);
      doc.y+=height;
      line(doc,doc.y,margin,width);
    }
    first=end;
  }
}

import {PARENT_NOTES,pdfText} from './merge';
import {plural} from './model';
import {Doc,W,M,CW,BOTTOM,GREEN} from './print-document';
import {PACKING,qaColumns,qaInstructions,toyCategories,type packingList,type qaRoster} from './sorting';

const ink='#161c19',rule='#b9c8bd';
const right=W-M;
type List=ReturnType<typeof packingList>;

// Positions in points on US Letter. Keep every continuation identifiable when sheets get separated.
function write(doc:Doc,x:number,y:number,text:string,size:number,bold=false,color=ink,align:'left'|'right'|'center'='left'){
  const pdf=doc.pdf;
  pdf.setFontSize(size).setTextColor(color).setDrawColor(color).setLineWidth(size/37);
  pdf.text(pdfText(text),x,y,{align,renderingMode:bold?'fillThenStroke':'fill'});
  pdf.setDrawColor('#000').setTextColor('#000');
}
function line(doc:Doc,y:number,x=M,width=CW,color=rule){
  doc.pdf.setDrawColor(color).setLineWidth(.65).line(x,y,x+width,y).setDrawColor('#000');
}

// A shared reference sheet, independent of the season, batch and family packet footer.
export function printToyCategories(doc:Doc){
  doc.newPage();
  const {pdf}=doc;
  const red='#b72539',green='#095749',margin=48,top=118,rowHeight=(748-top)/toyCategories.length;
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
  toyCategories.forEach((name,i)=>{
    const y=top+i*rowHeight;
    if(i)line(doc,y,margin,W-2*margin);
    write(doc,margin+5,y+rowHeight/2+5,String(i+1).padStart(2,'0'),14,true,green);
    write(doc,margin+52,y+rowHeight/2+7,name,20,true);
  });
  border(top+toyCategories.length*rowHeight);
  return pdf.output('arraybuffer');
}
function box(doc:Doc,x:number,y:number){
  doc.pdf.setDrawColor('#34493e').setLineWidth(.85).rect(x,y,12,12).setDrawColor('#000');
}
function columns(doc:Doc,labels:string[],xs:number[]){
  doc.pdf.setFillColor('#e9eee6').rect(M,doc.y,CW,21,'F');
  labels.forEach((label,i)=>write(doc,xs[i],doc.y+14,label,10,true,GREEN));
  doc.y+=21;
}
function wrap(doc:Doc,text:string,width:number,size=11):string[]{
  return doc.pdf.setFontSize(size).splitTextToSize(pdfText(text),width);
}
function step(doc:Doc,n:number,title:string){
  const y=doc.y+12;
  doc.pdf.setFillColor(GREEN).circle(M+9,y-5,9,'F');
  write(doc,M+9,y-1,String(n),11,true,'#fff','center');
  write(doc,M+26,y,title,15,true,GREEN);
  doc.y=y+8;
}

export async function printWishList(doc:Doc,list:List,title:string,pickup:boolean){
  const {id,sections,uploads}=list;
  const day=pickup?'DAY 1 / PICKUP FAMILIES':'DAY 2 / TOY SORTING';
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
  function space(h:number){
    if(doc.y+h<=BOTTOM)return false;
    page('Wish list (continued)');
    return true;
  }
  page('Wish list');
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
  space(146);
  step(doc,2,'Pack the toys');
  doc.text(PACKING,12,{gap:18});
  for(const section of sections){
    const xs=[78,165,220,357,501];
    function bagHeading(){
      write(doc,M,doc.y+12,section.title,12,true,GREEN);
      write(doc,M+94,doc.y+12,section.total,11,true);
      doc.y+=21;
      columns(doc,['Child','Age','First choice','Second choice','Done'],xs);
    }
    const rows=section.rows.map(r=>{
      const cells=[r.name,r.age,r.first,r.second].map((text,i)=>wrap(doc,text,xs[i+1]-xs[i]-6));
      const h=Math.max(sections.length>1?24:32,Math.max(...cells.map(c=>c.length))*14+9);
      return {cells,h};
    });
    // Move a whole bag to the next sheet if it will fit there. Repeat headings for larger bags.
    const height=42+rows.reduce((sum,r)=>sum+r.h,0);
    space(height<=BOTTOM-179?height:42+rows[0].h);
    bagHeading();
    for(const {cells,h} of rows){
      if(space(h))bagHeading();
      cells.forEach((lines,i)=>lines.forEach((ln,j)=>{
        write(doc,xs[i],doc.y+(h-lines.length*14)/2+11+j*14,ln,11,i===0);
      }));
      box(doc,508,doc.y+h/2-6);
      doc.y+=h;
      line(doc,doc.y);
    }
    doc.y+=sections.length>1?12:24;
  }
  space(72);
  step(doc,3,list.label);
  doc.text(list.stick,12,{gap:3});
  doc.text(list.bring,11,{gap:12});
  const questions=list.questions.flatMap(q=>wrap(doc,q,CW,10));
  const qaHeight=30*Math.ceil(sections.length/3);
  if(questions.length*15+qaHeight+8<=BOTTOM-179){
    space(questions.length*15+qaHeight+8);
    doc.y=Math.max(doc.y,BOTTOM-qaHeight-questions.length*15-20);
  }
  for(const ln of questions){
    space(15);
    write(doc,M,doc.y+10,ln,10,false,'#424c46');
    doc.y+=15;
  }
  doc.y+=8;
  for(let i=0;i<sections.length;i+=3){
    space(30);
    line(doc,doc.y);
    write(doc,M,doc.y+20,'QA initials',11,true,GREEN);
    sections.slice(i,i+3).forEach((_,j)=>{
      const x=M+84+j*127;
      write(doc,x,doc.y+20,'Bag '+(i+j+1),11);
      line(doc,doc.y+22,x+45,66,ink);
    });
    doc.y+=30;
  }

  // Only the attached pages follow the checklist. Never duplicate the typed signup response.
  const wishPages=doc.pages-first+1;
  for(const [i,upload] of uploads.entries()){
    const detail=`Letter ${i+1} of ${uploads.length}`;
    page('Letter to Santa',detail);
    if('hash' in upload){
      await doc.image(upload.hash,'Entry ID '+id,BOTTOM-doc.y-1);
    }else{
      for(const ln of wrap(doc,upload.text,CW,12)){
        if(doc.y+18>BOTTOM)page('Letter to Santa (continued)',detail);
        write(doc,M,doc.y+12,ln,12);
        doc.y+=18;
      }
    }
  }
  if(uploads.length){
    const last=doc.pages-first+1;
    const range=last===wishPages+1?'page '+last:`pages ${wishPages+1}–${last}`;
    doc.pdf.setPage(first);
    write(doc,right,191,range,11,false,GREEN,'right');
    doc.pdf.setPage(doc.pages);
  }
  doc.numberFamily(first,'Entry ID: '+id);
}

export function printQA(doc:Doc,roster:ReturnType<typeof qaRoster>){
  const {rows,count,summary}=roster;
  const xs=[78,132,218,292,331,384,452];
  function heading(){
    doc.newPage();
    doc.small('OPERATION SANTA / TOY SORTING');
    write(doc,right,M,'QA table only',11,true,GREEN,'right');
    write(doc,M,113,'Family check-in',24,true,GREEN);
    write(doc,M,141,summary,14,true);
    line(doc,163,M,CW,GREEN);
    doc.y=179;
    if(doc.pages===1){
      for(const text of qaInstructions)doc.text(text,11,{gap:3});
      doc.y+=12;
    }
    columns(doc,qaColumns,xs);
  }
  heading();
  for(const row of rows){
    const names=wrap(doc,row.name||'—',80);
    const ids=wrap(doc,row.id,49,13);
    const h=Math.max(42,14*Math.max(names.length,ids.length)+12,19*Math.ceil(row.bags/3)+9);
    if(doc.y+h+36>BOTTOM)heading();
    const y=doc.y+h/2;
    for(const [i,lines] of [ids,names].entries()){
      lines.forEach((ln,j)=>write(doc,xs[i],y+4+(j-(lines.length-1)/2)*14,ln,i?11:13,!i));
    }
    write(doc,xs[2],y+4,row.stop,11);
    write(doc,xs[3]+8,y+4,String(row.children),12);
    for(let b=0;b<row.bags;b++){
      box(doc,xs[4]+17*(b%3),y-6+19*(Math.floor(b/3)-(Math.ceil(row.bags/3)-1)/2));
    }
    line(doc,y+9,xs[5],49,'#65726b');
    doc.y+=h;
    line(doc,doc.y);
  }
  write(doc,M,doc.y+30,`Checked in  ______ of ${plural(count,'bag')}`,12,true,GREEN);
  write(doc,right,doc.y+30,`QA complete  ______ of ${plural(rows.length,'family','families')}`,12,true,GREEN,'right');
}

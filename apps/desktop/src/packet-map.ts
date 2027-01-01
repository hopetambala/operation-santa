import palette from './brand/generated/print-colors.json';
import {stopMarkers} from './map-markers';
import {colors,roadLine,routeStats,type Route,type Season} from './model';
import {roads,type Point} from './roads/network';

// The exported image fills the 468 pt text column on US Letter.
export const routeMapFont=(width:number)=>Math.ceil(width/468*10.2);

export function routeMap(r:Route,s:Season,w=1200,h=750):string|null {
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  const stops=routeStats(r,s).stops.filter(stop=>stop.firstAtBuilding);
  const pins=[s.settings,...stops.map(({f})=>({lat:f.lat!,lon:f.lon!}))];
  // Outside the bundled regional extract, the route sheet and navigation links stand on their own.
  if(!stops.length||pins.some(p=>p.lat<34.04||p.lat>34.28||p.lon< -118.29||p.lon> -117.91))return null;
  const line=roadLine(r,s);
  const points=[...pins,...(line??[])];
  const lat=points.map(p=>p.lat),lon=points.map(p=>p.lon);
  const south=Math.min(...lat),north=Math.max(...lat),west=Math.min(...lon),east=Math.max(...lon);
  const cos=Math.cos(s.settings.lat*Math.PI/180);
  const span=1.14*Math.max(north-south,(east-west)*cos*h/w,.004);
  const top=(south+north+span)/2,width=span*w/h/cos,left=(west+east-width)/2;
  const xy=(p:Point):[number,number]=>[(p.lon-left)/width*w,(top-p.lat)/span*h];
  ctx.fillStyle=palette.packetPaper;
  ctx.fillRect(0,0,w,h);
  ctx.beginPath();
  const segments=roads().drawStreets(top-span,top,left,left+width,(from,to)=>{
    ctx.moveTo(...xy(from));
    ctx.lineTo(...xy(to));
  });
  if(!segments)return null;
  ctx.lineWidth=2;
  ctx.strokeStyle=palette.packetStreet;
  ctx.stroke();
  const color=colors[Math.max(0,s.routes.indexOf(r))%colors.length];
  if(line){
    ctx.beginPath();
    line.forEach((p,i)=>i?ctx.lineTo(...xy(p)):ctx.moveTo(...xy(p)));
    ctx.lineWidth=7;
    ctx.strokeStyle=color;
    ctx.lineJoin='round';
    ctx.stroke();
  }
  const px=routeMapFont(w),[dx,dy]=xy(pins[0]);
  const occupied=[{x:dx-px,y:dy-px,w:2*px,h:2*px}];
  const marks=stopMarkers(pins.slice(1).map(xy),px,occupied,{x:0,y:0,w,h});
  for(const {anchor,label} of marks){
    occupied.push({x:label[0]-px,y:label[1]-px,w:2*px,h:2*px});
    if(anchor===label)continue;
    ctx.beginPath();
    ctx.moveTo(anchor[0],anchor[1]);
    ctx.lineTo(label[0],label[1]);
    ctx.strokeStyle=color;
    ctx.lineWidth=3;
    ctx.stroke();
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(anchor[0],anchor[1],3,0,2*Math.PI);
    ctx.fill();
  }
  ctx.textBaseline='middle';
  ctx.font=`${px}px sans-serif`;
  marks.forEach(({label:[x,y]},i)=>{
    const name=stops[i].f.street.replace(/^\s*\d+[A-Z]?\s+/i,'').trim();
    if(!name)return;
    const width=ctx.measureText(name).width+12,height=px*1.25;
    for(const [left,top] of [[x+px,y-height/2],[x-px-width,y-height/2],[x-width/2,y+px],[x-width/2,y-px-height]]){
      if(left<0||top<0||left+width>w||top+height>h||
        occupied.some(b=>left<b.x+b.w&&left+width>b.x&&top<b.y+b.h&&top+height>b.y))continue;
      occupied.push({x:left,y:top,w:width,h:height});
      ctx.fillStyle=palette.paper;
      ctx.fillRect(left,top,width,height);
      ctx.fillStyle=palette.packetInk;
      ctx.fillText(name,left+6,top+height/2);
      break;
    }
  });
  ctx.font=`bold ${px}px sans-serif`;
  ctx.textAlign='center';
  marks.forEach(({label:[x,y]},i)=>{
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,px*.85,0,2*Math.PI);
    ctx.fill();
    ctx.strokeStyle=palette.paper;
    ctx.lineWidth=4;
    ctx.stroke();
    ctx.fillStyle=palette.paper;
    ctx.fillText(String(i+1),x,y+1);
  });
  ctx.fillStyle=palette.green;
  ctx.fillRect(dx-px*.95,dy-px*.85,px*1.9,px*1.7);
  ctx.fillStyle=palette.paper;
  ctx.fillText('NP',dx,dy+1);
  return canvas.toDataURL('image/jpeg',.88);
}

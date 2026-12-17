type Box={x:number;y:number;w:number;h:number};
export type MapMark={anchor:number[];label:number[]};
const overlap=(a:Box,b:Box)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
export function stopMarkers(points:number[][],radius:number,reserved:Box[],bounds:Box):MapMark[]{
  const occupied=[...reserved];
  const box=([x,y]:number[]):Box=>({x:x-radius,y:y-radius,w:2*radius,h:2*radius});
  const fits=(label:number[])=>{
    const b=box(label);
    return b.x>=bounds.x&&b.y>=bounds.y&&b.x+b.w<=bounds.x+bounds.w&&
      b.y+b.h<=bounds.y+bounds.h&&!occupied.some(o=>overlap(o,b));
  };
  const marks=points.map(anchor=>({anchor,label:anchor}));
  const displaced:MapMark[]=[];
  // Give every marker a chance to stay on its pin before shifting any
  // labels. Otherwise a single collision can push a whole street off course.
  for(const mark of marks){
    const [x,y]=mark.anchor;
    if(x<bounds.x||y<bounds.y||x>bounds.x+bounds.w||y>bounds.y+bounds.h)continue;
    if(fits(mark.anchor))occupied.push(box(mark.anchor));
    else displaced.push(mark);
  }
  // Search in screen-relative steps. One fixed drawing unit can span
  // hundreds of pixels at house level. A leader joins the label to its pin.
  const step=radius/2,max=Math.ceil(Math.hypot(bounds.w,bounds.h)/step);
  for(const mark of displaced){
    const [x,y]=mark.anchor;
    search:for(let ring=1;ring<=max;ring++){
      const count=4*Math.max(2,ring);
      for(let i=0;i<count;i++){
        const angle=2*Math.PI*i/count;
        const trial=[x+ring*step*Math.cos(angle),y+ring*step*Math.sin(angle)];
        if(fits(trial)){mark.label=trial;break search;}
      }
    }
    occupied.push(box(mark.label));
  }
  return marks;
}

type Box={x:number;y:number;w:number;h:number};
export type MapMark={anchor:number[];label:number[]};
const overlap=(a:Box,b:Box)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
export function stopMarkers(points:number[][],radius:number,reserved:Box[],bounds:Box):MapMark[]{
  const occupied=[...reserved];
  const box=([x,y]:number[]):Box=>({x:x-radius,y:y-radius,w:2*radius,h:2*radius});
  return points.map(anchor=>{
    const [x,y]=anchor;
    if(x<bounds.x||y<bounds.y||x>bounds.x+bounds.w||y>bounds.y+bounds.h)return {anchor,label:anchor};
    const fits=(label:number[])=>{
      const b=box(label);return b.x>=bounds.x&&b.y>=bounds.y&&b.x+b.w<=bounds.x+bounds.w&&
        b.y+b.h<=bounds.y+bounds.h&&!occupied.some(o=>overlap(o,b));
    };
    let label=anchor;
    if(!fits(anchor)){
      // Move the numbered badge only. A leader connects it to the real pin.
      // Search increasing rings, so ordinary street markers stay in place.
      const step=2*radius+1,max=Math.ceil(Math.hypot(bounds.w,bounds.h)/step);
      search:for(let ring=1;ring<=max;ring++){
        const count=8*ring;
        for(let i=0;i<count;i++){
          const angle=2*Math.PI*i/count;
          const trial=[x+ring*step*Math.cos(angle),y+ring*step*Math.sin(angle)];
          if(fits(trial)){label=trial;break search;}
        }
      }
    }
    occupied.push(box(label));return {anchor,label};
  });
}

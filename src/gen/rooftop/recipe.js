// Piece dimensions are plan width (+x), vertical scale and plan depth (+z).
export const piece=(name,x,z,w,h,d,angle=0,more={})=>({kind:'roof.'+name,x,z,w,h,d,angle,...more});
export const TABLES=[[1,1],[1,3],[2,2],[1,4],[2,6],[2,12],[2,24]];
export const tableName=(rows,cols,blue)=>'table'+rows+'x'+cols+(blue?'Poly':'Mono');
export function table(x,z,{w,d,rows=1,cols=4,angle=0,tilt=12,blue=false,frame='silver',y=0}) {
  const rise=Math.max(.025,d*Math.tan(tilt*Math.PI/180));
  return piece(tableName(rows,cols,blue),x,z,w,rise,d,angle,{y,variant:frame==='black'?8:11,table:true});
}
export function mounted(x,z,o) {
  const {w,d,angle=0,height=.65,mount='rack',y=0}=o,c=Math.cos(angle),s=Math.sin(angle);
  const p=table(x,z,{...o,y:y+height}),out=[p];
  if (mount==='flush') {p.flush=true;p.cols=o.cols;return out;}
  // Keep posts on stall boundaries, clear of vehicles. A cross-head bears on the post.
  const car=mount==='carport',v=car?d*.29:0;
  const support=(u,v)=>piece(car?'carportBent':'rackBent',x+c*u-s*v,z+s*u+c*v,car?.32:.13,height-v*p.h/d-.012*p.h,d,angle,{y,post:true,groundMounted:o.groundMounted});
  for (const u of [-w*.46,w*.46]) out.push(support(u,v));
  return out;
}
export function greenhouse(x,z,{bays=1,width=6,length=20,height=3.6,angle=0,form='gable',glazing='glass',doors=true,vents=true}) {
  const out=[],c=Math.cos(angle),s=Math.sin(angle);
  for (let i=0;i<bays;i++) {
    const u=(i-(bays-1)/2)*width,bx=x+c*u,bz=z+s*u;
    out.push(piece(form,bx,bz,width,height,length,angle,{glazing,variant:glazing==='shade'?9:glazing==='poly'?3:11,
      tint:glazing==='poly'?[1.38,1.24,1.13]:glazing==='shade'?[.23,.32,.22]:[.8,1,1.09],base:true}));
    if (doors) out.push(piece('endDoor',bx-s*(length/2+.12),bz+c*(length/2+.12),Math.min(width*.68,3.2),height*.67,.22,angle,{base:true}));
    if (vents) out.push(piece('ridgeVent',bx+c*width*.13,bz+s*width*.13,Math.min(width*.33,1.8),height*.16,length*.68,angle,{lift:height*.97,base:true}));
  }
  return out;
}

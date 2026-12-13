// Shared by footprint tanks and mapped point landmarks. Radial treads
// with a sloped stringer and a rail following the outside of each flight.
import {polygon} from '../buildings/mesh.js';
import {FADE} from '../buildings/shell.js';
import {FINISH,scale} from '../buildings/style.js';

export function tankStairs(sink,x,z,ground,radius,height,seed,colour) {
  const b=sink.near('bldgTrim',FADE.trim),metal=[FINISH.metal,FADE.trim],dark=scale(colour,.68);
  const n=Math.max(1,Math.round(height/.25)),rise=height/n,turn=.28/(radius+.35);
  const inside=.986*radius,outside=radius+.75;
  const quad=(a,c,d,e,tint=colour)=>polygon(b,[a,c,d,e],tint,null,metal);
  const upright=(px,pz,y,c,s)=>{
    const u=s*.024,v=c*.024;
    const a=[px+u,y,pz-v],b=[px-u,y,pz+v],d=[px-u,y+1,pz+v],e=[px+u,y+1,pz-v];
    quad(a,e,d,b);quad(a,b,d,e);
  };
  let c=Math.cos(seed%6),s=Math.sin(seed%6);
  let ix=x+inside*c,iz=z+inside*s,ox=x+outside*c,oz=z+outside*s;
  let px=ox,pz=oz,py=ground;
  upright(px,pz,py,c,s);
  // Short chords at tight radii keep the stringer clear of the shell.
  const span=radius<2.5?3:4;
  for (let k=1;k<=n;k++) {
    const angle=seed%6+k*turn,y=ground+(k-1)*rise;
    c=Math.cos(angle);s=Math.sin(angle);
    const jx=x+inside*c,jz=z+inside*s,ex=x+outside*c,ez=z+outside*s;
    quad([ix,y,iz],[jx,y,jz],[ex,y,ez],[ox,y,oz]);
    quad([ox,y-.04,oz],[ex,y-.04,ez],[jx,y-.04,jz],[ix,y-.04,iz],dark);
    if (k%span===0 || k===n) {
      const top=y+rise;
      quad([px,py-rise-.08,pz],[px,py+.025,pz],[ex,top+.025,ez],[ex,top-rise-.08,ez],dark);
      upright(ex,ez,top,c,s);
      const a=[px,py+.95,pz],b=[px,py+1,pz],d=[ex,top+1,ez],e=[ex,top+.95,ez];
      quad(a,b,d,e);quad(a,e,d,b);
      px=ex;pz=ez;py=top;
    }
    ix=jx;iz=jz;ox=ex;oz=ez;
  }
}

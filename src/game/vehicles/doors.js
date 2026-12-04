// The driver's door cut out of a finished body, and the cabin seen when it opens. Pure; no three.
import {Shell,M} from './shell.js';
import {buildBody,SPECS} from './bodies.js';

/** {body, door, hinge:[x,y,z]}: two shells; the door is in its own frame, hinged at the origin. */
export function splitDoor(type) {
  const whole=buildBody(type,'near'),spec=SPECS[type],half=spec.width/2,d=doorOf(spec);
  const body=new Shell(),door=new Shell(),hinge=[half*.97,d.y0,d.z1];
  const at=v=>[...whole.p.slice(v*3,v*3+3),...whole.n.slice(v*3,v*3+3),...whole.c.slice(v*4,v*4+4),...whole.s.slice(v*3,v*3+3),...whole.u.slice(v*2,v*2+2)];
  // Cut exactly on the door's edges, so the opening is clean whatever the mesh did there.
  const planes=[[0,half*.5,1],[2,d.z0,1],[2,d.z1,-1],[1,d.y0,1],[1,d.y1,-1]]; // axis, where, keep side
  const put=(shell,poly,off)=>{
    const ids=poly.map(v=>shell.vertex(v[0]-off[0],v[1]-off[1],v[2]-off[2],[v[6],v[7],v[8],v[9],v[10],v[11]],v[12],[v[3],v[4],v[5]]));
    ids.forEach((id,k)=>{shell.u[id*2]=poly[k][13];shell.u[id*2+1]=poly[k][14];});
    for (let k=1;k<ids.length-1;k++) shell.tri(ids[0],ids[k],ids[k+1]);
  };
  for (let t=0;t<whole.i.length;t+=3) {
    const tri=[0,1,2].map(k=>at(whole.i[t+k])),under=tri.every(v=>v[6]<.0135 && v[10]>.9);
    let poly=under?null:tri;
    const rest=[];
    for (const [axis,where,side] of planes) {
      if (!poly) break;
      const f=poly.map(v=>(v[axis]-where)*side);
      if (f.every(q=>q>=0)) continue;
      if (f.every(q=>q<=0)) {rest.push(poly);poly=null;break;}
      const keep=[],drop=[];
      for (let k=0;k<poly.length;k++) {
        const a=poly[k],b=poly[(k+1)%poly.length],u=f[k],w=f[(k+1)%poly.length];
        (u>=0?keep:drop).push(a);
        if ((u>=0)!==(w>=0)) {const r=u/(u-w),m=a.map((q,n)=>n===12?q:q+(b[n]-q)*r);keep.push(m);drop.push(m);}
      }
      if (drop.length>2) rest.push(drop);
      poly=keep.length>2?keep:null;
    }
    if (under) put(body,tri,[0,0,0]);
    for (const q of rest) put(body,q,[0,0,0]);
    if (poly) put(door,poly,hinge);
  }
  // Inner skin of the door, a dark card just inside.
  const w=d.z1-d.z0,belt=.42;
  door.box(-.09,.02,-w+.05,-.06,belt,-.05,M.dark);
  door.box(-.15,belt*.55,-w+.2,-.09,belt*.68,-.3,M.black);
  cabin(body,spec,d);
  return {body,door,hinge};
}

/** The driver's door as it is painted (paint.js). */
function doorOf(spec) {
  const {panes}=spec,p=panes.at(-1) ?? [-.2,.9],one=spec.doors===1,boxy=spec.livery==='ambulance' || spec.tractor || spec.panel || spec.cargo;
  return {z0:one?p[0]-(boxy?.07:.045):panes.length>1?(p[0]+panes.at(-2)[1])/2:p[0]-.06,z1:p[1]+.045,y0:spec.clear+.13,y1:Math.min(spec.height-.05,spec.tractor?3:9)};
}

function cabin(S,spec,d) {
  const half=spec.width/2,floor=spec.clear+.06,seat=floor+.3,x=half-.16,zs=(d.z0+d.z1)/2-.18;
  S.box(-x,floor,d.z0-.5,x,floor+.02,d.z1+.1,M.bed);
  S.box(-x-.04,floor,d.z0-.4,-x,seat+.42,d.z1,M.dark); // far door card
  for (const c of [half*.42,-half*.42]) {
    S.box(c-.25,floor,zs-.26,c+.25,seat,zs+.26,M.black);
    S.box(c-.25,seat,zs-.36,c+.25,seat+.6,zs-.24,M.black);
    S.box(c-.13,seat+.62,zs-.36,c+.13,seat+.78,zs-.27,M.black);
  }
  S.box(-x,seat+.1,d.z1-.22,x,seat+.36,d.z1+.04,M.dark);
  S.box(half*.42-.19,seat+.28,d.z1-.34,half*.42+.19,seat+.3,d.z1-.3,M.gloss);
  S.box(half*.42-.19,seat+.05,d.z1-.34,half*.42+.19,seat+.07,d.z1-.3,M.gloss);
  for (const s of [-1,1]) S.box(half*.42+s*.18-.012,seat+.05,d.z1-.34,half*.42+s*.18+.012,seat+.3,d.z1-.3,M.gloss);
  S.box(-x,floor,d.z0-.55,x,seat+.3,d.z0-.45,M.bed);
}

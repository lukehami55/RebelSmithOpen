// Small lots that open straight off a street: no service road leads to them and no map may know them. A pad counts when it
// is as broad as a row of stalls and the lane before it, meets a street, and lies where people park rather than live.
import {insidePolygon,overlaps} from '../../../data/geography.js';
import {project} from '../../../core/line.js';
import {areaOf,rectFrame} from '../../recreation/geometry.js';

const PUBLIC=/^(park|recreation_ground|village_green|school|college|university|schoolyard|stadium|sports_centre|dog_park|playground|garden|beach)$/;
// Longer than this and two tiles would not both see the whole of it.
const LEAST=170,LONG=56,BROAD=5.2;

/** open: 1 m cells well inside pavement; depth: metres to its edge; streets: cells of streets. -> Uint8 of pads, squared to their street. */
export function streetPads(tile,{cols,rows,bounds:[w,n]},open,depth,streets) {
  const out=new Uint8Array(cols*rows),seen=new Uint8Array(cols*rows),v=tile.vectors,stack=[];
  const houses=(v.built ?? v.nearBuildings ?? []).filter(b=>b.area<380),grounds=(v.grounds ?? []).concat(v.land ?? []).filter(p=>PUBLIC.test(p.kind));
  const at=(list,x,z,m)=>list.some(p=>x>p.box[0]-m && x<p.box[2]+m && z>p.box[1]-m && z<p.box[3]+m);
  for (let s=0;s<out.length;s++) {
    if (!open[s] || seen[s]) continue;
    const cells=[];
    let deep=0,touch=0,sx=0,sz=0,i0=cols,i1=0,j0=rows,j1=0;
    stack.push(s);seen[s]=1;
    while (stack.length) {
      const o=stack.pop(),i=o%cols,j=(o-i)/cols;
      cells.push(o);
      deep=Math.max(deep,depth[o]);sx+=i;sz+=j;
      i0=Math.min(i0,i);i1=Math.max(i1,i);j0=Math.min(j0,j);j1=Math.max(j1,j);
      if (i+1<cols && open[o+1] && !seen[o+1]) {seen[o+1]=1;stack.push(o+1);}
      if (i>0 && open[o-1] && !seen[o-1]) {seen[o-1]=1;stack.push(o-1);}
      if (j+1<rows && open[o+cols] && !seen[o+cols]) {seen[o+cols]=1;stack.push(o+cols);}
      if (j>0 && open[o-cols] && !seen[o-cols]) {seen[o-cols]=1;stack.push(o-cols);}
      // Within a few metres of the street.
      if (i+4<cols && streets[o+4] || i>=4 && streets[o-4] || j+4<rows && streets[o+4*cols] || j>=4 && streets[o-4*cols]) touch++;
    }
    if (i1-i0>LONG || j1-j0>LONG || cells.length<LEAST || deep<BROAD || touch<5) continue;
    const x=w+sx/cells.length+.5,z=n+sz/cells.length+.5,home=at(grounds,x,z,0) && grounds.some(p=>overlaps(p.box,[x,z,x,z]) && insidePolygon(x,z,p));
    // Beside houses a broad grey patch is a drive or a roof in shade, unless the map says the place is public.
    if (!home && at(houses,x,z,24) || !home && deep<7) continue;
    for (const o of squared(cells,cols,w,n,v.roads) ?? cells) if (o>=0) out[o]=1;
  }
  return out;
}

/** A pad is laid out square to its street. Crowns and shade bite pieces out of what shows of it: the rectangle says what it is. */
function squared(cells,cols,w,n,roads) {
  let mx=0,mz=0;
  const at=o=>[w+o%cols+.5,n+Math.floor(o/cols)+.5];
  for (const o of cells) {const [x,z]=at(o);mx+=x/cells.length;mz+=z/cells.length;}
  let near=null;
  for (const r of roads) if (!r.bridge && r.cls!=='service' && r.box[0]<mx+60 && r.box[2]>mx-60 && r.box[1]<mz+60 && r.box[3]>mz-60) {const h=project(r.points,mx,mz);if (!near || h.distance<near.distance) near=h;}
  if (!near) return null;
  // Columns along the street, rows away from it: those filled at least half as well as the best.
  const ux=near.dx,uz=near.dz,us=new Map(),vs=new Map(),local=o=>{const [x,z]=at(o);return [Math.round((x-mx)*ux+(z-mz)*uz),Math.round((z-mz)*ux-(x-mx)*uz)];};
  for (const o of cells) {const [u,v]=local(o);us.set(u,(us.get(u) ?? 0)+1);vs.set(v,(vs.get(v) ?? 0)+1);}
  const span=map=>{const top=Math.max(...map.values()),keys=[...map.keys()].filter(k=>map.get(k)>=top*.5);return [Math.min(...keys),Math.max(...keys)];};
  const [u0,u1]=span(us),[v0,v1]=span(vs),area=(u1-u0+1)*(v1-v0+1);
  let inside=0;
  for (const o of cells) {const [u,v]=local(o);if (u>=u0 && u<=u1 && v>=v0 && v<=v1) inside++;}
  if (inside<area*.74 || inside<cells.length*.82) return null;
  const out=[],R=Math.ceil(Math.hypot(u1-u0,v1-v0))+2;
  for (let z=Math.floor(mz-R);z<mz+R;z++) for (let x=Math.floor(mx-R);x<mx+R;x++) {
    const a=x+.5-mx,b=z+.5-mz,u=a*ux+b*uz,v=b*ux-a*uz,i=Math.round(x-w),j=Math.round(z-n);
    if (u>=u0-.5 && u<=u1+.5 && v>=v0-.5 && v<=v1+.5 && i>=0 && i<cols && j>=0) out.push(j*cols+i);
  }
  return out;
}

/** Rows are laid out in the rectangle a pad is, a little inside its curb. */
export function squareRing(ring) {
  const f=rectFrame(ring);
  return areaOf({outer:ring,holes:[]})>f.hu*f.hv*4*.84?f.rect(-f.hu+.7,-f.hv+.7,f.hu-.7,f.hv-.7):ring;
}

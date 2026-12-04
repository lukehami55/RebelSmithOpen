// Where a row read from the photograph alone may stand. Paving says little by itself: plazas, school yards and wide walks
// are paved and show joints at a stall's pitch. A row stands where the map draws a lot, or where hard ground a car wide runs
// from its aisle to a street or service road without crossing a walk or a mapped lot (whose outline the mapper drew to leave
// it out); it never stands on a walk, and a row that starts in a mapped lot ends with it. A sidewalk is crossed only at the
// kerb of a street or service road, where drives cut it; never deep in a campus, nor at a lot's own aisle.
// Read from the map and the hard-ground field only, never from what the planner made.
import {inside,overlaps} from '../../../data/geography.js';
import {createGrid,fillPolygon} from '../raster.js';

const REACH=56,MARGIN=1.5,WALK=1.1,STREET={motorway:7.5,trunk:7,primary:6.5,secondary:6,tertiary:5,residential:4.4,unclassified:4.2,living_street:3.6};
const BLOCK=(2*REACH+1)**2;

/** wide(x,z): the picture shows paving a car wide here. -> {lotAt, walkAt, reaches(points), keep(stalls), rows(stalls)}. */
export function carReach(tile,wide) {
  const box=tile.padded,v=tile.vectors,lots=(v.parkingFar ?? v.parking ?? []).filter(l=>overlaps(l.box,box,MARGIN));
  const grid=createGrid(box,1,Uint8Array),{cols,rows,data}=grid,[w,n]=box;
  // 1 street or service road, 2 lot, 4 walk, 8 sidewalk, 16 beside a street or service road (not an aisle).
  const half=r=>r.width?r.width/2:STREET[r.cls] ?? 3;
  const layer=(bit,draw)=>{const g=createGrid(box,1,Uint8Array);draw(g);for (let i=0;i<data.length;i++) if (g.data[i]) data[i]|=bit;};
  layer(1,g=>{for (const r of v.roads) if (!r.bridge && !r.tunnel && r.cls!=='track' && overlaps(r.box,box,8)) stroke(g,r.points,half(r));});
  layer(16,g=>{for (const r of v.roads) if (!r.bridge && !r.tunnel && r.cls!=='track' && r.service!=='parking_aisle' && overlaps(r.box,box,12)) stroke(g,r.points,half(r)+4);});
  layer(2,g=>{for (const l of lots) fillPolygon(g,[l.outer,...(l.holes ?? [])],1);});
  for (const bit of [4,8]) layer(bit,g=>{for (const p of v.paths ?? []) if (!p.bridge && !p.tunnel && !p.crosswalk && !p.sidewalk===(bit===4) && overlaps(p.box,box,4)) stroke(g,p.points,WALK);});
  const at=(x,z)=>{const i=Math.floor(x-w),j=Math.floor(z-n);return i<0 || j<0 || i>=cols || j>=rows?-1:data[j*cols+i];};
  const lotAt=(x,z)=>{
    for (const l of lots) if (x>l.box[0]-MARGIN && x<l.box[2]+MARGIN && z>l.box[1]-MARGIN && z<l.box[3]+MARGIN)
      for (const [a,b] of [[0,0],[MARGIN,0],[-MARGIN,0],[0,MARGIN],[0,-MARGIN]]) if (inside(x+a,z+b,l.outer) && !(l.holes ?? []).some(h=>inside(x+a,z+b,h))) return true;
    return false;
  };
  const walkAt=(x,z)=>{const c=at(x,z);return c>0 && (c&12) && !(c&3);};
  // Can a car pass this cell? Streets always; lots and walks never; elsewhere hard ground a car wide.
  const pass=new Int8Array(cols*rows).fill(-1);
  const passes=(i,j)=>{
    const o=j*cols+i;
    if (pass[o]>=0) return pass[o];
    const c=data[o];
    return pass[o]=c&1?1:c&6 || c&8 && !(c&16)?0:wide(w+i+.5,n+j+.5)?1:0;
  };
  const seen=new Int32Array(BLOCK),queue=new Int32Array(BLOCK);
  let stamp=0;
  /** From any of these aisle points, along passable cells, to a street within REACH; true where the window ends first. */
  const reaches=points=>{
    stamp++;
    let head=0,tail=0,mx=0,mz=0;
    for (const [x,z] of points) {mx+=x/points.length;mz+=z/points.length;}
    const ci=Math.floor(mx-w),cj=Math.floor(mz-n);
    for (const [x,z] of points) {
      const i=Math.floor(x-w),j=Math.floor(z-n),di=i-ci+REACH,dj=j-cj+REACH;
      if (i<0 || j<0 || i>=cols || j>=rows) return true;
      if (di<0 || dj<0 || di>2*REACH || dj>2*REACH || !passes(i,j)) continue;
      const k=dj*(2*REACH+1)+di;
      if (seen[k]!==stamp) {seen[k]=stamp;queue[tail++]=k;}
    }
    while (head<tail) {
      const k=queue[head++],di=k%(2*REACH+1),dj=(k-di)/(2*REACH+1),i=ci+di-REACH,j=cj+dj-REACH;
      if (data[j*cols+i]&1) return true;
      for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const ni=i+a,nj=j+b,ei=di+a,ej=dj+b;
        if (ni<0 || nj<0 || ni>=cols || nj>=rows) return true;
        if (ei<0 || ej<0 || ei>2*REACH || ej>2*REACH) continue;
        const nk=ej*(2*REACH+1)+ei;
        if (seen[nk]===stamp || !passes(ni,nj)) continue;
        seen[nk]=stamp;queue[tail++]=nk;
      }
    }
    return false;
  };
  const onWalk=p=>[[0,0],[.3,0],[-.3,0]].filter(([f,u])=>walkAt(p.x+p.fx*p.depth*f+p.ux*p.pitch*u,p.z+p.fz*p.depth*f+p.uz*p.pitch*u)).length>=2;
  /** Stalls of one row (or loose stalls) cars can use. */
  const keep=list=>{
    if (!list.length) return list;
    const front=list.flatMap(p=>[2,3.5].map(d=>[p.x-p.fx*(p.depth/2+d),p.z-p.fz*(p.depth/2+d)]));
    const onLot=list.map(p=>lotAt(p.x,p.z)),some=onLot.some(Boolean);
    // On a mapped lot it is reached; off it, its aisle must lead somewhere a car comes from.
    if (!some && !reaches(front)) return [];
    return list.filter((p,k)=>!onWalk(p) && (onLot[k] || !some));
  };
  /** Rows read from the photograph alone, kept where cars can use them; rows along mapped aisles pass. */
  const sort=stalls=>{
    const by=new Map(),ok=new Set();
    for (const p of stalls) {
      if (p.row?.aisle!=null) continue;
      const key=p.row ?? p;
      if (!by.has(key)) by.set(key,[]);
      by.get(key).push(p);
    }
    for (const list of by.values()) for (const p of keep(list)) ok.add(p);
    return stalls.filter(p=>p.row?.aisle!=null || ok.has(p));
  };
  return {lotAt,walkAt,reaches,keep,rows:sort};
}

function stroke(grid,points,half) {
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az) || 1,ux=(bx-ax)/l,uz=(bz-az)/l,a=half*.5;
    fillPolygon(grid,[[[ax-ux*a-uz*half,az-uz*a+ux*half],[bx+ux*a-uz*half,bz+uz*a+ux*half],[bx+ux*a+uz*half,bz+uz*a-ux*half],[ax-ux*a+uz*half,az-uz*a-ux*half]]],1);
  }
}

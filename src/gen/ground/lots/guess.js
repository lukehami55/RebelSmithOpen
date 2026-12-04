// Rows nobody can see but a lot must have: worn paint, tree shade, dark or missing pictures.
// Each guess offers stalls {x,z,fx,fz,ux,uz,pitch,depth,score}; the planner refuses what does not fit.
import {project,samples} from '../../../core/line.js';
import {insidePolygon,overlaps} from '../../../data/geography.js';
import {DEPTH} from './rows.js';
import {comesNear} from './stalls.js';
import {settled} from './aisles.js';
const PITCH=2.75,AISLE=7.2;
/** Do at least so many of a list show? Asked no further than it takes to know: each answer reads the picture. */
function enough(list,shows,least) {
  let hits=0;
  for (let i=0;i<list.length;i++) {
    if (hits>=least) return true;
    if (hits+list.length-i<least) return false;
    if (shows(list[i])) hits++;
  }
  return hits>=least;
}
const areaOf=ring=>Math.abs(ring.reduce((s,[x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];return s+x*b-a*z;},0))/2;

/** Both sides of every mapped parking aisle, slanted as the stalls seen along it are. */
export function guessAisles({tile,aisles,raw,seenNear,seenList,slanted,shows,decided},offer) {
  for (const aisle of aisles) {
    if (aisle.length<9 || !overlaps(aisle.box,tile.padded)) continue;
    // What opens onto this aisle: {s, lean (along travel), pitch, depth}.
    const own=[];
    for (const q of seenList(aisle.box,12)) {
      const h=project(aisle.points,q.x,q.z),nx=(q.x-h.x)/(h.distance || 1),nz=(q.z-h.z)/(h.distance || 1),square=q.fx*nx+q.fz*nz;
      if (h.distance<11 && square>.5) own.push({s:h.s,lean:q.fx*h.dx+q.fz*h.dz,square,pitch:q.pitch,depth:q.depth,angled:q.angled});
    }
    const sides=new Map([[1,[]],[-1,[]]]);
    for (const p of samples(aisle.points,.69)) {
      let model=null;
      for (const o of own) {const l=Math.abs(o.s-p.s);if (l<42 && (!model || l<model.l)) model={...o,l};}
      const angled=Boolean(model?.angled);
      if (!model && slanted(p.x,p.z)) continue;
      const pitch=angled?model.pitch:PITCH;
      // Lines fall on a lattice of the aisle itself.
      if (Math.abs(p.s/pitch-Math.round(p.s/pitch))>.126) continue;
      for (const side of [1,-1]) {
        const nx=-p.dz*side,nz=p.dx*side,fx=angled?nx*model.square+p.dx*model.lean:nx,fz=angled?nz*model.square+p.dz*model.lean:nz,depth=angled?model.depth:DEPTH,d=angled?AISLE*.42+depth*model.square/2:AISLE/2+DEPTH/2;
        const x=p.x+nx*d,z=p.z+nz*d;
        let hard=0;
        for (const f of [-2,-.7,.7,2]) for (const r of [-.8,.8]) hard+=raw(x+fx*f+p.dx*r,z+fz*f+p.dz*r);
        if (hard>=5 && !settled(decided,p.x,p.z,nx,nz)) sides.get(side).push({x,z,fx,fz,ux:p.dx,uz:p.dz,pitch,depth,score:.3,angled});
      }
    }
    // A lane is mapped as an aisle more often than it is one: some stall along a side must show. A side the aisle reader
    // (aisles.js) has looked at is settled already.
    for (const list of sides.values()) if (enough(list,shows,Math.max(1,list.length*.09))) list.forEach(offer);
  }
}

/** Nose to nose with a row that was seen, where an aisle is mapped on the far side. */
export function guessPartners({set,nearEdges,raw},offer) {
  for (const p of set.list()) {
    if (!p.seen) continue;
    const x=p.x+p.fx*p.depth,z=p.z+p.fz*p.depth;
    let aisle=false;
    for (const e of nearEdges(x+p.fx*6,z+p.fz*6,5)) {
      if (e.service!=='parking_aisle') continue;
      const h=project(e.points,x,z);
      if (h.distance>4.4 && h.distance<8.6 && (h.x-x)*p.fx+(h.z-z)*p.fz>3 && Math.abs(h.dx*p.ux+h.dz*p.uz)>.9) aisle=true;
    }
    if (aisle && raw(x,z)+raw(x+p.fx*1.6,z+p.fz*1.6)+raw(x-p.fx*1.6,z-p.fz*1.6)>0) offer({x,z,fx:-p.fx,fz:-p.fz,ux:p.ux,uz:p.uz,pitch:p.pitch,depth:p.depth,score:.35,angled:p.angled});
  }
}

export function dominantAngle(ring) {
  const bins=new Float64Array(90);
  ring.forEach(([x,z],i)=>{
    const [a,b]=ring[(i+1)%ring.length],l=Math.hypot(a-x,b-z);
    if (l<1) return;
    const deg=((Math.atan2(b-z,a-x)*180/Math.PI)%90+90)%90;
    for (let k=-2;k<=2;k++) bins[(Math.round(deg)+k+90)%90]+=l*(3-Math.abs(k));
  });
  let best=0;
  bins.forEach((v,i)=>{if (v>bins[best]) best=i;});
  // Rows run the longer way.
  const t=best*Math.PI/180,[u0,v0,u1,v1]=extent(ring,t);
  return u1-u0>=v1-v0?t:t+Math.PI/2;
}
export function extent(ring,t) {
  const c=Math.cos(t),s=Math.sin(t);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const [x,z] of ring) {const u=x*c+z*s,v=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  return [u0,v0,u1,v1];
}

/** Mapped lots where no row was read nearby: perimeter rows, then double rows between aisles. */
export function guessLots({tile,seenNear,raw},offer) {
  // A row never noses onto a street.
  const roads=tile.vectors.roads.filter(r=>!r.bridge && r.cls!=='service'),street=(x,z)=>roads.some(r=>overlaps(r.box,[x-9,z-9,x+9,z+9]) && comesNear(r.points,x,z,8.5));
  for (const lot of [...tile.vectors.parking,...(tile.lotRead?.pads ?? [])]) {
    if (!overlaps(lot.box,tile.padded) || areaOf(lot.outer)<150) continue;
    const t=dominantAngle(lot.outer),c=Math.cos(t),s=Math.sin(t),[u0,v0,u1,v1]=extent(lot.outer,t),depth=v1-v0,rows=[];
    if (depth<DEPTH+5) rows.push([(v0+v1)/2,1]);
    else {
      rows.push([v0+.6+DEPTH/2,-1],[v1-.6-DEPTH/2,1]);
      const inner=depth-2*(DEPTH+.6)-AISLE,n=Math.floor(inner/(DEPTH*2+AISLE)+.25),pitch=n>0?inner/n:0;
      for (let k=0;k<n;k++) {
        const mid=v0+.6+DEPTH+AISLE+pitch*k+(pitch-AISLE)/2;
        rows.push([mid-DEPTH/2,1],[mid+DEPTH/2,-1]);
      }
    }
    const count=Math.floor((u1-u0-1.2)/PITCH),start=(u0+u1)/2-count*PITCH/2;
    rows.forEach(([v,dir],i)=>{
      for (let k=0;k<count;k++) {
        const u=start+(k+.5)*PITCH,x=u*c-v*s,z=u*s+v*c;
        if (raw(x,z)<1 && raw(x-s*2,z+c*2)<1 || !insidePolygon(x,z,lot) || seenNear(x,z,34) || street(x-s*dir*DEPTH*.75,z+c*dir*DEPTH*.75)) continue;
        offer({x,z,fx:-s*dir,fz:c*dir,ux:c,uz:s,pitch:PITCH,depth:DEPTH,score:.22-i*.001});
      }
    });
  }
}

/** Along the straight edges of mapped lots: cars nose up to a curb wherever a lane leaves them room. */
export function guessEdges({tile,raw,shows,open},offer) {
  const pads=tile.lotRead?.pads ?? [],roads=tile.vectors.roads.filter(r=>!r.bridge && r.cls!=='service');
  // Noses away from the street it opens on.
  const back=(a,b,nx,nz)=>{let near=null;const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;for (const r of roads) if (overlaps(r.box,[x-70,z-70,x+70,z+70])) {const h=project(r.points,x,z);if (!near || h.distance<near.distance) near=h;}return near && ((near.x-x)*nx+(near.z-z)*nz)/(near.distance || 1)<-.8;};
  for (const lot of [...tile.vectors.parking,...pads]) {
    if (!overlaps(lot.box,tile.padded)) continue;
    const ring=lot.outer,n=ring.length;
    for (let i=0;i<n;i++) {
      const a=ring[i],b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l<11) continue;
      const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,side=insidePolygon((a[0]+b[0])/2-uz*2,(a[1]+b[1])/2+ux*2,lot)?1:-1,nx=uz*side,nz=-ux*side,count=Math.floor((l-.6)/PITCH),list=[];
      for (let k=0;k<count;k++) {
        const s=l/2+(k+.5-count/2)*PITCH,x=a[0]+ux*s-nx*(DEPTH/2+.25),z=a[1]+uz*s-nz*(DEPTH/2+.25);
        if (![1.2,3,4.8,6].every(d=>open(x-nx*(DEPTH/2+d),z-nz*(DEPTH/2+d))) || open(x+nx*(DEPTH/2+3),z+nz*(DEPTH/2+3)) || raw(x,z)<1) continue;
        list.push({x,z,fx:nx,fz:nz,ux,uz,pitch:PITCH,depth:DEPTH,score:.28});
      }
      // A pad beside a street has one row at least, across its back.
      const across=pads.includes(lot) && back(a,b,nx,nz);
      if (list.length>=4 && (across || enough(list,shows,list.length*.2))) list.forEach(offer);
    }
  }
}

/** Lots with neither outline nor aisles: rows laid off the walls of the shops they serve, a fire lane first. */
export function guessWalls({tile,seenNear,raw,shows},offer) {
  for (const b of tile.vectors.nearBuildings) {
    if (b.area<380 || b.minHeight>2) continue;
    const ring=b.outer,cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2;
    const walls=ring.map((a,i)=>({a,e:ring[(i+1)%ring.length]})).map(w=>({...w,l:Math.hypot(w.e[0]-w.a[0],w.e[1]-w.a[1])})).filter(w=>w.l>16).sort((p,q)=>q.l-p.l).slice(0,4);
    for (const {a,e,l} of walls) {
      const ux=(e[0]-a[0])/l,uz=(e[1]-a[1])/l;
      let nx=-uz,nz=ux;
      if ((cx-a[0])*nx+(cz-a[1])*nz>0) {nx=-nx;nz=-nz;}
      for (let k=0;k<3;k++) for (const [extra,dir] of [[0,1],[DEPTH,-1]]) {
        const off=10.2+k*(DEPTH*2+AISLE)+extra+DEPTH/2,reach=Math.min(24,off*.6),count=Math.floor((l+reach*2)/PITCH);
        const list=[];
        for (let q=0;q<count;q++) {
          const s=(q+.5)*PITCH-reach,x=a[0]+ux*s+nx*off,z=a[1]+uz*s+nz*off;
          if (raw(x,z)<1 || raw(x+nx*2,z+nz*2)<1 || raw(x-nx*2,z-nz*2)<1 || seenNear(x,z,40)) continue;
          list.push({x,z,fx:nx*dir,fz:nz*dir,ux,uz,pitch:PITCH,depth:DEPTH,score:.15-k*.01});
        }
        // A delivery alley is as broad as a row and its lane: some line or car must show.
        if (enough(list,shows,Math.max(2,list.length*.2))) list.forEach(offer);
      }
    }
  }
}

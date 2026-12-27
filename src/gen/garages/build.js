// A parking structure assembled from its recipe (plan.js): sloped decks you can drive, spandrels or cable rails at
// every deck edge, columns, stair and lift cores, the street door with its clearance bar, paint, lights and parked cars.
// The shell is drawn at every distance; paint, lights, rails, cars and the inside walls only near.
import {polygon} from '../buildings/mesh.js';
import {FINISH} from '../buildings/style.js';
import {frame as makeFrame} from '../buildings/poly.js';
import {rng,hashPoint} from '../../core/rng.js';
import {deckParking} from './occupancy.js';
import {fixedOf} from '../../core/fixed.js';
import {DEPTH,PITCH,SLAB,SPANDREL,bayStalls,endY,groundReach,planFlat,planGarage,rampY} from './plan.js';
import {flatFloors,flatShell} from './flat.js';
import {CLEAR,cutPolygon,overPassage,passagesOf} from './passage.js';

export const NEAR=170;
const WHITE=[.86,.86,.83],YELLOW=[.85,.62,.1];
const RECESS=[.16,.16,.155];
const PAINTS=[[.74,.75,.76],[.012,.012,.014],[.09,.095,.1],[.34,.35,.36],[.02,.045,.14],[.24,.012,.014]];


/**
 * Where a garage stands and how it climbs: {g (plan.js recipe), f (frame), floor, W(u,v,y)} or null. Only what every tile
 * knows alike goes in: the footprint, the mapped height and storeys, the roads, the raw elevation lattice.
 */
export function layoutOf(p,tile) {
  const ring=p.reg.ring,b=p.b ?? {},f0=p.reg.frame,options={levels:b.levels || 0,height:b.height || 0};
  // Bays run the long way; the door is at the end whose deck lies on the ground, so that end faces the street.
  let best=null;
  // The ramped garage where it fits, else level decks (flat.js).
  for (const plan of [planGarage,planFlat]) {
    for (const turn of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
      const f=makeFrame(f0.cx,f0.cz,f0.angle+turn),g=plan(ring.map(q=>f.local(...q)),options);
      if (!g || g.swap) continue;
      const score=doorScore(g,f,tile);
      if (!best || score<best.score-1e-6) best={g,f,score};
    }
    if (best) break;
  }
  if (!best) return null;
  const {g,f}=best;
  // A ramped deck can advertise its opening only where a street or drive
  // actually reaches it. Closed shells and disconnected decks stay unsigned.
  if (!g.flat && best.score<=4) {
    const [x,z]=f.world(g.entrance.u-2,g.entrance.v);
    g.entrance.connected=tile.surfaceAt && /^(road|driveway|parking)$/.test(tile.surfaceAt(x,z));
  }
  // The ground floor lies at the street door, read where every tile the garage covers holds the lattice.
  const [dx,dz]=common(f.world(g.u0-2,g.entrance.v),ring),floor=(tile.rawHeight ?? tile.height)(dx,dz);
  // Streets mapped through the footprint pass under it (passage.js).
  const passages=passagesOf(ring,tile.vectors?.roads);
  // Level decks are not cut about a street through them: such a garage stays the closed shell.
  if (g.flat && passages.length) return null;
  return {g,f,floor,ring,W:(u,v,y)=>{const [x,z]=f.world(u,v);return [x,floor+y,z];},passages};
}
const TILE=256,HALO=64;
/** The nearest point to (x,z) inside the padded windows of every tile the footprint touches. */
function common([x,z],ring) {
  let w=Infinity,n=Infinity,e=-Infinity,s=-Infinity;
  for (const [a,c] of ring) {w=Math.min(w,a);e=Math.max(e,a);n=Math.min(n,c);s=Math.max(s,c);}
  const x0=Math.floor(e/TILE)*TILE-HALO+1,x1=(Math.floor(w/TILE)+1)*TILE+HALO-1,z0=Math.floor(s/TILE)*TILE-HALO+1,z1=(Math.floor(n/TILE)+1)*TILE+HALO-1;
  if (x0>x1 || z0>z1) return [(w+e)/2,(n+s)/2];
  return [Math.max(x0,Math.min(x1,x)),Math.max(z0,Math.min(z1,z))];
}

/** The shell of a garage, into the buildings sink: edges, columns, cores, the door, lamps. Its decks are floorsOf, made by every tile it covers. */
export function buildGarage(sink_,p,tile,floor_,fh_,colour) {
  const lay=layoutOf(p,tile);
  if (!lay) return false;
  const {g,f,W,floor}=lay;
  // Nothing stands on a street that passes under: below the clear height every piece over it is left out, decks are cut beside it.
  mask=lay.passages.length?{list:lay.passages,y:floor+CLEAR}:null;
  const sink=mask?Object.assign(Object.create(sink_),{raw:sink_,colliders:{push:c=>{if (!solidOver(c)) sink_.colliders.push(c);}},
    instance:(kind,x,y,z,...rest)=>{if (!(y<mask.y && overPassage(mask.list,x,z))) sink_.instance(kind,x,y,z,...rest);}}):sink_;
  try {return (lay.g.flat?flatShell:shellOf)(sink,lay,tile,colour);} finally {mask=null;}
}
let mask=null;
const lowOver=pts=>{
  if (!mask || !pts.some(q=>q[1]<mask.y)) return false;
  const n=pts.length,c=pts.reduce((a,q)=>[a[0]+q[0]/n,a[2]+q[2]/n],[0,0]);
  return overPassage(mask.list,c[0],c[1]) || pts.some((q,i)=>{const r=pts[(i+1)%n];return overPassage(mask.list,q[0],q[2]) || overPassage(mask.list,(q[0]+r[0])/2,(q[2]+r[2])/2);});
};
const solidOver=c=>mask && c.y0<mask.y && (c.type==='cylinder'?overPassage(mask.list,c.x,c.z):lowOver(c.ring.map(([x,z])=>[x,c.y0,z])));
const cutOf=(pts,list=mask?.list,y=mask?.y)=>list?.length && pts.some(q=>q[1]<y)?cutPolygon(pts,list):{pieces:[pts],cuts:[]};
/** The flat and sloped deck pieces of a garage, [u0,u1,v0,v1,y0,y1] (y0 at u0, y1 at u1), floors and undersides alike. */
function deckQuads(g) {
  const {u0,u1,end}=g,a=u0+end,z=u1-end,out=[];
  for (let k=0;k<g.levels;k++) for (const [b,bay] of g.bays.entries()) out.push([a,z,bay.v0,bay.v1,rampY(g,b,k,a),rampY(g,b,k,z)]);
  const reach=groundReach(g);
  for (const [b,bay] of g.bays.entries()) if (b%2) out.push([a,reach,bay.v0,bay.v1,0,0]);
  for (let k=0;k<=g.levels;k++) {
    out.push([u0,a,g.v0,g.v1,endY(g,0,k),endY(g,0,k)]);
    if (k<g.levels) out.push([z,u1,g.v0,g.v1,endY(g,1,k),endY(g,1,k)]);
  }
  return out;
}
const quadOf=(W,[ua,ub,va,vb,y0,y1])=>[W(ua,va,y0),W(ub,va,y1),W(ub,vb,y1),W(ua,vb,y0)];
function shellOf(sink,lay,tile,colour) {
  const {g,f,W,floor}=lay;
  const out=(du,dv)=>{const [x,z]=f.dir(du,dv);return [x,0,z];},UP=[0,1,0],DOWN=[0,-1,0];
  const random=rng(hashPoint(...fixedOf(f.cx,f.cz,tile.origin),191)),cable=random()<.3,id=sink.owner;
  const shell=sink.buf('bldgTrim'),inner=sink.near('bldgTrim',NEAR),concrete=[FINISH.concrete,0],dim=[FINISH.concrete,NEAR],lamp=[FINISH.lamp,NEAR];
  // Precast panels take the finish; slabs, columns and cores are bare concrete whatever the facade.
  const brick=colour[0]>colour[2]*1.5,tone=brick?colour:[.42,.41,.385],bare=[.3,.3,.29],under=[.087,.092,.098];
  const top=g.levels*g.fh;
  const ceil=(u0,u1,v0,v1,y0,y1)=>{for (const q of cutOf([W(u0,v0,y0-SLAB),W(u0,v1,y0-SLAB),W(u1,v1,y1-SLAB),W(u1,v0,y1-SLAB)]).pieces) face(shell,q,under,concrete,DOWN,true);};
  const {u0,u1,v0,v1,end}=g,a=u0+end,z=u1-end;
  // Undersides of the decks (the decks themselves: floorsOf).
  for (let k=0;k<g.levels;k++) for (const bay of g.bays) ceil(a,z,bay.v0,bay.v1,rampY(g,g.bays.indexOf(bay),k,a),rampY(g,g.bays.indexOf(bay),k,z));
  const reach=groundReach(g),odd=g.bays.filter((_,b)=>b%2);
  for (let k=1;k<=g.levels;k++) ceil(u0,a,v0,v1,endY(g,0,k),endY(g,0,k));
  for (let k=0;k<g.levels;k++) ceil(z,u1,v0,v1,endY(g,1,k),endY(g,1,k));
  // The void under the first lap of the second bay, where nobody could stand: walled off, roofed by the lap.
  const yr=rampY(g,1,0,reach)-SLAB;
  for (const bay of odd) {
    face(shell,[W(reach,bay.v0,0),W(reach,bay.v1,0),W(reach,bay.v1,yr),W(reach,bay.v0,yr)],tone,concrete,out(-1,0));
    sink.colliders.push({type:'prism',kind:'building',ring:[[reach,bay.v0],[reach+.25,bay.v0],[reach+.25,bay.v1],[reach,bay.v1]].map(([u,v])=>f.world(u,v)),y0:floor-.4,y1:floor+yr});
  }
  // Deck edges along the long sides: lap by lap at the outside, and guard walls on each side of the spine.
  const edges=[];
  const last=g.bays.length-1;
  for (let k=-1;k<g.levels;k++) for (const [b,bay] of g.bays.entries()) {
    if (k<0 && !(b%2)) continue;
    const ub=k<0?reach:z,ya=k<0?0:rampY(g,b,k,a),yb=k<0?0:rampY(g,b,k,z);
    for (const [v,o] of [[bay.v0,-1],[bay.v1,1]]) {
      const outside=b===0 && o<0 || b===last && o>0;
      edges.push({ua:a,ub,v,o,ya,yb,spine:!outside});
    }
  }
  for (let k=0;k<=g.levels;k++) {
    for (const [v,o] of [[v0,-1],[v1,1]]) edges.push({ua:u0,ub:a,v,o,ya:endY(g,0,k),yb:endY(g,0,k)});
    if (k<g.levels) for (const [v,o] of [[v0,-1],[v1,1]]) edges.push({ua:z,ub:u1,v,o,ya:endY(g,1,k),yb:endY(g,1,k)});
  }
  for (const e of edges) if (e.spine) spine(sink,inner,W,out,e,dim);else rail(sink,shell,W,out,e,tone,concrete,cable);
  // Plinth: below the lowest deck all round, so nothing shows beneath a lap from outside, and nobody walks under one.
  const lowA=u=>u<a?0:u>z?endY(g,1,0):rampY(g,0,0,u),lowB=last%2?u=>u<reach?0:u>z?endY(g,1,0):rampY(g,1,0,u):lowA;
  plinth(sink,shell,W,out,u0,u1,v0,-1,lowA,tone,concrete);
  plinth(sink,shell,W,out,u0,u1,v1,1,lowB,tone,concrete);
  plinth(sink,shell,W,out,v0,v1,u1,1,()=>endY(g,1,0),tone,concrete,true);
  // Under the first lap of the first bay, seen from the ground deck beside it: solid.
  for (const [b,bay] of g.bays.entries()) if (!(b%2)) for (const [v,o] of [[bay.v0,-1],[bay.v1,1]]) {
    if (b===0 && o<0 || b===last && o>0) continue;
    for (let u=a;u<reach-.1;u+=4) {const u2=Math.min(reach,u+4);face(inner,[W(u,v,0),W(u2,v,0),W(u2,v,rampY(g,0,0,u2)-SLAB),W(u,v,rampY(g,0,0,u)-SLAB)],tone,dim,out(0,o));}
  }
  // Short ends: across the whole width at every flat deck, but for the street door.
  const door=g.entrance;
  for (let k=0;k<=g.levels;k++) for (const [u,o,y] of [[u0,-1,endY(g,0,k)],...(k<g.levels?[[u1,1,endY(g,1,k)]]:[])]) {
    const gaps=k===0 && (door.end?o>0:o<0)?[[door.v-door.width/2,door.v+door.width/2]]:[];
    let from=v0;
    for (const [ga,gb] of [...gaps,[v1,v1]]) {
      if (ga-from>.3) endRail(sink,shell,W,out,u,from,ga,o,y,tone,concrete,cable);
      from=gb;
    }
  }
  // A deck cut beside a passage ends in a wall over the street.
  for (const q of deckQuads(g)) for (const [s,t] of cutOf(quadOf(W,q),mask?.list,mask?.y+SLAB).cuts) {
    const l=Math.hypot(t[0]-s[0],t[2]-s[2]) || 1,nx=(t[2]-s[2])/l,nz=-(t[0]-s[0])/l,wall=[[s[0],s[1]-.55,s[2]],[t[0],t[1]-.55,t[2]],[t[0],t[1]+SPANDREL,t[2]],[s[0],s[1]+SPANDREL,s[2]]];
    for (const o of [1,-1]) face(shell,wall,tone,concrete,[o*nx,0,o*nz],true);
    sink.raw.colliders.push({type:'prism',kind:'building',ring:[[s[0],s[2]],[t[0],t[2]],[t[0]+nx*.25,t[2]+nz*.25],[s[0]+nx*.25,s[2]+nz*.25]],y0:Math.min(s[1],t[1])-.55,y1:Math.max(s[1],t[1])+SPANDREL});
  }
  for (const [u,v] of g.columns) column(sink,shell,W,f,u,v,-.4,top+SPANDREL-.05,bare,concrete);
  for (const [c0,d0,c1,d1] of g.cores) core(sink,shell,W,f,out,c0,d0,c1,d1,top+3.2,bare,concrete);
  entrance(sink,inner,W,f,door,g,lamp,dim);
  // Light poles on the roof deck, on the spines between bays: they light the decks below too after dark (render/lamps.js).
  const top_=g.levels-1;
  for (let b=1;b<g.bays.length;b++) {
    const v=g.bays[b].v0;
    for (let u=a+4;u<z;u+=24) {
      const y=Math.max(rampY(g,b-1,top_,u),rampY(g,b,top_,u)),[x,,zz]=W(u,v,y),[dx,dz]=f.dir(1,0);
      sink.instance('lamp.lot',x,floor+y,zz,Math.atan2(dx,dz));
      sink.colliders.push({type:'cylinder',kind:'post',x,z:zz,r:.18,y0:floor+y,y1:floor+y+7.8});
    }
  }
  // Lamps hang under each deck over the aisles.
  for (let k=-1;k<g.levels-1;k++) for (const b of g.bays.keys()) {
    if (k<0 && !(b%2)) continue;
    const bay=g.bays[b],vc=(bay.v0+bay.v1)/2;
    for (let u=a+6;u<(k<0?reach:z)-4;u+=BAYSTEP) {
      const over=(k<0?rampY(g,1,0,u):rampY(g,b,k+1,u))-SLAB;
      box(inner,(s,yy,o)=>W(u+s,vc+o,yy),-.6,.6,over-.12,over-.04,-.15,.15,[1,.96,.86],lamp,'u');
    }
  }
  return true;
}
const BAYSTEP=16.8;

/**
 * The decks, their paint and the cars parked on them, for the part of a garage inside bounds: {meshes, instances, colliders}.
 * Every tile a garage covers makes its own part, so the ground under a wheel is always the tile's own.
 */
export function floorsOf(lay,p,tile,bounds,id) {
  if (lay.g.flat) return flatFloors(lay,p,tile,bounds,id);
  const {g,f,W,floor}=lay,{u0,u1,v0,v1,end}=g,a=u0+end,z=u1-end,inside=(x,z2)=>x>=bounds[0] && x<bounds[2] && z2>=bounds[1] && z2<bounds[3];
  const decks=new Surface('apron'),paint=new Surface('paint'),occupant=deckParking(tile,g);
  const list=lay.passages ?? [],clear=floor+CLEAR,over=(x,y,z2)=>list.length>0 && y<clear && overPassage(list,x,z2);
  for (const q of deckQuads(g)) for (const piece of cutOf(quadOf(W,q),list,clear+SLAB).pieces) decks.clipped(piece,bounds);
  const reach=groundReach(g);
  const instances=[],colliders=[],park=parkOf(p),sink={instance:(...q)=>instances.push(q),colliders};
  // Which garage a car is in, the same from every tile (fleet.js: cars under a deck are not drawn far off unless the eye is at the garage).
  const garage=2+hashPoint(...fixedOf(f.cx,f.cz,tile.origin),197)%8388608;
  for (let k=-1;k<g.levels;k++) for (const b of g.bays.keys()) {
    if (k<0 && !(b%2)) continue;
    for (const s of bayStalls(g,b,k)) {
      const [x,,zz]=W(s.u,s.v,0),y=k<0?0:rampY(g,b,k,s.u),lean=k<0?0:(rampY(g,b,k,s.u+1)-rampY(g,b,k,s.u-1))/2;
      if (!inside(x,zz) || over(x,floor+y,zz)) continue;
      stallPaint(paint,W,s,y,lean);
      const random=occupant(x,zz,k,k===g.levels-1,s);
      if (random) parkCar(sink,W,f,{...s,y,lean,garage,spine:s.fv<0?b>0:b<g.bays.length-1,under:k<g.levels-1},park,random);
    }
    const bay=g.bays[b],vc=(bay.v0+bay.v1)/2,dir=b%2?-1:1;
    for (let u=a+6;u<(k<0?reach:z)-4;u+=BAYSTEP) {const [x,,zz]=W(u,vc,0);if (inside(x,zz) && !over(x,floor+(k<0?0:rampY(g,b,k,u)),zz)) arrow(paint,W,u,vc,(k<0?0:rampY(g,b,k,u))+.012,dir);}
  }
  const floors=decks.packet(id),out={meshes:[floors,paint.packet(id)].filter(Boolean),colliders,instances:[]};
  // The way up, for tools that drive it.
  if (floors) floors.garage={cx:f.cx,cz:f.cz,angle:f.angle,floor,fh:g.fh,levels:g.levels,u0,u1,end,v:g.bays.map(q=>(q.v0+q.v1)/2),door:{u:g.entrance.u,end:0}};
  if (instances.length) out.instances.push({kind:'car.parked',count:instances.length,data:Float32Array.from(instances.flatMap(([,x,y,z,yaw,sx,sy,sz,v,c,e])=>[x,y,z,yaw,sx,sy,sz,v,...c,e]))});
  return out;
}

/** How far the door end lies from a street or lane (the roads every tile reads alike): less is better. */
function doorScore(g,f,tile) {
  const [x,z]=f.world(g.u0-6,g.entrance.v);
  let best=60;
  for (const r of tile.vectors.roads ?? []) if (!r.bridge && !r.tunnel && !/motorway|trunk/.test(r.cls) && r.box[0]<x+60 && r.box[2]>x-60 && r.box[1]<z+60 && r.box[3]>z-60)
    for (let i=1;i<r.points.length;i++) best=Math.min(best,segment(x,z,r.points[i-1],r.points[i]));
  return best;
}
function segment(x,z,[ax,az],[bx,bz]) {
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)):0;
  return Math.hypot(x-ax-dx*t,z-az-dz*t);
}

/** A low wall along a deck edge, sloped with it: precast panels, or posts and cables. */
export function rail(sink,b,W,out,{ua,ub,v,o,ya,yb},colour,extra,cable) {
  const n=Math.max(1,Math.round((ub-ua)/8.4)),O=out(0,o),I=out(0,-o);
  for (let i=0;i<n;i++) {
    const s0=ua+(ub-ua)*i/n,s1=ua+(ub-ua)*(i+1)/n,y0=ya+(yb-ya)*i/n,y1=ya+(yb-ya)*(i+1)/n,w0=v-o*.2,w1=v;
    if (cable) {
      // A deep edge beam, steel posts every bay third, cables between.
      face(b,[W(s0,w1,y0-.6),W(s1,w1,y1-.6),W(s1,w1,y1+.35),W(s0,w1,y0+.35)],colour,extra,O);
      face(b,[W(s0,w0,y0+.35),W(s0,w1,y0+.35),W(s1,w1,y1+.35),W(s1,w0,y1+.35)],colour,extra,[0,1,0]);
      face(b,[W(s0,w0,y0),W(s1,w0,y1),W(s1,w0,y1+.35),W(s0,w0,y0+.35)],RECESS,extra,I);
      for (let t=0;t<3;t++) {const s=s0+(s1-s0)*t/3,y=y0+(y1-y0)*t/3;box(b,(q,yy,r)=>W(s+q,w1-.1+r,yy),-.05,.05,y+.35,y+SPANDREL,-.05,.05,[.28,.29,.3],extra,'d');}
      for (const h of [.55,.7,.85,1]) face(b,[W(s0,w1-.1,y0+h),W(s1,w1-.1,y1+h),W(s1,w1-.1,y1+h+.02),W(s0,w1-.1,y0+h+.02)],[.22,.22,.23],extra,O);
    } else {
      face(b,[W(s0,w1,y0-.55),W(s1,w1,y1-.55),W(s1,w1,y1+SPANDREL),W(s0,w1,y0+SPANDREL)],colour,extra,O);
      face(b,[W(s0,w0,y0),W(s1,w0,y1),W(s1,w0,y1+SPANDREL),W(s0,w0,y0+SPANDREL)],RECESS,extra,I);
      face(b,[W(s0,w0,y0+SPANDREL),W(s0,w1,y0+SPANDREL),W(s1,w1,y1+SPANDREL),W(s1,w0,y1+SPANDREL)],colour,extra,[0,1,0]);
    }
    // Thick outward: nothing fast slips through a thin wall between two steps.
    sink.colliders.push({type:'prism',kind:'building',ring:[W(s0,w0,0),W(s1,w0,0),W(s1,w1+o*.6,0),W(s0,w1+o*.6,0)].map(q=>[q[0],q[2]]),y0:W(0,0,Math.min(y0,y1)-.4)[1],y1:W(0,0,Math.max(y0,y1)+SPANDREL)[1]});
  }
}
/** A wall from below the ground up to under the lowest deck, along u at v (or along v at u when across). */
function plinth(sink,b,W,out,ua,ub,v,o,low,colour,extra,across=false) {
  const n=Math.max(1,Math.round((ub-ua)/4)),P=(s,y)=>across?W(v,s,y):W(s,v,y);
  for (let i=0;i<n;i++) {
    const s0=ua+(ub-ua)*i/n,s1=ua+(ub-ua)*(i+1)/n,h0=(across?low():low(s0))-.55,h1=(across?low():low(s1))-.55;
    if (Math.max(h0,h1)<.02) continue;
    face(b,[P(s0,-.6),P(s1,-.6),P(s1,Math.max(-.6,h1)),P(s0,Math.max(-.6,h0))],colour,extra,across?out(o,0):out(0,o));
    sink.colliders.push({type:'prism',kind:'building',ring:[P(s0,0),P(s1,0)].flatMap(q=>[q]).concat([across?W(v-o*.2,s1,0):W(s1,v-o*.2,0),across?W(v-o*.2,s0,0):W(s0,v-o*.2,0)]).map(q=>[q[0],q[2]]),y0:W(0,0,-.6)[1],y1:W(0,0,Math.max(h0,h1))[1]});
  }
}
/** Across a flat end, from va to vb. */
function endRail(sink,b,W,out,u,va,vb,o,y,colour,extra,cable) {
  const F=(s,v,yy)=>W(u-o*s,v,yy),O=out(o,0),I=out(-o,0);
  face(b,[F(0,va,y-.6),F(0,vb,y-.6),F(0,vb,y+(cable?.35:SPANDREL)),F(0,va,y+(cable?.35:SPANDREL))],colour,extra,O);
  if (cable) {
    face(b,[F(0,va,y+.35),F(.2,va,y+.35),F(.2,vb,y+.35),F(0,vb,y+.35)],colour,extra,[0,1,0]);
    for (let v=va+1.4;v<vb;v+=2.8) box(b,(q,yy,r)=>F(.1+q,v+r,yy),-.05,.05,y+.35,y+SPANDREL,-.05,.05,[.28,.29,.3],extra,'d');
    for (const h of [.55,.7,.85,1]) face(b,[F(.1,va,y+h),F(.1,vb,y+h),F(.1,vb,y+h+.02),F(.1,va,y+h+.02)],[.22,.22,.23],extra,O);
  } else {
    face(b,[F(.2,va,y),F(.2,vb,y),F(.2,vb,y+SPANDREL),F(.2,va,y+SPANDREL)],RECESS,extra,I);
    face(b,[F(0,va,y+SPANDREL),F(.2,va,y+SPANDREL),F(.2,vb,y+SPANDREL),F(0,vb,y+SPANDREL)],colour,extra,[0,1,0]);
  }
  sink.colliders.push({type:'prism',kind:'building',ring:[F(-.6,va,0),F(-.6,vb,0),F(.2,vb,0),F(.2,va,0)].map(q=>[q[0],q[2]]),y0:W(0,0,y-.4)[1],y1:W(0,0,y+SPANDREL)[1]});
}
/** Guard wall on one bay's edge of the spine, at that bay's own height. Near only; always solid. */
function spine(sink,b,W,out,{ua,ub,v,o,ya,yb},extra) {
  const n=Math.max(1,Math.round((ub-ua)/8.4)),w=v-o*.32,grey=[.55,.55,.53];
  for (let i=0;i<n;i++) {
    const s0=ua+(ub-ua)*i/n,s1=ua+(ub-ua)*(i+1)/n,y0=ya+(yb-ya)*i/n,y1=ya+(yb-ya)*(i+1)/n;
    face(b,[W(s0,w,y0),W(s1,w,y1),W(s1,w,y1+.95),W(s0,w,y0+.95)],grey,extra,out(0,-o));
    face(b,[W(s0,w,y0),W(s1,w,y1),W(s1,w,y1+.95),W(s0,w,y0+.95)],grey,extra,out(0,o));
    sink.colliders.push({type:'prism',kind:'building',ring:[W(s0,w-.1,0),W(s1,w-.1,0),W(s1,w+o*.45,0),W(s0,w+o*.45,0)].map(q=>[q[0],q[2]]),y0:W(0,0,Math.min(y0,y1)-.2)[1],y1:W(0,0,Math.max(y0,y1)+.95)[1]});
  }
}
export function column(sink,b,W,f,u,v,y0,y1,colour,extra) {
  box(b,(s,yy,o)=>W(u+s,v+o,yy),-.3,.3,y0,y1,-.3,.3,colour,extra,'d');
  sink.colliders.push({type:'prism',kind:'post',ring:[[u-.3,v-.3],[u+.3,v-.3],[u+.3,v+.3],[u-.3,v+.3]].map(([a,c])=>f.world(a,c)),y0:W(0,0,y0)[1],y1:W(0,0,y1)[1]});
}
/** A stair and lift core at a corner, a storey over the roof deck, with a strip of glass up the lift. */
export function core(sink,b,W,f,out,u0,v0,u1,v1,y1,colour,extra) {
  box(b,(s,yy,o)=>W(s,o,yy),u0,u1,-.4,y1,v0,v1,colour,extra,'d');
  const side=v0<0?-1:1,v=side<0?v0-.02:v1+.02;
  face(b,[W(u0+1,v,.3),W(u0+2.6,v,.3),W(u0+2.6,v,y1-1),W(u0+1,v,y1-1)],[.08,.1,.12],[FINISH.glass,0],out(0,side));
  sink.colliders.push({type:'prism',kind:'building',ring:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([a,c])=>f.world(a,c)),y0:W(0,0,-.4)[1],y1:W(0,0,y1)[1]});
}
/** A striped clearance bar and a ticket reader tucked against the stair core.
 * Keep the drive-through opening free even on the narrowest level decks. */
export function entrance(sink,b,W,f,door,g,lamp,extra) {
  const o=door.end?1:-1,u=door.u-o*.6,h=2.15,v0=door.v-door.width/2,v1=door.v+door.width/2,paintFinish=[FINISH.paint,NEAR];
  box(b,(s,yy,q)=>W(u+s,q,yy),-.08,.08,h,h+.16,v0+.2,v1-.2,YELLOW,paintFinish);
  for (const v of [v0+.4,v1-.4]) box(b,(s,yy,q)=>W(u+s,q,yy),-.012,.012,h+.16,g.fh-SLAB,v-.012,v+.012,[.2,.2,.2],extra);
  const dark=[.035,.036,.04],front=u+o*.087,out=[f.c*o,0,f.s*o];
  if (door.connected) {
    // Flush blue P over the entry, entirely within the shallowest beam.
    const patch=(a,z,y,h,c,d)=>{
      const at=(t,h)=>W(door.u+o*d,door.v+t,g.fh+h);
      face(b,[at(a,y),at(z,y),at(z,h),at(a,h)],c,paintFinish,out);
    };
    patch(-.43,.43,-.55,.31,[.015,.08,.32],.03);
    for (const [a,z,y,h] of [[-.19,-.08,-.42,.17],[-.08,.19,.065,.17],[-.08,.19,-.17,-.065],[.085,.19,-.065,.065]]) patch(a,z,y,h,WHITE,.042);
  }
  for (let v=v0+.28;v<v1-.51;v+=.52) face(b,[W(front,v,h),W(front,v+.19,h),W(front,v+.3,h+.16),W(front,v+.11,h+.16)],dark,paintFinish,out);
  const ug=door.u-o*2.6,F=(s,y,q)=>W(ug+s,v0+q,y);
  box(b,F,-.22,.22,0,1.28,-.36,-.035,YELLOW,paintFinish,'d');
  // A bezel, LCD, ticket slot and call button, all on the aisle face.
  const [dx,dz]=f.dir(0,1),panel=(x,y,w,h,z,c,finish=paintFinish)=>
    face(b,[F(x,y,z),F(x+w,y,z),F(x+w,y+h,z),F(x,y+h,z)],c,finish,[dx,0,dz]);
  panel(-.17,.81,.34,.41,-.03,dark);
  panel(-.128,1.036,.256,.133,-.024,[.33,.72,.61],lamp);
  panel(-.09,1.084,.137,.024,-.019,dark);
  panel(-.13,.914,.2,.055,-.024,[.36,.37,.38]);
  panel(-.11,.93,.16,.021,-.019,[.008,.009,.01]);
  panel(.097,.917,.045,.045,-.024,[.63,.19,.052],lamp);
  panel(-.16,.22,.32,.01,-.03,dark);
  sink.colliders.push({type:'prism',kind:'post',ring:[[-.22,-.36],[.22,-.36],[.22,0],[-.22,0]].map(([a,c])=>f.world(ug+a,v0+c)),y0:W(0,0,0)[1],y1:W(0,0,1.28)[1]});
  box(b,(s,yy,q)=>W(door.u-o*1.2+s,q,yy),-.25,.25,g.fh-SLAB-.3,g.fh-SLAB-.05,door.v-.8,door.v+.8,[1,.95,.85],lamp,'u');
}
export function stallPaint(paint,W,s,y,lean) {
  // Lines on both sides of the stall, along fv, sloping with the deck.
  const h=DEPTH/2,yy=u=>y+lean*(u-s.u)+.015;
  for (const side of [-1,1]) {
    const u=s.u+side*PITCH/2;
    paint.quad(W(u-.05,s.v-h,yy(u-.05)),W(u+.05,s.v-h,yy(u+.05)),W(u+.05,s.v+h,yy(u+.05)),W(u-.05,s.v+h,yy(u-.05)),WHITE);
  }
}
function arrow(paint,W,u,v,y,dir) {
  const P=(f,r)=>W(u+dir*f,v+r,y);
  paint.quad(P(-1.3,-.07),P(.4,-.07),P(.4,.07),P(-1.3,.07),WHITE);
  paint.tri(P(.4,-.34),P(1.35,0),P(.4,.34),WHITE);
}
export function parkCar(sink,W,f,c,park,random) {
  // A 5.3 m bay cannot accommodate full-size pickups or panel vans. Reserve
  // room for a possible minivan in the SUV class, away from the central rail.
  const du=(random()-.5)*.25,jitter=random()-.5,nose=random()<.75?1:-1,r=random();
  const t=c.spine?(r<.61?0:1):r<.37?0:r<.54?1:2;
  const centre=t===0?.125:t===1?-.01:.12; // half of how much longer the rears are (specs.js)
  const dv=nose*centre+(c.spine?-.11:0)+jitter*(t===1?.58:t===2?.09:c.spine?.1:.31);
  const [x,y,z]=W(c.u+du,c.v+c.fv*dv,c.y+du*c.lean),[dx,dz]=f.dir(0,c.fv*nose);
  const paintColour=PAINTS[Math.floor(random()*PAINTS.length)];
  // Cars face across a ramp, so its grade is lateral in the vehicle frame.
  sink.instance('car.parked',x,y,z,Math.atan2(dx,dz),c.garage ?? 1,park,c.under?2:1,t,paintColour,Math.atan(c.lean)*c.fv*nose);
  const [ax,az]=f.dir(1,0);
  sink.colliders.push({type:'prism',kind:'car',y0:y-.2,y1:y+1.5,ring:[[-2.2,-.88],[2.2,-.88],[2.2,.88],[-2.2,.88]].map(([a,b])=>[x+dx*a+ax*b,z+dz*a+az*b])});
}
/** Whose cars: 4 work, 5 shop, 2 home (fleet.js HERE), from what the garage serves. */
export function parkOf(p) {
  const n=`${p.biz?.anchor?.text ?? ''} ${p.f?.name ?? ''}`.toLowerCase();
  if (/apartment|residen|condo|tower/.test(n)) return 2;
  if (/mall|shop|retail|center|store|market/.test(n)) return 5;
  return 4;
}

/** A flat face turned toward `out` (a world direction), whatever order its corners came in. */
export function face(b,pts,colour,extra,out,raw=false) {
  if (!raw && lowOver(pts)) return;
  let nx=0,ny=0,nz=0;
  for (let i=0;i<pts.length;i++) {const a=pts[i],c=pts[(i+1)%pts.length];nx+=(a[1]-c[1])*(a[2]+c[2]);ny+=(a[2]-c[2])*(a[0]+c[0]);nz+=(a[0]-c[0])*(a[1]+c[1]);}
  polygon(b,nx*out[0]+ny*out[1]+nz*out[2]<0?pts.slice().reverse():pts,colour,null,extra);
}
/** A box in the garage frame: F(s,y,o) -> world point. Every face looks away from the middle. */
export function box(b,F,s0,s1,y0,y1,o0,o1,colour,extra,skip='') {
  const c=F((s0+s1)/2,(y0+y1)/2,(o0+o1)/2),q=(pts,key)=>{
    if (skip.includes(key)) return;
    const m=pts.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4,a[2]+p[2]/4],[0,0,0]);
    face(b,pts,colour,extra,[m[0]-c[0],m[1]-c[1],m[2]-c[2]]);
  };
  q([F(s0,y0,o1),F(s1,y0,o1),F(s1,y1,o1),F(s0,y1,o1)],'f');q([F(s0,y0,o0),F(s1,y0,o0),F(s1,y1,o0),F(s0,y1,o0)],'b');
  q([F(s0,y0,o0),F(s0,y0,o1),F(s0,y1,o1),F(s0,y1,o0)],'l');q([F(s1,y0,o0),F(s1,y0,o1),F(s1,y1,o1),F(s1,y1,o0)],'r');
  q([F(s0,y1,o0),F(s1,y1,o0),F(s1,y1,o1),F(s0,y1,o1)],'u');q([F(s0,y0,o0),F(s1,y0,o0),F(s1,y0,o1),F(s0,y0,o1)],'d');
}

/** Triangles of one ground-kit material, for the decks and their paint. */
export class Surface {
  constructor(material) {this.material=material;this.p=[];this.n=[];this.c=[];this.i=[];}
  vertex(q,n,c) {this.p.push(q[0],q[1],q[2]);this.n.push(n[0],n[1],n[2]);this.c.push(...(c ?? [1,1,1]));return this.p.length/3-1;}
  quad(a,b,c,d,colour) {this.tri(a,b,c,colour);this.tri(a,c,d,colour);}
  /** A flat polygon cut to a box in plan, its heights carried along the cut. */
  clipped(pts,[w,n,e,s],colour) {
    for (const [axis,limit,keep] of [[0,w,1],[0,e,-1],[2,n,1],[2,s,-1]]) {
      const out=[];
      for (let i=0;i<pts.length;i++) {
        const p=pts[i],q=pts[(i+1)%pts.length],dp=(p[axis]-limit)*keep,dq=(q[axis]-limit)*keep;
        if (dp>=0) out.push(p);
        if (dp>=0!==dq>=0) {const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]);}
      }
      pts=out;
      if (pts.length<3) return;
    }
    for (let i=1;i<pts.length-1;i++) this.tri(pts[0],pts[i],pts[i+1],colour);
  }
  /** Always facing up. */
  tri(a,b,c,colour) {
    const n=normal(a,b,c),k=[a,b,c].map(q=>this.vertex(q,n,colour)),raw=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if (raw>0) this.i.push(k[0],k[1],k[2]);else this.i.push(k[0],k[2],k[1]);
  }
  packet(id) {
    if (!this.i.length) return null;
    const position=new Float32Array(this.p),bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for (let k=0;k<position.length;k+=3) for (let a=0;a<3;a++) {bounds[a]=Math.min(bounds[a],position[k+a]);bounds[a+3]=Math.max(bounds[a+3],position[k+a]);}
    const paint=this.material==='paint';
    return {material:this.material,position,normal:Int16Array.from(this.n,v=>Math.round(v*32767)),uv:null,color:paint?Uint8Array.from(this.c,v=>Math.round(v*255)):null,
      index:position.length/3>65535?new Uint32Array(this.i):new Uint16Array(this.i),castShadow:!paint,receiveShadow:true,lod:'all',bounds,onDeck:true,
      parts:id?[{id,start:0,count:this.i.length}]:undefined};
  }
}
function normal(a,b,c) {
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  if (y<0) {x=-x;y=-y;z=-z;}
  const l=Math.hypot(x,y,z) || 1;
  return [x/l,y/l,z/l];
}

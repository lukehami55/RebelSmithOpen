// Plan: driving ranges and golf entertainment venues, as recreation recipes.
//   Venue: three floors of open hitting bays along the outfield face of the mapped building, a closed back for the kitchen and the
//   lounge, stairs at the ends, an outfield of artificial turf with round targets in rings of colour, netting on tall poles all round.
//   Range: a tee line of stalls at the club end, yardage boards at true distance from the hitting line, target greens with flags,
//   balls lying out on the grass, a picker cart, and netting only where the range ends near a street, a lot or a building.
import {hashString,rng} from '../../core/rng.js';
import {areaOf,boundsOf,circleRing,cut,depthInside,insideShape,lineDistance,rectFrame,ringDistance,yawZ} from '../recreation/geometry.js';
import {readRanges,YARD} from './read.js';
import {buildVenue,netRun,venueSolids} from './build.js';
import {readOutfield} from './read-venue.js';
import {planMiniGolf} from './minigolf.js';

const base=(kind,id,o={})=>({kind,id:String(id),sport:'golf',regions:[],paint:[],pieces:[],fences:[],...o});
// Targets of a venue outfield: yards out from the bays, metres across, radius, colour.
const TARGETS=[[25,0,5,'red'],[55,-22,6,'yellow'],[60,21,6,'green'],[95,0,8,'blue'],[125,-30,8.5,'orange'],[130,28,8.5,'white'],[165,0,10,'purple'],[200,-10,11,'red']];
// Scheme whose last slot is that colour (flags and target rims take the last slot).
const FLAG={red:0,yellow:6,green:15,blue:16,orange:13,white:18,purple:19};

export function planRanges(tile) {
  const {venues,ranges}=readRanges(tile),out=[],reach=tile.padded.map((q,i)=>i<2?q-60:q+60),near=outer=>{const b=boundsOf(outer);return b[0]<reach[2] && b[2]>reach[0] && b[1]<reach[3] && b[3]>reach[1];};
  for (const v of venues) if (near([...v.outfield.outer,...(v.building?.outer ?? [])])) out.push(...venue(v,tile));
  for (const r of ranges) if (near(r.outer)) out.push(range(r,tile));
  out.push(...planMiniGolf(tile));
  return out.filter(Boolean);
}

function venue(v,tile) {
  // Everything of the outfield is laid out in the frame of play (v out from the bays' side, 0 there), the same in every tile.
  const f=v.field,random=rng(hashString(`venue ${v.id}`)),out=[],front=0;
  // The outfield, less the building, in artificial turf of two greens, laid in strips across the line of play.
  const field={outer:v.outfield.outer,holes:[]},turf=v.building?cut(field,{outer:v.building.outer,holes:[]}):[field],deg=Math.round(Math.atan2(f.uz,f.ux)*180/Math.PI);
  const r=base('golf',`venue ${v.id}`,{part:'venue',level:false,pads:[],regions:turf.map(q=>({kind:'green',...q,finish:'venue-rough'}))});
  // Targets, sand and the lighter turf where the picture shows them; the usual layout only where there is no picture.
  const seen=readOutfield(tile,v),band=d=>['red','yellow','green','blue','orange','white','purple'][Math.max(0,Math.min(6,Math.floor((d/YARD-10)/30)))];
  const targets=seen?.targets.length>2?seen.targets.map(t=>{const d=f.local(t.x,t.z)[1]-front;return {x:t.x,z:t.z,R:Math.min(15,t.r),colour:band(d)};}):
    TARGETS.map(([yards,across,R,colour])=>{const [x,z]=f.at(across,front+yards*YARD);return {x,z,R,colour};});
  if (seen) {
    // What the picture shows on the roof of the bays is no part of the turf.
    const off=q=>v.building?cut({outer:q.outer,holes:q.holes ?? []},{outer:v.building.outer,holes:[]}).filter(p=>areaOf(p)>4):[q];
    for (const q of seen.light.flatMap(off)) r.regions.unshift({kind:'green',...q,finish:`venue-fair@${deg}`});
    for (const q of seen.sand.flatMap(off)) r.regions.unshift({kind:'sandtrap',...q,finish:'bunker'});
  }
  // A target is a dish of netting sunk to a cup, a padded rim of its colour standing at the edge. It is one piece, drawn whole by
  // the tile its middle stands in, so tiles need not agree on a target they only graze.
  for (const {x,z,R,colour} of targets) {
    if (depthInside(x,z,field)<R+1 || v.building && insideShape(x,z,{outer:v.building.outer,holes:[]})) continue;
    r.pieces.push({kind:'range.target',x,z,yaw:random()*6.28,sx:R,sz:R,variant:FLAG[colour],r:R,h:.45},{kind:'sport.flag',x,z,yaw:random()*6.28,variant:FLAG[colour],r:0,sy:1.6});
    // It stands upright on ground graded flat under it (its rim within 8 cm of level), so no side of it sinks into the turf.
    r.pads.push({outline:{outer:circleRing(x,z,R+.6,24),holes:[]},lift:0,maxSlope:Math.min(.02,.08/R),ease:4});
  }
  // The yardage the bays see, on boards along the left of the outfield.
  for (const yards of [50,100,150,200]) {
    const [x,z]=f.at(-f.hu*.95-yards*.06,front+yards*YARD);
    if (depthInside(x,z,field)>3) r.pieces.push({kind:`range.yard${yards}`,x,z,yaw:yawZ(f.uz,-f.ux),box:[1.4,.15],h:2.6});
  }
  // Netting round the outfield, from one end of the bays to the other, poles tallest at the far end.
  const ring=v.outfield.outer,poles=new Map(),spans=[];
  const onBays=(a,b)=>{const [ua,va]=f.local(...a),[ub,vb]=f.local(...b);return va<front+4 && vb<front+4 && Math.abs(ua)<f.hu+6 && Math.abs(ub)<f.hu+6;};
  const tall=q=>Math.max(24,Math.min(52,24+(f.local(...q)[1]-front)*.16));
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    if (onBays(a,b)) continue;
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/38));
    for (let k=0;k<n;k++) {
      const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n];
      spans.push({a:p,b:q,ha:tall(p),hb:tall(q)});
    }
  }
  // Where the netting stops at the bays' side it is carried on to the building's end wall: no gap a ball or a drone gets out by.
  if (v.building) {
    const key=p=>`${Math.round(p[0]*10)},${Math.round(p[1]*10)}`,count=new Map();
    for (const s of spans) for (const p of [s.a,s.b]) count.set(key(p),(count.get(key(p)) ?? 0)+1);
    const ends=spans.flatMap(s=>[[s.a,s.ha],[s.b,s.hb]]).filter(([p])=>count.get(key(p))===1),wall=v.building.outer;
    for (const [p,h] of ends) {
      let best=null;
      for (let i=0;i<wall.length;i++) {
        const a=wall[i],c=wall[(i+1)%wall.length],ex=c[0]-a[0],ez=c[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*ex+(p[1]-a[1])*ez)/(ex*ex+ez*ez || 1))),q=[a[0]+ex*t,a[1]+ez*t],d=Math.hypot(q[0]-p[0],q[1]-p[1]);
        if (!best || d<best.d) best={q,d};
      }
      if (best && best.d>.5 && best.d<40) spans.push({a:p,b:best.q,ha:h,hb:Math.min(h,18)});
    }
  }
  for (const s of spans) for (const [p,h] of [[s.a,s.ha],[s.b,s.hb]]) poles.set(`${Math.round(p[0]*10)},${Math.round(p[1]*10)}`,{x:p[0],z:p[1],h});
  for (const p of poles.values()) {
    r.pieces.push({kind:'range.netPole',x:p.x,z:p.z,yaw:0,sy:p.h/40,r:.45,h:p.h,id:`pole${Math.round(p.x)},${Math.round(p.z)}`});
    // Floodlights on the poles nearer the bays look out over the targets.
    const [, pv]=f.local(p.x,p.z);
    if (pv<front+140) {const [cx,cz]=f.at(0,front+90),l=Math.hypot(cx-p.x,cz-p.z) || 1;r.pieces.push({kind:'range.flood',x:p.x,z:p.z,yaw:yawZ((cx-p.x)/l,(cz-p.z)/l),sy:Math.min(p.h-2,22)/20,r:0});}
  }
  r.nets=spans;
  r.solids=spans.map((s,k)=>({ring:[[s.a[0],s.a[1]],[s.b[0],s.b[1]],[s.b[0]+.05,s.b[1]+.05],[s.a[0]+.05,s.a[1]+.05]],h:Math.min(s.ha,s.hb),material:'net',id:`net${k}`}));
  r.build=args=>netRun(spans,{...args,id:`r:golf:venue ${v.id}`,far:true});
  out.push(r);
  // The bay building: its own recipe so it is drawn by the tiles it stands in (the tiles that know it).
  if (v.building) {
    const b=base('golf',`bays ${v.id}`,{part:'bays',venue:v});
    b.solids=venueSolids(v);
    b.build=args=>buildVenue(v,{...args,id:`r:golf:bays ${v.id}`});
    b.pieces.push(...bayPieces(v));
    out.push(b);
  }
  // A ball picker sweeps the outfield.
  const [px,pz]=f.at((random()-.5)*f.hu,front+60+random()*90);
  if (depthInside(px,pz,field)>6) r.pieces.push({kind:'range.picker',x:px,z:pz,yaw:random()*6.28,box:[.7,2.6],h:2,loose:true});
  return out;
}

/** What is in each bay on each floor: a mat and tee at the edge, a dispenser and screen, a lounge behind. */
export const FLOORS=[0,4.6,9.2];
export function bayPieces(v) {
  const pieces=[];
  v.layout.bays.forEach((b,k)=>{for (const [level,y] of FLOORS.entries()) {const x=b.x+b.nx*1.4,z=b.z+b.nz*1.4;pieces.push({kind:'range.bay',x,z,yaw:yawZ(-b.nx,-b.nz),dy:y+(level?.35:0),variant:k%2,id:`bay${k}-${level}`,r:0});}});
  return pieces;
}

/** A range from a bare outline handed in (catalogue, tests): the tee line at its -u end. */
export function rangeOf(p,tile) {
  const f=rectFrame(p.outer);
  return f.hu<40?null:range({id:String(p.id),outer:p.outer,holes:p.holes ?? [],frame:f,name:p.name ?? ''},tile);
}

function range(g,tile) {
  const f=g.frame,shape={outer:g.outer,holes:g.holes},random=rng(hashString(`range ${g.id}`)),r=base('golf',g.id,{part:'range',regions:[{kind:'green',...shape,finish:'fairway@0'}]});
  const stalls=Math.min(40,Math.floor((f.hv*2-4)/3)),u0=-f.hu+3.6;
  // The tee line: a concrete apron, a turf mat in each stall, dividers between.
  r.regions.unshift({kind:'court',outer:f.rect(u0-2.6,-stalls*1.5-.8,u0+1.6,stalls*1.5+.8),holes:[],finish:'concrete'});
  for (let k=0;k<stalls;k++) {
    const v=(k-(stalls-1)/2)*3,[x,z]=f.at(u0,v);
    if (depthInside(x,z,shape)<.6) continue;
    r.regions.unshift({kind:'court',outer:f.rect(u0-.75,v-.75,u0+.75,v+.75),holes:[],finish:'turf-light'});
    r.pieces.push({kind:'range.stall',x,z,yaw:yawZ(f.ux,f.uz),variant:k%3,box:[.2,1.4],h:1.1,open:true,r:0});
  }
  // Boards at true distance from the hitting line, alternately left and right of the middle, facing the tee line.
  let side=1;
  for (const yards of [50,75,100,125,150,175,200,250,300]) {
    const u=u0+yards*YARD;
    if (u>f.hu-8) break;
    const [x,z]=f.at(u,side*f.hv*.42);side=-side;
    if (depthInside(x,z,shape)>3) r.pieces.push({kind:`range.yard${yards}`,x,z,yaw:yawZ(-f.ux,-f.uz),box:[1.4,.15],h:2.6});
  }
  // Target greens with a flag of their own colour.
  const colours=[5,4,0,3,12];
  [50,100,150,200,250].forEach((yards,k)=>{
    const u=u0+yards*YARD;
    if (u>f.hu-12) return;
    const v=(k%2?-1:1)*f.hv*(.12+random()*.18),[x,z]=f.at(u,v),R=4+yards*.025;
    if (depthInside(x,z,shape)<R+3) return;
    const ring=Array.from({length:26},(_,i)=>{const a=i/26*Math.PI*2;return [x+Math.cos(a)*R*(1+.08*Math.sin(a*3+k)),z+Math.sin(a)*R*.86];});
    r.regions.unshift({kind:'green',outer:ring,holes:[],finish:'green@0'});
    r.pieces.push({kind:'sport.flag',x,z,yaw:0,variant:colours[k],r:0,sy:1.4});
  });
  // Balls lie out where they land, thickest from 60 to 180 yards; a picker is out among them.
  for (let k=0;k<26;k++) {
    const t=Math.pow(random(),.8),u=u0+(30+t*190)*YARD,v=(random()*2-1)*f.hv*.8,[x,z]=f.at(u,v);
    if (depthInside(x,z,shape)>2) r.pieces.push({kind:'range.balls',x,z,yaw:random()*6.28,variant:Math.floor(random()*3),r:0});
  }
  const [px,pz]=f.at(u0+(70+random()*80)*YARD,(random()-.5)*f.hv);
  if (depthInside(px,pz,shape)>5) r.pieces.push({kind:'range.picker',x:px,z:pz,yaw:random()*6.28,box:[.7,2.6],h:2,loose:true});
  // Netting where a stray ball would land on somebody: a far end or side near a street, a lot or a building.
  const v=tile.vectors,danger=(x,z)=>v.roads.some(w=>!w.bridge && w.cls!=='path' && lineDistance(x,z,w.points)<28) || [...(v.parkingFar ?? v.parking),...(v.built ?? v.nearBuildings)].some(q=>q.outer && Math.abs(q.box[0]-x)<300 && ringDistance(x,z,q.outer)<22);
  const spans=[];
  for (let i=0;i<g.outer.length;i++) {
    const a=g.outer[i],b=g.outer[(i+1)%g.outer.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if (f.local(...m)[0]<u0+40 || !danger(...m)) continue;
    const n=Math.max(1,Math.round(l/30));
    for (let k=0;k<n;k++) spans.push({a:[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],b:[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],ha:20,hb:20});
  }
  for (const s of spans) r.pieces.push({kind:'range.netPole',x:s.a[0],z:s.a[1],yaw:0,sy:.5,r:.3,h:20},{kind:'range.netPole',x:s.b[0],z:s.b[1],yaw:0,sy:.5,r:.3,h:20,id:`pole${Math.round(s.b[0])},${Math.round(s.b[1])}`});
  if (spans.length) {
    r.solids=spans.map((s,k)=>({ring:[[s.a[0],s.a[1]],[s.b[0],s.b[1]],[s.b[0]+.05,s.b[1]+.05],[s.a[0]+.05,s.a[1]+.05]],h:20,material:'net',id:`net${k}`}));
    r.build=args=>netRun(spans,{...args,id:`r:golf:${g.id}`});
  }
  return r;
}

// Rig parking at truck stops, travel centres and rest areas: long pull-through stalls on a slant, in rows with a lane on
// both ends, rigs (tractor and trailer) standing in most. One decision per lot, from its mapped outline and id alone: rows
// run the lot's long way, stalls lean one way, the lattice is fixed in the lot's own frame, so every tile lays the same rows.
import {insidePolygon,overlaps} from '../../../data/geography.js';
import {hashPoint} from '../../../core/rng.js';
import {fixedOf} from '../../../core/fixed.js';
import {collide,comesNear,corners} from './stalls.js';

// Places that serve rigs; lots named for them (rest areas map their truck lots apart, named so).
export const RIGS=/truck.?stop|truckstop|travel.?(cent|plaza|stop)|truck_gas|service.?plaza/i;
const NAMED=/truck|hgv|lorry|semi|\brigs?\b/i;
const WIDE=4,LONG=22.5,SLANT=62*Math.PI/180,LANE=13,INSET=1.2,CLEAR=18,AREA=2500;
// Across a row: the stall's reach; along it: one stall to the next.
const DEEP=LONG*Math.sin(SLANT)+WIDE*Math.cos(SLANT),PITCH=WIDE/Math.sin(SLANT),MODULE=DEEP+LANE;

const areaOf=ring=>Math.abs(ring.reduce((s,[x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];return s+x*b-a*z;},0))/2;

/** Mapped lots laid out for rigs: named so, or beside a truck stop or travel centre, and large. */
export function rigLots(tile) {
  const v=tile.vectors,places=(v.places ?? []).filter(q=>RIGS.test(`${q.category} ${q.name}`));
  return (v.parking ?? []).filter(l=>overlaps(l.box,tile.padded) && l.trucks!==0 &&
    (l.trucks>=4 && (l.capacity?l.trucks>=l.capacity*.65:l.trucks*260>=areaOf(l.outer)) || NAMED.test(l.name ?? '') ||
    places.some(q=>q.x>l.box[0]-250 && q.x<l.box[2]+250 && q.z>l.box[1]-250 && q.z<l.box[3]+250)) && areaOf(l.outer)>AREA);
}

/**
 * Rig stalls on a lot's own paving, clear of buildings and of the car rows already planned.
 * open(x,z): lot pavement; set: the car stalls (StallSet); islands. -> stalls {..., kind:'rig', angled:true, rig:0|1}.
 */
export function planRigs(tile,{open,set,islands}) {
  const out=[],solid=(tile.vectors.nearBuildings ?? []).filter(b=>b.outer);
  const byBuilding=(x,z)=>solid.some(b=>x>b.box[0]-CLEAR && x<b.box[2]+CLEAR && z>b.box[1]-CLEAR && z<b.box[3]+CLEAR);
  // Rows read off the picture alone, out on a rig lot, are trailers read as cars: rigs take their place. Rows by the doors stay.
  // A car row inferred from a mapped lane alone says nothing on a rig lot: its lanes are truck lanes. It goes.
  const lots=rigLots(tile),out_=q=>q.kind==null && !byBuilding(q.x,q.z) && lots.some(l=>insidePolygon(q.x,q.z,l));
  for (const q of set.list()) if (q.row?.inferred && out_(q)) q.gone=true;
  const yields=q=>q.row?.aisle==null && out_(q);
  const free=(ring,x,z)=>{for (const q of set.bins.near(x,z,18)) if (!q.gone && !yields(q) && Math.hypot(q.x-x,q.z-z)<30 && collide(ring,q.ring)) return false;return true;};
  // No rig stands on a mapped lane through the lot.
  const lanes=(tile.vectors.roads ?? []).filter(r=>!r.bridge && !r.tunnel),onLane=(x,z)=>lanes.some(r=>x>r.box[0]-5 && x<r.box[2]+5 && z>r.box[1]-5 && z<r.box[3]+5 && comesNear(r.points,x,z,(r.width ?? 6)/2+1));
  for (const lot of lots) {
    const t=dominantAngle(lot.outer),c=Math.cos(t),s=Math.sin(t),[u0,v0,u1,v1]=extent(lot.outer,t);
    // Which way they lean is the lot's; so is where its lattice starts.
    const lean=hashPoint(...fixedOf(lot.box[0],lot.box[1],tile.origin).map(Math.round),71)%2?1:-1,fx=-s*Math.sin(SLANT)+c*Math.cos(SLANT)*lean,fz=c*Math.sin(SLANT)+s*Math.cos(SLANT)*lean;
    const first=0,last=Math.floor((u1-u0)/PITCH);
    for (let v=v0+LANE+DEEP/2;v+DEEP/2<=v1-LANE*.5;v+=MODULE) {
      let row=[];
      const flush=()=>{if (row.length>=4) out.push(...row);row=[];};
      for (let k=first;k<=last;k++) {
        const u=u0+k*PITCH,x=u*c-v*s,z=u*s+v*c,p={x,z,fx,fz,ux:c,uz:s,pitch:PITCH,depth:LONG,kind:'rig',angled:true,score:.4,seen:false};
        const ring=corners(p,0),inside=[...ring,[x,z]].every(([a,b])=>insidePolygon(a,b,lot) && insidePolygon(a+c*INSET,b+s*INSET,lot) && insidePolygon(a-c*INSET,b-s*INSET,lot));
        let paved=0;
        for (const f of [-.45,-.22,0,.22,.45]) for (const r of [-.3,.3]) paved+=open(x+fx*LONG*f+c*PITCH*r,z+fz*LONG*f+s*PITCH*r)?1:0;
        if (!inside || paved<9 || byBuilding(x,z) || [-.45,-.15,.15,.45].some(f=>onLane(x+fx*LONG*f,z+fz*LONG*f)) || !free(ring,x,z) || islands.some(i=>Math.hypot(i.x-x,i.z-z)<16 && collide(i.ring,ring))) {flush();continue;}
        // Most stand taken, day and night: a tractor and its trailer, now and then a tractor alone.
        const roll=hashPoint(...fixedOf(x,z,tile.origin),72)%100;
        row.push({...p,rig:roll<68?(roll<6?2:1):0});
      }
      flush();
    }
  }
  for (const p of out) {const ring=corners(p,0);for (const q of set.bins.near(p.x,p.z,18)) if (!q.gone && yields(q) && collide(ring,q.ring)) q.gone=true;}
  return out;
}

/** Rigs as parked-vehicle rows (fleet TYPES 11 semi, 12 trailer): x,y,z,yaw,1,1,1,type,r,g,b,pitch. */
export function parkRigs(stalls,bounds,height,origin=null) {
  const data=[],colliders=[],PAINT=[[.75,.06,.05],[.92,.92,.9],[.08,.1,.22],[.1,.1,.11],[.12,.3,.16],[.85,.6,.08],[.55,.57,.6]];
  const boats=[];
  for (const p of stalls) {
    if (p.x<bounds[0] || p.x>=bounds[2] || p.z<bounds[1] || p.z>=bounds[3]) continue;
    if (p.kind==='tow') {
      // The stall centre owns both packets even when the hitch crosses a
      // tile boundary. Keep the tow car present at every hour like a rig.
      const key=fixedOf(p.x,p.z,origin);
      if (p.depth<12.3 || p.pitch*Math.abs(p.fx*p.uz-p.fz*p.ux)<3.1 ||
          hashPoint(...key,74)%100>=(p.occupied?76:24)) continue;
      const at=(f,r=0)=>[p.x+p.fx*f-p.fz*r,p.z+p.fz*f+p.fx*r];
      const [x,z]=at(3.08),[ax,az]=at(-3.84),y=height(x,z),ground=height(ax,az);
      const pitch=-Math.atan2(height(...at(4.55))-height(...at(1.61)),2.94);
      // A prop has yaw only. Decline steep or broken bays instead of
      // suspending the coupler or a wheel above the ground.
      if (!(Math.abs(y+2.9*Math.sin(pitch)-ground)<.1 &&
          [-1,1].every(r=>Math.abs(height(...at(-3.84,r))-ground)<.055))) continue;
      const yaw=Math.atan2(p.fx,p.fz);
      data.push(x,y,z,yaw,1,1,1,2,...PAINT[hashPoint(...key,75)%PAINT.length],pitch);
      boats.push(ax,ground,az,yaw,1,1,1,0,1,1,1,0);
      const ring=[at(-5.6,-1.1),at(5.6,-1.1),at(5.6,1.1),at(-5.6,1.1)];
      colliders.push({type:'prism',kind:'car',y0:Math.min(y,ground)-.2,y1:Math.max(y,ground)+1.9,ring});
      continue;
    }
    if (p.kind!=='rig' || !p.rig) continue;
    // Pulled through: the cab at the far end of the stall, the trailer behind it.
    const yaw=Math.atan2(p.fx,p.fz),cab=LONG/2-4.1,hx=p.x+p.fx*cab,hz=p.z+p.fz*cab,paint=PAINT[hashPoint(...fixedOf(p.x,p.z,origin),73)%PAINT.length];
    const put=(x,z,type,col)=>{const y=height(x,z),pitch=-Math.atan2(height(x+p.fx*2,z+p.fz*2)-height(x-p.fx*2,z-p.fz*2),4);data.push(x,y,z,yaw,1,1,1,type,...col,pitch);};
    put(hx,hz,11,paint);
    if (p.rig===1) put(hx-p.fx*9,hz-p.fz*9,12,[.78,.79,.8]);
    const back=p.rig===1?-18.6:-3.4,ring=[[-1.35,4],[1.35,4],[1.35,back],[-1.35,back]].map(([a,b])=>[hx+p.fz*a+p.fx*b,hz-p.fx*a+p.fz*b]);
    colliders.push({type:'prism',kind:'car',y0:height(hx,hz)-.2,y1:height(hx,hz)+4.1,ring});
  }
  const instances=boats.length?[{kind:'lot.trailer',count:boats.length/12,data:Float32Array.from(boats)}]:[];
  return {data,colliders,instances};
}

/** The way a lot's rows run: its outline's strongest direction, along the longer side. */
function dominantAngle(ring) {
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
function extent(ring,t) {
  const c=Math.cos(t),s=Math.sin(t);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const [x,z] of ring) {const u=x*c+z*s,v=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  return [u0,v0,u1,v1];
}

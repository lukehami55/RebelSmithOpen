import {project} from '../../core/line.js';
import {specs} from '../../gen/industry/spec.js';

export const cars=['locomotive','boxcar','tankCar','boxcar','gondola'];
export const length=cars.reduce((n,key)=>n+specs[key].l+.28,0);
export const speed=10;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);

// The same sample occurs at both ends of a tile seam. Continue only
// through an unambiguous joint, even in a yard full of adjacent lines.
function routes(tiles) {
  const runs=[],ends=new Map(),key=p=>Math.round(p[0]*10)+','+Math.round(p[2]*10);
  for (const tile of tiles) for (const points of tile.meta.railOps.runs) {
    const r={points,tile};
    runs.push(r);
    for (const p of [points[0],points.at(-1)]) {
      const id=key(p);
      if (!ends.has(id)) ends.set(id,[]);
      ends.get(id).push(r);
    }
  }
  const out=[];
  for (const r of runs) {
    if (r.used) continue;
    r.used=true;
    const points=[],owners=[];
    for (let pass=0;pass<2;pass++) {
      if (pass) {points.reverse();owners.reverse();}
      else for (const p of r.points) {points.push(p);owners.push(r.tile);}
      while (true) {
        const last=points.at(-1),links=ends.get(key(last));
        if (links.length!==2) break;
        const next=links.find(o=>!o.used);
        if (!next) break;
        const more=key(next.points[0])===key(last)?next.points:next.points.toReversed();
        if (Math.abs(more[0][1]-last[1])>.35) break;
        const a=points.at(-2),b=more[1];
        if ((last[0]-a[0])*(b[0]-last[0])+(last[2]-a[2])*(b[2]-last[2])<.96*distance(a,last)*distance(last,b)) break;
        for (let i=1;i<more.length;i++) {points.push(more[i]);owners.push(next.tile);}
        next.used=true;
      }
    }
    if (points.length>100) out.push({points,owners});
  }
  return out;
}

export function dispatch(tiles,crossings,focus) {
  let best=null;
  if (!crossings.some(c=>c.major && c.points.some(p=>Math.hypot(focus.x-p.x,focus.z-p.z)<190))) return null;
  const stock=[],gates=new Map();
  for (const tile of tiles) for (const gate of tile.meta.railOps.gates) {
    if (!gates.has(gate.id)) gates.set(gate.id,[]);
    gates.get(gate.id).push(tile);
  }
  for (const t of tiles) for (const p of t.instances ?? []) if (p.kind==='industry.truck') {
    for (let i=0;i<p.count;i++) stock.push([p.data[i*12],p.data[i*12+2]]);
  }
  for (const {points,owners} of routes(tiles)) {
    const line=points.map(([x,,z])=>[x,z]);
    let total=0;
    const list=points.map(([x,y,z],i)=>{
      if (i) total+=distance(points[i-1],points[i]);
      return {x,y,z,s:total};
    });
    const hits=[];
    for (const c of crossings) for (const p of c.points) {
      const q=project(line,p.x,p.z);
      if (q.distance<.7) hits.push({c,s:q.s,reach:p.reach,d:Math.hypot(focus.x-p.x,focus.z-p.z)});
    }
    for (const hit of hits) {
      if (!hit.c.major || !hit.c.lines.length || hit.d>190 || best && best.d<=hit.d) continue;
      // Leave room for warning, the entire train and its fade beyond the road.
      let start=Math.max(length+2,hit.s-305),end=Math.min(total-2,hit.s+305+length);
      for (const h of hits) {
        if (h.s<hit.s && (h.s-start<h.reach+160 || !h.c.lines.length)) start=Math.max(start,h.s+h.reach+length+35);
        if (h.s>hit.s && (end-h.s<h.reach+length+35 || !h.c.lines.length)) end=Math.min(end,h.s-h.reach-35);
      }
      if (hit.s-start<160+hit.reach || end-hit.s<length+hit.reach+42) continue;
      const stops=hits.filter(h=>h.s>start && h.s<end);
      if (stops.some(h=>h.s-start<160+h.reach || end-h.s<length+h.reach+35)) continue;
      if (stock.some(p=>{const q=project(line,...p);return q.distance<2.5 && q.s>start-length-12 && q.s<end+12;})) continue;
      if (stops.some(({c})=>c.major && (gates.get(c.id)?.length ?? 0)<c.lines.length)) continue;
      const required=new Set(stops.flatMap(({c})=>gates.get(c.id) ?? []));
      for (let i=0;i<list.length;i++) if (list[i].s>=start-length-3 && list[i].s<=end+3) required.add(owners[i]);
      best={list,start,end,head:start,speed,d:hit.d,stops,required};
    }
  }
  return best;
}

const clamp=x=>Math.max(0,Math.min(1,x));
export function advance(trip,dt,traffic) {
  let v=Math.min(speed,trip.speed+.65*dt),stop=trip.end;
  // A late vehicle may still be clearing the crossing. Hold short until
  // its rear is past the train's swept width, including articulated rigs.
  for (const h of trip.stops) {
    const limit=h.s-h.reach-8;
    if (limit-trip.head>75 || trip.head>limit) continue;
    const i=trip.list.findIndex(q=>q.s>=h.s),p=trip.list[i],a=trip.list[i-1];
    const l=Math.hypot(p.x-a.x,p.z-a.z),dx=(p.x-a.x)/l,dz=(p.z-a.z)/l;
    if (traffic.some(o=>{
      if (Math.abs(o.y-p.y)>3) return false;
      const x=o.x-p.x,z=o.z-p.z,along=Math.sin(o.yaw)*dx+Math.cos(o.yaw)*dz;
      const width=Math.abs(along)*(o.width ?? 2)+Math.sqrt(Math.max(0,1-along*along))*(o.length ?? o.len);
      return Math.abs(x*dx+z*dz)<h.reach+3 && Math.abs(x*dz-z*dx)<2+width/2;
    })) {
      stop=Math.min(limit,stop);
      v=Math.min(v,Math.sqrt(1.6*(limit-trip.head)));
    }
  }
  const next=Math.min(stop,trip.head+v*dt);
  if (dt>0) trip.speed=(next-trip.head)/dt;
  trip.head=next;
  for (const {c} of trip.stops) {c.closed=false;c.arm=0;c.warning=false;}
  for (const {s,reach,c} of trip.stops) {
    const before=(s-reach-next)/speed,after=(next-length-s-reach)/speed;
    if (before>16 || after>=5) continue;
    c.closed=true;
    c.warning=before>13;
    c.arm=Math.max(c.arm,clamp((13-before)/5)*clamp((5-after)/4));
  }
}

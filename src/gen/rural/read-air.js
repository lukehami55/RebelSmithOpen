// Airfields: what is painted, lit and parked on the pavement that ground/airfield.js lays. Observations only.
import {sitesOf} from '../../data/sites.js';
import {airwayHalf} from '../ground/airfield.js';
import {decide} from '../../world/feature-evidence.js';
import {lengthOf,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {aircraft} from './read-aircraft.js';
import {area,axis,inside,rect,touches} from './layout.js';
export {aircraft};

const SOFT=/grass|turf|dirt|gravel|earth|unpaved/;
export function readAir(tile) {
  const out=[],near=tile.padded ?? tile.bounds,v=tile.vectors;
  for (const a of v.airways ?? []) {
    if (a.kind==='stopway' || !overlaps(a.box,near,40)) continue;
    const half=airwayHalf(a),p=a.points,length=lengthOf(p),from=p[0],to=p.at(-1),shapes=[];
    for (let i=1;i<p.length;i++) {
      const dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],l=Math.hypot(dx,dz);
      if (l>.25) shapes.push(area(rect((p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2,Math.atan2(dx,dz),half*2,l)));
    }
    const soft=SOFT.test(a.surface),marking=soft || a.marks==='no'?'none':a.approach==='precision' || length>1950?'precision':length>900?'non-precision':'visual';
    const lights=a.lit==='yes' || a.lit!=='no' && !soft && length>900;
    if (a.kind==='runway') decide(tile,'runway',a.id,`${marking} ${half} ${length.toFixed(0)} ${a.ref} ${lights}`);
    out.push({id:a.id,kind:a.kind,x:(from[0]+to[0])/2,z:(from[1]+to[1])/2,yaw:Math.atan2(to[0]-from[0],to[1]-from[1]),length,width:half*2,points:p,shapes,marking,soft,
      ref:a.ref,lights,lightColor:a.lights,threshold:a.threshold,stopway:a.stopway,confidence:1});
  }
  for (const s of sitesOf(tile,'air')) {
    const kind=s.raw?.aeroway ?? s.cls;
    if (!touches(s.box,near,40) || s.raw?.location==='roof' || Number(s.raw?.level)>0) continue;
    if (kind==='windsock' && s.point) out.push({kind,x:s.point[0],z:s.point[1],id:s.id});
    else if (/^heli(pad|port)$/.test(kind)) {
      const f=s.outer?axis(s):s.point?{x:s.point[0],z:s.point[1],yaw:0,width:18,length:18}:null;
      // A heliport's whole grounds are no pad, and a pad on a roof is the rooftop kit's.
      if (f && Math.max(f.width,f.length)<60 && f.width>4 && !(v.nearBuildings ?? []).some(q=>inside(q,f.x,f.z))) out.push({id:s.id,kind:'helipad',...f,points:[],shapes:[],confidence:1});
    } else if (kind==='apron' && s.outer && tile.imagery) out.push({id:s.id,kind,planes:aircraft(tile,s),shapes:[],points:[],confidence:1});
  }
  return out;
}

/** The strip a runway or taxiway keeps clear of plants, fences and everything else. */
export function airStrip(o) {
  const half=o.width/2+(o.kind==='runway'?22:8),out=[];
  let last=null;
  for (const q of samples(o.points,24)) {
    if (last) out.push(area(rect((q.x+last.x)/2,(q.z+last.z)/2,Math.atan2(q.x-last.x,q.z-last.z),half*2,Math.hypot(q.x-last.x,q.z-last.z)+.5)));
    last=q;
  }
  return out;
}

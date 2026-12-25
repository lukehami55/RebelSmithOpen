// Where cars pull up: the covered drive before a hotel's doors and the emergency entrance of a hospital. Both stand on posts
// before a clear stretch of the building's own wall, high enough for a van or an ambulance.
import {ringEdges} from './flat.js';
import {box,polygon,post} from './mesh.js';
import {pane,OPEN} from './openings.js';
import {lettering} from './signs.js';
import {FINISH,mix,rgb,scale} from './style.js';
import {inside} from './poly.js';
import {hashString} from '../../core/rng.js';

const CLEAR=4.3;
/** {e,s,w,d,kind} or null. Only where the ground before the wall is free: no road, water or other building. */
export function arrivalOf(p,tile) {
  if (!p.owned && p.owned!==undefined || p.b.part || p.trade || p.entryCovers?.length || !tile.surfaceAt || (p.b.minHeight ?? 0)>1) return null;
  const hotel=p.kind==='hotel' && p.f.area>900 && !p.f.downtown,ward=/^(hospital)$/.test(p.b.kind) && p.b.area>4500;
  if (!hotel && !ward) return null;
  // One emergency entrance to a hospital, however many buildings it has.
  if (ward && (tile.vectors?.nearBuildings ?? tile.vectors?.buildings ?? []).some(o=>o.kind==='hospital' && o.id!==p.b.id && (o.area>p.b.area || o.area===p.b.area && o.id<p.b.id) && Math.hypot((o.box[0]+o.box[2]-p.b.box[0]-p.b.box[2])/2,(o.box[1]+o.box[3]-p.b.box[1]-p.b.box[3])/2)<320)) return null;
  const w=hotel?Math.min(15,9+p.f.area/500):17,d=hotel?8.5:9.5,door=p.door;
  let best=null;
  for (const e of ringEdges(p.reg.ring,p)) {
    if (e.len<w+3 || hotel && e.role==='rear') continue;
    const at=hotel && door && Math.abs((door.x-e.b[0])*e.nx+(door.z-e.b[1])*e.nz)<1.5?(door.x-e.b[0])*e.rx+(door.z-e.b[1])*e.rz:null,spots=at!=null && at>w/2+.5 && at<e.len-w/2-.5?[at]:[.5,.3,.7].map(k=>e.len*k).filter(s=>s>w/2+1 && s<e.len-w/2-1);
    for (const s of spots) {
      let drive=0,ok=true;
      for (const k of [-.5,-.25,0,.25,.5]) for (const o of [1.2,3.5,6,d]) {
        const [x,z]=e.at(s+k*w,o),g=tile.surfaceAt(x,z);
        if (/^(road|building|water|pool|court|playground)$/.test(g) || inside(x,z,p.reg.ring)) ok=false;
        if (/^(driveway|parking)$/.test(g)) drive++;
      }
      if (!ok) continue;
      // An emergency entrance is not the front door, a hotel's cover is.
      const score=drive+(at!=null?14:0)+(e.role==='front'?hotel?8:-3:0)+Math.min(4,e.len/20);
      if (drive>1 && score>(best?.score ?? 0)) best={score,e,s,w,d,kind:hotel?'hotel':'ward'};
    }
  }
  return best;
}
export function arrival(sink,p,tile,far=false) {
  const a=arrivalOf(p,tile);
  if (!a) return;
  const {e,s,w,d,kind}=a,b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),x=k=>far?[0,0,0,0]:[k,0],F=e.F,ground=(q,o)=>tile.height(...e.at(q,o));
  const g=Math.max(...[-.5,0,.5].flatMap(k=>[1.5,d-.5].map(o=>ground(s+k*w,o)))),y0=g+CLEAR,ward=kind==='ward',pal=p.finish?.pal ?? {},skin=p.finish?.colour ?? pal.wall ?? [.5,.47,.42],h=ward?1.25:.95,red=rgb('#a01c1c');
  const fascia=ward?[.72,.72,.7]:mix(skin,[.74,.71,.65],.4),warm=hashString(`cover ${p.id}`)%3;
  box(b,F,s-w/2,s+w/2,y0,y0+h,.02,d,fascia,x(FINISH.metal),'b');
  if (ward) box(b,F,s-w/2-.03,s+w/2+.03,y0+.12,y0+h-.12,.02,d+.03,red,x(FINISH.metal),'bud');
  // Posts at the outer corners, on stone or brick feet before a hotel; none where a car would stand in the way in.
  for (const k of [-1,1]) for (const o of [d-.7,1.3]) {
    const [px,pz]=e.at(s+k*(w/2-.7),o),gy=ground(s+k*(w/2-.7),o);
    if (!ward && warm<2) box(b,F,s+k*(w/2-.7)-.5,s+k*(w/2-.7)+.5,gy-.3,gy+1.25,o-.5,o+.5,far?scale(skin,.7):mix(skin,[.42,.36,.3],.5),x(FINISH.concrete),'d');
    post(b,px,pz,gy-.3,y0+.05,ward?.24:.2,ward?.24:.2,far?4:10,ward?[.62,.62,.6]:fascia,x(FINISH.metal),false);
    if (!far) sink.colliders.push({type:'cylinder',x:px,z:pz,r:ward?.3:.5,y0:gy-.3,y1:y0,kind:'post'});
  }
  if (far) return;
  // Lamps in the soffit, wide sliding doors under it.
  for (const k of [-.3,0,.3]) for (const o of [.35,.75]) box(b,F,s+k*w-.35,s+k*w+.35,y0-.03,y0,d*o-.35,d*o+.35,[.92,.88,.76],[FINISH.lamp,0],'u');
  const floor=Math.max(ground(s,1),g-1.2)+.04;
  for (const k of ward?[-1,1]:[0]) pane(sink,F,s+k*2.6,floor,ward?3.6:4.2,2.75,OPEN.entrance,[.3,.31,.32],p.seed&255,.12);
  if (ward) {
    lettering(sink,F,s,y0+.32,.62,'EMERGENCY',[.93,.92,.9],w*.75,d+.06,.2);
    for (const [k,sx] of [[-1,s-w/2],[1,s+w/2]]) lettering(sink,(q,y,o)=>F(sx+k*o,y,d*.5-k*q),0,y0+.32,.62,'EMERGENCY',[.93,.92,.9],d*.8,.06,.2);
  } else polygon(b,[F(s-w*.32,y0+h+.02,d*.2),F(s+w*.32,y0+h+.02,d*.2),F(s+w*.32,y0+h+.02,d*.8),F(s-w*.32,y0+h+.02,d*.8)],scale(fascia,.8),null,x(FINISH.metal));
  sink.colliders.push({type:'prism',ring:[[s-w/2,0],[s+w/2,0],[s+w/2,d],[s-w/2,d]].map(q=>e.at(...q)),y0,y1:y0+h,kind:'building'});
}

import {hashString} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';

// Reserve space across the entire chord, even if a narrow roof falls between
// two samples. Check all overlapping halls, including the station seam.
export function roofClearance(p,q,halls,roofAt) {
  const box=[Math.min(p.x,q.x),Math.min(p.z,q.z),Math.max(p.x,q.x),Math.max(p.z,q.z)];
  let y=-Infinity;
  for (const hall of halls) if (overlaps(box,hall.box,2.5)) y=Math.max(y,roofAt(hall).clear+1.5);
  return y;
}

// A whole lap must fit in the owner's terrain and roof survey. The envelope
// includes both benches, the riders and the overhang of the nose on a grade.
export function rideCircuit(site,rails,tile,roofAt,own) {
  const a=rails[0],b=rails.at(-1),[w,n,e,s]=tile.padded ?? tile.bounds;
  if (!own(a.x,a.z) || rails.length<6 || rails.length>360 || Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y)>.02) return;
  if (['no','closed','disused','abandoned','construction'].includes(site.raw.access) ||
      ['disused','abandoned','construction','demolished'].some(k=>site.raw[k] && site.raw[k]!=='no')) return;
  const path=[{x:a.x,y:a.y,z:a.z,d:0}];
  let length=0;
  for (let i=1;i<rails.length;i++) {
    const p=rails[i-1],q=rails[i],l=Math.hypot(q.x-p.x,q.z-p.z,q.y-p.y);
    if (l<.01) continue;
    if (Math.abs(q.y-p.y)>.42*l || p.x<w+2.5 || p.x>e-2.5 || p.z<n+2.5 || p.z>s-2.5) return;
    if (Math.min(p.y,q.y)<roofClearance(p,q,tile.vectors.nearBuildings,roofAt)) return;
    for (let j=0;j<=Math.ceil(l);j++) {
      const t=j/Math.ceil(l),x=p.x+t*(q.x-p.x),z=p.z+t*(q.z-p.z),y=p.y+t*(q.y-p.y);
      for (const k of [-2,0,2]) if (!(tile.height(x-k*p.dz,z+k*p.dx)<y-1)) return;
    }
    length+=l;
    path.push({x:q.x,y:q.y,z:q.z,d:length});
  }
  if (!(length>=48 && length<=900)) return;
  const run=length/10+3,period=run+8;
  return {id:site.id,path,length,run,period,offset:hashString(String(site.id))%period};
}

function point({path,length},distance) {
  const d=(distance+length)%length;
  let lo=0,hi=path.length-1;
  while (hi-lo>1) {
    const mid=(lo+hi)>>1;
    if (path[mid].d<=d) lo=mid;else hi=mid;
  }
  const a=path[lo],b=path[hi],f=(d-a.d)/(b.d-a.d);
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f};
}

// Eight seconds at the seam, three seconds accelerating and braking.
// The two wheelsets follow the grade independently of frame rate.
export function ridePose(ride,seconds,night=0) {
  const {period,run,length,offset}=ride;
  const t=night>.65?0:Math.max(0,(seconds+offset)%period-8);
  const d=t<3?10*t*t/6:t>run-3?length-10*(run-t)**2/6:10*(t-1.5);
  const a=point(ride,d-.55),b=point(ride,d+.55);
  return {...point(ride,d),dx:b.x-a.x,dy:b.y-a.y,dz:b.z-a.z};
}

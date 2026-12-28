// Walls that stand free: the seat walls of a plaza, the low masonry round a churchyard, a garden or a front court. Laid where the map draws a
// wall that is not dry stone (rock/field-walls.js) and holds no bank (plan.js), by the builder of the yard walls: bays, coping, closed ends.
import {hashString} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';
import {groundsOf} from '../ground/tended.js';
import {KINDS} from './kit.js';
import {THICK} from './plan.js';

const STEP=1.2,TURN=.8,SEAT=.52,PLAIN=.95,CAP={proud:.045,high:.085};
const NEVER=/^(street|parking|driveway|building|water|rail)/;

/** Straight or gently bent parts of a line; a corner parts it, and both parts run on by half the wall. */
export function legs(points) {
  const out=[];
  let part=[points[0]];
  for (let i=1;i<points.length;i++) {
    part.push(points[i]);
    const [a,b,c]=[points[i-1],points[i],points[i+1]];
    if (c && Math.cos(TURN)>((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1]) || 1)) {out.push(part);part=[b];}
  }
  if (part.length>1) out.push(part);
  const on=(p,q)=>{const l=Math.hypot(p[0]-q[0],p[1]-q[1]) || 1;return [p[0]+(p[0]-q[0])/l*THICK/2,p[1]+(p[1]-q[1])/l*THICK/2];};
  return out.map((l,k)=>{const r=l.slice();if (k>0) r[0]=on(l[0],l[1]);if (k<out.length-1) r[r.length-1]=on(l.at(-1),l.at(-2));return r;});
}
/** Places along a leg no further than STEP apart, its own corners among them: {x,z,nx,nz,s}. */
function places(leg) {
  const out=[];
  let s=0;
  for (let i=1;i<leg.length;i++) {
    const [a,b]=[leg[i-1],leg[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.05) continue;
    const n=Math.max(1,Math.round(l/STEP)),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
    if (out.length) {const q=out.at(-1),m=Math.hypot(q.nx+nx,q.nz+nz) || 1;q.nx=(q.nx+nx)/m;q.nz=(q.nz+nz)/m;}
    else out.push({x:a[0],z:a[1],nx,nz,s:0});
    for (let k=1;k<=n;k++) out.push({x:a[0]+(b[0]-a[0])*k/n,z:a[1]+(b[1]-a[1])*k/n,nx,nz,s:s+l*k/n});
    s+=l;
  }
  return out;
}
function lookOf(f,ground,origin) {
  const said=String(f.surface ?? '')+' '+(f.wallType ?? ''),seed=hashString(ground?.id ?? String(f.id)),own=hashString(String(f.id)),part=k=>(seed>>>k&255)/256;
  const kind=/brick/.test(said)?'brick':/stone|rock|granite|marble/.test(said)?'stone':/block/.test(said)?'block':/concrete|cement/.test(said)?'concrete':part(3)<.4?'brick':part(3)<.7?'stone':'concrete';
  const spec=KINDS[kind],tall=Math.max(.3,Math.min(3.5,f.height ?? (ground?SEAT:PLAIN)));
  return {kind,spec:{...spec,over:tall-CAP.high,lean:0,cap:CAP,rough:false},tone:spec.tones[(seed>>>11)%spec.tones.length].map(v=>v*(.92+.16*part(16))),seed:own&255,wear:spec.wear[0]*.8,chance:1,ivy:false};
}
/** The walls as build.js takes them. field: the finished ground. */
export function standingWalls(tile,field) {
  const {vectors,padded,surfaceAt}=tile,out=[];
  if (!vectors.walls?.length) return out;
  const at=groundsOf(vectors),held=(tile.yardWalls ?? []).flatMap(w=>w.line),open=q=>
    q.x>padded[0]+2 && q.z>padded[1]+2 && q.x<padded[2]-2 && q.z<padded[3]-2 && !NEVER.test(surfaceAt(q.x,q.z) ?? '') && !(tile.buildingDistance?.(q.x,q.z)<.25) && !held.some(h=>(h.x-q.x)**2+(h.z-q.z)**2<4) &&
    // A basin has a rim of its own.
    ![-1.6,-.8,.8,1.6].some(o=>surfaceAt(q.x+q.nx*o,q.z+q.nz*o)==='water');
  for (const f of vectors.walls) {
    if (!overlaps(f.box,padded)) continue;
    const m=f.points[f.points.length>>1],look=lookOf(f,at(...m),tile.origin);
    for (const leg of legs(f.points)) {
      let run=[];
      const end=()=>{
        if (run.length>1 && run.at(-1).s-run[0].s>.9) {
          const from=run[0].s,line=run.map(q=>{const y=field.height(q.x,q.z);return {...q,s:q.s-from,yLow:y,yHigh:y,taper:0};});
          out.push({line,use:'standing',stairs:[],ends:[0,0],joined:[true,true],parts:[{from:0,to:line.at(-1).s,look}]});
        }
        run=[];
      };
      for (const q of places(leg)) if (open(q)) run.push(q);else end();
      end();
    }
  }
  return out;
}

// What stands on the lot of a trade: a car wash's pay lanes and vacuum stalls, a dealer's cars in rows out front.
// Every piece asks the tile's clearance first (world/clearance.js) and is left out where something outranks it.
import {box,post} from './mesh.js';
import {edgeDistance,inside} from './poly.js';
import {FINISH,rgb,scale} from './style.js';
import {strut} from '../landmarks/shapes.js';
import {FADE} from './shell.js';
import {spaceOf} from '../../world/clearance.js';
import {rng,hashPoint} from '../../core/rng.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0],CONC=[FINISH.concrete,0],LAMP=[FINISH.lamp,0],PAVED=['parking','hard','driveway'];
const ring4=(e,s0,s1,o0,o1)=>[[s0,o0],[s1,o0],[s1,o1],[s0,o1]].map(([s,o])=>e.at(s,o));

/** Pay lanes before the way in: two or three lanes, a kiosk on an island at each, one roof over the kiosks. */
export function payLanes(sink,e,tile,{accent,id}) {
  if (!tile.surfaceAt) return false;
  const space=spaceOf(tile),s=e.len/2,D=8.5,L=5.5,W=3.4;
  for (const n of [3,2,1]) {
    const islands=Array.from({length:n},(_,i)=>s+(i-(n-1)/2)*W-W/2+.45);
    const lot=ring4(e,islands[0]-.6,islands.at(-1)+W+.2,D-1,D+L+2.5);
    if (space.blocker('equipment',{ring:lot},{on:PAVED,road:.6,y1:4.8,ignore:['stall']})) continue;
    const T=sink.buf('bldgTrim'),y=tile.height(...e.at(s,D+L/2)),roof=y+4.3;
    for (const a of islands) {
      space.claim('equipment',{ring:ring4(e,a-.45,a+.45,D,D+L)},{id,owner:id,y1:4.8});
      box(T,e.F,a-.45,a+.45,y-.2,y+.16,D,D+L,rgb('#b9b6ae'),CONC,'d');
      box(T,e.F,a-.47,a+.47,y-.05,y+.17,D-.02,D+.35,rgb('#e2b628'),PAINT,'d');
      // The kiosk: a pedestal with a screen and a card slot, facing the driver's window.
      const k=D+1.6;
      box(T,e.F,a-.28,a+.28,y+.16,y+1.62,k-.25,k+.25,rgb('#2c3136'),PAINT,'d');
      box(T,e.F,a+.28,a+.3,y+1.0,y+1.45,k-.18,k+.18,[.04,.05,.06],[FINISH.glass,0],'');
      box(T,e.F,a-.32,a+.32,y+1.62,y+1.78,k-.3,k+.3,accent,PAINT,'');
      for (const o of [D+.6,D+L-.6]) {
        const [x,z]=e.at(a,o);
        post(T,x,z,y+.16,roof,.1,.1,8,rgb('#c9cbcc'),METAL);
        sink.colliders.push({type:'cylinder',x,z,r:.12,y0:y,y1:roof,kind:'post'});
      }
      const [x,z]=e.at(a,k);
      sink.colliders.push({type:'cylinder',x,z,r:.4,y0:y,y1:y+1.8,kind:'post'});
    }
    const s0=islands[0]-1.2,s1=islands.at(-1)+W-.4;
    box(T,e.F,s0,s1,roof,roof+.35,D-.6,D+L+.6,rgb('#e6e6e4'),METAL,'');
    box(T,e.F,s0-.04,s1+.04,roof+.05,roof+.75,D+L+.6,D+L+.7,accent,PAINT,'');
    box(T,e.F,s0-.04,s1+.04,roof+.05,roof+.75,D-.7,D-.6,accent,PAINT,'');
    box(sink.buf('bldgTrim','all',false),e.F,s0+.4,s1-.4,roof-.03,roof,D,D+L,[.95,.94,.9],LAMP,'u');
    sink.colliders.push({type:'prism',ring:ring4(e,s0,s1,D-.6,D+L+.6),y0:roof,y1:roof+.75,kind:'canopy',material:'metal'});
    return true;
  }
  return false;
}

/** Vacuum stalls: a post with a boom and a hose at the head of the stalls round the wash. */
export function vacuums(sink,ring,tile,{accent,id,keep}) {
  const stalls=tile.parking?.stalls;
  if (!stalls?.length || !tile.surfaceAt) return 0;
  const space=spaceOf(tile),T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.fine),others=(tile.vectors?.buildings ?? []).filter(b=>b.outer && b.area>40);
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),bb=[Math.min(...xs)-34,Math.min(...zs)-34,Math.max(...xs)+34,Math.max(...zs)+34],seen=new Set();
  let n=0;
  for (const q of stalls) {
    if (n>=20 || q.x<bb[0] || q.x>bb[2] || q.z<bb[1] || q.z>bb[3] || q.kind && q.kind!=='standard' && q.kind!=='stall' || !keep(q.x,q.z)) continue;
    const d=edgeDistance(q.x,q.z,ring);
    if (d>30 || inside(q.x,q.z,ring)) continue;
    // Stalls nearer another building are that building's.
    if (others.some(b=>b.box[0]<q.x+d && b.box[2]>q.x-d && b.box[1]<q.z+d && b.box[3]>q.z-d && !inside(q.x,q.z,b.outer) && edgeDistance(q.x,q.z,b.outer)<d-1)) continue;
    const h=(q.depth ?? 5.4)/2,w=(q.pitch ?? 2.7)/2,x=q.x+q.fx*(h-.2)-q.fz*w,z=q.z+q.fz*(h-.2)+q.fx*w,k=`${Math.round(x*2)},${Math.round(z*2)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    if (!space.known(x,z) || space.blocker('stand',{x,z,r:.35},{ignore:['stall'],on:[...PAVED,'ground','sidewalk'],road:.2,y1:3.6})) continue;
    space.claim('stand',{x,z,r:.35},{id,owner:id,y1:3.6});
    const y=tile.height(x,z),top=y+3.4,c=[q.x+q.fx*(h*.2),q.z+q.fz*(h*.2)];
    post(T,x,z,y-.1,y+1.05,.3,.28,10,accent,PAINT);
    post(T,x,z,y+1.05,y+1.12,.29,.2,10,scale(accent,.7),METAL);
    post(T,x,z,y+1.1,top,.075,.065,8,rgb('#cfd2d4'),METAL);
    // The boom reaches over the stall; the hose hangs from its end.
    const bx=x+(c[0]-x)*.85,bz=z+(c[1]-z)*.85;
    strut(T,[x,top-.05,z],[bx,top-.35,bz],.05,rgb('#cfd2d4'),METAL);
    strut(N,[bx,top-.35,bz],[bx+(x-bx)*.15,y+1.2,bz+(z-bz)*.15],.025,[.06,.06,.065],[FINISH.metal,FADE.fine]);
    box(T,(s,yy,o)=>[x+(bx-x)*s,yy,z+(bz-z)*s],0,1,top-.12,top+.05,-.05,.05,accent,PAINT,'');
    sink.colliders.push({type:'cylinder',x,z,r:.32,y0:y,y1:y+1.12,kind:'post'},{type:'cylinder',x,z,r:.09,y0:y,y1:top,kind:'post'});
    n++;
  }
  return n;
}

const BODIES=[[0,24],[2,44],[3,24],[1,8]],PAINTS=[[.8,.8,.79],[.02,.02,.022],[.22,.225,.23],[.45,.46,.47],[.05,.1,.24],[.3,.03,.03],[.6,.6,.62],[.12,.14,.12]];
const pick=(random,list)=>{let r=random()*list.reduce((t,[,w])=>t+w,0);for (const [k,w] of list) if ((r-=w)<0) return k;return list[0][0];};
/** A dealer's stock in rows out front: nose to the street, an aisle off the glass and between row pairs. -> cars placed */
export function displayRows(sink,e,tile,{id,most=60}) {
  if (!tile.surfaceAt) return 0;
  const space=spaceOf(tile),random=rng(hashPoint(...e.at(0,0),71)),P=2.75,rows=[7.6,13.2,25,30.6,42.4];
  let n=0;
  for (const o of rows) {
    for (let s=-12+P/2;s<e.len+12 && n<most;s+=P) {
      const [x,z]=e.at(s,o),shape={x,z,ux:e.nx,uz:e.nz,hu:2.45,hv:1.05};
      if (!space.known(x,z) || space.blocker('car',shape,{on:['parking','hard'],road:1.2,gap:.15,y1:1.8})) continue;
      space.claim('car',shape,{id,owner:id,y1:1.8});
      const y=tile.height(x,z),yaw=Math.atan2(e.nx,e.nz)+(random()-.5)*.02,ax=-e.nz,az=e.nx;
      sink.instance('car.parked',x,y,z,yaw,1,1,1,pick(random,BODIES),PAINTS[Math.floor(random()*PAINTS.length)],0);
      sink.colliders.push({type:'prism',kind:'car',y0:y-.2,y1:y+1.5,ring:[[-2.2,-.88],[2.2,-.88],[2.2,.88],[-2.2,.88]].map(([a,b])=>[x+e.nx*a+ax*b,z+e.nz*a+az*b])});
      n++;
    }
  }
  return n;
}

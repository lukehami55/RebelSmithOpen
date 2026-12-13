// What stands on the lot of a trade: a car wash's pay lanes and vacuum stalls, a dealer's cars in rows out front.
// Every piece asks the tile's clearance first (world/clearance.js) and is left out where something outranks it.
import {box,post,polygon} from './mesh.js';
import {edgeDistance,inside} from './poly.js';
import {FINISH,rgb,scale} from './style.js';
import {strut} from '../landmarks/shapes.js';
import {FADE} from './shell.js';
import {spaceOf} from '../../world/clearance.js';
import {rng,hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';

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
      box(T,e.F,a-.28,a+.28,y+.16,y+1.62,k-.25,k+.25,rgb('#2c3136'),PAINT,'ud');
      // Inset display, receipt slot and a stainless lip on the driver side.
      box(T,e.F,a+.28,a+.308,y+1.12,y+1.46,k-.19,k+.19,[.04,.05,.06],[FINISH.glass,0],'l');
      box(T,e.F,a+.28,a+.29,y+1.0,y+1.035,k-.14,k+.14,[.01,.012,.013],PAINT,'lbfud');
      box(T,e.F,a+.28,a+.33,y+.97,y+1,k-.15,k+.15,[.34,.34,.32],METAL,'l');
      box(T,e.F,a-.32,a+.32,y+1.62,y+1.78,k-.3,k+.3,accent,PAINT,'');
      for (const o of [D+.6,D+L-.6]) {
        const [x,z]=e.at(a,o);
        post(T,x,z,y+.16,roof,.1,.1,8,rgb('#c9cbcc'),METAL,false);
        sink.colliders.push({type:'cylinder',x,z,r:.12,y0:y,y1:roof,kind:'post'});
      }
      const [x,z]=e.at(a,k);
      sink.colliders.push({type:'cylinder',x,z,r:.4,y0:y,y1:y+1.8,kind:'post'});
    }
    const s0=islands[0]-1.2,s1=islands.at(-1)+W-.4;
    box(T,e.F,s0,s1,roof,roof+.35,D-.6,D+L+.6,rgb('#e6e6e4'),METAL,'');
    box(T,e.F,s0-.04,s1+.04,roof+.05,roof+.75,D+L+.6,D+L+.7,accent,PAINT,'');
    box(T,e.F,s0-.04,s1+.04,roof+.05,roof+.75,D-.7,D-.6,accent,PAINT,'');
    for (const a of islands) box(sink.buf('bldgTrim','all',false),e.F,a+.8,a+1,roof-.03,roof,D+.3,D+L-.3,[.95,.94,.9],LAMP,'bflru');
    sink.colliders.push({type:'prism',ring:ring4(e,s0,s1,D-.6,D+L+.6),y0:roof,y1:roof+.75,kind:'canopy',material:'metal'});
    // The menu board at the head of the first lane, lit, facing the cars that come in.
    const a=islands[0],m=D+L-.45;
    for (const k of [-1,1]) {const [x,z]=e.at(a+k*.5,m);post(T,x,z,y+.16,y+2.7,.05,.05,6,rgb('#3a3f44'),METAL);}
    box(T,e.F,a-.72,a+.72,y+1.15,y+2.75,m-.12,m-.02,rgb('#2c3136'),PAINT,'');
    const face=sink.buf('bldgTrim','all',false);
    for (let i=0;i<3;i++) {
      const low=y+1.22+.43*i;
      box(face,e.F,a-.64,a+.64,low,low+.39,m-.02,m,[.95,.93,.86],[FINISH.sign,0],'blrud');
      box(face,e.F,a-.64,a-.48,low,low+.39,m,m+.005,accent,PAINT,'blrud');
    }
    box(T,e.F,a-.72,a+.72,y+2.5,y+2.75,m-.02,m+.01,accent,PAINT,'bu');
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
    const y=tile.height(x,z),top=y+3.9,c=[q.x+q.fx*(h*.2),q.z+q.fz*(h*.2)];
    post(T,x,z,y-.1,y+1.05,.3,.28,10,accent,PAINT,false);
    post(T,x,z,y+1.05,y+1.12,.29,.2,10,scale(accent,.7),METAL);
    post(T,x,z,y+1.1,top,.075,.065,8,rgb('#cfd2d4'),METAL);
    // The boom arches up and over the stall in the wash's colour; two hoses hang from it.
    const bx=x+(c[0]-x)*.85,bz=z+(c[1]-z)*.85,arc=t=>[x+(bx-x)*t,top-.05+Math.sin(Math.PI*Math.min(1,t*1.3))*.75-t*.5,z+(bz-z)*t];
    for (let k=0;k<6;k++) strut(T,arc(k/6),arc((k+1)/6),.06,accent,PAINT);
    for (const t of [.55,1]) {const [hx,hy,hz]=arc(t);strut(N,[hx,hy,hz],[hx+(x-hx)*.12,y+1.15,hz+(z-hz)*.12],.025,[.06,.06,.065],[FINISH.metal,FADE.fine]);}
    sink.colliders.push({type:'cylinder',x,z,r:.32,y0:y,y1:y+1.12,kind:'post'},{type:'cylinder',x,z,r:.09,y0:y,y1:top+.7,kind:'post'});
    n++;
  }
  return n;
}

const BODIES=[[0,24],[2,44],[3,24],[1,8]],PAINTS=[[.8,.8,.79],[.02,.02,.022],[.22,.225,.23],[.45,.46,.47],[.05,.1,.24],[.3,.03,.03],[.6,.6,.62],[.12,.14,.12]];
const pick=(random,list)=>{let r=random()*list.reduce((t,[,w])=>t+w,0);for (const [k,w] of list) if ((r-=w)<0) return k;return list[0][0];};
/** A dealer's stock in rows out front, angled to the street in herringbone pairs: an aisle off the glass and between row pairs. -> cars placed */
export function displayRows(sink,e,tile,{id,most=60}) {
  if (!tile.surfaceAt) return 0;
  const space=spaceOf(tile),random=rng(hashPoint(...fixedOf(...e.at(0,0),tile.origin),71)),P=3.3,rows=[[7.4,.55],[12.4,-.55],[24,.55],[29,-.55],[40.6,.55]],ax=-e.nz,az=e.nx;
  let n=0;
  for (const [o,a] of rows) {
    const fx=e.nx*Math.cos(a)+ax*Math.sin(a),fz=e.nz*Math.cos(a)+az*Math.sin(a),px=-fz,pz=fx;
    for (let s=-12+P/2;s<e.len+12 && n<most;s+=P) {
      const [x,z]=e.at(s,o),shape={x,z,ux:fx,uz:fz,hu:2.45,hv:1.05};
      if (!space.known(x,z) || space.blocker('car',shape,{on:['parking','hard'],road:1.2,gap:.15,y1:1.8})) continue;
      space.claim('car',shape,{id,owner:id,y1:1.8});
      const y=tile.height(x,z),yaw=Math.atan2(fx,fz)+(random()-.5)*.02;
      sink.instance('car.parked',x,y,z,yaw,1,1,1,pick(random,BODIES),PAINTS[Math.floor(random()*PAINTS.length)],0);
      sink.colliders.push({type:'prism',kind:'car',y0:y-.2,y1:y+1.5,ring:[[-2.2,-.88],[2.2,-.88],[2.2,.88],[-2.2,.88]].map(([u,v])=>[x+fx*u+px*v,z+fz*u+pz*v])});
      n++;
    }
  }
  return n;
}

/** Before a showroom: three flags by the way in, and one car up on a raised pad where the lot meets the street. */
export function dealerFront(sink,e,tile,{id,s,w}) {
  if (!tile.surfaceAt) return;
  const space=spaceOf(tile),T=sink.buf('bldgTrim'),random=rng(hashPoint(...fixedOf(...e.at(0,0),tile.origin),73)),firm=['ground','hard','parking','sidewalk'];
  let k=0;
  for (const d of [w/2+2.2,-(w/2+2.2),w/2+4.6,-(w/2+4.6),w/2+7,-(w/2+7)]) for (const o of [3.2,5,7]) {
    if (k>=3) break;
    const [x,z]=e.at(s+d,o);
    if (!space.known(x,z) || space.blocker('stand',{x,z,r:.3},{on:firm,road:.8,y1:9.5})) continue;
    space.claim('stand',{x,z,r:.3},{id,owner:id,y1:9.5});
    const y=tile.height(x,z);
    // A field flag, made a flagpole's size: 9 m, a 1.6 m fly, waving.
    sink.instance('sport.flag',x,y,z,Math.atan2(-e.nz,e.nx),3.2,4.2,3.2,[0,18,16][k],[1,1,1],0);
    post(T,x,z,y-.2,y+.18,.16,.14,10,rgb('#b9b6ae'),CONC);
    sink.colliders.push({type:'cylinder',x,z,r:.12,y0:y,y1:y+9,kind:'pole',material:'metal'});
    k++;
    break;
  }
  // The pad: out front where the dealer's ground meets the street if there is room, else beside the way in; the car on it broadside.
  const spots=[];
  for (let o=40;o>=6;o-=2) for (const t of [.12,.88,.5,.3,.7]) spots.push([e.len*t,o,/road|sidewalk/.test(tile.surfaceAt(...e.at(e.len*t,o+7)) ?? '')?0:/road|sidewalk/.test(tile.surfaceAt(...e.at(e.len*t,o+13)) ?? '')?1:2+Math.abs(e.len*t-s)/50+o/40]);
  spots.sort((a,b)=>a[2]-b[2]);
  for (const [c,o] of spots) {
    const ring=[[c-3.4,o-1.9],[c+3.4,o-1.9],[c+3.4,o+1.9],[c-3.4,o+1.9]].map(([a,b])=>e.at(a,b));
    if (!ring.every(q=>space.known(...q)) || space.blocker('equipment',{ring},{on:['ground','hard','parking'],road:1.5,y1:2.2})) continue;
    space.claim('equipment',{ring},{id,owner:id,y1:2.2});
    const y=Math.max(...ring.map(q=>tile.height(...q))),top=y+.5,G=(a,h,b)=>e.F(c+a,h,o+b);
    box(T,G,-3.4,3.4,y-.5,top,-1.9,1.9,rgb('#c9c5bc'),CONC,'d');
    box(T,G,-3.45,3.45,top-.12,top+.02,-1.95,1.95,rgb('#2d3134'),METAL,'d');
    const [x,z]=e.at(c,o);
    sink.instance('car.parked',x,top+.02,z,Math.atan2(-e.nz,e.nx)+(random()<.5?0:Math.PI),1,1,1,pick(random,BODIES),PAINTS[1+Math.floor(random()*(PAINTS.length-1))],0);
    sink.colliders.push({type:'prism',ring,y0:y-.5,y1:top,kind:'steps'},{type:'prism',kind:'car',y0:top,y1:top+1.5,ring:[[-2.2,-.88],[2.2,-.88],[2.2,.88],[-2.2,.88]].map(([a,b])=>e.at(c+a,o+b))});
    return;
  }
}

/** An arch round a tunnel door, standing proud of the wall: two legs and a half ring in bands of colour, up past the roof. */
export function washArch(sink,e,{s,y,r,spring,o,colours,bar=.6,deep=.55}) {
  const T=sink.buf('bldgTrim'),R=r+bar,n=18,F=e.F;
  for (const k of [-1,1]) {
    box(T,F,k<0?s-R:s+r,k<0?s-r:s+R,y-.1,spring,o,o+deep,colours[0],PAINT,'ud');
    const [x,z]=e.at(s+k*(r+bar/2),o+deep/2);
    sink.colliders.push({type:'cylinder',x,z,r:Math.max(bar,deep)*.6,y0:y,y1:spring,kind:'post',material:'metal'});
  }
  // A closed section needs just the outward faces. Reuse its four corners
  // into the next sector and carry the broad colour bands around the bend.
  const section=i=>{
    const a=i*Math.PI/n,x=Math.cos(a),y=Math.sin(a);
    return [F(s+x*R,spring+y*R,o),F(s+x*R,spring+y*R,o+deep),
      F(s+x*r,spring+y*r,o+deep),F(s+x*r,spring+y*r,o)];
  };
  let a=section(0);
  const lining=scale(colours[0],.54);
  for (let i=0;i<n;i++) {
    const b=section(i+1),c=colours[Math.floor(i/3)%colours.length];
    polygon(T,[a[0],b[0],b[1],a[1]],c,null,PAINT);
    polygon(T,[a[1],b[1],b[2],a[2]],c,null,PAINT);
    polygon(T,[a[2],b[2],b[3],a[3]],lining,null,PAINT);
    polygon(T,[a[3],b[3],b[0],a[0]],c,null,PAINT);
    a=b;
  }
}

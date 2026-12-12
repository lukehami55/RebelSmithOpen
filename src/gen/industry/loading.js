// Fit service openings to usable pavement on this wall. The yard stays
// driveable: no invented trucks, platforms across an alley or new footprints.
import {spaceOf} from '../../world/clearance.js';
import {pane,OPEN} from '../buildings/openings.js';
import {box,polygon} from '../buildings/mesh.js';
import {FINISH,rgb,scale,mix} from '../buildings/style.js';
import {FADE} from '../buildings/shell.js';

const PAVED=/^(hard|parking|driveway|gravel)$/;
const metal=[FINISH.metal,FADE.trim],paint=[FINISH.paint,FADE.trim];
const rubber=rgb('#393b3e'),zinc=rgb('#939797'),yellow=rgb('#e1b33e');

// Project the *rear* of a fitted trailer onto the wall. Parallel drop
// rows, trailers facing the wall and vehicles across the aisle don't count.
export function trailerDoors(e,parts) {
  const out=[];
  for (const p of parts) {
    if (!p.slot || p.key!=='dryVan' && p.key!=='reefer') continue;
    const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
    if (dx*e.nx+dz*e.nz<.97) continue;
    const x=p.x-dx*p.l/2-e.b[0],z=p.z-dz*p.l/2-e.b[1],s=x*e.rx+z*e.rz,d=x*e.nx+z*e.nz;
    if (d>=-.45 && d<=2.6 && s>=2 && s<=e.len-2) out.push(s);
  }
  const kept=[];
  for (const s of out.sort((a,b)=>a-b)) if (!kept.length || s-kept.at(-1)>=3.4) kept.push(s);
  return kept;
}

function approach(e,s,depth) {
  const [x,z]=e.at(s,(depth+.5)/2);
  return {x,z,ux:e.nx,uz:e.nz,hu:(depth-.5)/2,hv:1.85};
}

/** How far a vehicle can back straight in, checking both wheel tracks
 * and the centre. Unmapped turf and public walks give no positive evidence. */
export function apronDepth(tile,e,s,owner,observed=false) {
  let depth=0;
  const grade=tile.height(...e.at(s,.55));
  for (const d of [1,2.5,4,5.5,7,9,11,13,15,17]) {
    for (const delta of [-1.65,0,1.65]) {
      const [x,z]=e.at(s+delta,d),surface=tile.surfaceAt?.(x,z);
      if (!(PAVED.test(surface) || (d===1 || observed) && surface==='ground') ||
          Math.abs(tile.height(x,z)-grade)>.18+d*.065) return depth<2?0:depth;
    }
    if ((d===7 || d===17) && spaceOf(tile).standing('stand',approach(e,s,d),{owner,ignore:['stand']})) return d===7?0:7;
    depth=d;
  }
  return depth;
}

// A short hood, side guides, a work light and safety paint on the jambs.
// All additions use the existing near-detail packet and fade together.
function hood(sink,e,s,y,w,h,reach) {
  const b=sink.near('bldgTrim',FADE.trim),a=w/2,head=y+h,F=e.F;
  box(b,F,s-a-.24,s+a+.24,head+.04,head+.16,.01,reach,zinc,metal,'b');
  for (const side of [-1,1]) {
    const c=s+side*(a+.08);
    box(b,F,c-.08,c+.08,y,head+.04,.01,.14,rubber,metal,'bud');
    box(b,F,c-.075,c+.075,y+.12,y+1.03,.14,.155,yellow,paint,'budlr');
  }
  box(b,F,s-.38,s+.38,head-.025,head+.04,.16,Math.min(.4,reach),[.94,.9,.73],[FINISH.lamp,FADE.trim],'ub');
}

function guides(sink,p,e,tile,s,depth) {
  const b=sink.near('bldgTrim',FADE.trim),run=Math.min(6,depth-.8);
  for (const side of [-1,1]) {
    const c=s+side*1.62;
    for (let d=1;d<run-.3;d+=1.6) {
      const end=Math.min(run,d+1.6);
      polygon(b,[[c-.05,end],[c+.05,end],[c+.05,d],[c-.05,d]].map(([u,v])=>{
        const [x,z]=e.at(u,v);return [x,tile.height(x,z)+.025,z];
      }),yellow,null,paint);
    }
  }
  // Later planting/fixtures yield. Measured fleet stands rank above this claim.
  if (tile.stage!==3) spaceOf(tile).claim('equipment',approach(e,s,depth),{id:'loading',owner:'b:'+p.id,y1:4.2});
}

export function serviceBay(sink,p,e,tile,{s,y,top,seed,colour}) {
  const owner='b:'+p.id;
  let depth=apronDepth(tile,e,s,owner);
  if (depth<7) {
    for (const d of [-2.4,2.4,-4.8,4.8]) {
      if (s+d<2.45 || s+d>e.len-2.45) continue;
      const available=apronDepth(tile,e,s+d,owner);
      if (available>=7) {y+=tile.height(...e.at(s+d,.5))-tile.height(...e.at(s,.5));s+=d;depth=available;break;}
    }
  }
  const h=Math.min(3.65,top-y-.7);
  if (h<2.6 || [-1.8,0,1.8].some(a=>/^(building|pool|water)$/.test(tile.surfaceAt?.(...e.at(s+a,.65))))) return;
  pane(sink,e.F,s,y,3.6,h,OPEN.dock,mix(colour,zinc,.45),seed,.13);
  if (depth<7) {
    // A flush light can still mark a service door facing a narrow alley.
    // There is no evidence here for paint, a projecting hood or guard posts.
    if (y+h+.52<top) {
      const [x,z]=e.at(s,.02);
      sink.instance('bldgWallPack',x,y+h+.27,z,Math.atan2(e.nx,e.nz));
    }
    return;
  }
  hood(sink,e,s,y,3.6,h,depth>=13?1.32:.65);
  guides(sink,p,e,tile,s,depth);
  // Guards sit outside the jambs. Omit each separately by a corner or walk.
  const space=spaceOf(tile);
  for (const side of [-1,1]) {
    const a=s+side*2.14,[x,z]=e.at(a,.68);
    if (a<.4 || a>e.len-.4 || !space.known(x,z) || space.blocker('equipment',{x,z,r:.15},{owner,gap:.24,road:.2,on:['hard','parking','gravel']})) continue;
    const g=tile.height(x,z),b=sink.buf('bldgTrim');
    box(b,e.F,a-.1,a+.1,g-.12,g+1.04,.58,.78,yellow,[FINISH.paint,0],'d');
    box(b,e.F,a-.105,a+.105,g+.82,g+.93,.575,.785,rubber,[FINISH.paint,0],'du');
    sink.colliders.push({type:'cylinder',kind:'post',material:'metal',x,z,r:.14,y0:g-.12,y1:g+1.04});
  }
}

export function loadingBank(sink,p,e,tile,{floor,top,pal,random,seed,grade,share,measured=trailerDoors(e,tile.industryPlan?.parts ?? [])}) {
  const owner='b:'+p.id;
  const n=Math.max(1,Math.min(14,Math.floor(e.len*share/4.2))),left=random()<.5;
  let rows=measured.map(s=>({s,depth:apronDepth(tile,e,s,owner,true)})).filter(q=>q.depth>=7);
  if (!rows.length) {
    const slots=Math.min(64,Math.floor((e.len-1)/4.2)),pitch=(e.len-1)/slots;
    rows=Array.from({length:slots},(_,i)=>{
      const s=.5+pitch*(i+.5);
      return {s,depth:apronDepth(tile,e,s,owner)};
    }).filter(q=>q.depth>=7);
    rows.sort((a,b)=>b.depth-a.depth || (left?1:-1)*(a.s-b.s));
  }
  const deep=rows.filter(q=>q.depth>=17 && top-grade(q.s)>=4.72);
  const chosen=(deep.length?deep.slice(0,measured.length?24:n):rows.slice(0,1)).sort((a,b)=>a.s-b.s);
  for (const [i,{s,depth}] of chosen.entries()) {
    const y=grade(s)+1.12;
    if (!deep.length) {
      // A shallow court admits one van, not a row of semitrailers.
      serviceBay(sink,p,e,tile,{s,y:grade(s)+.025,top,seed,colour:pal.wall});
      break;
    }
    pane(sink,e.F,s,y,2.7,3,OPEN.dock,[.56,.56,.54],(seed+i)&255,.14);
    const [x,z]=e.at(s);
    sink.instance('bldgDockGear',x,y,z,Math.atan2(e.nx,e.nz),1,1,1);
    guides(sink,p,e,tile,s,depth);
  }
  // Keep personnel access even on shallow service alleys.
  const s=[1.4,e.len-1.4].find(t=>chosen.every(q=>Math.abs(q.s-t)>3) &&
    [.8,1.6].every(d=>!/^(building|pool|water|road)$/.test(tile.surfaceAt?.(...e.at(t,d)))));
  if (s!=null) {
    const y=Math.max(floor,grade(s))+.02;
    if (y+2.3<top) pane(sink,e.F,s,y,1,2.12,OPEN.service,scale(pal.wall,.5),seed,.05);
    if (y+2.85<top) {
      const [x,z]=e.at(s,.02);
      sink.instance('bldgWallPack',x,y+2.53,z,Math.atan2(e.nx,e.nz));
    }
  }
}

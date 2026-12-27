// What stands about an apartment house: a pen for its dumpster at the edge of the lot, mail boxes by the walk, a sign for people who
// look for a flat, and roofs over the cars where the photograph shows a pale, even strip over a row. All of it is worked out from the
// plan both tiles of a seam share; the tile that owns a spot draws it.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,hashString} from '../../core/rng.js';
import {pointAt,project} from '../../core/line.js';
import {isMinor} from '../roads/network.js';

const PEN='flats.pen',ROOF='flats.carport',SIGN='flats.sign',MAIL='mailbox.cluster';
// A pen stands on the pavement it is emptied from as often as on a pad of its own.
const PAVED={on:['ground','hard','dirt','gravel','parking'],step:.4};
const TINTS=[[1,1,1],[.78,.74,.7],[1.12,1.08,1.02],[.72,.8,.76]];

/** A row of stalls, in order along it: [{list}]. Only what flats use. */
export function flatRows(stalls) {
  const rows=new Map();
  for (const p of stalls ?? []) if (p.use==='apartment' && p.row && !p.angled && !p.slant && (!p.kind || p.kind==='car')) (rows.get(p.row) ?? rows.set(p.row,[]).get(p.row)).push(p);
  return [...rows.values()].filter(l=>l.length>=5).map(l=>l.sort((a,b)=>a.k-b.k));
}

/**
 * How many stalls of a row the photograph shows under one long roof: paler than the lane before them and as even as sheet metal, where
 * cars or bare paving would show dark and light by turns. photo(x,z) -> linear [r,g,b] or null.
 */
export function roofed(row,photo) {
  const light=c=>c?c[0]*.3+c[1]*.59+c[2]*.11:null,over=[],lane=[];
  for (const p of row) {
    for (const a of [-1.6,-.5,.6,1.7]) for (const s of [-.8,.8]) {const v=light(photo(p.x+p.fx*a+p.ux*s,p.z+p.fz*a+p.uz*s));if (v!==null) over.push(v);}
    const v=light(photo(p.x-p.fx*(p.depth/2+2.4),p.z-p.fz*(p.depth/2+2.4)));
    if (v!==null) lane.push(v);
  }
  if (over.length<row.length*6 || lane.length<3) return false;
  const mean=l=>l.reduce((a,b)=>a+b,0)/l.length,m=mean(over),spread=Math.sqrt(mean(over.map(v=>(v-m)**2)));
  return m>.3 && spread<m*.16 && m>mean(lane)*1.45;
}

/** Where a lane of private ground leaves a street: a spot on the lane just clear of the crossing, and the way across it. */
function gates(network) {
  const out=[];
  for (const node of network?.nodes?.values() ?? []) {
    const street=node.edges.filter(({edge})=>!isMinor(edge) && !edge.bridge && !edge.freeway && !edge.link).sort((a,b)=>b.edge.half-a.edge.half)[0],lane=node.edges.filter(({edge})=>edge.cls==='service');
    if (!street || lane.length!==1 || lane[0].edge.length<20) continue;
    const {edge,out:away}=lane[0],p=pointAt(away?edge.points:edge.points.toReversed(),street.edge.half+5);
    out.push({x:p.x,z:p.z,ox:p.dz,oz:-p.dx,half:edge.half,yaw:Math.atan2(p.dx,p.dz)});
  }
  return out.sort((a,b)=>a.x-b.x || a.z-b.z);
}

export function flatsYard(put) {
  const {tile}=put,plan=(tile.buildingPlan?.buildings ?? []).filter(b=>b.kind==='apartment' && b.flats),rows=flatRows(tile.parking?.stalls),fix=(x,z)=>fixedOf(x,z,tile.origin),dice=(x,z,salt)=>hashPoint(...fix(x,z).map(Math.round),salt);
  if (!plan.length) return;
  const covered=new Set(),tone=[0,0,0],photo=tile.imagery && ((x,z)=>tile.imagery.color(x,z,tone)?tone.map(v=>(v/255)**2.2):null);
  for (const row of rows) {
    if (!photo || !roofed(row,photo)) continue;
    covered.add(row);
    for (const p of row) {
      if (!put.own(p.x,p.z)) continue;
      put.rows.add(ROOF,p.x,tile.height(p.x,p.z),p.z,Math.atan2(p.fx,p.fz),{sx:p.pitch/2.7,variant:p.k&1});
      if (p.k&1) put.pole(p.x+p.fx*2,p.z+p.fz*2,.09,2.4,ROOF);
    }
  }
  const lanes=(tile.network?.edges ?? []).filter(e=>e.cls==='service'),free=(x,z)=>!lanes.some(e=>{const q=project(e.points,x,z);return q && Math.hypot(q.x-x,q.z-z)<e.half+2.4;});
  // One pen for every two or three houses, past the end of a row or behind it, away from the doors.
  const pens=[];
  for (const b of plan) {
    const [x,z]=b.center;
    let best=null;
    for (const row of rows) if (!covered.has(row)) for (const [p,way] of [[row[0],-1],[row.at(-1),1]]) {
      const d=Math.hypot(p.x-x,p.z-z);
      if (d>70) continue;
      for (const [ox,oz,yaw] of [[p.x+p.ux*way*(p.pitch/2+2.7),p.z+p.uz*way*(p.pitch/2+2.7),Math.atan2(-p.fx,-p.fz)],[p.x+p.fx*(p.depth/2+2.4),p.z+p.fz*(p.depth/2+2.4),Math.atan2(-p.fx,-p.fz)]]) {
        const door=b.door?Math.hypot(b.door.x-ox,b.door.z-oz):30,score=Math.min(door,40)-d*.3;
        if ((!best || score>best.score) && !pens.some(q=>Math.hypot(q[0]-ox,q[1]-oz)<55) && put.fits(PEN,ox,oz,yaw,PAVED) && free(ox,oz)) best={score,at:[ox,oz],yaw};
      }
    }
    if (!best) continue;
    pens.push(best.at);
    const n=dice(...best.at,71);
    put.place(PEN,best.at,best.yaw,{variant:n%3,tint:TINTS[n%TINTS.length]},0);
    if (put.own(...best.at)) {
      const [px,pz]=best.at,c=Math.cos(best.yaw),s=Math.sin(best.yaw),y=tile.height(px,pz);
      put.colliders.push({type:'prism',kind:PEN,y0:y-.3,y1:y+1.8,ring:[[-1.9,-1.6],[1.9,-1.6],[1.9,1.5],[-1.9,1.5]].map(([a,q])=>[px+a*c+q*s,pz-a*s+q*c]),instance:{kind:PEN}});
    }
  }
  // Letters come to one place for a few houses, in the complexes with lots and lawns of the last sixty years; a city house of flats has its
  // boxes in the hall.
  const posts=[];
  for (const f of tile.buildingPlan.frontage ?? []) {
    if (f.kind!=='apartment' || !f.door) continue;
    const h=hashString(String(f.id)),{x,z,dirX,dirZ}=f.door,own=tile.buildingPlan.byId?.get(f.id);
    if ((own?.built?.year ?? 1980)<1962 || own && plan.filter(b=>Math.hypot(b.center[0]-own.center[0],b.center[1]-own.center[1])<130).length<3) continue;
    if (h%4<3 && !posts.some(q=>Math.hypot(q[0]-x,q[1]-z)<48)) {
      const spot=put.settle(MAIL,x+dirX*3-dirZ*2.6,z+dirZ*3+dirX*2.6,-dirZ,dirX,{yaw:Math.atan2(dirX,dirZ),max:4});
      if (spot && put.clear(...spot,6)) {
        posts.push(spot);
        put.place(MAIL,spot,Math.atan2(dirX,dirZ),{},.35,1.4);
        // Big houses need two or three of the same side by side.
        for (const k of [1,2]) if (h%5>=k) {const q=[spot[0]-dirZ*1.25*k,spot[1]+dirX*1.25*k];if (put.fits(MAIL,...q,Math.atan2(dirX,dirZ))) put.place(MAIL,q,Math.atan2(dirX,dirZ),{},.35,1.4);else break;}
      }
    }
  }
  // The sign, where the lane of the complex leaves the street: one in a place, on the lawn, across the way of those who drive by.
  const signs=[];
  for (const q of gates(tile.network)) {
    if (plan.filter(b=>Math.hypot(b.center[0]-q.x,b.center[1]-q.z)<110).length<3 || signs.some(s=>Math.hypot(s[0]-q.x,s[1]-q.z)<220)) continue;
    const yaw=q.yaw+Math.PI/2;
    let spot=null;
    for (const [ox,oz] of [[q.ox,q.oz],[-q.ox,-q.oz]]) spot??=put.settle(SIGN,q.x+ox*(q.half+2.2),q.z+oz*(q.half+2.2),ox,oz,{yaw,max:5,on:['ground']});
    if (!spot) continue;
    signs.push(spot);
    put.place(SIGN,spot,yaw,{variant:dice(...spot,73)%2},.8,1.6);
  }
}

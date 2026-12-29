// No door over nothing. When a building is finished every door at the ground is asked once more what one steps out on. Where that is more than a
// step down it gets what the slope asks for: one step, a ramp for a shed, a landing with a flight straight out, or, where a neighbour or a street
// leaves no room for that, a flight along the wall. Kits that lay ground of their own (porch, deck, slab, balcony) are asked first. The door of an
// upper floor gets no flight, and none is laid that would run into a door, a window, a porch or a floor overhead (claims.js: crosses).
import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,scale,rgb} from './style.js';
import {flight,layFlight,RUN} from './stairs.js';
import {neighbourClearance} from './site.js';
import {inside} from './poly.js';

/** The highest step nobody notices, the deepest drop a stair of ours goes down, and the deepest before a home. */
export const STEP=.22,DEEP=3,HOME=1.7;
const TIMBER=rgb('#8c7a64');

export function underfoot(sink,p,tile,ctx) {
  const done=[],home=/^(house|mobilehome|rowhouse|townhouse|tripledecker|apartment|garage|shed)$/.test(p.kind);
  for (const c of sink.claims.wall) {
    if (c.kind!=='door' && c.kind!=='patio') continue;
    const F=(s,y,o=0)=>[c.x+c.rx*s-c.rz*o,y,c.z+c.rz*s+c.rx*o],grade=(s,o)=>{const [x,,z]=F(s,0,o);return tile.height(x,z);};
    const drop=c.y0-floorBefore(sink,F,c.y0,grade);
    if (drop<=STEP || drop>(home?HOME:DEEP) || sink.claims.upstairs(c)) continue;
    const from=sink.colliders.length;
    if (steppedOut(sink,F,c,drop,{p,tile,ctx,grade})) {done.push(c);sink.claims.solid.push(...sink.colliders.slice(from));}
  }
  return done;
}

/** Whether a car can come to a garage: a drive of its own, or paving up to its door. Known once the ground is laid; the drives of a tile are those
 *  that every tile about them lays alike. */
export function driven(tile,{id,garage:g}) {
  if (!g || !tile.drivePlan || !tile.surfaceAt || tile.drivePlan.drives.some(d=>d.id===id)) return true;
  return [1.2,3].every(o=>/driveway|parking|road|hard|gravel|court/.test(tile.surfaceAt(g.x+g.dirX*o,g.z+g.dirZ*o) ?? ''));
}
/** What one stands on half a metre before a door whose foot is at y. */
export function floorBefore(sink,F,y,grade) {
  let floor=grade(0,.45);
  const at=[-.25,0,.25].map(s=>F(s,0,.45));
  for (const c of [...sink.claims.solid,...sink.claims.floors]) {
    if (!c.ring || !(c.y1<y+.35 && c.y1>floor) || c.kind==='building' || c.kind==='post') continue;
    if (at.every(([x,,z])=>inside(x,z,c.ring))) floor=c.y1;
  }
  return floor;
}

function steppedOut(sink,F,c,drop,{p,tile,ctx,grade}) {
  const shed=p.kind==='shed',home=/^(house|mobilehome|rowhouse|townhouse|tripledecker|garage|shed)$/.test(p.kind),{style}=p,ring=p.reg.ring;
  const colour=shed?TIMBER:scale(home && style?.foundation || [.5,.49,.46],1.08),finish=shed?FINISH.wood:FINISH.concrete;
  const blocked=(s,o)=>{const [x,,z]=F(s,0,o);return inside(x,z,ring) || /road|water|building|track/.test(tile.surfaceAt?.(x,z) ?? '');};
  const [mx,,mz]=F(0,0,.05);
  let room=neighbourClearance(ctx,p.id,mx,mz,-c.rz,c.rx,6.5)-.25;
  for (let o=.3;o<room;o+=.3) if (blocked(0,o)) {room=o-.3;break;}
  const half=Math.min(c.half+.22,Math.max(c.half,.62)),T=sink.buf('bldgTrim'),x=[finish,0],top=c.y0-.03;
  const solid=(s0,s1,o1,y1,kind='porch')=>{
    const low=Math.min(grade(s0,o1),grade(s1,o1),grade(0,.2))-.35;
    box(T,F,s0,s1,low,y1,0,o1,colour,x,'bd');
    sink.colliders.push({type:'prism',ring:[[s0,0],[s1,0],[s1,o1],[s0,o1]].map(([s,o])=>{const q=F(s,0,o);return [q[0],q[2]];}),y0:low,y1,kind});
  };
  const low=(o1,...s)=>Math.min(...s.map(s=>grade(s,o1))),free=(s0,s1,o1)=>!sink.claims.crosses(F,s0,s1,o1,top,low(o1,s0,s1),c);
  if (shed && drop<.7 && room>1.2) {
    // A mower goes in and out: two boards and a slope.
    const l=Math.min(room,Math.max(.8,drop*3.2)),w=Math.min(half,.6),end=grade(0,l)+.03,q=[F(-w,end,l),F(w,end,l),F(w,top,.01),F(-w,top,.01)];
    polygon(T,q,colour,null,x);
    for (const k of [-1,1]) {const e=[F(k*w,end-.12,l),F(k*w,top-.3,.01),F(k*w,top,.01),F(k*w,end,l)];polygon(T,k<0?e:e.reverse(),scale(colour,.8),null,x);}
    sink.claims.stand(F,-w,w,l*.6,top-drop*.3);
    return true;
  }
  if (drop<.42) {
    if (room<.4) return false;
    solid(-half,half,Math.min(room,.46),c.y0-drop*.5);
    return true;
  }
  const deep=c.kind==='patio'?1.15:1,rail=drop>.7,run=layFlight(top,o=>grade(0,o),deep);
  if (room>deep+run.n*RUN+.55) {
    const end=deep+run.n*RUN,w=[sink.claims.narrow(F,0,half,end,c.y0),c.half+.06,.5].find((w,i,l)=>w>=.48 && w<=l[0]+.01 && free(-w,w,end));
    if (w) {
      solid(-w,w,deep,top);
      flight(sink,{F,s:0,half:Math.min(w,.8),from:top,to:o=>grade(0,o),start:deep,colour,rail,finish});
      return true;
    }
  }
  if (room<.95) return false;
  // Along the wall, to the side where the ground is nearer and nobody's way is cut.
  const wide=Math.min(1.1,room),side=[1,-1].map(k=>{
    const G=(t,y,o=0)=>F(k*(half+o),y,k>0?wide/2-t:wide/2+t),f=layFlight(top,o=>grade(k*(half+o),wide/2),0),s0=k>0?half:-half-f.end-.5,s1=k>0?half+f.end+.5:-half;
    let open=free(Math.min(s0,-half),Math.max(s1,half),wide);
    for (let s=s0+.1;open && s<s1;s+=.4) open=!blocked(s,wide*.6);
    return open?{G,f}:null;
  }).filter(Boolean).sort((a,b)=>a.f.n-b.f.n)[0];
  if (!side) {
    if (!free(-half,half,Math.min(room,deep))) return false;
    solid(-half,half,Math.min(room,deep),top);
    return true;
  }
  solid(-half,half,wide,top);
  flight(sink,{F:side.G,s:0,half:wide/2-.04,from:top,to:o=>grade(0,wide/2)+(side.f.foot-grade(0,wide/2))*Math.min(1,o/Math.max(.3,side.f.end)),layout:side.f,start:0,colour,rail,finish});
  return true;
}

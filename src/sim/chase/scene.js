// Where a getaway begins. The player's pin can lie anywhere, so what is robbed comes from what really stands about it: a shop or a filling
// station if there is one, else a home, a barn, a workshop, a school; and on an empty road a security van that was made to stop. Pure: all it
// knows of the world comes through `place`, so it can be tried without one.
import {clamp,smoothstep} from '../../game/core/math.js';

/** What each kind of building is worth as a target, and who works or lives there. */
const TARGETS={
  shop:{worth:1,who:'clerk',kinds:['retail','mainstreet','strip','pad','bigbox','canopy']},
  home:{worth:.8,who:'owner',kinds:['house','rowhouse','townhouse','tripledecker','mobilehome']},
  farm:{worth:.86,who:'farmer',kinds:['barn','greenhouse','shed','tank']},
  yard:{worth:.72,who:'worker',kinds:['warehouse','garage','parking']},
  office:{worth:.74,who:'clerk',kinds:['office','hotel','midrise','tower']},
  hall:{worth:.6,who:'warden',kinds:['civic','school','church']},
  flats:{worth:.55,who:'owner',kinds:['apartment']},
};
const OF=new Map(Object.entries(TARGETS).flatMap(([what,t])=>t.kinds.map(k=>[k,{what,...t}])));
export const targetOf=kind=>OF.get(kind) ?? null;

/** How far from the pin along its road the truck may wait for its driver, and how far he may have to run. */
const REACH=56,RUN=30;
/** Where he stands to open the driver's door, out from the middle of the truck and ahead of it: behind its free edge, so that it swings past him. */
export const DOOR={out:1.62,ahead:-.42};
/** How far the door stands open while he gets in, u of the way: he pulls it to at the end. */
export const doorSwing=u=>1.12*(1-smoothstep(.72,.98,u));

const at=(p,side,s=0)=>({x:p.x-p.dz*side+p.dx*s,z:p.z+p.dx*side+p.dz*s});

/**
 * The way on foot from a to b round whatever stands between them: [{x,z}] with corners cut where that is free, or null.
 * free(x,z): somebody can walk there. Metre squares, searched within `room` metres of the straight line.
 */
export function walk(a,b,free,{room=14,longest=RUN*1.9}={}) {
  const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz) || 1,ux=dx/l,uz=dz/l,wide=2*room+1,long=Math.ceil(l)+2*room+1;
  // Squares along the line (i) and across it (j).
  const point=(i,j)=>({x:a.x+ux*(i-room)-uz*(j-room),z:a.z+uz*(i-room)+ux*(j-room)});
  const known=new Map(),open=(x,z,k)=>{if (!known.has(k)) known.set(k,free(x,z));return known.get(k);};
  const key=(i,j)=>i*wide+j,cost=new Map([[key(room,room),0]]),from=new Map(),list=[[l,room,room]],closed=new Set();
  let end=null;
  while (list.length) {
    let best=0;
    for (let k=1;k<list.length;k++) if (list[k][0]<list[best][0]) best=k;
    const [,i,j]=list.splice(best,1)[0],here=key(i,j);
    if (closed.has(here)) continue;
    closed.add(here);
    const p=point(i,j),c=cost.get(here);
    if (Math.hypot(p.x-b.x,p.z-b.z)<1.05) {end=[i,j];break;}
    if (c>longest) return null;
    for (let di=-1;di<=1;di++) for (let dj=-1;dj<=1;dj++) {
      const I=i+di,J=j+dj,k=key(I,J);
      if (!di && !dj || I<0 || J<0 || I>=long || J>=wide || closed.has(k)) continue;
      const q=point(I,J),goal=Math.hypot(q.x-b.x,q.z-b.z);
      if (goal>1.05 && !open(q.x,q.z,k)) continue;
      // Nor through anything thinner than a square, or round a corner of it.
      if (!free(p.x+(q.x-p.x)*.35,p.z+(q.z-p.z)*.35) || !free(p.x+(q.x-p.x)*.68,p.z+(q.z-p.z)*.68)) continue;
      const n=c+Math.hypot(di,dj);
      if (n>=(cost.get(k) ?? Infinity)) continue;
      cost.set(k,n);from.set(k,[i,j]);list.push([n+goal,I,J]);
    }
  }
  if (!end) return null;
  const path=[b];
  for (let n=end;n;n=from.get(key(...n))) path.unshift(point(...n));
  path[0]=a;
  // A straight line wherever nothing stands in it.
  const clear=(p,q)=>{const d=Math.hypot(q.x-p.x,q.z-p.z),n=Math.ceil(d/.3);for (let k=1;k<n;k++) if (!free(p.x+(q.x-p.x)*k/n,p.z+(q.z-p.z)*k/n)) return false;return true;};
  const out=[path[0]];
  for (let i=0;i<path.length-1;) {
    let j=path.length-1;
    while (j>i+1 && !clear(path[i],path[j])) j--;
    out.push(path[j]);i=j;
  }
  return out;
}
export const lengthOf=path=>path.reduce((s,p,i)=>i?s+Math.hypot(p.x-path[i-1].x,p.z-path[i-1].z):0,0);

/**
 * place: {doors:[{kind,x,z,dirX,dirZ}], free(x,z), level(x,z,y), kerb(p,side): room for the truck there}.
 * Gives {what,who,s,side,door:{x,z,dirX,dirZ},path,van}: where on the route the truck stands and how far from its middle, where the bag comes from, the way
 * to the driver's door. judge(scene): how badly it can be seen; of the most promising ones the best in both is taken. With nothing worth it in reach, `van`: a security van on the verge with its guard.
 */
export function chooseScene({route,place,judge=null}) {
  const lead=route.lead ?? 0,end=route.length-(route.tail ?? 0),first=Math.min(end-150,Math.max(lead<24?6:lead-22,6)),last=Math.min(end-160,lead+REACH);
  const stops=[];
  for (let s=first;s<=Math.max(first,last);s+=4) {
    const p=route.at(s),b=route.at(s+14),edge=clamp(p.width/2-1.22,0,3.5);
    if (p.bridge || p.dx*b.dx+p.dz*b.dz<.96) continue;
    // At the kerb, or beside whatever is parked there.
    // And with nothing in the way he leaves by, if there is such a place.
    const sides=[edge,Math.max(0,edge-1.6),Math.max(0,edge-2.4)].filter(side=>place.kerb(p,side)).map(side=>({s,p,side,off:Math.abs(s-lead),tight:place.exit?.(route,s,side) ?? 0}));
    if (sides.length) stops.push(sides.reduce((a,b)=>b.tight<a.tight?b:a));
  }
  const least=Math.min(...stops.map(q=>q.tight));
  stops.splice(0,stops.length,...stops.filter(q=>q.tight===least));
  if (!stops.length) stops.push({s:Math.max(6,lead),p:route.at(Math.max(6,lead)),side:Math.min(1.65,clamp(route.at(lead).width/2-1.22,0,3.5)),off:0});
  // The truck itself is in the way too.
  const around=({p,side})=>{
    const c=at(p,side);
    return (x,z)=>{
      const along=(x-c.x)*p.dx+(z-c.z)*p.dz,out=(z-c.z)*p.dx-(x-c.x)*p.dz;
      return (along>3.35 || along<-3.6 || Math.abs(out)>1.42) && place.free(x,z);
    };
  };
  const goal=stop=>at(stop.p,stop.side-DOOR.out,DOOR.ahead);
  const tries=[];
  for (const door of place.doors) {
    const target=targetOf(door.kind);
    if (!target) continue;
    const front={x:door.x+door.dirX*.95,z:door.z+door.dirZ*.95};
    for (const stop of stops) {
      const g=goal(stop),d=Math.hypot(g.x-front.x,g.z-front.z);
      if (d>RUN || d<3.5) continue;
      // A door that looks at the road is seen from it.
      const seen=((g.x-door.x)*door.dirX+(g.z-door.z)*door.dirZ)/(d || 1);
      tries.push({stop,door,front,target,score:target.worth*10-Math.abs(d-13)*.12-stop.off*.022+Math.max(-.4,seen)*2.4});
    }
  }
  tries.sort((a,b)=>b.score-a.score);
  // The way is searched for the most promising only, and once a door.
  const spent=new Map(),good=[];
  let looked=0;
  for (const t of tries) {
    if (looked>=14 || good.length>=(judge?6:1)) break;
    const n=spent.get(t.door) ?? 0;
    if (n>=2) continue;
    spent.set(t.door,n+1);looked++;
    if (!place.free(t.front.x,t.front.z)) continue;
    const path=walk(t.front,goal(t.stop),around(t.stop));
    if (!path || lengthOf(path)>RUN*1.35) continue;
    const scene={what:t.target.what,who:t.target.who,kind:t.door.kind,s:t.stop.s,side:t.stop.side,door:t.door,path,van:null};
    good.push({scene,worth:t.score-(judge?.(scene) ?? 0)*1.1});
  }
  if (good.length) return good.sort((a,b)=>b.worth-a.worth)[0].scene;
  // Nobody's door: a security van on the verge, on either side, a little behind the truck or ahead of it.
  const order=stops.slice().sort((a,b)=>a.off-b.off);
  for (const stop of order) for (const back of [10.5,13,-12]) for (const way of [1,-1]) {
    const p=route.at(stop.s-back),out=way*(p.width/2+1.75),c=at(p,out);
    if (!verge(place,p,c)) continue;
    // In a bend the verge behind can lie right beside the truck.
    const own0=at(stop.p,stop.side);
    if ([-2.8,0,2.8].some(a=>[-2.6,0,2.6].some(b=>Math.hypot(c.x+p.dx*a-own0.x-stop.p.dx*b,c.z+p.dz*a-own0.z-stop.p.dz*b)<3.3))) continue;
    // From its back doors, which look away from the way it drove.
    const yaw=Math.atan2(p.dx,p.dz)+(way>0?0:Math.PI)+.06*way,s=Math.sin(yaw),k=Math.cos(yaw);
    const door={x:c.x-s*3,z:c.z-k*3,dirX:-s,dirZ:-k},front={x:door.x-s*1.25,z:door.z-k*1.25},own=around(stop);
    const free=(x,z)=>{const f=(x-c.x)*s+(z-c.z)*k,o=(x-c.x)*k-(z-c.z)*s;return (Math.abs(f)>3.3 || Math.abs(o)>1.5) && own(x,z);};
    if (!free(front.x,front.z)) continue;
    const path=walk(front,goal(stop),free);
    if (path && lengthOf(path)<RUN) return {what:'van',who:'guard',kind:'van',s:stop.s,side:stop.side,door,path,van:{...c,yaw}};
  }
  // No verge either (a bridge, a tunnel mouth, a lane between walls): along the road on foot, out of nowhere.
  for (const stop of order) for (const back of [15,12,9,-14]) {
    const p=route.at(stop.s-back),way=stop.side>0?-1:1,front=at(p,way*Math.max(.6,p.width/2-.9));
    if (!place.free(front.x,front.z)) continue;
    const path=walk(front,goal(stop),around(stop));
    if (path && lengthOf(path)<RUN) return {what:'street',who:'guard',kind:'street',s:stop.s,side:stop.side,door:{...front,dirX:p.dx*Math.sign(back),dirZ:p.dz*Math.sign(back)},path,van:null};
  }
  const [stop]=order;
  return {what:'none',who:null,kind:null,s:stop.s,side:stop.side,door:null,path:[at(stop.p,stop.side-DOOR.out-1.6,DOOR.ahead-5),goal(stop)],van:null};
}
/** Level ground free of everything for the whole length of a van. */
function verge(place,p,c) {
  const y=place.height(c.x,c.z);
  if (y===null) return false;
  for (const a of [-2.6,-1,1,2.6]) for (const o of [-.95,0,.95]) {
    const x=c.x+p.dx*a-p.dz*o,z=c.z+p.dz*a+p.dx*o,h=place.height(x,z);
    if (h===null || Math.abs(h-y)>.42 || !place.free(x,z)) return false;
  }
  return true;
}

/** How far out the truck is `a` metres after it has left the kerb: over into its lane (pursuit.js). */
const leaving=(side,a)=>side+(Math.min(side,1.65)-side)*clamp((a-3)/11,0,1);

/** What the built world says about the road before the pin: `place` for chooseScene. */
export function placeOf({world,arena,route,fleet,overlap}) {
  const {view}=arena,lead=route.lead ?? 0,line=[];
  for (let s=Math.max(0,lead-30);s<=lead+REACH+10;s+=6) line.push(route.at(s));
  const near=(x,z,r)=>line.some(p=>Math.hypot(p.x-x,p.z-z)<r),doors=[],hit={depth:0,nx:0,nz:0,px:0,pz:0};
  for (const tile of world.tiles.values()) for (const f of tile.meta?.buildings?.frontage ?? []) {
    // Shops in a row each have a door of their own.
    for (const d of f.doors?.length?f.doors:f.door?[f.door]:[]) if (Number.isFinite(d.x) && near(d.x,d.z,RUN+4)) doors.push({kind:f.kind,x:d.x,z:d.z,dirX:d.dirX ?? 0,dirZ:d.dirZ ?? 1});
  }
  const height=(x,z)=>{const g=view.floorAt(x,z);return g && !g.provisional && (g.ny ?? 1)>.86?g.y:null;};
  function free(x,z) {
    const y=height(x,z);
    if (y===null) return false;
    const w=view.waterAt(x,z);
    if (w && w.y>y-.02) return false;
    for (const c of view.colliders(x,z,.8)) if (!c.gone && c.y1>y+.3 && c.y0<y+1.75 && overlap(c,x,z,.36,hit)) return false;
    return true;
  }
  function kerb(p,side) {
    const c=at(p,side);
    let ok=true;
    fleet.parkedNear(c.x,c.z,7,f=>{
      const along=(f.x-c.x)*p.dx+(f.z-c.z)*p.dz,out=(f.z-c.z)*p.dx-(f.x-c.x)*p.dz;
      if (Math.abs(along)<6.2 && Math.abs(out)<2.15) ok=false;
    });
    for (const a of [-2.6,0,2.6]) {const q=at(p,side,a);if (!free(q.x,q.z)) return false;}
    return ok;
  }
  /** How often something stands in the way the truck leaves by. */
  function exit(route,s,side) {
    let n=0;
    for (let a=4;a<=26;a+=2.2) {
      const q=route.at(s+a),out=leaving(side,a),c=at(q,out);
      let ok=[-1.25,0,1.25].every(k=>{const e=at(q,out+k);return free(e.x,e.z);});
      if (ok) fleet.parkedNear(c.x,c.z,6,f=>{
        const along=(f.x-c.x)*q.dx+(f.z-c.z)*q.dz,off=(f.z-c.z)*q.dx-(f.x-c.x)*q.dz;
        if (Math.abs(along)<3 && Math.abs(off)<2.2) ok=false;
      });
      if (!ok) n++;
    }
    return n;
  }
  return {doors,free,height,kerb,exit};
}

// Keep a named beachfront walk distinct from working piers and ordinary sand.
// A park boundary is evidence of public space, never evidence of a particular ride.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {dist,lengthOf,roundCorners,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {corridor} from '../ground/clip.js';
import {cut,depthInside,insideShape,join,lineDistance,makeFrame,shapes,yawX} from './geometry.js';
import {COLOURS,PATTERN} from './builder.js';
import {linear} from './palette.js';
import {pierTop} from '../water/docks.js';
import {gradeAlong} from '../buildings/site.js';
import {hydrate} from '../buildings/plan.js';
import {decksOf} from '../rooftop/decks.js';
import {rideCircuit,roofClearance} from './ride.js';

const RED=linear('#a43f2e'),BLUE=linear('#257392'),GOLD=linear('#de9224'),IVORY=COLOURS.white;
const recipe=id=>({kind:'promenade',id,regions:[],paint:[],pieces:[],fences:[]});
const on=(p,x,z)=>x>=p.box[0] && x<=p.box[2] && z>=p.box[1] && z<=p.box[3] && insideShape(x,z,p);
const nearLine=(paths,x,z,r)=>paths.some(p=>p.points && !p.bridge && overlaps(p.box,[x-r,z-r,x+r,z+r]) && lineDistance(x,z,p.points)<r);

export function planPromenade(tile) {
  const v=tile.vectors,parks=(v.zones ?? []).filter(p=>/^(theme_park|amusement_park)$/.test(p.kind));
  const tracks=(v.sites ?? []).filter(p=>p.cls==='roller_coaster' && p.type==='line' && p.raw?.roller_coaster==='track' && overlaps(p.box,tile.bounds,8));
  if (!parks.length && !tracks.length) return [];
  const out=[],inPark=(x,z)=>parks.some(p=>on(p,x,z)),beaches=(v.sand ?? []).filter(p=>p.kind==='beach');
  const busy=[...v.water,...v.parking,...v.nearBuildings,...v.pitches,...(v.decks ?? []).filter(p=>p.outer)];
  const clear=(x,z,deck=false)=>!(deck?v.nearBuildings:busy).some(p=>on(p,x,z)) && !nearLine(v.paths,x,z,1.65) && !nearLine(v.roads,x,z,5) &&
    !nearLine(v.rails ?? [],x,z,2.4) && !nearLine(v.barriers ?? [],x,z,.55);
  for (const p of tracks) {
    const r=recipe('track '+p.id);
    r.part='coaster';
    r.build=args=>buildTrack(p,clear,args);
    out.push(r);
  }
  if (!parks.length) return out;

  // One crown, centred on a mapped carousel in a low, flat-roofed hall.
  const crowned=new Set();
  for (const p of v.places ?? []) {
    if (p.category!=='amusement_park' || !/\b(carousel|merry.go.round)\b/i.test(p.name) || !inPark(p.x,p.z)) continue;
    const hall=v.nearBuildings.find(q=>on(q,p.x,p.z));
    if (!hall || crowned.has(hall.id) || depthInside(p.x,p.z,hall)<5) continue;
    const r=recipe('pavilion '+hall.id);
    r.part='pavilion';
    r.build=({build,own,tile})=>{
      if (!own(p.x,p.z)) return;
      const plan=tile.buildingPlan?.byId?.get(hall.id);
      if (!plan || plan.parts || !/^(retail|strip|civic|pad|bigbox|warehouse|mainstreet)$/.test(plan.kind)) return;
      const roof=decksOf(hydrate(plan),tile).find(d=>!d.slope && !d.plantRoom && depthInside(p.x,p.z,d)>5);
      if (!roof || roof.y-tile.height(p.x,p.z)>14) return;
      build.mark('b:'+hall.id);
      crown(build,p.x,p.z,roof.y,Math.min(11,depthInside(p.x,p.z,roof)-.5));
      build.mark(null);
    };
    out.push(r);crowned.add(hall.id);
  }

  if (!beaches.length) return out;
  const walks=v.paths.filter(p=>!p.bridge && !p.sidewalk && /\b(boardwalk|promenade)\b/i.test(p.name) && overlaps(p.box,tile.bounds,12));
  const filled=[],awnings=new Set();
  for (const p of walks) {
    const points=p.read ?? p.points;
    if (points.length<2 || lengthOf(points)<9) continue;
    const r=recipe('walk '+p.id),strips=[];
    const line=samples(points,6),half=Math.min(5,Math.max(3,(p.width || 7)/2));
    for (let i=1;i<line.length;i++) {
      const a=line[i-1],b=line[i],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
      if (!overlaps([mx,mz,mx,mz],tile.bounds,14) || !inPark(mx,mz) || !beaches.some(q=>Math.abs(depthInside(mx,mz,q))<16)) continue;
      if (nearLine(v.decks ?? [],mx,mz,half) || (v.decks ?? []).some(q=>q.outer && on(q,mx,mz))) continue;
      strips.push(...shapes(corridor([[a.x,a.z],[b.x,b.z]],half,{cap:'round'})));
      // Small mapped kiosks facing the walk get a striped canvas overhang.
      for (const q of v.nearBuildings) {
        if (awnings.has(q.id) || !(q.area>7 && q.area<55) || q.height>6 || !overlaps(q.box,[mx,mz,mx,mz],8)) continue;
        const front=kioskFront(q,mx,mz);
        if (!front || !inPark(front.x,front.z)) continue;
        const stall=recipe('kiosk '+q.id);
        stall.part='kiosk';
        stall.build=args=>kiosk(q,front,args);
        awnings.add(q.id);out.push(stall);
      }
      // A pitch on the sand side only. Leave stairs, junctions and the full walk clear.
      if (i%4===0 || i===1 || i===line.length-1) continue;
      const seed=hashPoint(...fixedOf(mx,mz,tile.origin),45);
      for (const side of [1,-1]) {
        const axis=makeFrame(mx,mz,b.dx,b.dz),f=axis.shift(0,side*(half+2.6));
        if (!beaches.some(q=>depthInside(...axis.at(0,side*15),q)>1) || ![...f.rect(-1.9,-1.9,1.9,1.9),[f.x,f.z]].every(a=>clear(...a))) continue;
        if (filled.some(q=>Math.hypot(f.x-q.x,f.z-q.z)<5)) continue;
        const variant=[2,5,14,16][seed%4],at={x:f.x,z:f.z,yaw:yawX(f.ux,f.uz),variant};
        if (seed%3===0) r.pieces.push({...at,kind:'site.canopy',sx:.8,sz:.8,open:true,box:[1.8,1.8]});
        else r.pieces.push({...at,kind:'site.umbrella'});
        if (seed%3===0) r.pieces.push({...at,kind:'site.table',box:[1,1],h:.8});
        else {
          const [x,z]=f.at(0,side*.7);
          r.pieces.push({...at,x,z,kind:'site.bench',box:[.91,.32],h:.9,yaw:at.yaw+(side<0?Math.PI:0)});
        }
        filled.push(f);break;
      }
    }
    if (strips.length) {
      const avoid=busy.filter(q=>overlaps(q.box,p.box,half+1));
      for (const s of join(strips)) for (const shape of avoid.length?cut(s,...avoid):[s]) {
        r.regions.push({kind:'flat',...shape,finish:/wood|boards/.test(p.surface)?'woodDeck':'pavers'});
      }
      r.part='walk';out.push(r);
    }
  }
  return out;
}

function kioskFront(q,x,z) {
  let best=null;
  for (let i=0;i<q.outer.length;i++) {
    const a=q.outer[i],b=q.outer[(i+1)%q.outer.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    if (l<2.2 || l>10) continue;
    let f=makeFrame((a[0]+b[0])/2,(a[1]+b[1])/2,dx/l,dz/l,l/2);
    if (insideShape(...f.at(0,.2),q)) f=f.turn(2);
    const [u,v]=f.local(x,z);
    if (v>1 && v<7 && Math.abs(u)<l*.5+1.5 && (!best || v<best.v)) best={...f,v};
  }
  return best;
}
function kiosk(q,front,{own,tile,build}) {
  const plan=tile.buildingPlan?.byId?.get(q.id);
  if (plan && plan.kind!=='shed') return;
  const outer=plan?.reg.ring ?? q.outer;
  const f=kioskFront({outer},...front.at(0,3));
  if (!f || !own(f.x,f.z)) return;
  const y=gradeAlong(tile,outer).hi+.04,shade=[BLUE,RED,GOLD][hashPoint(...fixedOf(f.x,f.z,tile.origin))%3];
  build.mark('b:'+q.id);
  awning(f,y,shade,build);
  // A service hatch on the opposite gable. Follow the finished wall, since
  // the building kit can square up a measured footprint by a few decimetres.
  if (outer.length===4 && q.area>14) {
    const depth=Math.max(...outer.map(p=>-f.local(...p)[1]));
    const back=kioskFront({outer},...f.at(0,-depth-3));
    if (back && back.ux*f.ux+back.uz*f.uz<-.98) {
      const w=Math.min(1.65,back.hu-.32),panel=(u,v,hu,hv,lo,hi,c)=>{
        const [x,z]=back.at(u,v);
        build.box(x,z,back.ux,back.uz,hu,hv,y+lo,y+hi,c,0,{fade:195});
      };
      panel(0,.045,w+.11,.07,.83,2.1,shade);
      panel(0,.13,w,.035,.94,1.97,linear('#263b44'));
      panel(0,.19,w+.15,.22,.86,.95,IVORY);
      panel(0,.18,.045,.035,.95,1.97,IVORY);
      panel(0,.16,w+.18,.23,2.05,2.17,shade);
    }
  }
  build.mark(null);
}
function awning(f,y,shade,build) {
  const n=Math.round(f.hu*3)+1;
  const at=(u,v,h)=>{const [x,z]=f.at(u,v);return [x,y+h,z];},uv=[[0,0],[1,0],[1,1],[0,1]];
  for (let i=0;i<n;i++) {
    const a=f.hu*(2*i/n-1),b=f.hu*(2*(i+1)/n-1),c=i%2?IVORY:shade;
    build.quad(at(a,1.1,2.19),at(b,1.1,2.19),at(b,-.35,2.53),at(a,-.35,2.53),uv,c);
    build.quad(at(a,1.1,2.02),at(b,1.1,2.02),at(b,1.1,2.19),at(a,1.1,2.19),uv,c);
  }
}

// Three overlapping, flared tiers with radial seams and a small lantern.
function crown(build,x,z,y,r) {
  const n=20,at=(i,d,h)=>[x+Math.cos(i*2*Math.PI/n)*r*d,y+r*h,z+Math.sin(i*2*Math.PI/n)*r*d];
  for (let i=0;i<n;i++) for (const [d,h,next,top] of [[1,0,1,.12],[1,.12,.67,.22],[.69,.22,.69,.27],[.69,.27,.36,.38],[.38,.38,.38,.46],[.38,.46,.05,.57]]) {
    const uv=[[0,0],[0,1],[1,1],[1,0]],wall=d===next;
    build.quad(at(i,d,h),at(i,next,top),at(i+1,next,top),at(i+1,d,h),uv,wall?BLUE:i%2?IVORY:COLOURS.coping,PATTERN.metal);
  }
  build.box(x,z,1,0,.45,.45,y+.53*r,y+.57*r+.85,GOLD);
}

// The alignment is surveyed. Where elevation is absent use a continuous rise
// with matching end heights across the adjoining ways. All parts batch in recBuild.
function buildTrack(site,clear,{build,own,tile,collide,meta}) {
  const {points}=site;
  if (points.length<2 || lengthOf(points)<1) return;
  const bend=roundCorners(points,6,1.5),length=lengthOf(bend);
  if (bend.length<2 || length<1) return;
  const rise=Math.min(11,length*.043),line=samples(bend,2.8);
  // The mapped height is a fallback. A settled commercial roof can be
  // several metres above it, especially where a hall spans sloping ground.
  const roofs=new Map();
  function roofAt(hall) {
    if (!roofs.has(hall)) {
      const [w,n,e,s]=hall.box;
      const datum=(tile.rawHeight ?? tile.height)((w+e)/2,(n+s)/2);
      const plan=tile.buildingPlan?.byId?.get(hall.id);
      const decks=plan?.reg && plan.f && !plan.design?decksOf(hydrate(plan),tile):[];
      const top=Math.max(datum+(plan?.massing?.height || hall.height || 4),
        ...decks.filter(d=>!d.slope && !d.plantRoom).map(d=>d.y+1));
      // Only the owning tile may have roof returns. Reserve up to three
      // commercial storeys over a broad unmeasured hall on both sides.
      // Supports still penetrate the actual roof, never the clearance plane.
      const reserve=hall.height || (Math.min(e-w,s-n)>=12?13.5:7);
      roofs.set(hall,{top,clear:Math.max(top,datum+reserve)});
    }
    return roofs.get(hall);
  }
  // More samples through hairpins. A straight needs only every third one.
  const rails=[];
  for (let i=0;i<line.length;i++) {
    const {x,z,s,dx,dz}=line[i],prev=rails.at(-1);
    const hall=tile.vectors.nearBuildings.find(q=>on(q,x,z) || on(q,x-dz,z+dx) || on(q,x+dz,z-dx));
    if (!hall && prev && i<line.length-1 && s-prev.s<7 && dx*prev.dx+dz*prev.dz>.987) continue;
    const ground=pierTop(tile,x,z) ?? tile.height(x,z);
    const y=Math.max(hall?roofAt(hall).clear+2.5:ground,ground+10+rise*Math.sin(Math.PI*s/length)**2);
    rails.push({x,z,y,s,dx,dz,at(u,h) {return [x-dz*u,this.y+h,z+dx*u];}});
  }
  // The station can be absent from a loop. Only close a short gap whose
  // ends point at each other, never bridge unrelated track fragments.
  const first=rails[0],last=rails.at(-1),gap=dist(points[0],points.at(-1));
  const alignment=q=>q.dx*(first.x-last.x)+q.dz*(first.z-last.z);
  if (gap>0 && gap<Math.min(15,length*.07) && alignment(first)>.8*gap && alignment(last)>.8*gap) rails.push(first);
  const loop=gap===0 || rails.at(-1)===first;
  if (loop) for (let i=1;i<rails.length;i++) {
    const a=rails[i-1],b=rails[i],y=roofClearance(a,b,tile.vectors.nearBuildings,roofAt);
    a.y=Math.max(a.y,y);b.y=Math.max(b.y,y);
  }
  // A second pass carries the grade limit across the station seam.
  const lift=(a,b)=>{b.y=Math.max(b.y,a.y-.44*Math.hypot(a.x-b.x,a.z-b.z));};
  for (let pass=0;pass<(loop?2:1);pass++) {
    if (!gap) first.y=last.y=Math.max(first.y,last.y);
    for (let i=1;i<rails.length;i++) lift(rails[i-1],rails[i]);
    if (!gap) first.y=last.y=Math.max(first.y,last.y);
    for (let i=rails.length-2;i>=0;i--) lift(rails[i+1],rails[i]);
  }
  if (meta && (meta.rides?.length ?? 0)<3 && !meta.rides?.some(r=>Math.hypot(r.path[0].x-first.x,r.path[0].z-first.z)<8)) {
    const ride=rideCircuit(site,rails,tile,roofAt,own);
    if (ride) (meta.rides ??= []).push(ride);
  }
  let support=-Infinity;
  for (let i=0;i<rails.length;i++) {
    const a=rails[i],b=rails[i+1];
    if (b && own((a.x+b.x)/2,(a.z+b.z)/2)) {
      for (const s of [-1,1]) build.bar(a.at(.76*s,0),b.at(.76*s,0),.115,RED);
      build.bar(a.at(0,-.45),b.at(0,-.45),.24,BLUE);
    }
    const bent=a.s-support>=8;
    if (bent) support=a.s;
    if (!b || !own(a.x,a.z)) continue;
    build.bar(a.at(-1,-.2),a.at(1,-.2),.13,IVORY);
    if (!bent) continue;
    for (const s of [-1,1]) {
      const p=a.at(1.28*s,0),deck=pierTop(tile,p[0],p[2]),ground=deck ?? tile.height(p[0],p[2]);
      // Supports through a mapped hall start at its roof. Never plant a foot on a route.
      const hall=tile.vectors.nearBuildings.find(q=>on(q,p[0],p[2]));
      if (!hall && !clear(p[0],p[2],deck!=null)) continue;
      const foot=hall?roofAt(hall).top-1.2:ground-.2;
      if (foot>=a.y-.8) continue;
      if (!hall) collide({type:'cylinder',kind:'support',material:'metal',x:p[0],z:p[2],r:.18,y0:foot,y1:a.y-.22},i+'-'+s);
      build.bar([p[0],foot,p[2]],a.at(.83*s,-.26),.14,IVORY);
      build.bar([p[0],foot,p[2]],a.at(-.65*s,-.3),.075,COLOURS.galv,PATTERN.metal,260);
    }
  }
}

// Docks and piers: mapped ones, and the private docks of houses on the water. The
// pictures say where those stand; where they are unclear, some houses have one anyway.
// Decks are walkable and solid.
import earcut from 'earcut';
import {samples,lengthOf,project} from '../../core/line.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {COLOURS,PATTERN} from '../recreation/builder.js';
import {boxesOverlap,centroid,insideShape,ringArea,segmentDistance} from '../recreation/geometry.js';
import {launchLanes} from './launch.js';
import {recreationPlan} from '../recreation/index.js';
import {CODE} from './kinds.js';
import {SHORE} from './shore.js';
import {clearOf} from './brink.js';
import {fallsOf} from './falls.js';

const CEDAR=COLOURS.weathered,ALUMINIUM=COLOURS.galv.map(v=>v*1.25),CONCRETE=COLOURS.concrete;

/** Mapped docks are in the recreation plan; generateWater builds them. */
export function buildDock() {}

/** The one dock plan of a tile, shared by everything that keeps clear of docks. */
export function docksOf(tile) {
  if (!tile.water) return [];
  if (!tile.docks) {
    tile.mappedDocks=recreationPlan(tile).recipes.flatMap(r=>r.dock?[r.dock]:[]);
    // Rural launches can have a courtesy finger when no pier is mapped.
    for (const r of tile.ruralPlan ?? []) if (r.ramp && r.dock) {
      const [a,b]=r.dock.points;
      if (tile.water.distance(...b)>-2 || underBridge(tile,...b,2)) continue;
      if (tile.mappedDocks.some(d=>project(d.points ?? [...d.outer,d.outer[0]],...b)?.distance<4)) continue;
      if (tile.water.distance(...a)>-1) tile.mappedDocks.push({...r.dock,launch:true});
    }
    // A pier also mapped as a walk on a bridge is that bridge.
    const walks=(tile.structures?.edges ?? []).filter(e=>e.foot),under=d=>{
      const list=d.points?samples(d.points,2):d.outer.map(([x,z])=>({x,z}));
      return list.filter(p=>walks.some(e=>p.x>e.box[0]-4 && p.x<e.box[2]+4 && p.z>e.box[1]-4 && p.z<e.box[3]+4 && project(e.points,p.x,p.z).distance<e.half+.6)).length>list.length*.55;
    };
    tile.docks=planDocks(tile,tile.water).filter(d=>!walks.length || !under(d));
  }
  return tile.docks;
}

/** Outward unit vector (from land to water) and the waterline nearest a point, or null when far from water. */
export function shorePoint(plan,x,z) {
  let px=x,pz=z,nx=0,nz=0;
  for (let k=0;k<3;k++) {
    const d=plan.distance(px,pz);
    if (Math.abs(d)>52) return null;
    const e=d>8 || d<-8?4:1.5,gx=plan.distance(px+e,pz)-plan.distance(px-e,pz),gz=plan.distance(px,pz+e)-plan.distance(px,pz-e),l=Math.hypot(gx,gz);
    if (l<e*.5) return null;
    nx=-gx/l;nz=-gz/l;
    px+=nx*d;pz+=nz*d;
  }
  return Math.abs(plan.distance(px,pz))<1.5?{x:px,z:pz,nx,nz}:null;
}

/** Looks for a thin bright line running out from a stretch of shore. Returns {o, angle, length, light} or null. */
export function seeDock(imagery,{x,z,nx,nz}) {
  if (!imagery) return null;
  // Weed mats and lily pads are bright too, but green.
  const c=[0,0,0],tx=-nz,tz=nx;
  // A candidate needs a core above 70 and a difference above 13.
  // Anything at or below 57 is equally dark for either test.
  const lum=(px,pz)=>{
    if (!imagery.color(px,pz,c)) return NaN;
    const l=c[0]*.3+c[1]*.59+c[2]*.11;
    return l>57 && imagery.ndvi(px,pz)>.1?0:l;
  };
  let best=null;
  for (let o=-13;o<=13;o++) for (const angle of [-.3,-.15,0,.15,.3]) {
    const ca=Math.cos(angle),sa=Math.sin(angle),dx=nx*ca-nz*sa,dz=nx*sa+nz*ca,bx=x+tx*o,bz=z+tz*o;
    let hits=0,length=0,light=0,miss=0,n=0;
    for (let s=2.5;s<=26 && miss<3;s+=1) {
      const px=bx+dx*s,pz=bz+dz*s,mid=Math.max(lum(px,pz),lum(px-dz*.5,pz+dx*.5),lum(px+dz*.5,pz-dx*.5));
      n++;
      if (mid>70 && mid-lum(px-dz*3.6,pz+dx*3.6)>13 && mid-lum(px+dz*3.6,pz-dx*3.6)>13) {
        hits++;length=s;light+=mid;miss=0;
      } else miss++;
    }
    if (hits<5 || hits/n<.68) continue;
    const score=hits-Math.abs(angle)*3-Math.abs(o)*.12;
    if (!best || score>best.score) best={score,o,angle,length:Math.min(24,length+1),light:light/hits};
  }
  return best;
}

/**
 * Looks for a pier lined with boats: a bright band running out from the shore with dark water either side.
 * Returns {o, angle, length} or null.
 */
export function seeMarina(imagery,{x,z,nx,nz},dark) {
  if (!imagery) return null;
  const c=[0,0,0],tx=-nz,tz=nx;
  let best=null;
  for (const angle of [-.5,-.25,0,.25,.5]) {
    const ca=Math.cos(angle),sa=Math.sin(angle),dx=nx*ca-nz*sa,dz=nx*sa+nz*ca,wx=-dz,wz=dx,rows=[];
    for (let m=6;m<=11;m++) {
      let reach=0,fill=0,edge=0,n=0;
      // The six possible centre lines share transects. Read only as
      // far as the longest surviving one, often just five over open water.
      for (let k=0,u=5;u<=68;k++,u+=3) {
        let row=rows[k];
        if (!row) {
          row=rows[k]=[];
          for (let t=-17;t<=17;t+=2) {
            const px=x+dx*u+wx*t,pz=z+dz*u+wz*t;
            row.push(imagery.color(px,pz,c) && c[0]*.3+c[1]*.59+c[2]*.11>dark+48 && !(imagery.ndvi(px,pz)>.08)?1:0);
          }
        }
        let mid=0;
        for (let q=m-3;q<=m+3;q++) mid+=row[q]/7;
        if (mid>.28) reach=k+1;
        if (k-reach>3) break;
        fill+=mid;n++;
        edge+=(row[m-6]+row[m-5]+row[m+5]+row[m+6])/4;
      }
      if (reach<4) continue;
      const score=(fill-edge*1.1)/n;
      if (fill/n>.36 && score>.2 && (!best || score*reach>best.score)) best={score:score*reach,o:(m-8.5)*2,angle,length:5+reach*3-2};
    }
  }
  return best;
}

/** Near a bridge deck. A bridge shows in the pictures as a bright band over water, like a pier. */
export function underBridge(tile,x,z,pad=6) {
  for (const e of tile.regions?.decks ?? []) for (let i=1;i<e.points.length;i++) if (segmentDistance(x,z,e.points[i-1],e.points[i])<e.half+pad) return true;
  for (const list of [tile.vectors.rails,tile.vectors.paths]) for (const r of list ?? []) if (r.bridge) {
    if (r.box && (x<r.box[0]-pad || x>r.box[2]+pad || z<r.box[1]-pad || z>r.box[3]+pad)) continue;
    for (let i=1;i<r.points.length;i++) if (segmentDistance(x,z,r.points[i-1],r.points[i])<pad) return true;
  }
  return false;
}

/** Docks to build in this window: [{points|outer, width, rise, style, home, fetch}]. */
export function planDocks(tile,plan) {
  const out=[],probes=[],wet=(x,z)=>plan.distance(x,z)<0;
  const marinas=(tile.vectors.sites ?? []).filter(s=>s.kind==='marina' && s.outer && s.cls!=='boatyard');
  const basin=(x,z)=>marinas.some(s=>insideShape(x,z,s));
  for (const d of tile.mappedDocks ?? []) {
    const points=d.points ?? d.outer,probe=d.points?samples(d.points,2):d.outer.map(([x,z])=>({x,z})),soaked=probe.filter(p=>wet(p.x,p.z));
    probes.push(probe);
    const ocean=soaked.some(p=>plan.kindAt(p.x,p.z)===CODE.ocean),length=d.points?lengthOf(d.points):0,[x,z]=d.outer?centroid(d.outer):points[0];
    // The ocean polygon may continue into a marina. A floating or
    // berthing pontoon is not a high fishing pier out over the surf.
    const marina=!!marinas.length && !d.launch && !d.publicWalk && soaked.filter(p=>basin(p.x,p.z)).length>soaked.length*.5;
    const span=d.outer?Math.max(...d.outer.map(p=>p[0]))-Math.min(...d.outer.map(p=>p[0]))+Math.max(...d.outer.map(p=>p[1]))-Math.min(...d.outer.map(p=>p[1])):length,high=ocean && !d.floating && !marina && span>70 && d.kind!=='dock';
    // Surface and structure are independent. A concrete fishing pier can
    // still need high piles, and a metal pontoon still floats.
    const material=/^(metal|steel|alumini?um|metal_grid|steel_grating|grating)$/i.test(d.surface)?'metal':
      /^(concrete(?::.*)?|cement|paving_stones|stone|asphalt)$/i.test(d.surface)?'concrete':'wood';
    out.push({id:`dock:${d.id}`,points:d.points,outer:d.outer,holes:d.holes,width:high?Math.max(4.6,d.width ?? 0):Math.max(1.1,d.width ?? 1.6),mapped:true,probe:soaked,launch:d.launch,material,
      publicWalk:d.publicWalk && d.kind==='pier' && !d.floating && !d.launch,
      style:high?'ocean':d.width>=2.3?'public':'plain',rise:high?4.8:d.floating?.42:d.width>=2.3?.75:.55,rail:high,marina,lone:!marina && !d.floating && d.kind==='pier' && d.width>=2.3 && length>25,x,z,fetch:plan.fetch(x,z)});
  }
  // The same pier is sometimes mapped twice, as an area and as a line or a second area.
  const areas=out.filter(d=>d.outer).sort((a,b)=>Math.abs(ringArea(b.outer))-Math.abs(ringArea(a.outer)));
  // Reuse the complete shoreline probe, including the part on dry
  // land. Only earlier (larger) areas can subsume another area.
  const single=out.filter((d,i)=>{
    if (d.outer && d.probe.length<d.outer.length*.4) return false;
    for (const a of areas) {
      if (a===d) break;
      let hits=0;
      for (const p of probes[i]) if (insideShape(p.x,p.z,a) && ++hits>probes[i].length*.6) return false;
    }
    return true;
  });
  // A lone public pier is for walking and fishing: it has rails, and no boats.
  for (const d of single) if (d.lone && !single.some(q=>q!==d && Math.hypot(q.x-d.x,q.z-d.z)<70)) d.rail=true;
  const lanes=launchLanes(tile),clear=d=>!lanes.length || !deckBoxes(d).some(b=>lanes.some(l=>boxesOverlap(l,b)));
  // What is mapped stands where it stands. Nobody would put another right above a fall, or below it, and white water looks like boats from above.
  const {brinks}=fallsOf(tile,plan),calm=d=>clearOf(brinks,d.x,d.z)>0 && (d.points ?? []).every(p=>clearOf(brinks,...p)>0 && !swift(plan,p)),fit=d=>clear(d) && calm(d);
  const homes=homeDocks(tile,plan,single,basin).filter(fit);
  return [...single,...homes,...marinaDocks(tile,plan,[...single,...homes]).filter(fit)];
}

const swift=(plan,[x,z])=>Math.hypot(...(plan.steep?.(x,z) ?? [0,0]))>.006;
// Nobody ties up in the breakers.
const beachOrSurf=(plan,p)=>plan.surf(p.x,p.z)>.25 || plan.hasSalt && SHORE[plan.shore.at(p.x,p.z)]==='beach';
function homeDocks(tile,plan,mapped,basin) {
  const out=[],lines=mapped.flatMap(d=>d.points?[d.points]:[[...d.outer,d.outer[0]]]);
  const clear=(x,z,r)=>!lines.some(line=>line.some((p,i)=>i && segmentDistance(x,z,line[i-1],p)<r));
  const homes=tile.vectors.nearBuildings.filter(b=>b.area>70 && b.area<900 && (b.minHeight ?? 0)<1).map(b=>({b,c:centroid(b.outer)})).sort((p,q)=>hashPoint(...fixedOf(...p.c,tile.origin),7)-hashPoint(...fixedOf(...q.c,tile.origin),7));
  for (const {b,c} of homes) {
    const far=plan.distance(...c);
    if (far<3 || far>50) continue;
    const p=shorePoint(plan,...c);
    if (!p) continue;
    const kind=plan.kindAt(p.x+p.nx*4,p.z+p.nz*4);
    // A boathouse-sized warehouse or shop on a working quay is not
    // evidence of a private dock. Marina rows are read separately.
    if (beachOrSurf(plan,p) || basin(p.x+p.nx*6,p.z+p.nz*6) || SHORE[plan.shore.at(p.x,p.z)]==='quay' ||
        /^(warehouse|industrial|retail|commercial|office|parking|school|hospital|mall|factory|hotel)$/.test(b.kind)) continue;
    if (![CODE.lake,CODE.bay,CODE.river,CODE.canal,CODE.pond].includes(kind)) continue;
    const fetch=plan.fetch(p.x+p.nx*14,p.z+p.nz*14);
    if (fetch<26 || underBridge(tile,p.x+p.nx*6,p.z+p.nz*6)) continue;
    // Another building or a street between the house and the water makes it someone else's shore.
    let blocked=false;
    for (let t=.15;t<.95 && !blocked;t+=.1) {
      const x=c[0]+(p.x-c[0])*t,z=c[1]+(p.z-c[1])*t,s=tile.surfaceAt(x,z);
      blocked=s==='road' || s==='building' && !insideShape(x,z,b);
    }
    if (blocked) continue;
    const random=rng(hashPoint(...fixedOf(...c,tile.origin),83)),seen=seeDock(tile.imagery,p);
    const chance=tile.imagery?(fetch>160?.42:fetch>70?.2:.08):(fetch>160?.7:.3);
    if (!seen && random()>chance) continue;
    const o=seen?seen.o:(random()-.5)*10,a=seen?seen.angle:(random()-.5)*.2;
    let base=shorePoint(plan,p.x-p.nz*o,p.z+p.nx*o);
    if (!base) continue;
    const dx=base.nx*Math.cos(a)-base.nz*Math.sin(a),dz=base.nx*Math.sin(a)+base.nz*Math.cos(a);
    if (!clear(base.x+dx*6,base.z+dz*6,15)) continue;
    const length=seen?Math.max(6,seen.length):Math.min(8+random()*9,fetch*.22+3),style=seen?.light>175 || random()<.4?'metal':'plain';
    // Stay in open water to the end.
    let reach=length;
    while (reach>4 && !(plan.distance(base.x+dx*reach,base.z+dz*reach)<-Math.min(3,reach*.4))) reach-=1;
    if (reach<4.5) continue;
    const at=(u,v)=>[base.x+dx*u-dz*v,base.z+dz*u+dx*v],points=[at(-2.6,0),at(reach,0)];
    lines.push(points);
    const form=random(),fits=v=>plan.distance(...at(reach-.8,v))<-3,s=random()<.5?1:-1;
    const extra=form<.34 && fits(s*5)?[at(reach-.75,0),at(reach-.75,s*4.6)]:form<.52 && fits(3.6) && fits(-3.6)?[at(reach-.75,-3.1),at(reach-.75,3.1)]:null;
    if (extra) lines.push(extra);
    out.push({id:`dock:${b.id}`,points,extra,width:style==='metal'?1.25:1.5,style,rise:.52,rail:false,home:{base,dx,dz,reach,side:extra?-s:s,free:form>=.52},x:base.x,z:base.z,fetch,seed:hashPoint(...fixedOf(base.x,base.z,tile.origin),5)});
  }
  return out;
}

// Piers of unmapped marinas, seen in the pictures.
function marinaDocks(tile,plan,known) {
  const out=[],{imagery}=tile,[w,n,e,s]=tile.padded;
  if (!imagery) return out;
  const lines=known.flatMap(d=>d.points?[d.points]:[[...d.outer,d.outer[0]]]),shade=[],c=[0,0,0];
  for (let z=n+8;z<s;z+=12) for (let x=w+8;x<e;x+=12) if (plan.distance(x,z)<-6 && imagery.color(x,z,c)) shade.push(c[0]*.3+c[1]*.59+c[2]*.11);
  if (shade.length<20) return out;
  shade.sort((a,b)=>a-b);
  const dark=shade[Math.floor(shade.length*.35)];
  // Glare looks like boats everywhere: no reading.
  if (shade[Math.floor(shade.length*.8)]>dark+40) return out;
  const found=[];
  for (let z=Math.ceil(n/8)*8;z<s;z+=8) for (let x=Math.ceil(w/8)*8;x<e;x+=8) {
    const d=plan.distance(x,z);
    if (d<-4 || d>4) continue;
    const p=shorePoint(plan,x,z);
    if (!p || plan.fetch(p.x+p.nx*20,p.z+p.nz*20)<110 || beachOrSurf(plan,p)) continue;
    const seen=seeMarina(imagery,p,dark);
    if (seen) found.push({p,seen});
  }
  found.sort((a,b)=>b.seen.score-a.seen.score || a.p.x-b.p.x);
  for (const {p,seen} of found) {
    const dx=p.nx*Math.cos(seen.angle)-p.nz*Math.sin(seen.angle),dz=p.nx*Math.sin(seen.angle)+p.nz*Math.cos(seen.angle),bx=p.x-dz*seen.o,bz=p.z+dx*seen.o;
    const base=shorePoint(plan,bx,bz);
    if (!base) continue;
    let reach=seen.length;
    while (reach>8 && !(plan.distance(base.x+dx*reach,base.z+dz*reach)<-4)) reach-=1.5;
    if (reach<10) continue;
    const a=[base.x-dx*2.5,base.z-dz*2.5],b=[base.x+dx*reach,base.z+dz*reach];
    if ([.15,.5,.95].some(t=>underBridge(tile,base.x+dx*reach*t,base.z+dz*reach*t,11))) continue;
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if (lines.some(line=>line.some((q,i)=>i && (segmentDistance(...m,line[i-1],q)<13 || segmentDistance(...b,line[i-1],q)<11 || segmentDistance(...a,line[i-1],q)<9)))) continue;
    lines.push([a,b]);
    out.push({id:`dock:m${Math.round(base.x)},${Math.round(base.z)}`,points:[a,b],width:1.9,style:'public',rise:.6,rail:false,marina:true,probe:[{x:m[0],z:m[1]}],x:base.x,z:base.z,fetch:plan.fetch(base.x+dx*15,base.z+dz*15),seed:hashPoint(...fixedOf(base.x,base.z,tile.origin),5)});
  }
  return out;
}

/** Meshes, colliders and piles of one dock. Each tile builds the stretches whose middle it owns. */
// Beside a fall or a lock a pier lies over two pools: it belongs to the one under most of it.
const poolOf=levels=>{const s=levels.slice().sort((a,b)=>a-b);return s.at(-1)-s[0]>1?s[s.length>>1]:s.at(-1);};
const topOf=(dock,top,ground)=>{const banks=dock.outer.map(([x,z])=>ground(x,z)+.07).sort((a,b)=>a-b);return Math.max(top,Math.min(banks[Math.floor(banks.length*.6)],top+1.2));};
/** Height of the mapped pier that lies over the water at a point, or null: what is built on it stands there. */
export function pierTop(tile,x,z) {
  const plan=tile.water;
  if (!plan || !tile.vectors?.decks?.length) return null;
  const list=tile.pierTops ??=docksOf(tile).filter(d=>d.outer && d.mapped && d.probe?.length).map(d=>{
    const ground=(a,b)=>plan.distance(a,b)<-.2?plan.bed(a,b,tile.height(a,b)):tile.height(a,b),levels=d.probe.map(p=>plan.level(p.x,p.z)).filter(Number.isFinite);
    return levels.length?{d,y:topOf(d,poolOf(levels)+d.rise,ground)}:null;
  }).filter(Boolean);
  for (const {d,y} of list) if (insideShape(x,z,d)) return y;
  return null;
}

export function assembleDock(dock,{tile,plan,build,put,collide}) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,ground=(x,z)=>wet(x,z)?plan.bed(x,z,tile.height(x,z)):tile.height(x,z),wet=(x,z)=>plan.distance(x,z)<-.2;
  const metal=dock.material==='metal' || dock.style==='metal',concrete=dock.material==='concrete' || dock.style==='concrete';
  const material=metal?'metal':concrete?'concrete':'wood';
  const colour=metal?ALUMINIUM:concrete?CONCRETE:CEDAR,pattern=metal?PATTERN.metal:concrete?PATTERN.stone:PATTERN.planks;
  const fascia=metal?PATTERN.metal:concrete?PATTERN.stone:PATTERN.timber;
  const edge=colour.map(c=>c*(metal?.75:concrete?.84:.69));
  const level=(x,z)=>{const y=plan.level(x,z);return Number.isNaN(y)?ground(x,z)-.5:y;};
  const levels=(dock.probe ?? []).map(p=>plan.level(p.x,p.z)).filter(Number.isFinite),water=levels.length?poolOf(levels):level(dock.x+(dock.home?.dx ?? 0)*4,dock.z+(dock.home?.dz ?? 0)*4);
  const top=water+dock.rise,id=dock.id;
  const strip=(points,width,close)=>{
    const list=samples(points,1.6),h=width/2,y=list.map(p=>Math.max(top,ground(p.x,p.z)+.07));
    // A ramp, not a step, where the deck comes off the bank.
    for (let i=1;i<y.length;i++) y[i]=Math.max(y[i],y[i-1]-.16*(list[i].s-list[i-1].s));
    for (let i=y.length-2;i>=0;i--) y[i]=Math.max(y[i],y[i+1]-.16*(list[i+1].s-list[i].s));
    if (dock.style!=='ocean') for (const p of [list[0],list.at(-1)]) {
      if (wet(p.x,p.z)) continue;
      const foot=ground(p.x,p.z)+.07;
      // A low beach needs a gangway up to a floating deck as well.
      list.forEach((q,i)=>{y[i]=Math.max(ground(q.x,q.z)+.07,Math.min(y[i],foot+Math.abs(q.s-p.s)*.16));});
    }
    // A high pier is walked up to from the land.
    if (dock.style==='ocean') for (const p of [list[0],list.at(-1)]) {
      const [a,b,c,d]=tile.padded;
      if (p.x<a || p.z<b || p.x>c || p.z>d || wet(p.x,p.z)) continue;
      const foot=ground(p.x,p.z)+.12;
      list.forEach((q,i)=>{y[i]=Math.max(ground(q.x,q.z)+.07,Math.min(y[i],foot+Math.abs(q.s-p.s)*.12));});
    }
    const L=(p,o,v)=>[p.x-p.dz*o,v,p.z+p.dx*o];
    // Mark the landward threshold only. Width alone cannot establish
    // public access. Keep the centre open and stay inside the rails.
    if (dock.mapped && dock.publicWalk && close && width>=3.6 && list.at(-1).s>=10 && wet(list[0].x,list[0].z)!==wet(list.at(-1).x,list.at(-1).z)) {
      const k=wet(list[0].x,list[0].z)?list.length-2:1,p=list[k],floor=y[k];
      for (const side of [-1,1]) {
        const [x,,z]=L(p,side*(h-.33),floor);
        if (!own(x,z) || /road|parking|driveway|building|path|sidewalk/.test(tile.surfaceAt?.(x,z))) continue;
        build.box(x,z,p.dx,p.dz,.09,.09,floor-.06,floor+.82,COLOURS.galv,PATTERN.metal,{fade:95});
        build.box(x,z,p.dx,p.dz,.105,.105,floor+.82,floor+.9,CONCRETE,PATTERN.plain,{fade:95});
        collide({type:'cylinder',kind:'pier',id,x,z,r:.11,y0:floor,y1:floor+.9,material:'metal'});
      }
    }
    for (let i=1;i<list.length;i++) {
      const p=list[i-1],q=list[i],mx=(p.x+q.x)/2,mz=(p.z+q.z)/2;
      if (!own(mx,mz)) continue;
      const y0=y[i-1],y1=y[i],drop=dock.style==='ocean'?.5:.26;
      build.quad(L(p,h,y0),L(q,h,y1),L(q,-h,y1),L(p,-h,y0),[[p.s,0],[q.s,0],[q.s,width],[p.s,width]],colour,pattern,620);
      for (const o of [-h,h]) {
        const a=L(p,o,y0),b=L(q,o,y1),c=L(q,o,y1-drop),d=L(p,o,y0-drop),uv=[[p.s,0],[q.s,0],[q.s,drop],[p.s,drop]];
        if (o>0) build.quad(d,c,b,a,uv,edge,fascia,420);else build.quad(a,b,c,d,uv,edge,fascia,420);
      }
      if (close && (i===1 || i===list.length-1)) {
        const p0=i===1?p:q,v=i===1?y0:y1,a=L(p0,h,v),b=L(p0,-h,v),c=L(p0,-h,v-drop),d=L(p0,h,v-drop),uv=[[0,0],[width,0],[width,drop],[0,drop]];
        if (i===1) build.quad(a,b,c,d,uv,edge,fascia,420);else build.quad(b,a,d,c,uv,edge,fascia,420);
      }
      collide({type:'prism',kind:'dock',id,material,y0:Math.min(y0,y1)-drop,y1:Math.max(y0,y1),ring:[[L(p,h,0)[0],L(p,h,0)[2]],[L(q,h,0)[0],L(q,h,0)[2]],[L(q,-h,0)[0],L(q,-h,0)[2]],[L(p,-h,0)[0],L(p,-h,0)[2]]]});
      if (dock.rail) for (const o of [-h+.08,h-.08]) {
        for (const v of [.55,1.05]) build.bar(L(p,o,y0+v),L(q,o,y1+v),.035,colour,PATTERN.plain,420);
        if (i%2===0) {const b=L(q,o,0);build.box(b[0],b[2],q.dx,q.dz,.05,.05,y1-.1,y1+1.08,colour,PATTERN.timber,{fade:420});}
        const a=L(p,o-.04,0),b=L(q,o-.04,0),c=L(q,o+.04,0),d=L(p,o+.04,0);
        collide({type:'prism',kind:'fence',id,material:'wood',y0:Math.min(y0,y1),y1:Math.max(y0,y1)+1.05,ring:[[a[0],a[2]],[b[0],b[2]],[c[0],c[2]],[d[0],d[2]]]});
      }
      if (i%2===0 || i===list.length-1) for (const o of [-h+.1,h-.1]) {
        const x=q.x-q.dz*o,z=q.z+q.dx*o;
        // Over a beach a high deck stands on piles as well.
        const overWater=wet(x,z);
        if (!overWater && y1-ground(x,z)<1.1) continue;
        // Past a fall its piles stand in the lower water.
        const here=overWater?level(x,z):water,foot=Math.min(ground(x,z),here<water-1?here-.6:Infinity)-.3,up=dock.style==='metal'?.5:dock.style==='plain' && i%4===0?.7:0,thick=dock.style==='ocean'?2.1:dock.style==='metal'?.42:1;
        put({kind:'water.pile',x,y:foot,z,sx:thick,sy:y1-.05-foot+up,sz:thick,variant:overWater?Math.min(0,foot-water):0,tint:dock.style==='metal'?[1.9,2,2.05]:[1,1,1]});
        if (dock.style==='ocean') collide({type:'cylinder',kind:'pier',x,z,r:.27,y0:foot,y1:y1-.4});
      }
    }
  };
  if (dock.points) {
    strip(dock.points,dock.width,true);
    if (dock.extra) strip(dock.extra,dock.width,true);
    return {top,water};
  }
  const [cx,cz]=centroid(dock.outer);
  if (!own(cx,cz)) return {top,water};
  const y=topOf(dock,top,ground),flat=[...dock.outer,...(dock.holes ?? []).flat()],starts=[];
  let at=dock.outer.length;
  for (const h of dock.holes ?? []) {starts.push(at);at+=h.length;}
  const tri=earcut(flat.flat(),starts),base=build.count;
  // Lay planks along the mapped deck's longest edge, as for a line
  // pier. Keep texture coordinates local even far from the world origin.
  let ux=1,uz=0,longest=0;
  for (let i=0;i<dock.outer.length;i++) {
    const a=dock.outer[i],b=dock.outer[(i+1)%dock.outer.length],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
    if (l>longest) {longest=l;ux=dx;uz=dz;}
  }
  const span=Math.sqrt(longest) || 1;
  ux/=span;uz/=span;
  for (const [x,z] of flat) build.vertex([x,y,z],[0,1,0],colour,(x-cx)*ux+(z-cz)*uz,(z-cz)*ux-(x-cx)*uz,pattern,620);
  for (let k=0;k<tri.length;k+=3) {
    const [a,b,c]=[flat[tri[k]],flat[tri[k+1]],flat[tri[k+2]]],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    build.i.push(base+tri[k],...(cross<0?[base+tri[k+1],base+tri[k+2]]:[base+tri[k+2],base+tri[k+1]]));
  }
  const ring=ringArea(dock.outer)<0?dock.outer:dock.outer.slice().reverse();
  for (const r of [ring,...(dock.holes ?? []).map(h=>ringArea(h)>0?h:h.slice().reverse())]) for (let i=0;i<r.length;i++) {
    const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    build.quad([b[0],y-.32,b[1]],[a[0],y-.32,a[1]],[a[0],y,a[1]],[b[0],y,b[1]],[[0,0],[l,0],[l,.32],[0,.32]],edge,fascia,420);
    if (dock.rail && wet((a[0]+b[0])/2,(a[1]+b[1])/2) && l>.3) {
      const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
      for (const v of [.55,1.05]) build.bar([a[0],y+v,a[1]],[b[0],y+v,b[1]],.035,colour,PATTERN.plain,420);
      for (let k=0;k<l;k+=2.4) build.box(a[0]+ux*k,a[1]+uz*k,ux,uz,.05,.05,y-.1,y+1.08,colour,PATTERN.timber,{fade:420});
      collide({type:'prism',kind:'fence',id,material:'wood',y0:y,y1:y+1.05,ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[(a[0]+b[0])/2+ux*u*l/2-uz*v*.05,(a[1]+b[1])/2+uz*u*l/2+ux*v*.05])});
    }
    for (let k=0;k<l;k+=3.4) {
      const x=a[0]+(b[0]-a[0])*k/l,z=a[1]+(b[1]-a[1])*k/l;
      if (wet(x,z)) {const foot=ground(x,z)-.3;put({kind:'water.pile',x,y:foot,z,sx:1,sy:y-.05-foot+(k%2<1?.6:0),sz:1,variant:Math.min(0,foot-water),tint:[1,1,1]});}
    }
  }
  // Holes would fill in a prism: only plain decks are solid from the side.
  if (!(dock.holes ?? []).length) collide({type:'prism',kind:'dock',id,material,ring:dock.outer,y0:y-.32,y1:y});
  return {top:y,water};
}

/** Boxes that cover a dock, for keeping boats off it. */
export function deckBoxes(d) {
  const out=[];
  const line=(points,width)=>{for (let i=1;i<points.length;i++) {const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if (l>.1) out.push({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,ux:(b[0]-a[0])/l,uz:(b[1]-a[1])/l,hu:l/2,hv:width/2});}};
  if (d.points) {line(d.points,d.width);if (d.extra) line(d.extra,d.width);}
  else line([...d.outer,d.outer[0]],.6);
  return out;
}

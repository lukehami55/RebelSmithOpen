// Lots: stalls, islands, painted marks, parked cars and the lamps that light them. Planning lives in lots/.
import {pointAt,project,samples} from '../../core/line.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {hashPoint,hashString,rng,weighted} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {planAccessible,planCorrals,planLamps,planLots,splitRuns} from './lots/plan.js';
import {paintLot,paintMarks,paintRows} from './lots/paint.js';
import {paintWords} from './lots/lettering.js';
import {paintJoints,paintWear} from './lots/wear.js';
import {auditStalls} from './lots/audit.js';
import {parkRigs,planRigs} from './lots/trucks.js';
import {Bins} from './lots/stalls.js';
import {demandRoll,packed} from './parking-demand.js';

const PARK={house:2,rowhouse:2,townhouse:2,tripledecker:2,apartment:2,midrise:2,office:4,tower:4,school:4,civic:4,warehouse:4,retail:5,strip:5,bigbox:5,pad:5,mainstreet:5,hotel:5,church:5};
const SHOP=/^(strip|retail|bigbox|pad|mainstreet|hotel|civic|church|school|office|apartment)$/;

/** Plans one window. blocked(x,z) is true on through roads, buildings and water; paved(x,z) on lots; lots: {region, building(x,z)}. */
export function planParking(tile,network,blocked,paved,lots={}) {
  const terminals=tile.industryTerminals ?? [];
  const passengerPaving=terminals.length?(x,z)=>paved(x,z) && !terminals.some(q=>x>=q.box[0] && z>=q.box[1] &&
    x<=q.box[2] && z<=q.box[3] && insidePolygon(x,z,q)):paved;
  const plan=planLots(tile,network,blocked,passengerPaving,lots);
  plan.origin=tile.origin;
  // Rig rows where the lot serves trucks (lots/trucks.js), clear of the car rows already planned.
  const rigs=planRigs(tile,plan);
  plan.stalls=[...plan.stalls.filter(p=>!p.gone),...rigs];
  const kinds=new Map((tile.buildingPlan?.buildings ?? []).map(b=>[b.id,b]));
  const doors=(tile.buildingPlan?.frontage ?? []).filter(f=>f.door && SHOP.test(f.kind)).map(f=>{
    const area=kinds.get(f.id)?.f?.area ?? 500;
    return {x:f.door.x+f.door.dirX*8,z:f.door.z+f.door.dirZ*8,reach:area>2500?60:38,large:area>2500};
  }).sort((a,b)=>a.x-b.x || a.z-b.z);
  planAccessible(plan,doors);
  // Nobody parks where a post of the roof over the row stands.
  const posts=(tile.buildingPlan?.covers ?? []).flatMap(c=>c.posts ?? []);
  if (posts.length) for (const p of plan.stalls) if (posts.some(([x,z])=>{const dx=x-p.x,dz=z-p.z;return Math.abs(dx*p.fx+dz*p.fz)<2.75 && Math.abs(dz*p.fx-dx*p.fz)<1.2;})) p.occupancy=0;
  const big=(tile.buildingPlan?.buildings ?? []).filter(b=>b.kind==='bigbox'),retail=tile.vectors.zones.filter(z=>/retail/.test(z.kind));
  planCorrals(plan,(x,z)=>big.some(b=>Math.hypot((b.b.box[0]+b.b.box[2])/2-x,(b.b.box[1]+b.b.box[3])/2-z)<190) || retail.some(z0=>x>z0.box[0] && x<z0.box[2] && z>z0.box[1] && z<z0.box[3]));
  const lamps=planLamps(plan);
  auditStalls(tile,plan.stalls);
  // Who parks here, by what the lot serves: homes, work or shops.
  const entries=new Map((tile.buildingPlan?.frontage ?? []).filter(f=>f.door && SHOP.test(f.kind)).map(f=>[f.id,f.door]));
  const served=(tile.buildingPlan?.buildings ?? []).filter(b=>PARK[b.kind]).map(b=>({x:(b.b.box[0]+b.b.box[2])/2,z:(b.b.box[1]+b.b.box[3])/2,park:PARK[b.kind],kind:b.kind,door:entries.get(b.id),r:Math.max(60,Math.sqrt(b.f?.area ?? 400)*2.2)}));
  const serving=parkingCatchments(served,plan.stalls.length);
  for (const p of plan.stalls) {
    const best=serving(p.x,p.z);
    p.park=best?best.park:5;
    if (best) p.use=best.kind;
    if (best?.door && !p.kind && p.row && p.occupied==null && p.occupancy==null) p.entry=best.door;
    if (tile.ruralPlan?.some(q=>q.ramp && Math.hypot(p.x-q.ramp.x,p.z-q.ramp.z)<85)) p.use='launch';
  }
  preferEntries(plan.stalls,tile.origin);
  return {stalls:plan.stalls,islands:plan.islands,lamps,furniture:[...lotFurniture(plan),...plan.furniture],signs:plan.marks.signs,plan};
}

// Trade a pair of unsurveyed draws within a row, keeping the number of cars
// identical at any occupancy setting. Never borrow a bay behind the building.
export function preferEntries(stalls,origin) {
  const rows=new Map();
  for (const p of stalls) {
    const d=p.entry;
    if (!d || p.kind || p.occupied!=null || p.occupancy!=null) continue;
    const x=p.x-d.x,z=p.z-d.z,d2=x*x+z*z;
    if (d2>48*48 || x*d.dirX+z*d.dirZ<1) continue;
    const last=rows.get(p.row);
    if (!last || last.entry!==d || (last.x-p.x)**2+(last.z-p.z)**2>15*15) {rows.set(p.row,p);continue;}
    const diff=Math.sqrt(d2)-Math.hypot(last.x-d.x,last.z-d.z);
    if (Math.abs(diff)<7) continue;
    const near=diff>0?last:p,far=diff>0?p:last;
    const draw=q=>{
      const [a,b]=fixedOf(q.x,q.z,origin);
      return demandRoll(rng(hashPoint(a,b,21))(),a,b,14,45);
    };
    const a=draw(near),b=draw(far);
    near.lotRoll=Math.min(a,b);far.lotRoll=Math.max(a,b);
    rows.delete(p.row);
  }
}

// Buildings farther than 1.6 radii cannot serve a stall. Keep the original
// order on ties, even when two candidates come from different bins.
export function parkingCatchments(buildings,stalls) {
  let reach=0;
  for (const b of buildings) reach=Math.max(reach,b.r*1.6);
  const bins=buildings.length*stalls>4096 && reach<500?new Bins(100):null;
  if (bins) for (const [index,b] of buildings.entries()) bins.add({...b,index});
  return (x,z)=>{
    let best=null,d=1.6;
    const candidates=bins?bins.near(x,z,reach):buildings;
    for (const q of candidates) {
      const dx=q.x-x,dz=q.z-z;
      if (Math.abs(dx)>q.r*1.6 || Math.abs(dz)>q.r*1.6) continue;
      const e=Math.hypot(dx,dz)/q.r;
      if (e<d || e===d && bins && best && q.index<best.index) {d=e;best=q;}
    }
    return best;
  };
}

/** Things that stand in lots: {kind,x,z,yaw}. */
function lotFurniture(plan) {
  const out=[];
  for (const p of plan.stalls) {
    const yaw=Math.atan2(-p.fx,-p.fz),head=f=>[p.x+p.fx*f,p.z+p.fz*f];
    // No post stands in the stall that meets this one nose to nose.
    if (p.kind==='accessible') {const [x,z]=head(p.depth/2+.35);if (plan.set.free([[x-.2,z-.2],[x+.2,z-.2],[x+.2,z+.2],[x-.2,z+.2]],x,z)) out.push({kind:'lot.accessible',x,z,yaw,solid:true});}
    if (p.kind==='corral') out.push({kind:'lot.corral',x:p.x,z:p.z,yaw:Math.atan2(p.fx,p.fz),variant:hashPoint(...fixedOf(p.x,p.z,plan.origin),5)%3,solid:true});
    // Kerb stops where a row noses onto a walk or another surface at its own level.
    const [hx,hz]=head(p.depth/2+.7);
    if (!p.kind?.startsWith('h') && p.kind!=='corral' && p.kind!=='rig' && p.kind!=='tow' && !plan.open(hx,hz) && hashPoint(...fixedOf(p.x,p.z,plan.origin).map(v=>Math.floor(v/48)),9)%3===0) {const [x,z]=head(p.depth/2-.55);out.push({kind:'lot.stop',x,z,yaw});}
  }
  return out;
}

/** Stalls a tile owns, ten numbers each, for tools/look: x,z,fx,fz,ux,uz,pitch,depth, 1 where it is a hatched aisle, audit bits (lots/audit.js). */
export function packStalls(stalls,[w,n,e,s]) {
  const out=[];
  for (const p of stalls) if (p.x>=w && p.x<e && p.z>=n && p.z<s) out.push(p.x,p.z,p.fx,p.fz,p.ux,p.uz,p.pitch,p.depth,p.kind==='hatch' || p.kind==='corral'?1:0,p.audit ?? 0);
  return Float32Array.from(out);
}

/** Stall lines, accessible marks, hatching. */
export function paintStalls(paint,parking,tile,wrong,crosses) {
  if (wrong?.size) {
    parking.stalls=parking.stalls.filter(p=>!wrong.has(p));
    parking.plan.rows=parking.plan.rows.flatMap(r=>splitRuns(r,r.stalls.filter(p=>!wrong.has(p))));
  }
  const plan=parking.plan,courts=plan?.service?.forecourts ?? [],box=courts.map(c=>[c.outer,c]);
  const inCourt=(x,z)=>box.some(([ring])=>insidePolygon(x,z,{outer:ring,holes:[]}));
  paintWear(paint,plan,paint.bounds,inCourt);
  if (tile) paintJoints(paint,tile.drivePlan?.drives ?? [],courts,(x,z)=>tile.surfaceAt(x,z)==='driveway',plan?.open ?? (()=>false));
  if (plan?.rows) paintRows(paint,plan.rows,plan.grids,plan.open,crosses);
  paintLot(paint,parking.stalls.filter(p=>!p.row?.lot),tile?lineStyle(tile):undefined,crosses);
  paintMarks(paint,plan?.marks);
  if (tile) paintNumbers(paint,parking.stalls,tile.origin);
}

/** Flats hand out their stalls: in two lots of five a number stands at the mouth of each, counted along the row. */
export function paintNumbers(paint,stalls,origin) {
  for (const p of stalls) {
    if (p.use!=='apartment' || p.kind && p.kind!=='car' || !p.row || p.k===undefined) continue;
    const {row}=p,first=row.k0 ?? 0,key=hashString(`${row.lot ?? row.aisle ?? ''}|${row.half ?? ''}|${row.module ?? ''}|${first}`);
    const [X,Z]=fixedOf(p.x,p.z,origin);
    if (hashPoint(Math.floor(X/400),Math.floor(Z/400),0x5c)%5>1) continue;
    const d=p.depth/2-.42;
    paintWords(paint,{x:p.x-p.fx*d,z:p.z-p.fz*d,dx:p.fx,dz:p.fz,lines:[String(1+key%160+p.k-first)],size:.34},[.86,.86,.83]);
  }
}

/** One way of painting lines per lot: most single lines, about one in five hairpins. Decided by the mapped lot, else by the aisle. */
export function lineStyle(tile) {
  const lots=tile.vectors.parking ?? [],memo=new Map(),hash=t=>{let h=2166136261;for (let i=0;i<t.length;i++) h=Math.imul(h^t.charCodeAt(i),16777619);return (h>>>0)%100;};
  return p=>{
    if (p.style) return p.style;
    const lot=lots.find(q=>p.x>q.box[0] && p.x<q.box[2] && p.z>q.box[1] && p.z<q.box[3] && insidePolygon(p.x,p.z,q)),id=lot?.id ?? p.row?.aisle;
    if (id==null) return 'single';
    if (!memo.has(id)) memo.set(id,hash(String(id))<20?'hairpin':'single');
    return memo.get(id);
  };
}

// Keep the mix of neutral and coloured cars. Split high-frequency paints
// into warm, cool and pearl finishes within the same cumulative ranges.
const PAINTS=[
  [[.78,.78,.77],11],[[.66,.72,.76],6],[[.75,.7,.61],5],
  [[.02,.02,.022],11],[[.015,.024,.036],5],[[.042,.037,.033],4],
  [[.2,.205,.21],8],[[.128,.151,.177],7],[[.42,.43,.44],8],[[.32,.35,.37],6],
  [[.04,.09,.2],5],[[.018,.041,.083],3],[[.25,.02,.02],4],[[.152,.017,.031],3],
  [[.07,.09,.07],3],[[.3,.24,.16],3],[[.02,.12,.2],4],
];
// Draw adjacent parallel bays from different parts of the same palette.
// Use distance along the dominant world axis rather than iteration order,
// so a missing bay or a tile boundary cannot reshuffle the row.
function parkedPaint(p,a,b,random) {
  if (!p.curb || p.long) return weighted(random,PAINTS);
  const run=Math.abs(p.fx)>Math.abs(p.fz)?a:b;
  const phase=run*.061+random()*.19+(p.fx+p.fz<0?.44:0);
  return weighted(()=>phase-Math.floor(phase),PAINTS);
}
// Order is the fleet's: sedan, hatch, suv, pickup, van, truck.
const BODIES=[[0,30],[1,12],[2,36],[3,17],[4,5]];
// Front and rear of each parked body from its origin (game/vehicles/specs.js: sedan/coupe, hatch, suv/minivan, pickup, van).
const ENDS=[[2.36,-2.61],[2.17,-2.15],[2.47,-2.71],[2.79,-3.1],[2.62,-2.93]];
const CURB_PLAY=[.11,.14,.078,.06,.06];
/** An angled stall `long` m along the car: a body whose rear keeps inside the paint with its front bumper over the kerb (.3 m), drawn from those that fit. */
// Mix by the destination the stall serves. Keep the same draw count and
// fixed-world seed so a new business cannot reshuffle occupancy next door.
const mix=(sedan,hatch,suv,pickup,van)=>[[0,sedan],[1,hatch],[2,suv],[3,pickup],[4,van]];
const FLEETS={
  warehouse:mix(15,6,23,32,24),launch:mix(9,4,44,38,5),
  office:mix(42,15,32,7,4),tower:mix(43,16,31,6,4),
  school:mix(25,9,48,10,8),bigbox:mix(23,10,42,19,6),
  apartment:mix(34,18,34,9,5),mainstreet:mix(34,18,30,9,9),
};
function bodyFor(random,long,mix) {
  const fit=mix.filter(([k])=>ENDS[k][0]-ENDS[k][1]<=long+.4);
  return weighted(random,fit.length?fit:BODIES.slice(0,2));
}

/** Share of homes with none, one, two, three cars in the drive at night, nearly half of them gone by day (fleet.js HERE): a narrow drive, a wide one. */
const OUT=[[.26,.48,.26],[.26,.38,.29,.07]];
const lengthOf=points=>points.reduce((n,p,i)=>i?n+Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0,0);
/** Is a point on a walk along a street? The drive's own paving runs through the walk, so what lies on the ground does not say. lines: tile.walkPlan.lines. */
export function walkLines(lines) {
  const walks=(lines ?? []).filter(l=>l.kind==='walk' && l.points.length>1).map(l=>{
    const xs=l.points.map(p=>p[0]),zs=l.points.map(p=>p[1]),h=l.half;
    return {l,h,box:[Math.min(...xs)-h,Math.min(...zs)-h,Math.max(...xs)+h,Math.max(...zs)+h]};
  });
  return (x,z)=>walks.some(({l,h,box})=>x>box[0] && x<box[2] && z>box[1] && z<box[3] && project(l.points,x,z).distance<h);
}
/** The cars on the drives, clear of the door. drives: tile.drivePlan.drives. */
export function drivewayStalls(drives,onDrive,origin=null,clear=onDrive) {
  const out=[],homes=new Set();
  for (const d of drives ?? []) {
    if (!d.home || homes.has(d.id)) continue;
    homes.add(d.id);
    const random=rng(hashPoint(...fixedOf(d.x,d.z,origin),33)),wide=d.house>4.4,roll=random(),first=random()<.5?-1.35:1.35,length=lengthOf(d.points);
    // How many stand out: a drive as wide as two cars takes them side by side, a narrow one behind one another.
    const share=OUT[wide?1:0],cars=share.findIndex((_,k)=>roll<share.slice(0,k+1).reduce((a,b)=>a+b));
    for (let k=0;k<cars;k++) {
      const jitter=random(),row=wide?k>>1:k,lane=wide?(k&1?-first:first):0;
      // Off the wall by a walker's width, on the first straight stretch.
      const near=(d.kind==='garage'?3.9:3.4)+row*6.3,way=random()<.12?1:-1;
      // All of it on the drive, its mirrors clear of walls and of the walk along the street: a hand's breadth to a side, or closer to the house, if that helps.
      let spot=null;
      for (const s of [near+jitter*1.1,near]) {
        if (spot || row && s+2.8>length) continue;
        const p=pointAt(d.points,s),at=(f,r)=>[p.x+p.dx*f-p.dz*r,p.z+p.dz*f+p.dx*r];
        const o=[0,-.15,.15,-.3,.3,-.5,.5].map(v=>lane+v).find(v=>[2.5,1.25,0,-1.2,-2.3].every(f=>[-1,1].every(r=>(!(Math.abs(f)>2) || onDrive(...at(f,v+r*.85))) && clear(...at(f,v+r*1.05)))));
        if (o!==undefined) spot={p,at:at(0,o)};
      }
      if (!spot) continue;
      const {p,at:[x,z]}=spot;
      out.push({x,z,fx:p.dx*way,fz:p.dz*way,occupancy:1});
    }
  }
  return out;
}

// Use the point behind the curb to identify the correct side of the street.
// Paint, mapped stalls and fallback cars all use the same reservations.
export function curbAccess(vectors,blocked) {
  const stops=(vectors.busStops ?? []).filter(s=>s.point),crossings=(vectors.paths ?? []).filter(p=>p.crosswalk && p.box);
  if (!stops.length && !crossings.length) return blocked;
  return (ox,oz,x,z)=>{
    if (blocked(ox,oz,x,z)) return true;
    const dx=ox-x,dz=oz-z,l=Math.hypot(dx,dz);
    for (const {point:[a,b]} of stops) {
      const u=a-ox,v=b-oz;
      if (Math.abs(u*dz-v*dx)<12*l && Math.abs(u*dx+v*dz)<4*l) return true;
    }
    return crossings.some(c=>x>c.box[0]-7 && x<c.box[2]+7 && z>c.box[1]-7 && z<c.box[3]+7 && project(c.points,x,z).distance<6);
  };
}

// Metres a car may stand off its place to fit in between two drives.
const STAY=[0],SLIPS=[0,-1.6,1.6,-3,3],LONGEST=6.2; // a pickup and a hand's breadth
/**
 * Cars at the curb on residential and city streets. Where homes have drives the street is nearly empty, though in a
 * built-up place one or two still stand on every other block (counted in aerials of a hundred streets);
 * where blocks are dense and have none it fills. Streets from before 1960, with a narrow drive or none to a house, are seldom without cars
 * (26 of 30 in open street photographs), and where the homes stand shoulder to shoulder both kerbs are full (see packed). What stands here is the night's: by day three in eight are out (fleet.js HERE). homes: [{x,z,drive}] near the tile.
 * all: every legal bay, whoever stands there. fill: what the photograph shows of it (lots/street-cars.js).
 */
export function curbStalls(edges,bounds,blocked,homes=[],origin=null,{all=false,fill=null}={}) {
  const out=[],CELL=40,bins=new Map();
  for (const h of homes) {const k=`${Math.floor(h.x/CELL)},${Math.floor(h.z/CELL)}`;if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(h);}
  const around=(x,z)=>{
    let drives=0,n=0,old=0;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) for (const h of bins.get(`${Math.floor(x/CELL)+i},${Math.floor(z/CELL)+j}`) ?? []) if (Math.hypot(h.x-x,h.z-z)<46) {n++;drives+=h.drive?1:0;old+=h.year<1960?1:0;}
    return [n,drives,old*2>n];
  };
  for (const edge of edges) {
    // One lane one way leaves both kerbs free in seven metres; two lanes want more.
    const single=edge.oneway && edge.lanes[0]+edge.lanes[1]===1;
    if (edge.service || edge.bridge || edge.freeway || !edge.curbed || edge.half<(single?3.5:4.2)) continue;
    // A busier street has them only where its plan leaves room for a parking lane.
    const local=/residential|unclassified|living_street/.test(edge.cls) && edge.lanes[0]<=1;
    if (!overlaps(edge.box,bounds,4)) continue;
    const sides=[1,-1].filter(side=>{
      const use=edge.survey?.parking?.[side>0?1:0],outer=edge.laneSpec?.at(side>0?-1:0);
      if (!local && outer?.kind!=='parking') return false;
      if (use==='no' || /^(bike|bus|buffer|shoulder)$/.test(outer?.kind)) return false;
      return use==='parallel' || !/^(dirt|earth|sand|gravel|unpaved|ground|fine_gravel)$/.test(edge.surface ?? edge.survey?.surface);
    });
    if (!sides.length) continue;
    const dense=Math.max(0,Math.min(1,(edge.density-4.5)/7)),full=packed(edge.density);
    const last={1:-99,'-1':-99},slid={};
    for (const p of samples(edge.points,6.4)) {
      if (p.s<edge.trimA+9 || p.s>edge.length-edge.trimB-9) continue;
      const [n,drives,old]=around(p.x,p.z),rate=(old?.12+dense*.26:.015+dense*.045)+dense*.5*(1-(n?drives/n:0))**2*(n || edge.density>7?1:.3)+(old || drives*2<n?.5*full:0);
      // Where the photograph shows more cars along here than the rule expects, so many; that it shows few says little under trees.
      const seen=fill?.(p.x,p.z),most=seen?rate+seen.weight*Math.max(0,seen.share-rate):rate;
      for (const side of sides) {
        let x=p.x-p.dz*side*(edge.half-1.15),z=p.z+p.dx*side*(edge.half-1.15);
        const [a,b]=fixedOf(x,z,origin);
        if (!all && demandRoll(hashPoint(a,b,44)/4294967296,a,b,29,64+side)>most) continue;
        // On a street parked full people find the gap between two drives, wherever it lies. (Not by the edge of the tile: the next one counts
        // its own cars.)
        const slip=(!all && most>rate && most>.4 && x>bounds[0]+9 && x<bounds[2]-9 && z>bounds[1]+9 && z<bounds[3]-9?SLIPS:STAY).find(d=>p.s+d-last[side]>=(d || slid[side]?LONGEST:0) && p.s+d>edge.trimA+9 && p.s+d<edge.length-edge.trimB-9 && !blocked(x+p.dx*d-p.dz*side*2.6,z+p.dz*d+p.dx*side*2.6,x+p.dx*d,z+p.dz*d));
        if (slip==null) continue;
        last[side]=p.s+slip;slid[side]=slip!==0;x+=p.dx*slip;z+=p.dz*slip;
        const way=edge.oneway?1:side;
        out.push({x,z,ox:x-p.dz*side*2.6,oz:z+p.dx*side*2.6,fx:p.dx*way,fz:p.dz*way,occupancy:1,curb:true,full});
      }
    }
  }
  return out;
}

/**
 * Whose cars stand at the kerb (fleet.js HERE): beside shops and offices the street fills by day (6), beside homes it empties as people
 * drive to work (3), and on a packed street of homes hardly (7: who drives off makes room for the next). Read from the buildings that front the stall, weighted by floor area and nearness. In place.
 */
export function kerbsideClass(stalls,tile) {
  const near=(tile.buildingPlan?.buildings ?? []).filter(b=>PARK[b.kind]).map(b=>({box:b.b.box,area:(b.f?.area ?? 400)*Math.max(1,b.f?.levels || (b.f?.height ?? 0)/3.4),work:PARK[b.kind]>=4}));
  const shops=(tile.vectors.zones ?? []).filter(z=>z.outer && /commercial|retail|business|downtown/.test(`${z.subtype} ${z.kind}`));
  for (const p of stalls) {
    if (!('curb' in p) || p.park) continue;
    let work=0,home=0;
    for (const b of near) {
      const d=Math.max(b.box[0]-p.x,0,p.x-b.box[2])+Math.max(b.box[1]-p.z,0,p.z-b.box[3]);
      if (d>40) continue;
      const behind=(b.box[0]+b.box[2]-2*p.x)*(p.ox-p.x)+(b.box[1]+b.box[3]-2*p.z)*(p.oz-p.z)<0;
      const w=b.area*(behind?.15:1)/(1+d/8);
      if (b.work) work+=w;else home+=w;
    }
    p.park=work>home || !home && !work && shops.some(z=>p.x>z.box[0] && p.x<z.box[2] && p.z>z.box[1] && p.z<z.box[3] && insidePolygon(p.x,p.z,z))?6:p.full>.5?7:3;
    if (p.roll!=null) {
      const [x,z]=fixedOf(p.x,p.z,tile.origin);
      const face=Math.abs(p.fx)>Math.abs(p.fz)?p.fx>0?0:1:p.fz>0?2:3;
      p.roll=demandRoll(p.roll,x,z,p.slant?16:32,80+p.park*4+face);
    }
  }
  return stalls;
}

/** Parked cars as instance rows: x,y,z,yaw,sx,sy,sz,variant,r,g,b,extra. */
export function parkCars(stalls,bounds,height,occupancy,origin=null,seen=[]) {
  const data=[],colliders=[];
  for (const p of stalls) {
    if (p.x<bounds[0] || p.x>=bounds[2] || p.z<bounds[1] || p.z>=bounds[3]) continue;
    const [a,b]=fixedOf(p.x,p.z,origin),random=rng(hashPoint(a,b,21));
    if (p.kind==='hatch' || p.kind==='corral' || p.kind==='rig' || p.kind==='tow' || p.kind==='accessible' && random()>.35) continue;
    // Surveyed and explicitly reserved stalls keep their independent draws.
    const guess=p.occupied==null && p.occupancy==null && !p.kind;
    const base=random(),roll=guess?p.lotRoll ?? demandRoll(base,a,b,14,45):base;
    if (p.occupancy===0 || roll>(p.occupancy ?? (p.occupied==null?occupancy:p.occupied?.96:.05))) continue;
    // Angled stalls are entered nose first, and the car keeps inside its paint (the stall is 6.1 m along the car, 2.7 m across).
    const nose=p.curb || random()<.72 || p.slant?1:-1;
    let f=p.long?0:(random()-.5)*(p.slant?.2:.5);
    const mix=FLEETS[p.use] ?? BODIES;
    const aside=random()-.5;
    let r=aside*(p.curb?.12:p.slant?.16:.2)+(p.curb || p.slant?0:aside**3*.9),body=p.long?bodyFor(random,p.long,mix):null;
    // In an angled kerb stall the car is pulled up until its bumper is just over the kerb, so the tail stays inside the paint whatever its length.
    if (p.long) f=p.long/2+.3-ENDS[body][0]-random()*.15;
    // Most stand straight; the odd one was in a hurry.
    const askew=random()-.5,angle=askew*.03+(p.curb?0:askew**3*(p.slant?.12:.34));
    body??=weighted(random,mix);
    if (p.curb && !p.long) {
      // Centre between the bumpers, not the axles. Leave 15 cm at both ends
      // of even a 6.4 m bay and budget for rotation in the narrower 2.3 m lane.
      // Fleet may promote a sedan to a coupe or an SUV to a longer minivan.
      const [front,rear]=ENDS[body],room=3.03-(front-rear)*.5;
      f=-(front+rear)*.5+f*4*Math.min(.57,room);
      r*=CURB_PLAY[body]/.06;
    }
    const x=p.x+p.fx*f-p.fz*r,z=p.z+p.fz*f+p.fx*r,y=height(x,z);
    const slope=Math.atan2(height(x+p.fx*nose*1.35,z+p.fz*nose*1.35)-height(x-p.fx*nose*1.35,z-p.fz*nose*1.35),2.7);
    // Whose car (fleet.js HERE): the hour decides which of them are there.
    data.push(x,y,z,Math.atan2(p.fx*nose,p.fz*nose)+angle,1,p.park ?? ('curb' in p?3:p.occupancy!=null?2:1),1,body,...parkedPaint(p,a,b,random),-slope);
    colliders.push({type:'prism',kind:'car',y0:y-.2,y1:y+1.5,ring:[[-2.2,-.88],[2.2,-.88],[2.2,.88],[-2.2,.88]].map(([a,b])=>[x+p.fx*a-p.fz*b,z+p.fz*a+p.fx*b])});
  }
  // Same instance and collider paths as the existing fleet. A car already
  // present in the daytime survey does not take another hourly demand draw.
  for (const p of seen) {
    if (p.x<bounds[0] || p.x>=bounds[2] || p.z<bounds[1] || p.z>=bounds[3]) continue;
    const {fx,fz,h,w,body}=p,offset=body===5?.72:0;
    const x=p.x+fx*offset,z=p.z+fz*offset,y=height(x,z);
    const slope=Math.atan2(height(x+fx*1.35,z+fz*1.35)-height(x-fx*1.35,z-fz*1.35),2.7);
    data.push(x,y,z,Math.atan2(fx,fz),1,1,1,body,...PAINTS[p.paint][0],-slope);
    colliders.push({type:'prism',kind:'car',y0:y-.2,y1:y+(body===5?3.28:1.5),
      ring:[[-h,-w],[h,-w],[h,w],[-h,w]].map(([a,b])=>[p.x+fx*a-fz*b,p.z+fz*a+fx*b])});
  }
  const rigs=parkRigs(stalls,bounds,height,origin);
  data.push(...rigs.data);colliders.push(...rigs.colliders);
  return {instances:[...(data.length?[{kind:'car.parked',count:data.length/12,data:new Float32Array(data)}]:[]),...(rigs.instances ?? [])],colliders};
}

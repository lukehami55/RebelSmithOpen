// Block faces: buildings that stand wall to wall along a street are one row, and what the row is (shops, homes) is
// judged together: shared walls, what trades there, what lies between the wall and the street, how built-up the lots are.
import {edgeDistance,inside,segmentDistance} from './poly.js';
import {commercialType,recipeById} from '../brands/catalogue.js';
import {unfit} from '../brands/names.js';
import {joinWall,leaveRows,ownHouse,reopen} from './street-wall.js';

const REACH=45,CELL=32;
const STREET={motorway:0,trunk:1.05,primary:1.15,secondary:1.15,tertiary:1.1,unclassified:1,residential:.92,living_street:.95,pedestrian:1,unknown:.5,service:.22,track:.2};
const streetOf=r=>r.cls==='service'?(r.service==='alley'?.06:r.service==='driveway' || r.service==='parking_aisle'?.04:.22):(STREET[r.cls] ?? .3)*(r.link?.3:1);
const TAGGED=/^(house|detached|bungalow|cabin|villa|farm|static_caravan|church|cathedral|chapel|school|university|college|kindergarten|hospital|government|public|courthouse|townhall|fire_station|museum|library|stadium|grandstand|parking|garage|garages|carport|shed|hut|roof|canopy|hangar|barn|silo|storage_tank|apartments|dormitory)$/;
const COUNTER=/restaurant|eatery|food|coffee|cafe|bakery|bar|pub|brew|store|shop|retail|salon|barber|spa|bank|pharmacy|clothing|jewel|antique|gallery|florist|hardware|furniture|book|gift|theat|market|grocery|laundry|tattoo|fitness|studio|optic|pawn|liquor|deli|ice_cream|pizza|boutique|hotel|inn/;
/** How surely a record says that somebody trades over a counter here: 0..1. */
export function tradeWeight(place) {
  if (unfit(place)) return 0;
  const k=[place.category,...(place.kinds ?? [])].join(' ');
  return (COUNTER.test(k)?1:.45)*Math.min(1,place.confidence+.15);
}

function bins(records) {
  const map=new Map();
  for (const r of records) {
    const [w,n,e,s]=r.b.box;
    for (let j=Math.floor(n/CELL);j<=Math.floor(s/CELL);j++) for (let i=Math.floor(w/CELL);i<=Math.floor(e/CELL);i++) {
      const k=i*4099+j;
      if (map.has(k)) map.get(k).push(r);else map.set(k,[r]);
    }
  }
  return ([w,n,e,s],pad)=>{
    const out=new Set();
    for (let j=Math.floor((n-pad)/CELL);j<=Math.floor((s+pad)/CELL);j++) for (let i=Math.floor((w-pad)/CELL);i<=Math.floor((e+pad)/CELL);i++) for (const r of map.get(i*4099+j) ?? []) out.add(r);
    return out;
  };
}
const gap=(a,b)=>Math.max(0,a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3]);
const SIDES=[[1,0],[0,1],[-1,0],[0,-1]];

/** Adds `face` to every record: {sides:[{len,party,street:{d,weight}|null,green,nx,nz}], links:Set, trade, chain:[records], run}. */
export function readFaces(records,ctx,tile) {
  const near=bins(records),places=tile.vectors.places ?? [],lone=r=>r.b.part || r.f.area<24;
  for (const r of records) {
    const f=r.reg.frame;
    r.face={sides:SIDES.map(([u,v])=>{const [nx,nz]=f.dir(u,v);return {len:0,party:0,street:null,green:0,nx,nz};}),links:new Set(),trade:0,chain:[r],run:1,close:0};
  }
  for (const r of records) {
    if (lone(r)) continue;
    const others=[...near(r.b.box,2)].filter(n=>n!==r && !lone(n) && n.b.id!==r.b.id && gap(r.b.box,n.b.box)<1.4),ring=r.reg.ring,shared=new Map();
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l<.4) continue;
      const [du,dv]=r.reg.frame.localDir((b[1]-a[1])/l,-(b[0]-a[0])/l),side=r.face.sides[Math.abs(du)>Math.abs(dv)?(du>0?0:2):dv>0?1:3];
      const k=Math.max(1,Math.round(l/1.3)),step=l/k,ox=(b[1]-a[1])/l*.6,oz=-(b[0]-a[0])/l*.6;
      side.len+=l;
      for (let j=0;j<k;j++) {
        const t=(j+.5)/k,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
        let met=false,barred=false;
        for (const n of others) {
          const q=n.b.box;
          if (x<q[0]-1 || z<q[1]-1 || x>q[2]+1 || z>q[3]+1) continue;
          if (edgeDistance(x,z,n.reg.ring)<1 || inside(x,z,n.reg.ring)) {shared.set(n,(shared.get(n) ?? 0)+step);met=true;break;}
        }
        // Within a pace of a neighbour is not behind it: a shop is walled up only where something stands before it, not
        // beside the flush front next door.
        if (met) barred=others.some(n=>inside(x+ox,z+oz,n.reg.ring) || edgeDistance(x+ox,z+oz,n.reg.ring)<.45);
        if (met) side.party+=step;
        if (barred) {
          // Preserve where contact occurred. A midpoint alone misses a
          // party wall along one end of an otherwise exposed shop row.
          // Wall coordinates run from b back to a.
          const spans=((r.face.contacts??={})[i]??=[]),s=l-j*step;
          if (spans.length && spans[spans.length-1][0]-s<.01) spans[spans.length-1][0]=s-step;
          else spans.push([s-step,s]);
        }
      }
    }
    for (const [n,l] of shared) if (l>2.4) {r.face.links.add(n);n.face.links.add(r);}
  }
  // A record names the building it stands in, else the nearest wall: points are often set on the sidewalk.
  for (const p of places) {
    const w=tradeWeight(p);
    if (!w) continue;
    let best=null,least=12;
    for (const r of near([p.x,p.z,p.x,p.z],14)) {
      if (r.b.part || r.f.area<24 || gap([p.x,p.z,p.x,p.z],r.b.box)>least) continue;
      const d=inside(p.x,p.z,r.reg.ring)?0:edgeDistance(p.x,p.z,r.reg.ring)+.4;
      if (d<least) {least=d;best=r;}
    }
    // Only an interior pin supports changing a building's use. Keep the
    // most confident category, with a stable id tie-break for equal scores.
    if (best && least===0 && p.confidence>=.78 && commercialType(p) &&
        !best.b.holes?.some(h=>inside(p.x,p.z,h))) {
      const other=best.face.pin;
      if (!other || p.confidence>other.confidence || p.confidence===other.confidence && p.id<other.id) {
        best.face.pin=p;
        best.f.business=commercialType(p);
      }
    }
    if (best) best.face.trade+=w*(least<.1?1:least<6?.75:.45);
  }
  for (const r of records) {
    if (lone(r)) continue;
    const F=r.face,seen=new Set([r]),queue=[r];
    while (queue.length) for (const n of queue.shift().face.links) {
      if (seen.has(n) || Math.hypot(n.f.x-r.f.x,n.f.z-r.f.z)>REACH) continue;
      seen.add(n);queue.push(n);
    }
    F.chain=[...seen];F.run=seen.size;
    streets(r,ctx,tile);
  }
}
/**
 * The slanted stalls at the kerb of a wide main street are often mapped as a car park. Wall to wall with others and this near the middle of
 * its street a shop has no room for a lot of its own before it: a row of stalls, the lane behind them and half a street take more.
 */
function kerbside(r,i) {
  const F=r.face,s=F.sides[i];
  return F.run>=3 && s.street.weight>.5 && s.street.d<(F.run>4?21:18) && F.sides.some((q,k)=>(k+i)%2 && q.party>Math.min(3,q.len*.3));
}
/** What each side of one building looks on. */
function streets(r,ctx,tile) {
  const [u0,v0,u1,v1]=r.reg.box,f=r.reg.frame,mu=(u0+u1)/2,mv=(v0+v1)/2;
  r.face.sides.forEach((s,i)=>{
    const [nu,nv]=SIDES[i],u=mu+nu*(u1-u0)/2,v=mv+nv*(v1-v0)/2,[x,z]=f.world(u,v);
    s.x=x;s.z=z;s.width=i%2?u1-u0:v1-v0;
    for (const {road} of r.roads) {
      const w=streetOf(road);
      if (w<.05) continue;
      // Straight out of the middle of the wall.
      let d=Infinity;
      for (let k=1;k<road.points.length;k++) {
        const a=road.points[k-1],b=road.points[k],ex=b[0]-a[0],ez=b[1]-a[1],den=s.nx*ez-s.nz*ex;
        if (Math.abs(den)<.5*Math.hypot(ex,ez)) continue;
        const t=((a[0]-x)*ez-(a[1]-z)*ex)/den,q=((a[0]-x)*s.nz-(a[1]-z)*s.nx)/den;
        if (t>-2 && q>=-.02 && q<=1.02) d=Math.min(d,Math.max(0,t));
      }
      if (d>34) continue;
      const score=w*Math.exp(-Math.max(0,d-9)/13);
      if (!s.street || score>s.street.score) s.street={d,weight:w,score,cls:road.cls,service:road.service ?? ''};
    }
    if (!s.street) return;
    let n=0,g=0;
    for (const t of [.2,.5,.8]) for (const o of [1.4,2.8,4.2]) {
      if (o>s.street.d-2.5) continue;
      const [px,pz]=f.world(u+(i%2?(t-.5)*s.width:0)+nu*o,v+(i%2?0:(t-.5)*s.width)+nv*o),q=ctx.vegAt(px,pz);
      if (q===null) continue;
      n++;g+=Number(q);
    }
    s.green=n>2?g/n:.5;
    s.lot=!kerbside(r,i) && [6,12].some(o=>ctx.inParking(x+s.nx*o,z+s.nz*o));
  });
  void tile;
}

/** Which side a row opens on: its members agree. */
export function faceFront(r) {
  const score=r.face.sides.map(s=>s.party>s.len*.55?0:(s.street?.score ?? 0)*(1-.25*s.green));
  for (const n of r.face.chain) {
    if (n===r) continue;
    const k=.5/(1+Math.hypot(n.f.x-r.f.x,n.f.z-r.f.z)/16);
    n.face.sides.forEach(q=>{
      if (q.party>q.len*.55 || !q.street) return;
      r.face.sides.forEach((s,i)=>{if (s.nx*q.nx+s.nz*q.nz>.9 && score[i]>0) score[i]+=q.street.score*k;});
    });
  }
  let best=0;
  for (let i=1;i<4;i++) if (score[i]>score[best]) best=i;
  return score[best]>0?best:-1;
}

/** Walls close to the street with paving between: no front yard. */
const zeroLot=s=>s?.street && s.street.weight>.5 && s.street.d<26 && s.green<.4 && !s.lot;

/**
 * Seen from the air, street trees hide the walk before an old row and pass for lawns. Three or more buildings wall to wall
 * that trade, close to their street, have no front yards whatever is green there.
 */
function shaded(r,v,front) {
  const F=r.face,s=F.sides[front];
  return v>=2.5 && F.run>=3 && s?.street?.weight>.5 && s.street.d<20 && !s.lot &&
    F.sides.some((q,i)=>(i+front)%2 && q.party>q.len*.5) && !(r.f.seen?.good && !r.f.seen.flat);
}

/** How much speaks for shops, about 0..4; 2.5 and over is trade. */
export function shopScore(r) {
  const {face:F,f}=r,i=faceFront(r),s=F.sides[i];
  let others=0,weight=0;
  for (const n of F.chain) if (n!==r) {const k=1/(1+Math.hypot(n.f.x-r.f.x,n.f.z-r.f.z)/24);weight+=k;others+=k*Math.min(1,n.face.trade);}
  const area=F.chain.map(n=>n.f.area).sort((a,b)=>a-b)[F.chain.length>>1];
  let v=.95*Math.min(1.4,F.trade)+(weight?1.5*others/Math.max(.8,weight):0);
  v+=F.run>=3?.75:F.run===2?.4:0;
  v+=zeroLot(s)?.6:s && s.green>.6?-.9:0;
  if (f.seen?.good) v+=f.seen.flat?.4:-.6;
  v+=(f.zone.commercial || f.zone.retail?.9:0)-(f.zone.residential?.6:0)+(/^(retail|commercial|shop|office|store|supermarket|mall)$/.test(f.kind)?1.1:0);
  v+=area>175?.55:area<125?-.45:0;
  v+=s?.street?.weight>1.05?.25:0;
  if (f.downtown) v+=.3;
  return {v,front:i,zero:zeroLot(s)};
}

const SHOPS=new Set(['house','rowhouse','townhouse','tripledecker','apartment','civic','warehouse','barn','pad','retail','strip','office','mainstreet','garage','midrise']);
// Street trees can cover the entire strip sampled for a front yard.
// A multi-storey shop in a continuous row still needs an occupied upper
// wall. Check this after the business lookup, which can choose a pad.
export function keepUpperFloors(r) {
  if (!/^(pad|strip|retail|mainstreet)$/.test(r.kind) || r.parts || r.b.part || r.wharf || r.biz?.fuel ||
      r.f.area<65 || r.f.area>3300 || r.f.levels===1 || r.f.zone.industrial ||
      /^(kiosk|shed|mall|supermarket|warehouse|industrial|garage|roof|canopy)$/.test(r.b.kind)) return;
  const {f,face}=r;
  const mapped=f.levels>=2 && f.levels<=6;
  if (!mapped && (f.levels || !(f.height>=9 && f.height<=25) || face.run<3 ||
      !(f.downtown || face.trade>.4 && f.zone.commercial) || f.seen?.good && !f.seen.flat)) return;
  const i=faceFront(r),side=face.sides[i];
  if (!side || side.width<3.4 || side.street.weight<.5 || side.street.d>32 || side.lot ||
      face.run<2 && (!mapped || f.lot.parking>.1 || !r.zero)) return;
  r.kind='mainstreet';
  r.front=i;
}

/** Settles the kinds (and fronts) of rows after every building was judged alone. */
export function settleFaces(records) {
  const verdict=new Map(),was=new Map(records.map(r=>[r,r.kind]));
  for (const r of records) if (!r.b.part && r.f.area>=40 && r.face.run>0) {
    const q=shopScore(r);
    if (!q.zero && shaded(r,q.v,q.front)) q.zero=true;
    verdict.set(r,q);
  }
  for (const [r,{v,front,zero}] of verdict) {
    const {f,face:F}=r,kind=r.kind;
    r.zero=zero;
    // Rows open on one street, whatever they are.
    if (front>=0 && F.run>2 && zero && ['apartment','townhouse','hotel','office','midrise','civic','retail','strip'].includes(kind)) r.front=front;
  }
  for (const [r,{v,front,zero}] of verdict) {
    const {f,face:F}=r,kind=r.kind,s=F.sides[front],floors=f.levels || (f.height?Math.round(f.height/3.7):0);
    if (kind==='warehouse' && /^(warehouse|industrial|factory|boathouse|hangar)$/.test(f.kind) && F.trade<.5) continue;
    if (front<0 || TAGGED.test(f.kind) && !(F.run>2 && /^(house|detached)$/.test(f.kind))) continue;
    const open=s.width,tight=F.run>1 || zero && F.sides.some((q,i)=>(i+front)%2 && q.party>0);
    if (v>=2.5 && SHOPS.has(kind) && f.area>=48 && open>3.4 && zero && (tight || v>=2.8 && f.lot.parking<.2) && !(kind==='garage' && F.trade<.4)) {
      if (floors<=(f.area>1100?4:5) && f.area<4200 && !(f.parts && f.area>1500)) {r.kind='mainstreet';r.front=front;}
      // A wide low shell is a shopping centre, whatever trades in it; offices stand higher.
      else if (kind!=='midrise' && kind!=='hotel' && !(floors<3 && /^(strip|retail|bigbox|warehouse)$/.test(kind))) {r.kind='office';r.front=front;}
      continue;
    }
    if (kind==='mainstreet' && !zero && s.green>.5) {r.kind=f.area<620?'pad':'retail';continue;}
    // A wide flat block in a row is flats, never a house with a garage.
    if (kind==='house' && F.run>1 && s.width>10.5 && f.area>190 && (!f.seen?.good || f.seen.flat) && (f.dense || zero)) {r.kind='apartment';r.front=front;continue;}
    // Homes wall to wall: one front each, no drive, no yard at the side.
    if (['house','garage','tripledecker','rowhouse','townhouse'].includes(kind) && F.run>1 && homes(r,front)) {
      const stacked=kind==='tripledecker' && F.run<3;
      if (!stacked) {r.kind='rowhouse';r.front=front;}
    }
  }
  fillGaps(verdict);
  leaveRows(records,was);
  // Party-wall neighbours along the same street are much stronger evidence
  // than a neighbourhood median. Never propagate an inferred value.
  for (const r of records) {
    if (!['rowhouse','townhouse','mainstreet'].includes(r.kind) || r.f.height || r.f.levels || r.front==null || r.face.run<3) continue;
    const side=r.face.sides[r.front],levels=[];
    for (const n of r.face.chain) {
      if (n.kind!==r.kind || n.front==null || !(n.f.levels>=1 && n.f.levels<=4) || n.f.area<r.f.area*.55 || n.f.area>r.f.area*1.8) continue;
      const q=n.face.sides[n.front];
      if (q.nx*side.nx+q.nz*side.nz>.9 && q.width>side.width*.6 && q.width<side.width*1.65) levels.push(n.f.levels);
    }
    if (levels.length<2) continue;
    levels.sort((a,b)=>a-b);
    const k=levels[levels.length>>1];
    if (levels.filter(v=>v===k).length>levels.length/2) r.f.adjacentLevels=k;
  }
}
/**
 * A building whose wall stands in the street wall of a shopping street is one of its shops, whatever it was taken for alone; so is a low shop, office or
 * pad with its wall at the walk and shops all about it.
 */
export function joinStreet(records) {
  for (const r of records) reopen(r);
  joinWall(records);
  const shops=records.filter(r=>r.kind==='mainstreet' && !r.b.part && r.front!=null),found=[];
  for (const r of records) {
    const {f,face:F}=r;
    if (!/^(pad|retail|strip|office)$/.test(r.kind) || r.b.part || r.parts || r.wharf || !F || r.biz?.fuel || TAGGED.test(f.kind) || f.area<60 || f.area>2600 ||
        (f.levels || Math.round((f.height || 0)/3.9))>4 || f.lot.parking>.45 || f.year>1975) continue;
    const brand=r.biz?.anchor?.brand?recipeById(r.biz.anchor.brand):null;
    if (brand && (brand.drive || brand.bays || brand.fuel) || ownHouse(r)) continue;
    const i=faceFront(r),s=F.sides[i];
    if (!s?.street || s.street.weight<=.5 || s.lot || s.street.d>19 || s.width<4.5) continue;
    let near=0;
    for (const n of shops) if (Math.hypot(n.f.x-f.x,n.f.z-f.z)<55) near++;
    if (near>=(s.green<.4?4:s.street.d<16 && s.green<.8?7:Infinity)) found.push([r,i]);
  }
  for (const [r,i] of found) {r.kind='mainstreet';r.front=i;r.zero=true;}
}
/** What stands between shops, on their street and against them, is one of them. */
function fillGaps(verdict) {
  for (const [r,{front,zero}] of verdict) {
    if (!['house','rowhouse','townhouse','garage'].includes(r.kind) || TAGGED.test(r.f.kind) || front<0 || !zero || r.f.area<60 || r.face.sides[front].width<3.6) continue;
    const beside=[...r.face.chain].filter(n=>n!==r && n.kind==='mainstreet' && n.front!=null && n.face.sides[n.front].nx*r.face.sides[front].nx+n.face.sides[n.front].nz*r.face.sides[front].nz>.9),
      near=beside.filter(n=>Math.hypot(n.f.x-r.f.x,n.f.z-r.f.z)<22).length,homesBeside=[...r.face.chain].filter(n=>n!==r && n.kind==='rowhouse' && Math.hypot(n.f.x-r.f.x,n.f.z-r.f.z)<22).length;
    if (near>=1 && near>=homesBeside && (near>1 || r.face.trade>.3 || r.kind==='house' && r.face.run>2)) {r.kind='mainstreet';r.front=front;}
  }
}
function homes(r,front) {
  const {f,face:F}=r,s=F.sides[front],side=F.sides.filter((q,i)=>(i+front)%2),shared=side.reduce((t,q)=>t+q.party,0)/Math.max(1,side.reduce((t,q)=>t+q.len,0));
  if (s.width>10.5 || f.area>330 || f.area<26 || shared<.3 || s.street?.weight<.3) return false;
  // One storey behind a house is a garage; two touching sheds are no terrace.
  if (f.area<64 && !(f.height>=5.2)) return false;
  if (f.seen?.good && !f.seen.flat && F.run<3) return false;
  return F.run>=3 || f.dense && f.height>=5;
}

/** Median height of the surveyed or mapped buildings around one nobody measured, or 0. */
export function typicalHeights(records) {
  const near=bins(records),known=r=>r.f.height>2.6 && r.f.height<60 && (r.obs?.good || !r.obs);
  for (const r of records) {
    if (r.f.height>0 || r.f.levels || r.f.area<60) continue;
    const list=[...near(r.b.box,70)].filter(n=>n!==r && !n.b.part && known(n) && n.f.area>r.f.area*.35 && n.f.area<r.f.area*2.8).map(n=>n.f.height).sort((a,b)=>a-b);
    if (list.length>2) r.f.typical=list[list.length>>1];
  }
}
export {segmentDistance};

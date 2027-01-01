// Read: driving ranges and golf entertainment venues. A venue of the Topgolf kind is a place of that brand or category with a
// large building beside an outfield; its building is a stack of open hitting bays, its outfield artificial turf with round targets,
// all inside netting on tall poles. A plain range is the mapped range outline with a tee line at its club end.
// Everything is read from what reaches far past a tile (places, golf outlines, the wide building list), so every tile that sees a
// range decides it alike.
import {areaOf,boundsOf,centroid,cut,insideShape,makeFrame,meet,rectFrame,ringArea,ringDistance} from '../recreation/geometry.js';
import {corridor} from '../ground/clip.js';
import {shapes} from '../recreation/geometry.js';

const VENUE=/top ?golf|drive ?shack|big ?shots/i;
// The same names stand on rooms of golf simulators inside hotels and arenas: no bays, no outfield.
const ROOM=/swing suite|simulator|indoor|lounge/i,HOST=/^(hotel|motel|lodging|resort|casino|stadium|arena|airport|cruise)/,LIVED=/^(hotel|motel|apartments|residential|dormitory|university|college|school|hospital|office|stadium|arena|house)$/;
export const YARD=.9144;
const cache=new WeakMap();

/** -> {venues:[{id,place,building:{id,outer},frame,outfield:{outer},length}], ranges:[{id,outer,frame,tee}]} */
export function readRanges(tile) {
  if (cache.has(tile)) return cache.get(tile);
  const v=tile.vectors,built=v.built ?? v.nearBuildings,golf=(v.golf ?? []).filter(p=>p.kind==='driving_range' && areaOf(p)>1500);
  const places=(v.golfPlaces ?? []).filter(p=>VENUE.test(`${p.name} ${p.brand}`) || /golf_entertainment/.test(p.category) || p.category==='driving_range');
  const venues=[],used=new Set();
  for (const pl of places) {
    if (!VENUE.test(`${pl.name} ${pl.brand}`) && !/golf_entertainment/.test(pl.category) || ROOM.test(pl.name) || HOST.test(pl.category ?? '')) continue;
    // The outfield is decided from what reaches every tile it covers (the place and the mapped range); the building, known only
    // nearer, adds the bays. A tile at the far end of the outfield makes the same turf, targets and nets as one beside the bays.
    const near=golf.filter(g=>ringDistance(pl.x,pl.z,g.outer)<160).sort((a,c)=>areaOf(c)-areaOf(a))[0];
    if (near && used.has(`range ${near.id}`)) continue;
    // The venue's building: the largest roof within a short walk of the place point.
    const b=built.filter(q=>q.outer && Math.hypot((q.box[0]+q.box[2])/2-pl.x,(q.box[1]+q.box[3])/2-pl.z)<140 && !LIVED.test(q.kind ?? '') && areaOf({outer:q.outer,holes:[]})>1800)
      .sort((a,c)=>Math.hypot((a.box[0]+a.box[2])/2-pl.x,(a.box[1]+a.box[3])/2-pl.z)-Math.hypot((c.box[0]+c.box[2])/2-pl.x,(c.box[1]+c.box[3])/2-pl.z))[0];
    if (!near && !b || b && used.has(String(b.id))) continue;
    if (b) used.add(String(b.id));
    let f=null;
    if (b) {
      const f0=rectFrame(b.outer);
      // The bays face the outfield: the mapped range, or else away from the nearest lot.
      let toward=near?centroid(near.outer):null;
      if (!toward) {
        const lot=(v.parkingFar ?? v.parking).filter(q=>Math.hypot((q.box[0]+q.box[2])/2-f0.x,(q.box[1]+q.box[3])/2-f0.z)<200).sort((a,c)=>ringDistance(f0.x,f0.z,a.outer)-ringDistance(f0.x,f0.z,c.outer))[0];
        toward=lot?[2*f0.x-(lot.box[0]+lot.box[2])/2,2*f0.z-(lot.box[1]+lot.box[3])/2]:[f0.x+f0.uz*-100,f0.z+f0.ux*100];
      }
      const s=f0.local(...toward)[1]>=0?1:-1;
      f=makeFrame(f0.x,f0.z,f0.ux*s,f0.uz*s,f0.hu,f0.hv);
    }
    const length=near?Math.min(260,Math.max(150,rectFrame(near.outer).hu*2)):200;
    const outfield=near?{outer:near.outer}:{outer:fan(f,length)};
    // The frame of play: origin on the middle of the range's side nearest the place, v out over the outfield, hu half its width.
    let field;
    if (near) {
      const r=rectFrame(near.outer),sides=[[1,0,r.hv],[-1,0,r.hv],[0,1,r.hu],[0,-1,r.hu]].map(([a,c,half])=>{const [x,z]=r.at(a*r.hu,c*r.hv);return {x,z,a,c,half,d:Math.hypot(x-pl.x,z-pl.z)};}).sort((p,q)=>p.d-q.d);
      const e=sides[0],[ox,oz]=r.at(0,0),l=Math.hypot(ox-e.x,oz-e.z) || 1,dx=(ox-e.x)/l,dz=(oz-e.z)/l;
      field=makeFrame(e.x,e.z,dz,-dx,e.half,0);
    } else {const [x,z]=f.at(0,f.hv);field=makeFrame(x,z,f.ux,f.uz,f.hu,0);}
    const id=String(near?.id ?? b.id);
    const venue={id,place:pl,building:b?{id:String(b.id),outer:b.outer}:null,frame:f,field,outfield,length,range:near?.id ?? null,name:pl.name};
    if (b) venue.layout=layoutOf(venue);
    venues.push(venue);
    if (near) used.add(`range ${near.id}`);
  }
  const ranges=[];
  for (const g of golf) {
    if (used.has(`range ${g.id}`)) continue;
    const f=rectFrame(g.outer);
    if (f.hu<40) continue;
    // Balls are hit away from whichever end has a lot or a building behind it.
    const solid=[...(v.parkingFar ?? v.parking),...built.filter(q=>q.outer && areaOf({outer:q.outer,holes:[]})>60)];
    const nearEnd=u=>{const [x,z]=f.at(u*(f.hu+14),0);return solid.reduce((d,q)=>Math.min(d,ringDistance(x,z,q.outer)),999);};
    ranges.push({id:String(g.id),outer:g.outer,holes:g.holes ?? [],frame:nearEnd(1)<nearEnd(-1)?f.turn(2):f,name:g.name ?? ''});
  }
  const out={venues,ranges};
  cache.set(tile,out);
  return out;
}

/** An outfield of the usual shape where none is mapped: it widens from the bays out to the far net. */
export function fan(f,length) {
  const w0=f.hu,w1=f.hu*1.25+length*.08;
  return [f.at(-w0,f.hv),f.at(w0,f.hv),f.at(w1,f.hv+length*.55),f.at(w1*.92,f.hv+length),f.at(-w1*.92,f.hv+length),f.at(-w1,f.hv+length*.55)];
}

/**
 * Minor ways mapped across a range's turf (a maintenance track, an unclassified line drawn through the outfield) are not
 * pavement: the outfield is one surface. -> the roads to keep.
 */
export function offTurf(tile,roads) {
  const v=tile.vectors,fields=[...(v.golf ?? []).filter(p=>p.kind==='driving_range' && areaOf(p)>1500).map(p=>({outer:p.outer,holes:p.holes ?? []})),...readRanges(tile).venues.map(q=>({outer:q.outfield.outer,holes:[]}))];
  if (!fields.length) return roads;
  const boxes=fields.map(f=>boundsOf(f.outer));
  return roads.filter(r=>{
    if (!/^(unknown|track|path|footway)$/.test(r.cls) || r.bridge || r.tunnel) return true;
    const near=fields.filter((f,k)=>boxes[k][0]<r.box[2] && boxes[k][2]>r.box[0] && boxes[k][1]<r.box[3] && boxes[k][3]>r.box[1]);
    if (!near.length) return true;
    let inside=0,all=0;
    for (let i=1;i<r.points.length;i++) {
      const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/4));
      for (let k=0;k<n;k++) {const x=ax+(bx-ax)*(k+.5)/n,z=az+(bz-az)*(k+.5)/n;all++;if (near.some(f=>insideShape(x,z,f))) inside++;}
    }
    return inside<all*.6;
  });
}

/** Building ids a range kit draws itself; the buildings kit leaves them out. */
export function claimedByRanges(tile,id) {
  return readRanges(tile).venues.some(v=>v.building?.id===String(id));
}


export const BAY=4.6,DEPTH=6.6;
/**
 * How the bays sit in the footprint: the run of its outline that faces the outfield is the open front; a strip DEPTH deep behind it
 * holds the bays on three floors; the rest of the footprint is the closed back.
 * -> {front:[[x,z]...], bays:[{x,z,tx,tz,nx,nz}] (n points into the building), strip:[shapes], back:[shapes], entry:{x,z,nx,nz,l}}
 */
export function layoutOf(v) {
  let ring=v.building.outer.slice();
  if (ringArea(ring)<0) ring.reverse();
  const field={outer:v.outfield.outer,holes:[]},[cx,cz]=centroid(field.outer),n=ring.length,faces=[];
  for (let i=0;i<n;i++) {
    const a=ring[i],b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,ox=(b[1]-a[1])/l,oz=-(b[0]-a[0])/l,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
    // Outward normal of a counter-clockwise ring in x east, z south is (dz,-dx).
    const d=Math.hypot(cx-mx,cz-mz) || 1,toward=(ox*(cx-mx)+oz*(cz-mz))/d,close=ringDistance(mx,mz,field.outer)<14 || insideShape(mx+ox*3,mz+oz*3,field);
    faces.push({i,a,b,l,ox,oz,front:toward>.35 && close});
  }
  // The longest run of edges that face the outfield.
  let best=[],run=[];
  for (let k=0;k<n*2;k++) {const e=faces[k%n];if (e.front && run.length<n) run.push(e);else {if (run.reduce((s,q)=>s+q.l,0)>best.reduce((s,q)=>s+q.l,0)) best=run;run=[];}}
  if (!best.length) best=[faces.reduce((a,b)=>a.l>b.l?a:b)];
  const front=[best[0].a,...best.map(e=>e.b)],bays=[];
  const total=best.reduce((s,e)=>s+e.l,0),count=Math.max(1,Math.floor((total-4)/BAY));
  for (let k=0;k<count;k++) {
    let t=2+(k+.5)*(total-4)/count;
    for (const e of best) {if (t<=e.l) {const x=e.a[0]+(e.b[0]-e.a[0])*t/e.l,z=e.a[1]+(e.b[1]-e.a[1])*t/e.l;bays.push({x,z,tx:(e.b[0]-e.a[0])/e.l,tz:(e.b[1]-e.a[1])/e.l,nx:-e.ox,nz:-e.oz});break;}t-=e.l;}
  }
  const shape={outer:ring,holes:[]},strip=shapes(corridor(front,DEPTH)).flatMap(q=>meet(q,shape)).filter(q=>areaOf(q)>20),back=strip.length?cut(shape,...strip).filter(q=>areaOf(q)>30):[shape];
  // The entry: the long outline edge that faces most nearly away from the front.
  const mean=[best.reduce((s,e)=>s+e.ox*e.l,0),best.reduce((s,e)=>s+e.oz*e.l,0)],ml=Math.hypot(...mean) || 1;
  const away=faces.filter(e=>!best.includes(e)).sort((p,q)=>(p.ox*mean[0]+p.oz*mean[1])/ml*Math.min(1,p.l/20)-(q.ox*mean[0]+q.oz*mean[1])/ml*Math.min(1,q.l/20))[0];
  const entry=away?{x:(away.a[0]+away.b[0])/2,z:(away.a[1]+away.b[1])/2,nx:away.ox,nz:away.oz,l:away.l}:null;
  return {front,bays,strip,back,entry};
}

/** Whether a point stands on the line a venue's tall netting runs: a fence mapped there is that netting, never a second fence. */
export function onNetLine(tile,x,z,reach=4) {
  return readRanges(tile).venues.some(v=>ringDistance(x,z,v.outfield.outer)<reach);
}

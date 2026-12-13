import {sitesOf} from '../../data/sites.js';
import {overlaps} from '../../data/geography.js';
import {project} from '../../core/line.js';
import {areaOf,boundsOf,centroid,depthInside,insideShape,rectFrame,ringArea} from '../recreation/geometry.js';
import {colourClass,lightness} from '../recreation/palette.js';
import {fromRing,polygonRegion,intersect,offset,dropSmall,toPolygons,subtract} from '../ground/clip.js';
import {centreOf} from './roundabouts.js';
import {slipRefuge} from './slip-refuge.js';
import {roadLook} from '../../core/roadlook.js';

function opposed(a,b,x,z) {
  const p=project(a.points,x,z),q=project(b.points,x,z);
  return p.side<0 && q.side<0 && p.dx*q.dx+p.dz*q.dz<-.75;
}

export function readIsland(tile,shape,mapped=false) {
  if (!tile.imagery) return mapped?{fill:'concrete',confidence:1}:null;
  const f=rectFrame(shape.outer),votes={},levels=[],c=[];
  const verge=[];
  for (const u of [-.55,0,.55]) for (const sign of [-1,1]) {
    const v=tile.imagery.ndvi(...f.at(u*f.hu,sign*(f.hv+2.7)));
    if (v!=null) verge.push(v);
  }
  const road=verge.sort((a,b)=>a-b)[verge.length>>1] ?? .08;
  let n=0,veg=0,white=0,dormant=0;
  for (let i=-3;i<=3;i++) for (let j=-2;j<=2;j++) {
    const p=f.at(f.hu*i/3.6,f.hv*j/2.6);
    if (!insideShape(...p,shape) || !tile.imagery.color(...p,c)) continue;
    n++;const v=tile.imagery.ndvi(...p),cls=colourClass(c),l=lightness(c);
    dormant+=v>.08 && c[0]>=c[1]*.92 && c[1]>c[2]*1.12;
    veg+=v>.18 || v>.045 && v>road+.095 && c[1]>=c[0]*.97;white+=l>181 && Math.max(...c)-Math.min(...c)<32;
    votes[cls]=(votes[cls] ?? 0)+1;levels.push(l);
  }
  if (n<6) return mapped?{fill:'concrete',confidence:1}:null;
  const hue=Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0],median=levels.sort((a,b)=>a-b)[n>>1];
  if (veg/n>.48 || dormant/n>.62 && levels.at(-1)-levels[0]>27) return {fill:'semi',planting:veg/n>.72,confidence:veg/n};
  // (roads-y3 islands) A tan street island is weathered concrete, or rock landscaping where the land is arid: never infield clay.
  if (/red|brown|orange|tan/.test(hue) && votes[hue]/n>.55) return {fill:median<110?'mulch':hue==='tan'?roadLook('islands')?tile.region?.arid?'gravel':'concrete':'infield-tan':'pavers',confidence:votes[hue]/n,...(hue==='tan' && roadLook('islands')?{tan:true}:{})};
  if (!mapped && white/n>.16 && white/n<.65 && levels.at(-1)-levels[0]>65) return {fill:'asphalt',paint:true,confidence:.72};
  const pale=median>153 && levels[Math.floor(n*.2)]>125;
  // A pale read is poured concrete as pale as the walks (ground/regions.js finishes it so), not the darker court concrete beside asphalt.
  return mapped || pale?{fill:'concrete',confidence:pale?.73:1,...(pale?{pale:true}:{})}:null;
}

/** Pale concrete is told from pale asphalt only by the pavement right beside it. */
export function standsOut(tile,shape,by=20) {
  if (!tile.imagery) return false;
  const f=rectFrame(shape.outer),inner=[],outer=[];
  for (let i=-4;i<=4;i++) for (let j=-4;j<=4;j++) {
    const p=f.at((f.hu+4)*i/4,(f.hv+4)*j/4),c=tile.imagery.color(...p);
    if (!c) continue;
    if (insideShape(...p,shape)) inner.push(lightness(c));
    else if ((tile.imagery.ndvi(...p) ?? 0)<.1) outer.push(lightness(c));
  }
  const mid=a=>a.sort((x,y)=>x-y)[a.length>>1];
  return inner.length>2 && outer.length>5 && mid(inner)-mid(outer)>by;
}

// A standard radius rolls inside the slip pocket. Only the tight corners
// change, and the wedges outside the kerb belong to the running surface.
// Reject a cut that splits the island, or cannot retain a usable refuge.
export function roundSlip(shape) {
  const area=areaOf(shape);
  if (area<8 || area>520) return shape;
  const r=area>=60?1.2:.6,room=polygonRegion([shape]);
  const body=toPolygons(intersect(room,offset(offset(room,-r),r)));
  if (body.length!==1 || body[0].holes.length) return shape;
  const rounded={outer:fromRing(body[0].outer),holes:[]};
  if (areaOf(rounded)<area*.78) return shape;
  return rounded;
}

// The ground pass asks for the paved tips before it places the bodies.
// Both passes see the same pre-median pavement rings.
const plans=new WeakMap();
const recovered=new WeakMap();
export function recoveredSlips(tile,network) {
  const held=recovered.get(tile);
  return held?.network===network?held.slips:[];
}
export function planIslands(tile,network,pavement) {
  const held=plans.get(pavement);
  if (held?.tile===tile && held.network===network) return held.islands;
  return planPockets(tile,network,pavement,[]);
}
function planPockets(tile,network,pavement,aprons,slips) {
  const mapped=[...sitesOf(tile,'street'),...surveyedIslands(tile)].filter(s=>s.outer && /island|roundabout/.test([s.cls,s.raw?.highway,s.raw?.traffic_calming].join(' ')));
  const out=[];
  for (const path of pavement) {
    const outer=fromRing(path),area=-ringArea(outer),shape={outer,holes:[]};
    if (area<4 || area>3300) continue;
    const box=boundsOf(outer);
    // Small enough that every tile it touches holds the whole of it and its photograph.
    if (!overlaps(box,tile.bounds,4) || box[2]-box[0]>58 || box[3]-box[1]>58) continue;
    const f=rectFrame(outer),[x,z]=centroid(outer),map=mapped.find(p=>insideShape(x,z,p));
    const near=network.edges.filter(e=>!e.bridge && overlaps(e.box,box,e.half+2) && e.oneway && project(e.points,x,z).distance<f.hu+e.half+3);
    if (!near.length || f.hu>90 || [...tile.vectors.nearBuildings,...tile.vectors.parking,...tile.vectors.water].some(p=>overlaps(p.box,box) && (insideShape(x,z,p) || p.outer.some(q=>insideShape(...q,shape))))) continue;
    const round=f.hv>3 && f.hv/f.hu>.66 && area/(4*f.hu*f.hv)>.65 && (near.some(e=>e.streetTags?.junction==='roundabout') || near.length>=3 && near.every(e=>!e.freeway) && near.filter(e=>e.a.edges.length>=3 || e.b.edges.length>=3).length>=3);
    const narrow=f.hv<4 && f.hu>f.hv*2.2,links=f.hu<25 && area<520?near.filter(e=>e.link):[];
    const slip=f.hv>1.2 && links.length>0;
    // A thin fillet remnant can locate a much wider refuge. It cannot
    // itself become a raised slip island if the photograph fails.
    const probe=slips && !map && !round && f.hv>.65 && links.some(e=>!e.freeway && e.lanes);
    const eligible=slip || (narrow?near.some(e=>near.some(o=>o!==e && opposed(e,o,x,z))):map || round);
    if (!probe && !eligible) continue;
    const form=round?'roundabout':slip?'channelising':f.hu>12?'median':'splitter';
    const obs=round?centreOf(readIsland(tile,shape,true)):readIsland(tile,shape,Boolean(map));
    if (!obs) continue;
    let pocket=shape;
    if (probe && obs.pale) {
      const {fit:body,clear}=slipRefuge(tile,network,shape,f.hv<4) ?? {};
      if (body && standsOut(tile,body,areaOf(body)>=50?12:20)) {
        // Fill the old hole. The junction pass cuts the new refuge from
        // the road, including the part previously covered by the fillet.
        aprons.push(shape);
        const [x,z]=centroid(body.outer);
        slips.push({...body,...obs,box:boundsOf(body.outer),x,z,form:'channelising',apron:.16,curb:.15,mound:0,curbForm:'barrier',pitch:2});
        continue;
      }
      if (slip && clear && areaOf(clear)<area-.01) pocket=clear;
    }
    if (!eligible) continue;
    // Open ground between carriageways is turf already; only a different fill is worth laying.
    if (form==='median' && !map && (obs.fill==='semi' || obs.paint)) continue;
    // A warm (tan) read already differs from asphalt: only a grey concrete read must stand out to be kept.
    // On a large pale refuge between arterial arms some comparison points
    // land on the concrete walk and crosswalks. Require a smaller but still
    // distinct contrast there. A uniformly light road remains uncurbed.
    const refuge=obs.pale && area>=50 && near.filter(e=>!e.link && e.rank>=5).length>=2;
    if (form==='channelising' && !map && obs.fill==='concrete' && !obs.tan && !standsOut(tile,shape,refuge?12:20)) continue;
    const body=form==='channelising' && !map && obs.fill==='concrete'?roundSlip(pocket):shape;
    if (body!==shape) {
      const tips=subtract(polygonRegion([shape]),polygonRegion([body]));
      for (const p of toPolygons(tips)) aprons.push({outer:fromRing(p.outer),holes:p.holes.map(fromRing)});
    }
    out.push({...body,...obs,box,x,z,form,apron:round?Math.min(2,f.hv*.18):.16,...(round?{apronFinish:'concrete'}:{}),curb:obs.paint?0:round?.105:.15,
      mound:obs.fill==='semi' && form!=='median'?Math.min(round?.85:.32,f.hv*.065):0,curbForm:round?'mountable':'barrier',pitch:2});
  }
  return out;
}

// (roads-y3 junctions) A channelising island is kerbed only where the photograph shows it poured. A slip road's space often
// tapers back a long way along the through lanes, but only its wide end, at the crossing, is a kerbed island: the taper behind
// stays asphalt with painted edges. Slices across the long axis read concrete (paler than the asphalt beside it, or tan); the
// longest run of them is the island. The cut nose gets the usual 0.6 m radius; a piece under 50 sq ft (AASHTO minimum curbed
// island) is not built. Returns null to keep the island whole, or the kerbed pieces ([] = all flush).
export function raisedPart(tile,island) {
  if (!tile.imagery) return null;
  const f=rectFrame(island.outer),road=[];
  for (let i=-6;i<=6;i++) for (const s of [-1,1]) {
    const p=f.at(f.hu*i/6,s*(f.hv+2.5)),c=tile.imagery.color(...p);
    if (c && !insideShape(...p,island) && (tile.imagery.ndvi(...p) ?? 1)<.1) road.push(lightness(c));
  }
  if (road.length<5) return null;
  const base=road.sort((a,b)=>a-b)[road.length>>1],slices=[],c=[];
  for (let u=-f.hu+.5;u<=f.hu-.5+1e-6;u+=1) {
    let n=0,k=0;
    for (let j=-4;j<=4;j++) {
      const p=f.at(u,f.hv*j/4.5);
      if (!insideShape(...p,island) || !tile.imagery.color(...p,c)) continue;
      n++;k+=lightness(c)>base+16 || colourClass(c)==='tan';
    }
    slices.push(n>0 && k/n>=.5);
  }
  let best=null;
  for (let i=0;i<slices.length;i++) {
    if (!slices[i]) continue;
    let j=i;
    while (j+1<slices.length && (slices[j+1] || slices[j+2])) j++;
    if (!best || j-i>best[1]-best[0]) best=[i,j];
    i=j;
  }
  if (best && best[1]-best[0]+1>=slices.length*.85) return null;
  if (!best) return [];
  const u0=-f.hu+best[0],u1=-f.hu+best[1]+1;
  const cut=intersect(polygonRegion([island]),polygonRegion([{outer:f.rect(u0,-f.hv-3,u1,f.hv+3)}]));
  const kept=dropSmall(offset(offset(cut,-.6),.6),4.6);
  return toPolygons(kept).map(p=>{
    const outer=fromRing(p.outer),[x,z]=centroid(outer);
    return {...island,outer,holes:p.holes.map(fromRing),box:boundsOf(outer),x,z};
  });
}

// Four separately mapped carriageways can leave a small hole in the middle of a junction.
export function junctionPavement(tile,network,pavement) {
  if (!tile.imagery) return [];
  const out=[],slips=[];
  const islands=planPockets(tile,network,pavement,out,slips);
  recovered.set(tile,{network,slips});
  plans.set(pavement,{tile,network,islands});
  for (const path of pavement) {
    const outer=fromRing(path),area=-ringArea(outer);
    if (area<1 || area>80) continue;
    const box=boundsOf(outer);
    if (!overlaps(box,tile.bounds,8)) continue;
    const [x,z]=centroid(outer),f=rectFrame(outer);
    if (f.hu>8 || f.hv/f.hu<.38) continue;
    const arms=network.edges.filter(e=>e.oneway && !e.roundabout && !e.roundApproach && !e.link && e.rank>=5 && !e.bridge && overlaps(e.box,box,e.half+8))
      .map(e=>project(e.points,x,z)).filter(q=>q && q.distance<17);
    if (arms.length<4 || !arms.some(p=>arms.some(q=>Math.abs(p.dx*q.dx+p.dz*q.dz)<.38))) continue;
    const c=tile.imagery.color(x,z),v=tile.imagery.ndvi(x,z);
    if (!c || v==null || v>.15) continue;
    const similar=arms.filter(q=>{
      const other=tile.imagery.color(q.x,q.z);
      return other && Math.abs(lightness(c)-lightness(other))<26 && Math.abs(c[0]-c[2]-other[0]+other[2])<13;
    });
    // A single car can hide the entire road sample in a narrow intersection hole.
    const tiny=area<14 && arms.length>=4 && outer.filter(p=>(tile.imagery.ndvi(...p) ?? 1)<.13).length>=outer.length*.8;
    if (similar.length>=2 || tiny) out.push({outer,holes:[]});
  }
  return out;
}

/** Traffic islands the road survey outlines (road-facts: OSM area:highway=traffic_island and island outlines, closed rings only; a
 *  footway across an island is a line, not an island), as street sites. */
export function surveyedIslands(tile) {
  const out=[];
  for (const i of tile.vectors.surveyed?.islands ?? []) {
    const r=i.outer;
    // Only outlines the survey calls traffic islands (area:highway=traffic_island, traffic_calming=island): the file also holds the
    // outlines of footways and cycleways (area:highway=footway|cycleway), which are no islands.
    const t=i.tags ?? {};
    if (r.length<4 || Math.hypot(r[0][0]-r.at(-1)[0],r[0][1]-r.at(-1)[1])>.5 || t.footway || !(t['area:highway']==='traffic_island' || t.traffic_calming==='island')) continue;
    const outer=r.slice(0,-1),area=Math.abs(ringArea(outer));
    if (area<2 || area>650) continue;
    out.push({kind:'street',cls:'island',outer,holes:[],box:boundsOf(outer),raw:{...i.tags,traffic_calming:i.tags?.traffic_calming ?? 'island'}});
  }
  return out;
}
// Surveyed refuge polygons can occupy a mapped crossing within a wide street.
export function mappedRefuges(tile,network) {
  const out=[],sites=sitesOf(tile,'street'),own=surveyedIslands(tile).filter(i=>{const [x,z]=centroid(i.outer);return !sites.some(s=>s.outer && insideShape(x,z,s));});
  for (const s of [...sites,...own]) {
    if (!s.outer || !/island/.test([s.cls,s.raw?.traffic_calming,s.raw?.highway].join(' ')) || areaOf(s)>650) continue;
    const [x,z]=centroid(s.outer),near=network.edges.filter(e=>!e.bridge && overlaps(e.box,s.box,e.half+2));
    if (!near.length) continue;
    out.push({...s,...readIsland(tile,s,true),x,z,form:'refuge',curb:.15,mound:0,apron:.16,pitch:1.8});
  }
  return out;
}

export function islandHeight(i,x,z) {
  if (i.coreRadius) {
    const inset=i.coreRadius-Math.hypot(x-i.x,z-i.z);
    if (inset>=0) return i.curb+i.mound*Math.min(1,inset/4);
    return Math.min(1,Math.max(0,depthInside(x,z,i))/.65)*i.curb;
  }
  const d=Math.max(0,depthInside(x,z,i));
  return Math.min(1,d/(i.curbForm==='mountable'?.65:.22))*i.curb+i.mound*Math.min(1,Math.max(0,(d-i.apron)/4));
}

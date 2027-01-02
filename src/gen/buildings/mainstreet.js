// Main-street blocks: attached fronts on the sidewalk. Shop window, sign band and cover below; windows, belt courses and a
// cornice or parapet of its region above; blank party walls; a second front round a corner.
import {ringEdges,wallQuad,courtyards,flatRoof,copingEdge,rooftopUnits,facadeQuad} from './flat.js';
import {walkDisplay,shadeDepth} from './promenade-kit.js';
import {pane,casing,OPEN,shopPane} from './openings.js';
import {box,polygon,post} from './mesh.js';
import {gradeAlong,neighbourClearance} from './site.js';
import {ownName} from './signs.js';
import {FADE} from './shell.js';
import {WALL,ROOF,FINISH,rgb,scale,mix,luminance} from './style.js';
import {emitPitch,pitchStyle,raisedDecks,shopPitch,wallTop} from './massroof.js';
import {tenantsOn,dripEdge} from './shopfront.js';
import {fillShops} from './shop-trades.js';
import {recipeById} from '../brands/catalogue.js';
import {drawSign,hex,hangingSign} from '../brands/pieces.js';
import {Face,band as region} from '../brands/fit.js';
import {awning,mainFront,plinth} from './retail.js';
import {nearestDoor,diningBay} from './frontage.js';
import {shopOpening,shopGlass,shopSign,signColours,paintedWall} from './storefront.js';
import {promenadeFront} from './promenade-front.js';
import {coveredAt} from './covers.js';
import {buildGallery} from './gallery.js';
import {wharfWall} from './waterfront.js';
import {touchesWall} from './public-wall.js';
import {hallWall,marquee,bayHall} from './landmark-fronts.js';
import {soleCounter,soleBank} from './street-wall.js';
import {bankFloor} from './bank-front.js';
import {parapet} from './parapet.js';
import {fireEscape,windowUnit} from './upstairs.js';
import {cutFace,cornerPiece,roundCorner,openToCorner,cutTo,drawCorner,returnWall,onWalk,oldLook,shut} from './corner-shop.js';
import {longCover,drawLongCover} from './long-cover.js';
import {innerWalls} from './shop-steps.js';
import {inside} from './poly.js';
import {clearRuns,clearRows,keptClosed} from './lot-line.js';

const PAINT=[FINISH.paint,0],STONE=[FINISH.concrete,0],PARAPET=.95;
/** parts: a roof at two heights or more (shop-steps.js), else the one there is; of: whose part each wall is. rows: the floors its windows show,
 *  at most storeys, by which all the rest is made. pitch: the sloped roof the survey saw (shopPitch); the walls end at its eave. */
export function mainstreetMass(p,tile) {
  const ring=p.reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=sill(tile,edges,g)+.05,pitch=shopPitch(p,floor),top=pitch?floor+pitch.eave:wallTop(p,floor,3.9);
  const upper=p.gallery && !p.b.levels?1+Math.round((top-p.gallery[0].y-1)/3.8):p.massing.storeys;
  const own=(most,y)=>Math.max(1,Math.min(most,Math.round((y-floor-1.2)/2.7))),one={ring,holes:p.b.holes ?? [],top,roofY:pitch?top:top-PARAPET,storeys:own(Math.min(upper,p.massing.storeys),top)};
  one.rows=Math.min(one.storeys,p.massing.floors ?? one.storeys);
  const parts=p.steps?.parts.map(q=>{const y=Math.max(floor+3.9,p.obs.ground+q.h+PARAPET),storeys=own(q.storeys,y);return {...q,top:y,roofY:y-PARAPET,storeys,rows:Math.min(storeys,q.rows ?? storeys)};}) ?? [one];
  return {ring,g,edges,floor,top:Math.min(...parts.map(q=>q.top)),parts,pitch,of:i=>parts[p.steps?.of[i] ?? 0]};
}

// Shops are entered from the walk, however the ground rises behind them.
function sill(tile,edges,g) {
  const f=mainFront(edges);
  if (!f) return g.mean;
  let m=-Infinity;
  for (let i=0;i<7;i++) {const [x,z]=f.at(f.len*(i+.5)/7,.8);m=Math.max(m,tile.height(x,z));}
  return m;
}

/** Floors of the part a wall belongs to, and the front that stands at its i-th place: each part has fronts of its own. */
const floorsOf=(p,e)=>p.steps?.parts[p.steps.of[e.i]].storeys ?? p.massing.storeys,frontAt=(p,e,i)=>{const {fronts}=p.finish.main;return fronts[(i+(p.steps?.of[e.i] ?? 0))%fronts.length];};
/** The return wall of a corner block on a second through street, lined with shops like its front. */
export const busySide=(p,e)=>e.role==='side' && e.len>3.2 && Boolean(p.busy?.includes(e.side)) && !p.auditorium && !shut(p,e);

export function frontCount(p,e,primary) {
  if (busySide(p,e)) return Math.max(1,Math.round(e.len/8.4));
  if (soleCounter(p)) return 1;
  const total=p.reg.box[p.front%2?2:3]-p.reg.box[p.front%2?0:1],count=p.finish.main.fronts.length;
  return primary || e.len>9?Math.max(1,Math.min(count,Math.round(count*e.len/Math.max(1,total)))):1;
}

// Keep the footprint, shop count and projected tenant addresses fixed.
// Give the exposed corner more width, tapering back to ordinary bays.
// Far walls, doors, parapets and shop glazing all use these boundaries.
export function frontCuts(p,e,n) {
  const w=e.len/n,cut=Array.from({length:n+1},(_,i)=>w*i);
  if (n<2 || w<6.8 || p.biz?.tenants?.length) return cut;
  const right=p.corner?.includes((p.front+3)%4),left=p.corner?.includes((p.front+1)%4);
  const order=right!==left?left?1:-1:(p.seed&4?1:-1);
  const shift=Math.min(w-5.9,w*(.13+.02*(p.seed%4)));
  for (let j=1;j<n;j+=2) {
    const i=right && !left?n-j:j;
    cut[i]+=shift*(j===1?order:(p.seed+i)%5<2?1:-1);
  }
  return cut;
}

// Divide the street wall before laying walks. Leave a separate stair to
// the upper flats on some fronts. Its entrance is not a shop destination.
function shopRow(p,e,edges,n) {
  const w=e.len/n,per=Math.max(1,Math.round(w/6.4));
  // Project the address pins onto the wall once, even on a long block.
  // An arcade can bring the public walkway round the corner. Compare
  // all of its exposed faces before assigning any one business pin.
  const walls=edges.map(q=>p.gallery?.some(g=>g.i===q.i) || busySide(p,q)?{...q,role:'front'}:q);
  const tenants=tenantsOn(p,walls[e.i] ?? e,walls,n*per),cuts=frontCuts(p,e,n);
  // A bay round the corner that holds the pin of a shop is that shop's.
  const other=end=>{const q=e.role==='front' && roundCorner(p,e,edges,end);return Boolean(q && busySide(p,q) && shopRow(p,q,edges,frontCount(p,q)).at(end?0:-1).shops.at(end?0:-1).t);};
  const row=Array.from({length:n},(_,i)=>shopsOf(p,e,i,cuts[i],cuts[i+1],per,tenants.filter(q=>Math.floor(q.i/per)===i),soleBank(p)?[]:
    [i===0 && cornerPiece(p,e,edges,0,cuts[1],other(0)),i===n-1 && cornerPiece(p,e,edges,1,cuts[n]-cuts[n-1],other(1))]));
  // Who has the building alone has one door in its front, in the middle where the map does not say, and windows beside it.
  const one=soleCounter(p),bays=one && row.flatMap(q=>q.shops);
  if (one && !busySide(p,e) && !bays.some(q=>q.t)) bays[bays.length>>1].t=one;
  return row;
}
// ends: how the corners of the block at either end of this front are made (corner-shop.js). A cut corner holds the door of its shop.
function shopsOf(p,e,i,start,end,per,mine,ends=[]) {
  const w=end-start,units=w>10 || mine.length>1?per:1;
  const stair=floorsOf(p,e)>1 && w>5.6 && (p.seed+i)%2===0 && !ends[0],a=start+(stair?1.35:0),uw=(end-a)/units;
  const f=frontAt(p,e,i),iw=uw-.84,width=Math.min(1.15,iw*.4);
  const offset=f.door===0 || iw>5.6?uw/2:f.door===1?.47+width/2:uw-.47-width/2;
  const shops=Array.from({length:units},(_,k)=>{
    const s0=a+uw*k,s1=s0+uw;
    const held=mine.filter(q=>q.s>s0+.4 && q.s<s1-.4);
    const pieces=[k===0 && ends[0],k===units-1 && ends[1]].filter(Boolean).map(c=>c.kind==='cut' && uw<4.6?{...c,kind:'pier'}:c),cut=pieces.find(c=>c.kind==='cut');
    return {s0,s1,s:cut?cut.end?s1-.85:s0+.85:s0+offset,width,t:held.length===1?held[0].item:null,...(pieces.length?{pieces}:{})};
  });
  return {start,end,stair,shops};
}

export function mainstreetDoor(p,paths) {
  const edges=ringEdges(p.reg.ring,p),e=mainFront(edges.filter(q=>p.frontUses?.[q.i]!=='closed'));
  if (!e || e.len<=2.6) return null;
  const n=frontCount(p,e,true);
  const one=soleCounter(p),doors=shopRow(p,e,edges,n).flatMap(q=>q.shops).filter(q=>(!one || q.t) && q.s1-q.s0>=2.04 && !touchesWall(p,e,q.s0+.42,q.s1-.42));
  for (const d of doors) diningBay(p,e,d.t,d.s,d.width,d.s0+.45,d.s1-.45);
  return nearestDoor(p,e,paths,doors);
}

export function buildMainstreet(sink,p,tile,ctx) {
  const {random,seed}=p,{ring,g,edges,floor,top,parts,of,pitch}=mainstreetMass(p,tile),{side}=p.finish.main,roof=p.finish.roof,base=g.lo-.6,frame=p.reg.frame,coping=scale(side.colour,.6);
  // Under a sloped roof a front ends in its cornice, with no wall standing up before the roof, and a painted board goes from that to the eaves.
  const drop=pitch?.drop ?? 0,frontOf=(p,e,i)=>{const f=frontAt(p,e,i);return pitch?{...f,rise:0,crest:false,look:/^(front|deco)$/.test(f.look)?'plain':f.look}:f;};
  if (pitch) {
    emitPitch(sink,p,floor,pitch,{style:pitchStyle(p),code:side.code,colour:side.colour,seed});
    for (const e of edges) box(sink.buf('bldgTrim','all',false),e.F,0,e.len,top-drop-.02,top,0,.03,e.role==='front'?frontOf(p,e,0).trim:scale(side.colour,.55),PAINT,'bud');
  } else for (const q of parts) {
    const {ring,holes,roofY}=q;
    flatRoof(sink,{ring,holes,y:roofY,parapet:PARAPET,code:roof.code,colour:roof.colour,coping,seed,frame,inner:scale(side.colour,.8)});
    if (!p.steps) courtyards(sink,holes,{y0:base,top:roofY,code:side.code,colour:side.colour,seed});
    const on=p.steps && (r=>{const at=frame.world(r.u,r.v);return inside(...at,ring) && !holes.some(h=>inside(...at,h));});
    rooftopUnits(sink,p,ring,roofY,random,{per:190,max:8,holes,avoid:raisedDecks(sink,p,{y0:roofY,code:side.code,colour:side.colour,roof,on})});
  }
  // A taller part shows its plain wall over the roof beside it.
  if (p.steps) for (const {e,part,low} of innerWalls(p.steps,ring)) {
    const {top}=parts[part],y0=parts[low].roofY-.05;
    if (top-y0<.2) continue;
    // Rooms look out over a roof a storey down: rows of windows between the parapet beside them and their own.
    const lo=y0+1.1,hi=top-.8,rows=Math.round((hi-lo)/3.2),lit=rows>0 && e.len>4,plain=(a,b)=>wallQuad(sink,e,0,e.len,a,b,side.code,side.colour,seed,{top,floor:y0});
    plain(y0,lit?lo:top);
    if (lit) {facadeQuad(sink,e,0,e.len,lo,hi,{floorH:(hi-lo)/rows,bay:2.6,style:side.code===WALL.brick?16:0,colour:side.colour,seed});plain(hi,top);}
    copingEdge(sink,e,top,coping);
  }
  const main=mainFront(edges),rows=new Map(),cornerShop=new Map(),long=longCover(p,edges,{floor,top:top-drop},tile);
  if (long) drawLongCover(sink,long);
  const sites=edges.map(e=>{
    const open=e.len>1.4?neighbourClearance(ctx,p.id,...e.at(e.len/2),e.nx,e.nz,5):0,slant=cutFace(p,e,edges),gallery=p.gallery?.find(q=>q.i===e.i),walk=open>2.5 && promenadeFront(tile,e);
    const stands=!p.auditorium && p.frontUses?.[e.i]!=='closed' && !(gallery && open>2.5) && !walk && (e.role==='front' || busySide(p,e) && open>2.5 || slant) && e.len>2.6 && (open>1.2 || p.contacts?.[e.i]);
    if (!p.auditorium && (stands || walk || gallery && open>2.5)) rows.set(e.i,shopRow(p,e,edges,frontCount(p,e,e===main)));
    return {open,slant,gallery,walk,stands};
  });
  nameWalls(p,edges.filter(e=>rows.has(e.i)).map(e=>({e,row:rows.get(e.i),fill:sites[e.i].stands && !sites[e.i].gallery,slant:sites[e.i].slant})),cornerShop,edges.length);
  for (const e of edges) {
    const grade=(s,o=.4)=>{const [x,z]=e.at(s,o);return tile.height(x,z);},{open,slant,gallery,walk,stands}=sites[e.i],{top:wall,roofY,storeys,rows:shown}=of(e.i),top=wall-drop;
    const use=p.frontUses?.[e.i],street=e.role==='front' || e.role==='side' && p.corner?.includes(e.side),o={floor,top,roofY,storeys,rows:shown,random,seed,grade,base,tile,open,contacts:p.contacts?.[e.i],long:Boolean(long?.runs.some(q=>q.e.i===e.i))};
    const under=(s0,s1,to)=>plinth(sink,e,tile,base,floor,side.code,side.colour,seed,top,{s0,s1,to});
    o.under=under;
    const second=!stands && !walk && !gallery && !p.auditorium && !shut(p,e) && (street || use==='public' || e.role==='rear' && p.corner?.includes(e.side)) && e.len>3 && open>2.5;
    if (!stands && !second) under(0,e.len,floor);
    if (p.auditorium) {hallWall(sink,p,e,frontOf(p,e,0),o);continue;}
    if (use==='closed') {blank(sink,p,e,side,{...o,open:0,ctx});continue;}
    if (gallery && open>2.5) {
      buildGallery(sink,e,gallery,tile,frontOf(p,e,0));
      o.gallery=gallery;
    }
    if (o.gallery || walk || stands) {
      const n=frontCount(p,e,e===main),row=rows.get(e.i);
      for (let i=0;i<n;i++) facade(sink,p,e,row[i].start,row[i].end,frontOf(p,e,o.gallery || e.role!=='front'?0:i),{...o,n,i,unit:row[i],walk,primary:e===main || walk || busySide(p,e) || slant,edges});
    } else if (second) round(sink,p,e,frontOf(p,e,0),o,cornerShop.get(e.i));
    else if (open>2.5 && wharfWall(sink,p,e,tile,{floor,top,seed,colour:side.colour,code:side.code})) continue;
    else blank(sink,p,e,side,{...o,ctx});
  }
  for (const q of parts) sink.colliders.push({type:'prism',ring:q.ring.map(v=>v.slice()),y0:g.lo-1,y1:q.top,kind:'building'});
}

/**
 * Whose shop stands in which bay of a building's street walls: [{e, row, fill (whether bays may take a business mapped inside), slant}]. A bay with the pin of a
 * mapped shop is that shop's; other mapped shops take the nearest free one, on one wall only. The shop on a corner has the bay round it as well, but
 * never one that a mapped shop has and could not leave for a bay beside it. cornerShop: edge -> that shop, for the walls round corners.
 */
export function nameWalls(p,walls,cornerShop,n) {
  const bays=w=>w.row.flatMap(q=>q.shops),on=new Map(),from=new Map(),main=Math.max(...walls.filter(w=>w.e.role==='front').map(w=>w.e.len));
  for (const w of walls) for (const q of bays(w)) if (q.t && !on.has(q.t.text)) on.set(q.t.text,w.e.i);
  const plain=walls.filter(w=>!w.slant),order=[...plain.filter(w=>w.e.role==='front').sort((a,b)=>(b.e.len===main)-(a.e.len===main) || a.e.i-b.e.i),...plain.filter(w=>w.e.role!=='front')];
  // A mapped shop with its pin at a side street stands there, also where the pin is at the stair or at the line between two bays.
  for (const t of p.biz?.tenants ?? []) if (t.text && !on.has(t.text) && t.place?.confidence>=.65) {
    const at=w=>({w,s:(t.x-w.e.b[0])*w.e.rx+(t.z-w.e.b[1])*w.e.rz,d:Math.abs((t.x-w.e.b[0])*w.e.nx+(t.z-w.e.b[1])*w.e.nz)});
    const near=plain.map(at).filter(q=>q.s>=0 && q.s<=q.w.e.len).sort((a,b)=>a.d-b.d),q=near[0];
    if (!q || q.w.e.role!=='side' || !q.w.fill || q.d>=4 || near[1]?.d-q.d<.75) continue;
    const off=v=>Math.max(0,v.s0-q.s,q.s-v.s1),to=bays(q.w).filter(v=>!v.t && off(v)<7).sort((a,b)=>off(a)-off(b))[0];
    if (to) {to.t=t;on.set(t.text,q.w.e.i);}
  }
  for (const w of order) {
    const {e,row}=w,shops=bays(w);
    if (w.fill && (p.biz?.tenants?.length || !(shops.length===1 && ownName(p) || e.len>=22 && p.b.kind==='commercial'))) {
      const pins=new Set(shops.filter(q=>q.t)),held=fillShops(p,e,shops,new Map(shops.flatMap((q,i)=>q.t?[[i,q.t]]:[])),new Set([...on].filter(([,i])=>i!==e.i).map(([t])=>t)));
      shops.forEach((q,i)=>{q.t=held.get(i) ?? null;q.pin=pins.has(q);});
    }
    // Where no shop is known by name the building's own name stands over the middle of its front.
    if (w.fill && e.role==='front' && e.len===main && shops.length>1 && !shops.some(q=>q.t) && !on.size && ownName(p)) {
      const [x,z]=e.at(e.len/2,0);
      shops[shops.length>>1].t={text:ownName(p),brand:'',x,z,place:{id:`name-${p.id}`,name:ownName(p),category:'',kinds:[],confidence:.9}};
    }
    // A mapped shop right at the corner of the second street has the bay round it here, where nobody mapped stands.
    if (w.fill && e.role==='front') for (const q of shops) for (const piece of q.pieces ?? []) {
      const v=walls.find(o=>o.e.i===piece.edge.i),t=v && bays(v).at(piece.end?0:-1).t;
      if (t && !q.t && !shops.some(o=>o.t?.text===t.text)) q.t=t;
    }
    const c=w.fill && from.get(e.i);
    if (c) {
      const end=c.piece.end?0:1,q=shops.at(-end),mapped=t=>t && t.text!==c.t?.text;
      // Somebody else's: to the nearest bay beside it that nobody mapped has.
      if (mapped(q.t) && !q.pin) {
        const s=(q.t.x-e.b[0])*e.rx+(q.t.z-e.b[1])*e.rz,mid=v=>Math.abs((v.s0+v.s1)/2-s),to=shops.filter(v=>v!==q && !mapped(v.t) && mid(v)<11).sort((a,b)=>mid(a)-mid(b))[0];
        if (to) {const t=to.t;to.t=q.t;q.t=t;}
      }
      const own=mapped(q.t);
      if (!own) {
        // One sign to a business on a side: what it had farther along is the next one's.
        for (const v of shops) if (v!==q && c.t && v.t?.text===c.t.text) v.t=null;
        q.t=c.t;
      } else if (c.piece.kind==='cut') q.s=end?(q.s0+q.s1-1.5)/2:(q.s0+1.5+q.s1)/2;
      q.pieces=[{...c.piece,end,doorless:!own}];
    }
    for (const q of shops) {
      if (q.t && !on.has(q.t.text)) on.set(q.t.text,e.i);
      if (e.role==='front') for (const piece of q.pieces ?? []) {from.set(piece.edge.i,{...q,piece,from:e});cornerShop.set(piece.edge.i,from.get(piece.edge.i));}
    }
  }
  // A corner cut off by the outline is the door of the shop beside it, whose name stands on both sides of it already.
  for (const w of walls) if (w.slant) {
    const q=w.row[0].shops[0],v=walls.find(o=>o.e===w.slant);
    q.t=v?.row.flatMap(r=>r.shops).at(v.e.i===(w.e.i+1)%n?-1:0).t ?? null;
    q.quiet=Boolean(q.t);
  }
  if (soleCounter(p)) for (const w of walls) for (const q of bays(w)) if (!q.t) q.mute=true;
}

/** Back and party walls. */
function blank(sink,p,e,side,{floor,top,storeys,rows=storeys,random,seed,grade,open,ctx,tile}) {
  // Over a lower neighbour a tall wall has its windows (lot-line.js): a band of them in the shader, a plain wall about it.
  const runs=open<2.5 && ctx?clearRuns((x,z)=>ctx.nearBuildings(x,z,1),(x,z)=>tile.height(x,z),p.id,e,{floor,top}).map(q=>({...q,band:clearRows(q.y,{floor,top,storeys,floors:rows})})).filter(q=>q.band):[];
  const plain=(s0,s1,y0,y1)=>wallQuad(sink,e,s0,s1,y0,y1,side.code,side.colour,seed,{top,floor}),shut=runs.length>0 && keptClosed(seed,e.i);
  let done=0;
  if (!shut) for (const {s0,s1,band:{y0,y1,rows}} of runs) {
    plain(done,s0+.5,floor,top);plain(s0+.5,s1-.5,floor,y0);plain(s0+.5,s1-.5,y1,top);done=s1-.5;
    facadeQuad(sink,e,s0+.5,s1-.5,y0,y1,{floorH:(y1-y0)/rows,bay:3.4,style:side.code===WALL.brick?16:0,colour:side.colour,seed});
  }
  plain(done,e.len,floor,top);
  if (shut) {
    const {s0,s1,band:{y0,y1,rows}}=runs.reduce((a,q)=>q.s1-q.s0>a.s1-a.s0?q:a),s=s0+(s1-s0)*(seed&1?.3:.7);
    for (let k=0;k<rows;k++) {const y=y0+(y1-y0)*(k+.5)/rows;pane(sink,e.F,s,y,.9,1.3,OPEN.hung,[.2,.19,.17],(seed+k*31)&255,.12);casing(sink,e.F,s,y,.9,1.3,{kind:'sill',colour:scale(side.colour,1.15)});}
  }
  const exposed=side.code===WALL.brick && storeys>1 && open>2.5 && e.len>3.5;
  copingEdge(sink,e,top,exposed?mix(side.colour,[.46,.42,.36],.6):scale(side.colour,.55),exposed?{h:.17,o:.14}:undefined);
  if (e.len<3.5 || open<2.5) return;
  // Painted near the street end, where it is read from the walk.
  const t=p.biz?.anchor,ends=[e.b,e.a].map(([x,z])=>{const [u,v]=p.reg.frame.local(x,z);return [u,v,-u,-v][p.front];}),art=t && e.role==='side' && side.code===WALL.brick && open>4 && e.len>9 && p.seed%5<2 && !p.contacts?.[e.i]?.length?
    paintedWall(sink,e,t,{y0:floor,top,seed,at:ends[0]>ends[1]?0:e.len}):null;
  // The side of a block that stands free is a wall with rooms behind it: a window to each.
  const rear=e.role==='rear',rooms=p.finish.main.free && open>4,fh=(top-1.2-floor)/storeys,step=(top-1.2-floor)/rows,n=Math.max(1,Math.round(e.len/3.6));
  for (let k=rear?0:1;k<storeys;k++) for (let i=0;i<n;i++) {
    const s=e.len*(i+.5)/n;
    if (touchesWall(p,e,s-.85,s+.85) || art && s>art[0] && s<art[1] && floor+k*fh+2.6>art[2]) continue;
    if (k===0) {
      if (i%3!==1) continue;
      const y=Math.max(floor-2.4,Math.min(floor+.26,grade(s)+.03));
      if (grade(s)>y+.35) continue;
      pane(sink,e.F,s,y,1,2.1,OPEN.service,scale(side.colour,.5),seed,.06);
      const [x,z]=e.at(s,.02);
      sink.instance('bldgWallPack',x,y+2.6,z,Math.atan2(e.nx,e.nz));
      continue;
    }
    // Masonry openings line up over one another. A staggered load-bearing
    // wall reads as scattered holes even if the count is plausible.
    const sample=random();
    if (!rooms && (exposed?((i*3+seed)%7<(rear?2:4)):sample<(rear?.25:.55))) continue;
    const y=floor+k*step+.9;
    if (k>=rows || art && s>art[0] && s<art[1] && y+1.7>art[2]) continue;
    pane(sink,e.F,s,y,.95,1.6,OPEN.hung,[.2,.19,.17],(seed+i*7+k*31)&255,.12);
    casing(sink,e.F,s,y,.95,1.6,{kind:'sill',colour:scale(side.colour,1.15)});
  }
}

/** Tall or very long upper walls carry their windows in the shader: [from, to] of that band, or null. By storeys: the rows seen change the windows in the band, never whether there is one. */
function shaded(f,{top,storeys,contacts},from,w) {
  if (contacts?.length) return null;
  const n=storeys-1,y1=top-(f.look==='bracket'?1.25:1);
  return n>0 && y1-from>1.9 && w>2 && (n>3 || w>26)?[from,y1]:null;
}
// cut: where shop fronts open the wall, up to the head.
function shell(sink,e,s0,s1,f,o,from,cut=null) {
  const {floor,top,seed}=o,q=shaded(f,o,from,s1-s0),wall=(a,b,y0,y1)=>wallQuad(sink,e,a,b,y0,y1,f.code,f.colour,seed,{top,floor});
  let foot=floor;
  if (cut?.open.length) {
    let a=s0;
    for (const [l,r] of [...cut.open,[s1,s1]]) {wall(a,l,cut.low,cut.head);a=r;}
    foot=cut.head;
  }
  if (!q) {wall(s0,s1,foot,top);return;}
  wall(s0,s1,foot,q[0]);wall(s0,s1,q[1],top);wall(s0,s0+.45,q[0],q[1]);wall(s1-.45,s1,q[0],q[1]);
}
/** The street wall round the corner, with the windows upstairs in line with those of the shop floor. */
function round(sink,p,e,f,o,shop) {
  const {floor,top,seed}=o;
  let from=0;
  copingEdge(sink,e,top,f.trim,{h:f.look==='bracket'?.4:.2,o:f.look==='bracket'?.29:.11});
  returnWall(sink,p,e,f,o,{shop:shop && {...shop,k:shopOpening(shop,{seed,old:oldLook(f)})?.k},walk:onWalk(p,e,o.tile),level:(a,b)=>shopLevel(e,a,b,o),shell(cut,low) {
    from=(cut?.head ?? floor+Math.min(3.3,top-floor-1.1))+(cut?.95:.5);
    o.under(0,e.len,low);
    shell(sink,e,0,e.len,f,o,from,cut);
  }});
  upper(sink,e,0,e.len,f,{...o,from,side:true});
}
/** The floor and the head of the shops on a stretch of wall. On a hillside the return frontage can be uphill from the main address: the whole
 *  shop steps with it, including the transom. */
function shopLevel(e,s0,s1,{floor,top,grade}) {
  const H=top-floor;
  let own=-Infinity;
  for (const t of [.1,.5,.9]) own=Math.max(own,grade(s0+(s1-s0)*t,.7));
  const y0=Math.max(floor-2.4,Math.min(floor+Math.max(0,Math.min(1.15,H-4.1)),own+.04));
  return {y0,head:Math.min(top-1.35,(H>7?y0:Math.max(floor,y0))+3.35)};
}

/** One front of the street wall. */
function facade(sink,p,e,s0,s1,f,o) {
  const {floor,top,seed,random,grade,tile,i,n,storeys}=o,w=s1-s0,adobe=f.look==='adobe',H=top-floor;
  const level=shopLevel(e,s0,s1,o),{y0}=level;
  // Under the deep cornice of a low front the shop stands lower: there is a hand's height of wall for its name.
  const head=storeys<2 && f.look==='bracket'?Math.min(level.head,Math.max(y0+2.45,top-1.67)):level.head;
  // Modillions hang down 90 cm. Leave a margin over the band even
  // when a low single-storey shop has very little parapet to spare.
  const band=Math.min(.72,(top-head)*.42,f.look==='bracket'?top-head-1:Infinity),up=f.rise+(f.crest?.5+.06*w:0);
  // Shops: one or two to a front, each with its own door.
  const {stair,shops}=o.unit,low=Math.min(y0,floor),old=oldLook(f),open=[],bank=!adobe && !o.gallery && !o.walk && soleBank(p);
  if (!adobe && !bank && !o.gallery && !o.walk) for (const q of shops) if (!hall(p,e,q,o) && !touchesWall(p,e,q.s0+.42,q.s1-.42)) q.opening=(q.pieces ?? []).reduce((v,c)=>openToCorner(v,q.s0,q.s1,c),shopOpening(q,{seed,old}));
  // Who has the building alone has one shopfront in it, of one make and colour.
  if (soleCounter(p)) for (const q of shops) if (q.opening) q.opening.k=p.seed>>>0;
  // A bay beside the one door of a bank is a window.
  for (const q of shops) if (q.mute && q.opening) Object.assign(q.opening,{d:q.opening.in1,m0:0,m1:0,depth:0,plain:true});
  for (const q of shops) if (q.opening) open.push((q.pieces ?? []).reduce(([a,b],c)=>{const [l,r]=cutTo(q.opening,q.s0,q.s1,c);return [Math.min(a,l),Math.max(b,r)];},[q.opening.in0,q.opening.in1]));
  if (!o.gallery && !o.walk) o.under(s0,s1,open.length?low:floor);
  if (y0<floor && !open.length) wallQuad(sink,e,s0,s1,y0,floor,f.code,f.colour,seed,{top,floor});
  const from=Math.max(head+band+.25,o.gallery?.y ?? -Infinity);
  shell(sink,e,s0,s1,f,o,from,open.length?{open,low,head}:null);
  if (stair && !touchesWall(p,e,s0+.26,s0+1.34)) {
    pane(sink,e.F,s0+.82,y0+.03,.95,2.15,OPEN.doorLite,scale(f.shop,.85),seed+i&255,.2);
    if (head-y0>2.9) pane(sink,e.F,s0+.82,y0+2.28,.95,.45,OPEN.small,f.shop,seed,.12);
  }
  // The sign field ends under the first upstairs windows, or below the cornice of a one-storey front.
  const inset=/pier|stonefront|deco|bracket/.test(f.look)?.42:.08,signTop=Math.min(from-.12+(storeys<2?9:0),top-(f.look==='bracket'?1.05:.5));
  let named=head;
  if (bank) bankFloor(sink,p,e,shops,{y0,head,signTop,seed,old,trim:f.trim,wall:f.colour,sash:f.shop,inset,tenant:soleCounter(p)});
  else for (const q of shops) {
    if (touchesWall(p,e,q.s0+.42,q.s1-.42)) continue;
    if (o.gallery && !q.t && !p.biz?.tenants?.some(t=>t.food || /store|shop|boutique|market/.test(t.place?.category))) {
      const h=Math.min(3.4,o.gallery.y-y0-.65);
      pane(sink,e.F,q.s,y0+.02,q.width,h,OPEN.doorLite,f.shop,seed,.26);
      for (const [a,b] of [[q.s0+.4,q.s-q.width/2-.4],[q.s+q.width/2+.4,q.s1-.4]]) {
        const count=Math.floor((b-a)/1.9);
        for (let j=0;j<count;j++) pane(sink,e.F,a+(b-a)*(j+.5)/count,y0+.55,1.32,h-.55,OPEN.pair,f.shop,seed+j&255,.25);
      }
    } else if (o.gallery) {
      // Keep lights above the display under the measured soffit. A
      // missing shop name is no reason to substitute a residential door.
      const high=Math.min(y0+3.8,o.gallery.y-.38-band-.16);
      shop(sink,p,e,q.s0,q.s1,f,{...o,y0,head:Math.max(y0+2.35,high),band,
        t:q.t,d:q.s,dw:q.width,walk:true,name:''});
    } else if (hall(p,e,q,o)) {
      // A single commercial record can be a hall or showroom. Preserve
      // its actual approach and use larger glazed bays between piers.
      const entry=p.door && Math.abs(q.s-p.door.s)<.01 && e.nx*p.door.dirX+e.nz*p.door.dirZ>.99;
      if (entry) pane(sink,e.F,q.s,y0+.02,q.width,2.65,OPEN.entrance,f.shop,seed,.2);
      const spans=entry?[[q.s0+.48,q.s-q.width/2-.18],[q.s+q.width/2+.18,q.s1-.48]]:[[q.s0+.55,q.s1-.55]];
      for (const [a,b] of spans) if (b-a>.68)
        pane(sink,e.F,(a+b)/2,y0+.77,b-a,head-y0-.98,OPEN.lobby,f.shop,seed,.23);
    } else if (q.opening) {
      const t=q.t ?? (e.role==='front' && o.primary && shops.length*n===1 && !p.biz?.tenants?.length && ownName(p)?{text:ownName(p)}:null),covered=coveredAt(p,e,(q.s0+q.s1)/2);
      const glass=shopGlass(sink,e.F,q.opening,{y0,low,head,old,seed,tenant:q.mute?soleCounter(p):q.t,colour:shops.length>1?null:f.shop,wall:f.code===WALL.brick?scale(f.colour,.8):null});
      for (const c of e.role==='front'?q.pieces ?? []:[]) drawCorner(sink,e,c,{y0,low,head,wood:f.shop,frame:glass.frame,k:q.opening.k,tenant:q.t});
      const canopy=o.long || !covered && f.cover==='canopy' && !recipeById(q.t?.brand)?.awning;
      const reach=covered || o.primary===false || tile.surfaceAt?.(...e.at((q.s0+q.s1)/2,1.3))==='building'?0:o.open?Math.min(1.25,o.open-.4):1.25;
      if (q.mute) continue;
      const hallName=bayHall(p,q.t);
      if (hallName && e.role==='front' && !covered && !o.long && reach>.8 && q.s1-q.s0>4) {
        marquee(sink,p,e,{s:(q.s0+q.s1)/2,w:Math.min((q.s1-q.s0)/2-.12,4.6),y:y0+3.02,depth:Math.min(o.open-.3,2.6),top,name:hallName,seed});
        continue;
      }
      // The name of a business that has the whole front stands over the middle of it.
      const all=shops.length>1 && soleCounter(p),c=(s0+s1)/2;
      const s=shopSign(sink,e.F,{s0:all?c-3.4:q.s0+inset,s1:all?c+3.4:q.s1-inset,...all && {mix:[40,40,75]},head,y1:signTop,y0,t:q.quiet?null:t,seed,k:q.opening.k,old,trim:f.trim,wall:f.colour,reach,canopy});
      named=Math.max(named,s.y+(s.cover==='awning'?.25:0));
      if (canopy && !o.long) canopyOver(sink,e,q.s0,q.s1,glass.bar!=null && glass.bar>y0+2.65?glass.bar+.04:Math.min(head-.02,y0+3.15),f,tile);
      if (q.t && !q.quiet && !recipeById(q.t.brand) && !canopy && (seed+Math.round(q.s0))%3===0) {
        const {field,ink}=signColours(q.t,q.opening.k),as=c=>'#'+c.map(v=>Math.round(255*Math.min(1,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('');
        hangingSign(sink,new Face(e),{s:q.s1-.3,y:Math.max(y0+2.75,s.y+.12),top:top-.6},{ink:as(ink),panel:as(field)},q.t.text);
      }
    } else shop(sink,p,e,q.s0,q.s1,f,{...o,y0,head,band,t:q.t,d:q.s,dw:q.width,name:e.role==='front' && o.primary && shops.length*n===1 && !q.t && !p.biz?.tenants?.length?ownName(p):''});
  }
  // Piers at the party lines.
  const T=sink.buf('bldgTrim','all',false);
  if (/pier|stonefront|deco|bracket/.test(f.look)) for (const [s,cut] of [[s0+.2,0],[s1-.2,1]]) box(T,e.F,s-.22,s+.22,shops.some(q=>q.opening && q.pieces?.some(c=>c.end===cut && c.kind!=='pier'))?head+.05:y0,top-.75,0,f.look==='pier'?.14:.09,f.look==='deco'?mix(f.colour,f.trim,.6):scale(f.colour,f.code===WALL.brick?.93:1.04),STONE,'bd');
  upper(sink,e,s0,s1,f,{...o,from,contacts:p.contacts?.[e.i],lived:livedIn(p,f,o)});
  // A wall with no windows in it over the shop carries something else.
  const over=p.contacts?.[e.i];
  if (o.rows<2 && !bank && !o.gallery && !o.walk && e.role!=='back' && !over?.length && !shaded(f,o,from,w)) parapet(sink,e,s0,s1,f,{y0:Math.max(from,named+.12),top,seed:(p.seed+Math.round(s0*16))>>>0,bays:shops.map(q=>[q.s0,q.s1])});
  crown(sink,e,s0,s1,f,{...o,up});
  if (adobe) vigas(sink,e,s0,s1,top-.9,f);
  if (adobe && storeys<3 && (p.f.seed>>3)%9<5 && !coveredAt(p,e,(s0+s1)/2)) portal(sink,e,s0,s1,y0,f,o);
  void tile;
}

// A single commercial record can be a hall or showroom, not a row of shops.
const hall=(p,e,q,o)=>!o.gallery && !q.t && !p.biz?.tenants?.length && e.len>=22 && e.role==='front' && p.b.kind==='commercial' && !o.walk && q.s1-q.s0>3.6;
/** A flat metal canopy on tie rods. */
function canopyOver(sink,e,s0,s1,cy,f,tile) {
  const d=1.9,T=sink.buf('bldgTrim');
  if (tile.surfaceAt?.(...e.at((s0+s1)/2,d))==='building') return;
  box(T,e.F,s0-.02,s1+.02,cy-.2,cy,0,d,scale(f.trim,.85),[FINISH.metal,0],'b');
  const N=sink.near('bldgTrim',FADE.trim);
  for (const s of [s0+.5,s1-.5]) polygon(N,[e.F(s,cy,d-.1),e.F(s+.04,cy,d-.1),e.F(s+.04,cy+1.1,.03),e.F(s,cy+1.1,.03)],[.08,.08,.08],null,[FINISH.metal,FADE.trim]);
}

function shop(sink,p,e,s0,s1,f,{y0,floor,head,band,top,random,seed,t,name,tile,primary,d,dw,walk}) {
  const w=s1-s0,adobe=f.look==='adobe',br=t?.brand?recipeById(t.brand):null,T=sink.buf('bldgTrim'),frame=adobe?f.trim:scale(f.shop,luminance(f.shop)>.4?.75:.9),pier=.42,in0=s0+pier,in1=s1-pier,iw=in1-in0;
  if (iw<1.2) return;
  const trans=head-y0>3.15 && !adobe?.62:0,gh=head-trans-.06,bulk=adobe?.75:.52,vary=seed+Math.round(s0*7)&255;
  const display=shopPane(sink,e.F,y0,vary,t?.food,t),door=adobe?(...args)=>pane(sink,e.F,...args):display;
  // The entrance shader already inserts its transom at 2.25 m. Keep
  // the light above the door in the shop instead of a separate room.
  door(d,y0+.02,dw,Math.min(adobe?2.4:3.1,gh-y0-.02),adobe?OPEN.doorLite:OPEN.entrance,br?.panel?hex(br.panel):scale(f.shop,.9),vary,.28);
  if (adobe && gh-y0>2.75) pane(sink,e.F,d,y0+2.46,dw,gh-y0-2.5,OPEN.small,frame,vary,.42);
  for (const [a,b] of [[in0,d-dw/2-.08],[d+dw/2+.08,in1]]) {
    if (b-a<.45) continue;
    if (adobe) {const ww=Math.min(1.7,(b-a)*.8);pane(sink,e.F,(a+b)/2,y0+bulk,ww,1.55,OPEN.punched,f.trim,vary,.3);box(sink.near('bldgTrim',FADE.trim),e.F,(a+b)/2-ww/2-.2,(a+b)/2+ww/2+.2,y0+bulk+1.56,y0+bulk+1.78,0,.05,f.trim,[FINISH.wood,FADE.trim],'b');continue;}
    // A recessed kick panel and projecting sill directly below the glass.
    const F=e.F,y=y0+bulk,h=y-.062;
    polygon(T,[F(a,y0,.01),F(b,y0,.01),F(b,h,.01),F(a,h,.01)],scale(f.shop,.74),null,PAINT);
    dripEdge(T,F,a,b,y,.11,.073,.015,frame,PAINT);
    display((a+b)/2,y0+bulk+.02,b-a-.06,gh-y0-bulk-.04,OPEN.store,frame,vary+Math.round(a)&255,.2);
  }
  if (trans) display((in0+in1)/2,gh+.04,iw,trans-.06,OPEN.store,frame,vary+9&255,.12);
  // Sign band: a name where a record gives one.
  const text=t?br?.text || t.text:name,panel=br?.panel?hex(br.panel):f.shop,b0=head+.04,mid=(s0+s1)/2;
  if (!adobe && (!walk || text)) {
    box(sink.buf('bldgTrim','all',false),e.F,s0+.16,s1-.16,b0,b0+band,0,.1,text?panel:mix(f.shop,f.colour,.35),PAINT,'bu');
    box(T,e.F,s0+.1,s1-.1,b0+band,b0+band+.14,0,.24,f.trim,PAINT,'b');
  }
  // Clear of the piers at the party lines (they stand proud of the band).
  const face=new Face(e),inset=/pier|stonefront|deco|bracket/.test(f.look)?.5:.2;
  if (text) {
    const wall=adobe?f.colour:panel,ink=br?br.ink:adobe?[.12,.08,.05]:luminance(wall)>.25?[.07,.065,.06]:[.78,.74,.64],o=adobe?.04:.125,q=face.place(text,[region(s0+inset,s1-inset,b0,adobe?Math.min(top-1.04,b0+.75):b0+band,{o,margin:.05,maxW:w*.8})],{h:adobe?.34:Math.min(.52,band*.6),min:.14});
    if (q) drawSign(sink,e.F,q,{ink});
  }
  if (coveredAt(p,e,mid)) return;
  const cover=br?.awning?'awning':f.cover,low=y0+2.55;
  if (walk && !adobe && !br?.awning) {
    const [a,b]=d<mid?[d+dw/2+.08,in1]:[in0,d-dw/2-.08];
    if (walkDisplay(sink,e,a,b,y0,gh,vary,t?.food,awning)) return;
  }
  if (cover==='awning' && primary!==false) {const ay=Math.min(head-.55,low+.35);awning(sink,e,s0+.25,s1-.25,ay,br?.awning?hex(br.awning):f.awning,Math.min(.75,head-ay),shadeDepth(sink,p,e,in0,in1,1.05));}
  else if (cover==='canopy') {
    const cy=Math.min(head-.02,low+.6),d2=1.9,[x,z]=e.at(mid,d2);
    if (tile.surfaceAt?.(x,z)!=='building') {
      box(T,e.F,s0-.02,s1+.02,cy-.2,cy,0,d2,scale(f.trim,.85),[FINISH.metal,0],'b');
      const N=sink.near('bldgTrim',FADE.trim);
      for (const s of [s0+.5,s1-.5]) polygon(N,[e.F(s,cy,d2-.1),e.F(s+.04,cy,d2-.1),e.F(s+.04,cy+1.1,.03),e.F(s,cy+1.1,.03)],[.08,.08,.08],null,[FINISH.metal,FADE.trim]);
    }
  }
  // A sign that hangs out over the walk.
  if (text && !br && cover!=='canopy' && (seed+Math.round(s0))%3===0) {
    const by=y0+2.75+(cover==='awning'?1.15:0);
    // Clear of the sign band, of awnings, and of the windows above.
    hangingSign(sink,face,{s:s1-.35,y:Math.max(by,adobe?by:b0+band+.2),top:top-.6},{ink:br?.ink ?? (luminance(panel)>.25?'#121211':'#c9c5ba'),panel},text);
  }
}

/** Flats over the shops: air conditioners in the sashes of old fronts, and in the old cities of the northeast an iron fire escape. */
function livedIn(p,f,{i,open,gallery,primary}) {
  if (gallery || !/bracket|pier|plain/.test(f.look) || p.f.year>1960) return null;
  const biome=p.f.region?.biome,u=(p.seed*31+i*47)%100;
  return {units:u%10<5 && !/^(california|northwest|hawaii|mountain)$/.test(biome),escape:primary!==false && open>2.5 && u<({northeast:45,midwest:9}[biome] ?? 0)};
}
// A storey from which on the upper wall is laid out as a high one, read off photographs (36 fronts of known height set it, 54 of other towns tested it), m.
const TALL=3.9;
/** What a storey fh high asks of its windows: a high one under arched or hooded heads has high windows, a plain one has a plain
 * window and more wall. -> {h, head}: the height of the glass, and the head over it (a high old front has one, never a bare hole). */
export function upperWindow(f,fh,{broad=false,gallery=false}={}) {
  const adobe=f.look==='adobe',tall=fh>TALL,head=f.look==='bracket' && (f.lintel==='arch' || tall && f.lintel==='flat')?'arch':f.lintel==='stone'?'stone':null;
  const old=adobe?1.2:broad?1.65:gallery?2.48:1.95;
  return {h:Math.min(tall && head==='arch' && !broad?Math.max(old,Math.min(2.6,fh*.62)):old,fh-.75),head};
}
/** Windows above the shops. */
function upper(sink,e,s0,s1,f,{floor,top,storeys,rows=storeys,seed,from,grade,side=false,contacts,gallery,lived=null}) {
  const n=rows-1,y1=top-(f.look==='bracket'?1.25:1),H=y1-from,w=s1-s0,adobe=f.look==='adobe';
  if (storeys<2 || H<1.9 || w<2) return;
  const belt=()=>{if (!side && !adobe) box(sink.buf('bldgTrim','all',false),e.F,s0+.05,s1-.05,from-.16,from-.02,0,.07,f.trim,STONE,'bd');};
  const band=shaded(f,{top,storeys,contacts},from,w);
  if (n<1 && !band) {belt();return;}
  const fh=H/Math.max(1,n);
  // Long or tall walls carry theirs in the shader.
  if (band) {facadeQuad(sink,e,s0+.45,s1-.45,from,y1,{floorH:fh,bay:2.3,style:(f.code===WALL.brick?16:0),colour:f.colour,seed});return;}
  const broad=/pier|modern|plain|deco/.test(f.look) && f.wide && !side,pitch=side?3.1:broad?3.3:gallery?2.65:1.95,k=Math.max(1,Math.round((w-.9)/pitch)),step=(w-.9)/k,ww=broad?Math.min(2.5,step-.6):Math.min(gallery?1.27:1.05,step-.5);
  if (ww<.5) return;
  const N=sink.near('bldgTrim',FADE.trim);
  const {h,head}=upperWindow(f,fh,{broad,gallery});
  // On old fronts the first sill is at most 1.7 m over the shop (19 of 20 of 87).
  const lift=Math.min(1.7,(fh-h)*.45);
  const frame=adobe?f.trim:mix(f.trim,[.3,.28,.25],luminance(f.trim)<.2?0:.15),sill={kind:'sill',colour:adobe?scale(f.colour,1.05):f.trim};
  for (let j=0;j<n;j++) for (let i=0;i<k;i++) {
    const s=s0+.45+step*(i+.5),y=from+j*fh+lift;
    if (h<.7) continue;
    if (contacts?.some(([a,b])=>s+ww/2>a && s-ww/2<b)) continue;
    if (grade && grade(s)>y-.3) continue;
    pane(sink,e.F,s,y,ww,h,broad?OPEN.triple:adobe?OPEN.casement:OPEN.hung,frame,(seed+i*11+j*37)&255,.16);
    casing(sink,e.F,s,y,ww,h,sill);
    if (lived?.units && !broad && (seed+i*13+j*29)%11<2) windowUnit(sink,e.F,{s,y,seed:seed+i+j});
    if (adobe) box(N,e.F,s-ww/2-.18,s+ww/2+.18,y+h+.02,y+h+.22,0,.04,f.trim,[FINISH.wood,FADE.trim],'b');
    else if (head==='stone') box(N,e.F,s-ww/2-.14,s+ww/2+.14,y+h+.02,y+h+.26,0,.06,f.trim,[FINISH.concrete,FADE.trim],'b');
    else if (head==='arch') {
      // A segmental lintel with a projecting keystone. Fewer faces
      // than the two solid rectangular courses it replaces.
      // Of the colour of the wall it would be seen only by the shadow of its keystone.
      const hood=Math.abs(luminance(f.trim)-luminance(f.colour))<.12?scale(f.trim,.7):f.trim;
      const half=ww/2+.12,at=(t,dy)=>e.F(s+t*half,y+h+.02+dy+.17*(1-t*t),.085);
      for (let k=-2;k<2;k++) {
        const a=k/2,b=a+.5;
        polygon(N,[at(a,0),at(b,0),at(b,.15),at(a,.15)],hood,null,[FINISH.paint,FADE.trim]);
      }
      box(N,e.F,s-.105,s+.105,y+h+.17,y+h+.39,0,.1,hood,[FINISH.paint,FADE.trim],'bd');
    }
  }
  if (lived?.escape && n>1 && k>2 && !broad && !contacts?.length) {
    const at=Math.min(k-2,seed%(k-1)),s=s0+.45+step*(at+1);
    fireEscape(sink,e.F,{s,width:Math.min(3.6,step*2-.1),floors:n,sill:j=>from+j*fh+lift,foot:from-1.4,seed});
  }
  belt();
  // High storeys leave much wall, and old masons laid a course in it: between two rows of windows, and over the highest one under the cornice.
  if (side || adobe || fh<=TALL) return;
  const course=(y,d)=>box(sink.buf('bldgTrim','all',false),e.F,s0+.05,s1-.05,y,y+.14,0,d,f.trim,STONE,'bd');
  for (let j=1;j<n;j++) course(from+j*fh-.07,.06);
  // One old wall in twenty has more than 3.5 m from its top windows to its edge: such a wall gets a course whatever its look.
  const over=top-y1+fh-h-lift;
  if (/bracket|pier|stonefront/.test(f.look) && over>2 || over>3.5) course(top-1.62,.07);
}

/** What ends the wall against the sky. */
function crown(sink,e,s0,s1,f,{top,up,seed}) {
  const T=sink.buf('bldgTrim','all',false),w=s1-s0,fine=sink.near('bldgTrim',FADE.fine),mid=(s0+s1)/2;
  const rise=(a,b,h)=>{
    if (h<.06) return;
    const B=sink.buf('bldgWall'),x=[.4,f.code*256+seed],uv=(_,k)=>[k%3?b-a:0,k<2?0:h],q=-.3;
    polygon(B,[e.F(a,top,0),e.F(b,top,0),e.F(b,top+h,0),e.F(a,top+h,0)],f.colour,uv,x);
    polygon(B,[e.F(b,top,q),e.F(a,top,q),e.F(a,top+h,q),e.F(b,top+h,q)],scale(f.colour,.85),uv,x);
    polygon(B,[e.F(a,top,q),e.F(a,top,0),e.F(a,top+h,0),e.F(a,top+h,q)],f.colour,uv,x);
    polygon(B,[e.F(b,top,0),e.F(b,top,q),e.F(b,top+h,q),e.F(b,top+h,0)],f.colour,uv,x);
    box(T,e.F,a-.04,b+.04,top+h-.02,top+h+.1,q-.04,.06,f.look==='adobe'?f.colour:f.trim,STONE,'');
  };
  switch (f.look) {
    case 'bracket': {
      box(T,e.F,s0-.02,s1+.02,top-.42,top+.06,0,.36,f.trim,PAINT,'b');
      box(T,e.F,s0,s1,top-.95,top-.42,0,.1,mix(f.trim,f.colour,.42),PAINT,'bu');
      // Raking brackets flare to the cornice. The end blocks already
      // occupy the first and last positions.
      // On older fronts the deep corbels follow the upper window bays.
      const m=Math.max(2,Math.round(w/(f.corbelled?2.7:.7))),tone=scale(f.trim,.94),finish=[FINISH.paint,FADE.fine];
      const rake=(s,y,o)=>e.F(s,y,.1+o*(.065+.34*(y-top+.9)));
      for (let i=1;i<m;i++) {const s=s0+.12+(w-.24)*i/m;box(fine,rake,s-.07,s+.07,top-.9,top-.42,0,1,tone,finish,'bu');}
      for (const s of [s0+.14,s1-.14]) box(T,e.F,s-.14,s+.14,top-1.05,top+.1,0,.42,f.trim,PAINT,'b');
      if (f.crest && w>5) {rise(mid-w*.18,mid+w*.18,.8);box(T,e.F,mid-w*.18,mid+w*.18,top+.1,top+.2,0,.1,f.trim,PAINT,'b');}
      break;
    }
    case 'pier': case 'plain': case 'stonefront':
      box(T,e.F,s0,s1,top-.1,top+.04,-.02,.09,f.trim,STONE,'b');
      if (f.look!=='plain') for (const y of [top-.55,top-.72]) box(T,e.F,s0+.4,s1-.4,y,y+.09,0,.05,f.look==='pier'?scale(f.colour,.82):f.trim,STONE,'b');
      if (f.paneled && w>4.5) box(T,e.F,mid-w*.22,mid+w*.22,top-1.15,top-.8,0,.04,f.trim,STONE,'b');
      rise(s0,s1,f.rise);
      if (f.crest && w>4.5) rise(mid-w*.24,mid+w*.24,Math.max(up,f.rise+.4));
      break;
    case 'deco':
      box(T,e.F,s0,s1,top-.14,top+.04,-.02,.07,f.trim,STONE,'b');
      for (const t of [-.12,0,.12]) box(T,e.F,mid+w*t-.14,mid+w*t+.14,top-2,top+(t?.4:.75),-.02,.16,f.trim,STONE,'b');
      if (f.crest) rise(mid-w*.25,mid+w*.25,.35);
      break;
    case 'front':
      rise(s0,s1,Math.max(.5,up));
      box(T,e.F,s0-.06,s1+.06,top+Math.max(.5,up)-.16,top+Math.max(.5,up)+.05,0,.24,f.trim,PAINT,'b');
      for (const s of [s0+.06,s1-.06]) box(T,e.F,s-.07,s+.07,top-3,top+Math.max(.5,up)-.16,0,.05,f.trim,PAINT,'b');
      break;
    case 'mission': {
      if (f.crest) rise(mid-w*.3,mid+w*.3,.55);
      if (f.crest) rise(mid-w*.14,mid+w*.14,.95);
      const R=sink.buf('bldgRoof'),x=[ROOF.tile*256+seed],tile=rgb('#a3674a');
      if (!f.crest) polygon(R,[e.F(s0,top-.5,.75),e.F(s1,top-.5,.75),e.F(s1,top,0),e.F(s0,top,0)],tile,(_,k)=>[k%3?w:0,k<2?0:.9],x);
      else box(T,e.F,s0,s1,top-.06,top+.08,-.05,.08,tile,PAINT,'b');
      break;
    }
    case 'adobe': rise(s0,s1,f.rise*.6);break;
    default:
      box(T,e.F,s0-.02,s1+.02,top-.22,top+.02,0,.05,f.look==='modern'?scale(f.trim,.7):f.trim,[FINISH.metal,0],'b');
      rise(s0,s1,f.rise*.5);
  }
}
/** Roof beams that show under a parapet. */
function vigas(sink,e,s0,s1,y,f) {
  const N=sink.near('bldgTrim',FADE.trim),m=Math.max(1,Math.round((s1-s0)/1.1));
  for (let i=0;i<m;i++) {const s=s0+(s1-s0)*(i+.5)/m;box(N,e.F,s-.09,s+.09,y-.09,y+.09,0,.42,f.trim,[FINISH.wood,FADE.trim],'b');}
}
/** A covered walk on posts, where the walk is wide enough to hold it. */
function portal(sink,e,s0,s1,y0,f,{tile,top,grade}) {
  const d=2.4,w=s1-s0,n=Math.max(1,Math.round(w/3.1)),y=Math.min(top-.6,y0+3),T=sink.buf('bldgTrim'),wood=[FINISH.wood,0],spots=[];
  if (y-y0<2.5) return;
  for (let i=0;i<=n;i++) {
    const s=Math.max(s0+.16,Math.min(s1-.16,s0+w*i/n)),[x,z]=e.at(s,d-.15),surface=tile.surfaceAt?.(x,z) ?? 'ground',[ox,oz]=e.at(s,d+.5);
    if (!/ground|sidewalk|path/.test(surface) || /road|parking|driveway/.test(tile.surfaceAt?.(ox,oz) ?? '')) return;
    spots.push([s,x,z]);
  }
  for (const [s,x,z] of spots) {
    const g=grade(s,d);
    post(T,x,z,g-.2,y-.4,.13,.12,10,f.trim,wood,false);
    box(T,e.F,s-.42,s+.42,y-.56,y-.38,d-.28,d-.02,f.trim,wood,'');
    sink.colliders.push({type:'cylinder',x,z,r:.16,y0:g-.2,y1:y,kind:'post'});
  }
  box(T,e.F,s0,s1,y-.38,y-.1,d-.3,d,f.trim,wood,'');
  const W=sink.buf('bldgWall'),ex=[.2,WALL.stucco*256],uv=(_,k)=>[k%3?w:0,k<2?0:.5];
  polygon(W,[e.F(s0,y-.1,d),e.F(s1,y-.1,d),e.F(s1,y+.5,d),e.F(s0,y+.5,d)],f.colour,uv,ex);
  polygon(W,[e.F(s0,y-.1,0),e.F(s0,y-.1,d),e.F(s0,y+.5,d),e.F(s0,y+.5,0)],f.colour,uv,ex);
  polygon(W,[e.F(s1,y-.1,d),e.F(s1,y-.1,0),e.F(s1,y+.5,0),e.F(s1,y+.5,d)],f.colour,uv,ex);
  polygon(sink.buf('bldgRoof'),[e.F(s0,y+.5,d),e.F(s1,y+.5,d),e.F(s1,y+.52,0),e.F(s0,y+.52,0)],scale(f.colour,.85),(_,k)=>[k%3?w:0,k<2?0:d],[ROOF.membrane*256]);
  polygon(T,[e.F(s0,y-.1,0),e.F(s1,y-.1,0),e.F(s1,y-.1,d),e.F(s0,y-.1,d)],scale(f.trim,.9),null,wood);
  const N=sink.near('bldgTrim',FADE.trim),m=Math.round(w/.8);
  for (let i=0;i<m;i++) {const s=s0+w*(i+.5)/m;box(N,e.F,s-.06,s+.06,y-.24,y-.1,0,d+.16,f.trim,[FINISH.wood,FADE.trim],'bu');}
}

// A wharf may have shops at its landward end, loading on the deck and
// windows above open water. Decide each face from its own approach.
import {inside,edgeDistance} from './poly.js';
import {overlaps} from '../../data/geography.js';
import {wallQuad,copingEdge,ringEdges,facadeQuad} from './flat.js';
import {project} from '../../core/line.js';
import {pane,OPEN} from './openings.js';
import {box} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,WALL,mix,scale} from './style.js';
import {apronDepth,trailerDoors} from '../industry/loading.js';
import {pierTop} from '../water/docks.js';
import {kindOf} from '../water/kinds.js';
import {unfit,fold} from '../brands/names.js';

const onPier=(d,x,z)=>inside(x,z,d.outer) && !d.holes?.some(h=>inside(x,z,h));
const SHOPS=/^(pad|retail|strip|mainstreet|warehouse)$/;
const WORKS=/^(warehouse|factory|industrial|boathouse|boat_storage|shipyard)$/;
const TOUR=/^(boat_tour|ferry_service|boat_rental|boat_charter|ferry_terminal)$/;

// Ticket windows are often mapped just outside the wall. A single
// outlying pin may belong to the next berth. Two independent operators
// within arm's reach of the kiosk are stronger evidence.
function ticketOffice(b,places=[]) {
  const names=new Set();
  for (const q of places) {
    if (!TOUR.test(q.category) || !(q.confidence>=.75) || unfit(q)) continue;
    if (inside(q.x,q.z,b.outer)) return true;
    if (edgeDistance(q.x,q.z,b.outer)<=1.25) names.add(fold(q.name));
    if (names.size>1) return true;
  }
  return false;
}

// Pier kiosks commonly present their short end to a sidewalk and their
// long wall to a vehicle lane. Don't use the retail frontage length bias.
function ticketSide(r,paths=[]) {
  let side=null,best=6;
  for (const e of ringEdges(r.reg.ring,r)) {
    if (e.len<4.3) continue;
    const [x,z]=e.at(e.len/2);
    for (const path of paths) {
      if (!path.sidewalk || path.bridge || !path.points?.length) continue;
      const hit=project(path.points,x,z);
      if (!hit || hit.distance>=best || (hit.x-x)*e.nx+(hit.z-z)*e.nz<.7 ||
          Math.abs(hit.dx*e.rx+hit.dz*e.rz)<.8) continue;
      side=e.side;best=hit.distance;
    }
  }
  return side;
}

/** Keep the evidence with the recipe, including on a neighbour's tile. */
export function wharves(records,v) {
  const decks=v.decks?.filter(d=>d.kind==='pier' && d.outer && d.box);
  if (!decks?.length && !v.water?.length) return;
  for (const r of records) {
    const {b,f}=r,ticket=b.kind==='kiosk' && f.area>=30 && f.area<=160 && !r.parts;
    if (b.part || r.slips || r.storage || !ticket && !SHOPS.test(r.kind)) continue;
    const works=WORKS.test(b.kind),on=decks?.some(d=>overlaps(b.box,d.box) &&
      (onPier(d,f.x,f.z) || b.outer.some(([x,z])=>onPier(d,x,z))));
    if (!on && !(works && v.water?.some(w=>w.box && overlaps(w.box,b.box,8) &&
      /^(lake|bay|ocean|river|canal)$/.test(kindOf(w))))) continue;
    if (ticket) {
      if (!ticketOffice(b,v.places)) continue;
      r.kind='pad';r.wharf='tickets';r.front=ticketSide(r,v.paths) ?? r.front;
    } else if (!on) r.wharf='waterside';
    else r.wharf=works || r.kind==='warehouse' || f.zone.industrial?'working':'pier';
  }
}

// Two independent stations must face actual water. A mapped deck is a
// dry approach even where the water polygon continues under its floor.
function wetFace(tile,e) {
  let hits=0;
  for (const t of [.22,.5,.78]) {
    for (const d of [.85,2.4,4.5,7]) {
      const [x,z]=e.at(t*e.len,d),ground=tile.surfaceAt(x,z);
      if (ground==='water' && pierTop(tile,x,z)==null) {hits++;break;}
      if (!/^(ground|water|hard|gravel|dirt)$/.test(ground)) break;
    }
  }
  return hits>=2;
}

// A mapped pier may retain water in the terrain grid below the deck.
// Its walkable top can support a handcart door, never a truck apron.
function handcart(tile,e,s) {
  if (!tile.pierTops?.length) return null;
  let level;
  for (const d of [.45,1.5,3]) for (const off of [-1.25,0,1.25]) {
    const [x,z]=e.at(s+off,d);
    if (!/^(ground|water|hard)$/.test(tile.surfaceAt(x,z))) return null;
    const y=pierTop(tile,x,z);
    if (!Number.isFinite(y) || Math.abs(y-(level??=y))>.14) return null;
  }
  return level;
}

/** Returns true when this span has its own working or open-water treatment.
 * Shed shells have already supplied the wall. A public door always wins. */
export function wharfWall(sink,p,e,tile,{floor,top,seed,colour,code,shell=false,cap=true}) {
  if (!p.wharf || e.role==='front' || p.corner?.includes(e.side) || e.len<5 || top-floor<2.8 || !tile.surfaceAt) return false;
  if (shell && tile.industryPlan?.parts?.length && trailerDoors(e,tile.industryPlan.parts).length) return false;
  const wet=wetFace(tile,e),work=(p.wharf==='working' || p.wharf==='waterside') && !p.biz?.tenants?.some(t=>t.food);
  let door=null;
  if (!wet) {
    // Roadside lots and domestic garages are not evidence for a loading
    // face. Require a working pier and a short, level service approach.
    if (!work || p.wharf!=='working' || e.len<6.5 || top-floor<3.6) return false;
    for (const f of [.5,.27,.73]) {
      const s=e.len*f;
      if (s<2.2 || e.len-s<2.2) continue;
      const surface=tile.surfaceAt(...e.at(s,2.5));
      const depth=/^(driveway|hard|gravel)$/.test(surface)?apronDepth(tile,e,s,'b:'+p.id):0;
      // A full truck court belongs to the measured loading-bank kit.
      if (depth>=7 && shell) return false;
      const deck=depth>=4?null:handcart(tile,e,s);
      if (depth<4 && deck==null) continue;
      const y=(deck ?? tile.height(...e.at(s,.45)))+.035;
      if (Math.abs(y-floor)>.45 || top-y<3.08) continue;
      door={s,y,w:deck!=null?1.95:3.45,h:Math.min(deck!=null?2.5:3.5,top-y-.53)};
      break;
    }
    if (door==null) return false;
  }
  const trim=scale(colour,.55),steel=mix(colour,[.17,.2,.22],.48);
  if (!shell) {
    // Keep occupied upper storeys above public waterfront rooms. The
    // entire grid is one quad even on the side of a long pier building.
    const from=floor+3.45,to=top-.95;
    const rows=!work && p.kind==='mainstreet'?Math.min((p.massing?.storeys ?? 1)-1,Math.floor((to-from)/2.5)):0;
    if (rows>0) {
      wallQuad(sink,e,0,e.len,floor,from,code,colour,seed,{top,floor});
      facadeQuad(sink,e,0,e.len,from,to,{floorH:(to-from)/rows,bay:3.4,style:code===WALL.brick?16:0,colour,seed});
      wallQuad(sink,e,0,e.len,to,top,code,colour,seed,{top,floor});
    } else wallQuad(sink,e,0,e.len,floor,top,work && !p.b?.facadeMaterial?WALL.metal:code,colour,seed,{top,floor});
    if (cap) copingEdge(sink,e,top,trim);
  }
  if (wet) {
    // Daylight above stores, a deeper ribbon over a public waterside
    // room. Never put a pedestrian threshold or a truck bay in the water.
    const n=Math.min(14,Math.max(1,Math.round(e.len/(work?5.6:3.7)))),pitch=e.len/n;
    const h=Math.min(work?1.05:1.65,(top-floor)*.35),y=Math.min(top-h-.65,floor+(work?2.45:1.05));
    for (let i=0;i<n;i++) {
      const s=pitch*(i+.5);
      if (tile.surfaceAt(...e.at(s,.45))==='building') continue;
      pane(sink,e.F,s,y,Math.min(pitch*.68,work?2.2:2.85),h,OPEN.punched,trim,(seed+i)&255,.1);
    }
  } else {
    pane(sink,e.F,door.s,door.y,door.w,door.h,OPEN.dock,steel,seed,.1);
  }
  const b=sink.near('bldgTrim',FADE.trim);
  box(b,e.F,.05,e.len-.05,top-.47,top-.32,0,wet?.42:.22,steel,[FINISH.metal,FADE.trim],'b');
  return true;
}

import {hashString} from '../../core/rng.js';
import {commercialType,recipeById} from '../brands/catalogue.js';
import {inside} from './poly.js';
import {floorHeight,floorsIn} from './floors.js';

export function constructionYear(b) {
  // sourceYear is the date of the map observation, never construction.
  const year=Number(String(b.start_date ?? b.year_built ?? '').match(/\b(1[6-9]\d\d|20\d\d)\b/)?.[1]);
  return year || 0;
}

// Sample a broad apron beyond the building, in the footprint's own frame.
// A lane across the front or a drive two cars wide cannot fill this grid.
// Reject a transect if it crosses the public street or another roof.
export function pavedApron(r,ctx) {
  const {frame,box:[u0,v0,u1,v1]}=r.reg;
  const others=[...ctx.nearBuildings(r.f.x,r.f.z,r.f.len/2+26)].filter(b=>b.id!==r.b.id);
  let widest=0;
  for (const [i,side] of r.face.sides.entries()) {
    if (side.width<8 || side.party>1 || side.street?.weight>=.5 && side.street.d<25) continue;
    let run=0;
    for (let j=0;j<6;j++) {
      const t=(j+.5)/6,u=i%2?u0+t*(u1-u0):i===0?u1:u0,v=i%2?i===1?v1:v0:v0+t*(v1-v0);
      const [x,z]=frame.world(u,v);
      let hits=0;
      for (const depth of [5,10,15,20]) {
        const a=x+side.nx*depth,b=z+side.nz*depth;
        if (!ctx.pavedAt(a,b)) {if (depth===10 && !hits) break;continue;}
        if (others.some(q=>a>=q.box[0] && a<=q.box[2] && b>=q.box[1] && b<=q.box[3] && inside(a,b,q.outer))) break;
        hits++;
      }
      run=hits>=3?run+1:0;
      widest=Math.max(widest,run*side.width/6);
    }
  }
  return widest;
}

// Only unknown, detached low buildings need the additional photo pass.
// Party-wall storefronts are resolved by the block-face planner instead.
export function commercialEvidence(r,ctx,tile) {
  const {f,b}=r;
  f.year=constructionYear(b);
  const mapped=commercialType(b);
  if (mapped) {f.business=mapped;f.mappedTrade=true;}
  if (f.part || f.mobile || f.area<40 || f.area>1300 || f.height>13 || f.levels>3 ||
      !/^(|yes|building|unknown)$/.test(f.kind) || f.near.touching || f.zone.residential ||
      f.zone.education || f.zone.religious || f.zone.industrial || !tile.imagery?.ndvi ||
      f.seen?.good && !f.seen.flat && !f.business) return;
  const arterial=/^(trunk|primary|secondary|tertiary)$/.test(f.road.cls);
  if (!(f.business || arterial || f.zone.commercial || f.zone.retail || f.lot.aisles || f.lot.parking>.08 || f.seen?.flat && f.area>=150 && f.near.count<6)) return;
  f.lot.apron=pavedApron(r,ctx);
}

export function smallCommercial(f) {
  const {zone,lot,area,business}=f;
  if (f.mobile || f.part || !/^(|yes|building|unknown|commercial|retail|shop|kiosk)$/.test(f.kind) ||
      area<24 || zone.education || zone.religious || zone.industrial) return '';
  const lotSupport=lot.parking>=.12 || lot.aisles>=2 || lot.apron>=10;
  const district=zone.commercial || zone.retail || zone.medical;
  if (!f.mappedTrade && (zone.residential && !(business && lotSupport && f.seen?.flat) ||
      !district && !lotSupport && (/^(residential|living_street|driveway|alley|track)$/.test(f.road.cls) ||
      f.seen?.good && !f.seen.flat || f.near.touching))) return '';
  if (business==='medical' || business==='office') {
    if (area>=110 && (f.mappedTrade || lotSupport || district || area>=450)) return 'office';
    return '';
  }
  if (f.height>10.8 || f.levels>2 || f.near.touching && !f.mappedTrade) return '';
  if (!business) {
    if (area<75 || area>650 || f.near.bigger && area<135 || f.len/f.wid>2.6 || f.seen?.good && !f.seen.flat) return '';
    if (!(lot.apron>=12 && (district || lot.aisles || lot.parking>.08 || f.seen?.flat || /^(primary|secondary|trunk)$/.test(f.road.cls)))) return '';
  }
  if (area>2500 && /^(big-box|grocery|discount)$/.test(business)) return 'bigbox';
  if (area<75 && !recipeById(business)) return '';
  if (area<=650 && f.len/f.wid<2.5) return 'pad';
  if (area<2500 && f.len/f.wid<2.1) return 'retail';
  return '';
}

// A pad is an existing small outparcel on the street side of a centre.
// Never add a building to a vacant parking space.
export function roadPads(records) {
  const centres=records.filter(r=>r.kind==='strip' || r.kind==='bigbox');
  for (const r of records) {
    const {f}=r;
    if (r.kind!=='retail' || r.parts || f.area>950 || f.near.touching || f.len>39 ||
        f.levels>1 || f.height>8 || f.road.dist>43 || !(f.lot.parking>.1 || f.lot.aisles || f.lot.apron>=10)) continue;
    const street=r.roads.find(q=>q.weight>=.5 && q.road.cls!=='service');
    if (!street || street.d>43) continue;
    const dx=f.x-street.x,dz=f.z-street.z;
    if (centres.some(({f:c})=>{
      const x=c.x-f.x,z=c.z-f.z;
      return Math.hypot(x,z)<90 && x*dx+z*dz>street.d*14;
    })) r.kind='pad';
  }
}

/**
 * The old shop block stands tall at the street with lower additions behind it. Its height is the roof just behind the front, not the
 * lowest wide deck, or the street would see a blank box over a one-storey shop.
 */
export function streetBlock(r) {
  const levels=r.obs?.good && r.obs.flat && !r.parts?r.obs.levels:null;
  if (r.kind!=='mainstreet' || r.front==null || !(levels?.length>1) || r.f.levels===1) return;
  const [u0,v0,u1,v1]=r.reg.box,[nu,nv]=[[1,0],[0,1],[-1,0],[0,-1]][r.front],wide=nu?v1-v0:u1-u0,hits=new Map();
  let n=0;
  for (const back of [2,3.5,5]) for (const t of [.15,.325,.5,.675,.85]) {
    const a=(t-.5)*wide,u=nu?(nu>0?u1-back:u0+back):(u0+u1)/2+a,v=nv?(nv>0?v1-back:v0+back):(v0+v1)/2+a;
    n++;
    let top=null;
    for (const l of levels) if (l.parts.some(q=>inside(u,v,q.poly)) && (!top || l.y>top.y)) top=l;
    if (top) hits.set(top,(hits.get(top) ?? 0)+1);
  }
  const [best]=[...hits].sort((a,b)=>b[1]-a[1] || b[0].y-a[0].y);
  if (best && best[1]>=n*.45 && best[0].y+.5>r.f.height+1.6 && best[0].y<19) r.f.height=best[0].y+.5;
}

// Group only parallel, contiguous shop fronts, never a whole city block.
// Owners built one lot at a time, so no two cornices need meet: a surveyed
// height stands as it is, and an unknown one keeps to whole storeys of the row,
// give or take a few courses of brick. Never use an inferred height as evidence
// for the next storefront.
export function historicRows(records,housing) {
  const eligible=r=>r.kind==='mainstreet' && r.front!=null && !r.parts && !r.wharf &&
    r.f.area<=820 && r.f.height<=14 && r.f.levels<=3 && r.face.sides[r.front].width<=23 &&
    !(r.f.year>1949 || r.f.seen?.good && !r.f.seen.flat || /glass|metal|steel/.test(r.b.facadeMaterial));
  for (const r of records) {
    if (!eligible(r)) continue;
    const side=r.face.sides[r.front];
    const row=r.face.chain.filter(n=>{
      if (!eligible(n)) return false;
      const q=n.face.sides[n.front];
      return q.nx*side.nx+q.nz*side.nz>.94;
    });
    if (row.length<2) continue;
    const old=row.some(n=>n.f.year && n.f.year<1950 || /brick/.test(n.b.facadeMaterial) ||
      housing?.at(n.f.x,n.f.z)?.year<1950);
    if (!old && !(row.length>=3 && row.every(n=>n.zero && n.face.sides[n.front].width<16))) continue;
    const {f}=r,floors=x=>Math.max(1,Math.min(3,Math.round((x-.9)/3.8)));
    const levels=row.map(n=>n.f.levels || (n.f.height?floors(n.f.height):0)).filter(Boolean).sort((a,b)=>a-b);
    const typical=levels[(levels.length-1)>>1] || 2;
    const storeys=f.levels || (f.height?floors(f.height):typical),line=storeys*3.8+.9;
    f.cornice={storeys,floors:f.levels || !f.height?storeys:floorsIn(f.height,floorHeight('mainstreet'),{cap:3}),height:f.height>3?f.height:line+[0,.35,-.3,.6,0,-.45,.2][hashString(String(r.b.id ?? ''))%7]};
  }
}

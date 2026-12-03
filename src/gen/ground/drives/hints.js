// Where each building's drive arrives, from imagery, roads and addresses alone. Runs before the
// buildings are planned (tile.driveHints), so a garage door can face the drive that is really there.
import {insidePolygon} from '../../../data/geography.js';
import {lengthOf,project,samples} from '../../../core/line.js';
import {driveField,ringCells,walkBack} from './trace.js';
import {fitStrip,simplify,snapWidth,strength} from './strip.js';

const cache=new WeakMap();
const ABBREVIATION={avenue:'ave',street:'st',road:'rd',drive:'dr',lane:'ln',court:'ct',circle:'cir',place:'pl',boulevard:'blvd',parkway:'pkwy',terrace:'ter',trail:'trl',highway:'hwy',square:'sq',
  north:'n',south:'s',east:'e',west:'w',northeast:'ne',northwest:'nw',southeast:'se',southwest:'sw',cove:'cv',crossing:'xing',point:'pt',alley:'aly',way:'way'};
/** Street names as sets of plain words, so "N Oak Ln" and "Oak Lane North" meet. */
export function nameKey(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).map(w=>ABBREVIATION[w] ?? w).sort().join(' ');
}

const streets=new WeakMap();
/** Street name each building answers to: Map building id -> name key. */
export function addressStreets(tile) {
  if (streets.has(tile)) return streets.get(tile);
  const out=new Map(),list=tile.vectors.addresses ?? [];
  streets.set(tile,out);
  if (!list.length) return out;
  for (const b of tile.vectors.nearBuildings) {
    if ((b.minHeight ?? 0)>1 || b.area<45) continue;
    let best=null;
    for (const a of list) {
      if (a.x<b.box[0]-12 || a.x>b.box[2]+12 || a.z<b.box[1]-12 || a.z>b.box[3]+12) continue;
      const d=insidePolygon(a.x,a.z,{outer:b.outer,holes:[]})?0:Math.hypot(Math.max(b.box[0]-a.x,0,a.x-b.box[2]),Math.max(b.box[1]-a.z,0,a.z-b.box[3]))+1;
      if (!best || d<best.d) best={d,a};
    }
    if (best) out.set(b.id,nameKey(best.a.street));
  }
  return out;
}

export function fieldOf(tile) {
  let entry=cache.get(tile);
  if (!entry) cache.set(tile,entry={field:driveField(tile),hints:null});
  return entry.field;
}

/**
 * Map building id -> {id,x,z,dirX,dirZ (outward, the way a car leaves),width,street,points (house to street),share,strong,road,length}.
 */
export function driveHints(tile) {
  const field=fieldOf(tile),entry=cache.get(tile);
  if (entry.hints) return entry.hints;
  const out=entry.hints=new Map(),named=addressStreets(tile);
  for (const b of tile.vectors.nearBuildings) {
    if ((b.minHeight ?? 0)>1 || b.area<17 || b.area>640 || b.part) continue;
    const hint=readDrive(tile,field,b.outer,named.get(b.id));
    if (hint) out.set(b.id,{id:b.id,...hint});
  }
  return out;
}

const rawAt=field=>(x,z)=>{const i=field.cell(x,z);return i<0 || field.blocked[i]?0:field.raw[i];};

/** Reads one building's drive, or null where no way out exists. */
export function readDrive(tile,field,outer,street=null,cells=null) {
  let best=null;
  for (const c of cells ?? ringCells(field,outer)) {
    const d=field.dist[c.i];
    if (d===Infinity) continue;
    const road=field.roads[field.label[c.i]];
    // A house answers to one street; a drive to another needs to be plain to see.
    const other=street && road.name && nameKey(road.name)!==street?5:0;
    const v=d+3*(1-field.paved[c.i])+other;
    if (!best || v<best.v) best={v,c,road};
  }
  if (!best) return null;
  const path=walkBack(field,best.c.i);
  const share=path.filter(i=>field.paved[i]>.52).length/path.length,line=path.map(field.point);
  if (line.length<2) return null;
  const length=lengthOf(line),read=rawAt(field),{c}=best;
  let points=simplify(line,length<26?2.1:1.5);
  if (points.length===2) points=settle(points,read,best.road);
  const fit=fitStrip(points,read),firm=strength(fit.points,Math.max(2.4,fit.street),read);
  const [a,b]=[fit.points[0],fit.points[1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
  return {x:c.x,z:c.z,nx:c.nx,nz:c.nz,dirX:(b[0]-a[0])/l,dirZ:(b[1]-a[1])/l,points:fit.points,house:snapWidth(Math.max(2.7,fit.house)),street:snapWidth(Math.max(2.7,Math.min(fit.street,fit.house+1.2))),
    width:snapWidth(Math.max(2.7,fit.house)),share,inside:firm.inside,edge:firm.edge,strong:share>.58 && firm.inside>.5 || share>.45 && firm.inside>.7,road:best.road,length};
}

/** Slides both ends of a straight way until it lies on what is paved and beside what is not. */
function settle([a,b],read,road) {
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if (l<4) return [a,b];
  const hit=project(road.points,b[0],b[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
  let best=null;
  for (let p=-2.5;p<=2.5;p+=.5) for (let q=-3.5;q<=3.5;q+=.5) {
    const sx=a[0]-uz*p,sz=a[1]+ux*p,ex=b[0]+hit.dx*q,ez=b[1]+hit.dz*q;
    let v=shown(sx,sz,ex,ez,read);
    v-=(Math.abs(p)+Math.abs(q))*.12;
    // A drive meets its street close to square.
    const m=Math.hypot(ex-sx,ez-sz) || 1,skew=Math.abs(((ex-sx)*hit.dx+(ez-sz)*hit.dz)/m);
    v-=skew*l*.35;
    if (!best || v>best.v) best={v,s:[sx,sz],e:[ex,ez]};
  }
  return [best.s,best.e];
}
let px=new Float64Array(64),pz=new Float64Array(64);
/** How much of a straight strip is paved and of what lies beside it is not: at the points samples(line,1.1) gives. */
function shown(sx,sz,ex,ez,read) {
  const l=Math.hypot(sx-ex,sz-ez),n=Math.max(1,Math.round(l/1.1)),ux=(ex-sx)/l,uz=(ez-sz)/l;
  if (px.length<=n) {px=new Float64Array(n*2+2);pz=new Float64Array(n*2+2);}
  for (let i=0;i<=n;i++) {const t=l*i/n/l;px[i]=sx+(ex-sx)*t;pz[i]=sz+(ez-sz)*t;}
  let v=0;
  for (let i=0;i<=n;i++) {
    let dx=ux,dz=uz;
    if (i && i<n) {const a=px[i+1]-px[i-1],b=pz[i+1]-pz[i-1],m=Math.hypot(a,b) || 1;dx=a/m;dz=b/m;}
    const x=px[i],z=pz[i];
    v+=read(x-dz*-.9,z+dx*-.9);v+=read(x-dz*0,z+dx*0);v+=read(x-dz*.9,z+dx*.9);
    v-=.35*read(x-dz*-3.2,z+dx*-3.2);v-=.35*read(x-dz*3.2,z+dx*3.2);
  }
  return v;
}

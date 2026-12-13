// Read: a playground's safety surface, its secondary zones and the blobs that hint at equipment.
import {depthInside,insideShape,meet,rectFrame,shapes,smoothShape,areaOf} from './geometry.js';
import * as clip from '../ground/clip.js';
import {PLAY_SCHEMES,SCHEMES,colourClass} from './palette.js';
import {lineDistance} from './geometry.js';
import {samples} from '../../core/line.js';
import {readExposed,blobHue} from './read-play-pieces.js';
import {playAccess,playOutline} from './play-pad.js';
import {components,patch} from './evidence.js';

const STEP=.5;
/** Colour class to one of a few surface families. */
function family(cls,l,ndvi) {
  if (ndvi>.2) return 'plant';
  if (cls==='tan' || cls==='brown' || cls==='yellow' || cls==='orange') return 'loose';
  if (cls==='white' || cls==='grey' && l>150) return 'pale';
  if (cls==='green') return ndvi>.14?'plant':'green';
  if (cls==='blue' || cls==='teal') return 'blue';
  if (cls==='red') return 'red';
  if (cls==='purple') return 'blue';
  return 'grey';
}
const loose=region=>region.arid || ['florida','california','hawaii'].includes(region.biome)?'playsand':'woodchips';
function finishOf(name,tone,region) {
  if (name==='loose') return tone.l>150?(loose(region)==='playsand'?'playsand':'woodchips-pale'):'woodchips';
  if (name==='green') return tone.ndvi>.07?'turf-green':'rubber-green';
  if (name==='blue') return tone.cls==='teal'?'rubber-teal':'rubber-blue';
  if (name==='red') return 'rubber-red';
  if (name==='pale') return 'concrete';
  if (name==='grey') return tone.l<118?'rubber-black':'peagravel';
  return loose(region)==='playsand'?'playsand':'woodchips';
}

/** Colours that can only be paint or plastic: bark, sand and turf do not vote. */
const LOUD=new Set(['blue','red','yellow','orange','purple','teal']);

// The map can identify the material even when the photo is in shadow.
// Keep the observed shade within that family and any secondary zones.
function surfaceFinish(surface,fallback) {
  if (/^(woodchips|wood_chips|bark|mulch)$/.test(surface)) return fallback.startsWith('woodchips')?fallback:'woodchips';
  if (/^(sand|playsand)$/.test(surface)) return 'playsand';
  if (/^(pebblestone|fine_gravel|gravel|pea_gravel)$/.test(surface)) return 'peagravel';
  if (/^(rubber|rubber_mulch|tartan|synthetic_rubber)$/.test(surface)) return fallback.startsWith('rubber')?fallback:
    fallback==='turf-green'?'rubber-green':/chips|sand/.test(fallback)?'rubber-tan':'rubber-black';
  if (/^(grass|artificial_turf|artificial_grass)$/.test(surface)) return 'turf-green';
  return fallback;
}

function equipmentOn(shape,landmarks) {
  const out=[];
  for (const f of landmarks) {
    if (f.profile!=='play-equipment') continue;
    const {equipment,orientation,seats}=f;
    let x,z,ux,uz,long,short;
    if (f.point) [x,z]=f.point;
    else if (f.points) {
      const [a,b]=f.points[0],[c,d]=f.points.at(-1);
      long=Math.hypot(c-a,d-b);
      if (long<.5 || long>15) continue;
      x=(a+c)*.5;z=(b+d)*.5;ux=(c-a)/long;uz=(d-b)/long;
    } else if (f.outer) {
      const r=rectFrame(f.outer);
      if (!(r.hu>=.25 && r.hu<=7.5)) continue;
      ({x,z,ux,uz}=r);long=2*r.hu;short=2*r.hv;
    } else continue;
    if (!insideShape(x,z,shape) || out.some(q=>q.equipment===equipment && Math.hypot(x-q.x,z-q.z)<.6)) continue;
    // Directions are bearings from north. The slide's chute and most
    // long pieces run along local +z, the swing beam along local +x.
    const bearing=Number.isFinite(orientation);
    if (bearing) {
      const a=orientation*Math.PI/180;
      ux=Math.sin(a);uz=-Math.cos(a);
    }
    if (equipment!=='slide' && (bearing || ux!=null && /^(balance_?beam|monkey_bars|seesaw)$/.test(equipment))) [ux,uz]=[uz,-ux];
    const color=String(f.color ?? '').toLowerCase();
    const hue=LOUD.has(color) || color==='green'?color:/^#[\da-f]{6}$/.test(color)?colourClass(color.slice(1).match(/../g).map(v=>parseInt(v,16))):null;
    out.push({x,z,equipment,ux,uz,long,short:short ?? f.width,seats,hue});
  }
  return out;
}

/** Where a path reaches the area, how far the nearest street is, and what a fence round it must not cross. */
function approach(tile,frame,shape) {
  const v=tile.vectors,reach=Math.hypot(frame.hu,frame.hv)+30,near=w=>w.box[0]<frame.x+reach && w.box[2]>frame.x-reach && w.box[1]<frame.z+reach && w.box[3]>frame.z-reach;
  let entry=null,street=Infinity;
  for (const w of v.paths ?? []) if (!w.bridge && near(w)) for (const s of samples(w.points,3)) {
    const d=-depthInside(s.x,s.z,shape);
    if (d<14 && (!entry || d<entry.d)) entry={x:s.x,z:s.z,d};
  }
  const roads=(v.roads ?? []).filter(w=>!w.bridge && near(w));
  for (const w of roads) if (w.cls!=='service') for (const [x,z] of shape.outer) street=Math.min(street,lineDistance(x,z,w.points));
  const solid=[...(v.nearBuildings ?? []),...(v.parking ?? []),...(v.water ?? []),...(v.pitches ?? [])].filter(near),paths=(v.paths ?? []).filter(near);
  const occupied=(x,z)=>solid.some(p=>x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3] && insideShape(x,z,p)) || roads.some(w=>lineDistance(x,z,w.points)<4.5);
  const {access,zones}=playAccess(paths,shape,occupied);
  const blocked=(x,z)=>occupied(x,z) || paths.some(w=>lineDistance(x,z,w.points)<1.4) || access.some(w=>lineDistance(x,z,w.points)<w.half+1);
  return {entry,street,blocked,access,accessZones:zones};
}

/** -> {outline, frame, finish, zones:[{shape,finish}], blobs:[{x,z,ux,uz,long,short,area,dark}], hues, mapped} */
export function readPlayground(tile,p) {
  const shape={outer:playOutline(p,tile.imagery),holes:p.holes ?? []},frame=rectFrame(shape.outer),area=areaOf(shape);
  const mapped=equipmentOn(shape,tile.vectors.landmarks);
  const base={id:String(p.id),shape,frame,area,finish:surfaceFinish(p.surface,finishOf('none',null,tile.region)),zones:[],blobs:[],hues:{},mapped,region:tile.region,seen:false,canopy:tile.streetPlan?.shade.some(c=>insideShape(c.x,c.z,shape)),...approach(tile,frame,shape)};
  if (frame.hu<3 || frame.hv<2 || area<30) return null;
  const look=patch(tile,frame,frame.hu,frame.hv,STEP);
  if (!look) return base;
  const {cols,rows,n}=look,inside=new Uint8Array(n),fam=new Array(n);
  let total=0;
  const count={};
  for (let o=0;o<n;o++) {
    const [x,z]=frame.at(look.u(o%cols),look.v(Math.floor(o/cols)));
    if (!insideShape(x,z,shape) || !Number.isFinite(look.lum[o])) continue;
    inside[o]=1;total++;
    const rgb=[look.rgb[o*3],look.rgb[o*3+1],look.rgb[o*3+2]];
    fam[o]=look.lum[o]<52?'dark':family(colourClass(rgb),look.lum[o],look.ndvi[o]);
    count[fam[o]]=(count[fam[o]] ?? 0)+1;
  }
  if (total<60) return base;
  const main=Object.entries(count).filter(([k])=>k!=='dark' && k!=='plant').sort((a,b)=>b[1]-a[1])[0];
  if (!main || main[1]<total*.16) return base;
  const tones={};
  const toneOf=name=>tones[name] ??= look.tone((u,v,o)=>inside[o] && fam[o]===name);
  // A pale main surface is bleached chips, not a slab: play areas are not paved through.
  const mainName=main[0]==='pale' && (count.loose ?? 0)>total*.12?'loose':main[0];
  base.finish=mainName==='pale'?(loose(tile.region)==='playsand'?'playsand':'woodchips-pale'):finishOf(mainName,toneOf(mainName),tile.region);
  const fill=look.tone((u,v,o)=>inside[o] && (fam[o]==='pale' || fam[o]==='loose'));
  if (fill?.n>total*.45 && fill.l>167 && base.finish==='woodchips-pale') base.finish='woodchips-bleached';
  base.finish=surfaceFinish(p.surface,base.finish);
  base.seen=true;
  // Majority filter, then large patches of a different family become their own zone.
  const smooth=majority(fam,inside,cols,rows);
  for (const name of ['green','blue','red','pale','grey','plant']) {
    if (name===mainName || (count[name] ?? 0)<total*.05) continue;
    const mask=Uint8Array.from(smooth,(f,o)=>inside[o] && f===name?1:0);
    for (const c of components(mask,cols,rows,STEP,{min:70,diagonal:false,origin:[-frame.hu,-frame.hv]})) {
      if (c.area<Math.max(18,area*.05)) continue;
      const outline=outlineOf(c.cells,cols,frame);
      for (const s of outline) for (const q of meet(s,shape)) {
        const a=areaOf(q),girth=q.outer.reduce((l,p,i)=>{const r=q.outer[(i+1)%q.outer.length];return l+Math.hypot(r[0]-p[0],r[1]-p[1]);},0);
        // Pale ground is a slab only where it is path-shaped; otherwise it is the same loose fill, bleached.
        if (a<16 || name==='pale' && 2*a/girth>2.4) continue;
        base.zones.push({shape:q,finish:name==='plant'?null:finishOf(name,toneOf(name),tile.region),name});
      }
    }
  }
  // Blobs: cells unlike the surface they stand on.
  const mask=new Uint8Array(n);
  for (let o=0;o<n;o++) {
    if (!inside[o] || look.ndvi[o]>.24) continue;
    const [x,z]=frame.at(look.u(o%cols),look.v(Math.floor(o/cols)));
    const zone=base.zones.find(q=>insideShape(x,z,q.shape)),t=toneOf(zone?.name ?? mainName) ?? toneOf(mainName);
    if (zone && !zone.finish) continue;
    const d=Math.hypot(look.rgb[o*3]-t.rgb[0],look.rgb[o*3+1]-t.rgb[1],look.rgb[o*3+2]-t.rgb[2]);
    if (d<34 || depthInside(x,z,shape)<.7) continue;
    mask[o]=1;
    const rgb=[look.rgb[o*3],look.rgb[o*3+1],look.rgb[o*3+2]],sat=(Math.max(...rgb)-Math.min(...rgb))/(Math.max(...rgb)+1),cls=colourClass(rgb);
    if (look.lum[o]>46 && (LOUD.has(cls) && sat>(cls==='red' || cls==='orange'?.34:cls==='yellow'?.4:.2) || cls==='green' && sat>.26 && look.ndvi[o]<.04)) base.hues[cls]=(base.hues[cls] ?? 0)+1;
  }
  base.slides=readExposed(look,mask,frame);
  base.blobs=components(mask,cols,rows,STEP,{min:5,origin:[-frame.hu,-frame.hv]}).filter(b=>b.fill>.3 || b.area<40).slice(0,14).map(b=>{
    const [x,z]=frame.at(b.u,b.v);
    let dark=0;
    for (const o of b.cells) if (look.lum[o]<70) dark++;
    return {x,z,hue:blobHue(look,b.cells),confidence:b.fill*(1-dark/b.cells.length),ux:frame.ux*b.ux-frame.uz*b.uz,uz:frame.uz*b.ux+frame.ux*b.uz,long:b.long,short:b.short,area:b.area,dark:dark/b.cells.length};
  });
  return base;
}

function majority(fam,inside,cols,rows) {
  const out=new Array(fam.length);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const o=j*cols+i;
    if (!inside[o]) continue;
    const votes={};
    for (let b=-2;b<=2;b++) for (let a=-2;a<=2;a++) {
      const x=i+a,y=j+b;
      if (x<0 || y<0 || x>=cols || y>=rows || !inside[y*cols+x]) continue;
      const f=fam[y*cols+x]==='dark'?null:fam[y*cols+x];
      if (f) votes[f]=(votes[f] ?? 0)+1;
    }
    out[o]=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0]?.[0] ?? fam[o];
  }
  return out;
}

/** Cells to smooth world-space shapes. */
function outlineOf(cells,cols,frame) {
  const runs=[],sorted=cells.slice().sort((a,b)=>a-b);
  for (let k=0;k<sorted.length;) {
    let e=k;
    while (e+1<sorted.length && sorted[e+1]===sorted[e]+1 && Math.floor(sorted[e+1]/cols)===Math.floor(sorted[k]/cols)) e++;
    const j=Math.floor(sorted[k]/cols),i0=sorted[k]%cols,i1=sorted[e]%cols+1,v=-frame.hv+j*STEP;
    runs.push({outer:frame.rect(-frame.hu+i0*STEP,v-.01,-frame.hu+i1*STEP,v+STEP+.01),holes:[]});
    k=e+1;
  }
  return shapes(clip.union(...runs.map(r=>clip.polygonRegion([r])))).map(s=>({outer:s.outer,holes:s.holes.filter(h=>areaOf({outer:h,holes:[]})>6)}))
    .flatMap(s=>smoothShape(s,1.5)).map(s=>({outer:thin(s.outer),holes:s.holes.map(thin)}));
}
/** Keep outlines light: drop points that bend less than 8 cm. */
export function thin(ring,tolerance=.08) {
  let out=ring;
  for (let pass=0;pass<3;pass++) {
    const next=out.filter((p,i)=>{
      if (i%2!==pass%2) return true;
      const a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      return l<1e-6 || Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/l>tolerance;
    });
    if (next.length<4) break;
    out=next;
  }
  return out;
}

/** The scheme whose roofs, slides and panels best answer the colours seen; silence picks any ordinary one. */
export const schemeFor=(hues,unit,region=null)=>{
  const seen=Object.values(hues).reduce((a,b)=>a+b,0);
  if (seen<6) {const usual=region?.arid?[7,12,2,4,14]:[0,1,2,4,5,6,12,13,14,15];return usual[Math.floor(unit*usual.length)];}
  let best=null;
  for (const k of PLAY_SCHEMES) {
    const [posts,,slide,roof,panel,accent]=SCHEMES[k].map(c=>colourClass([1,3,5].map(i=>parseInt(c.slice(i,i+2),16))));
    const show={};
    for (const [cls,w] of [[roof,3.4],[slide,2.2],[panel,1.2],[accent,.8],[posts,.6]]) show[cls]=(show[cls] ?? 0)+w;
    // Every seen colour wants a place in the scheme; a loud colour nobody saw counts against it.
    let score=0;
    for (const [cls,n] of Object.entries(hues)) score+=Math.min(show[cls] ?? 0,4)*n/seen;
    for (const [cls,w] of Object.entries(show)) if (!hues[cls] && /red|blue|yellow|purple|orange|teal/.test(cls)) score-=w*.16;
    score+=.001*((k*7+Math.floor(unit*97))%11);
    if (!best || score>best.score) best={k,score};
  }
  return best.k;
};

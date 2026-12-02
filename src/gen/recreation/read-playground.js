// Read: a playground's safety surface, its secondary zones and the blobs that hint at equipment.
import {depthInside,insideShape,meet,rectFrame,shapes,smoothShape,areaOf} from './geometry.js';
import * as clip from '../ground/clip.js';
import {colourClass} from './palette.js';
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

const SCHEME_VOTE={blue:[0,6],red:[5,0],green:[4,1],yellow:[4,0],orange:[7,4],purple:[3],teal:[2,6],brown:[1,7]};

/** -> {outline, frame, finish, zones:[{shape,finish}], blobs:[{x,z,ux,uz,long,short,area,dark}], hues, mapped} */
export function readPlayground(tile,p) {
  const shape={outer:p.outer,holes:p.holes ?? []},frame=rectFrame(p.outer),area=areaOf(shape);
  const mapped=tile.vectors.landmarks.filter(f=>f.profile==='play-equipment' && f.point && insideShape(...f.point,shape))
    .map(f=>({x:f.point[0],z:f.point[1],equipment:f.equipment}));
  const base={id:String(p.id),shape,frame,area,finish:finishOf('none',null,tile.region),zones:[],blobs:[],hues:{},mapped,region:tile.region,seen:false};
  if (frame.hu<3 || frame.hv<2 || area<30) return null;
  const look=patch(tile,frame,frame.hu,frame.hv,STEP);
  if (!look) return base;
  const {cols,rows,n}=look,inside=new Uint8Array(n),fam=new Array(n);
  let total=0;
  const count={};
  for (let o=0;o<n;o++) {
    const [x,z]=frame.at(look.u(o%cols),look.v(Math.floor(o/cols)));
    if (!insideShape(x,z,shape)) continue;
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
    if (sat>.2 && look.lum[o]>50 && SCHEME_VOTE[cls]) base.hues[cls]=(base.hues[cls] ?? 0)+1;
  }
  base.blobs=components(mask,cols,rows,STEP,{min:5,origin:[-frame.hu,-frame.hv]}).filter(b=>b.fill>.3 || b.area<40).slice(0,14).map(b=>{
    const [x,z]=frame.at(b.u,b.v);
    let dark=0;
    for (const o of b.cells) if (look.lum[o]<70) dark++;
    return {x,z,ux:frame.ux*b.ux-frame.uz*b.uz,uz:frame.uz*b.ux+frame.ux*b.uz,long:b.long,short:b.short,area:b.area,dark:dark/b.cells.length};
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

export const schemeFor=(hues,unit)=>{
  const list=Object.entries(hues).sort((a,b)=>b[1]-a[1]);
  if (!list.length || list[0][1]<6) return [0,1,2,4,5,6][Math.floor(unit*6)];
  const options=SCHEME_VOTE[list[0][0]];
  return options[Math.floor(unit*options.length)];
};

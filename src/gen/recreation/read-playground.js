// Read: a playground's safety surface, its secondary zones and the blobs that hint at equipment.
import {pavement} from './recess-apron.js';
import {recessPaint} from './read-games.js';
import {playBeds,schoolSite} from './school-yard.js';
import {depthInside,insideShape,meet,rectFrame,makeFrame,areaOf,lineDistance} from './geometry.js';
import {PLAY_SCHEMES,playSlots,playColour,colourClass} from './palette.js';
import {samples} from '../../core/line.js';
import {readExposed,blobHue} from './read-play-pieces.js';
import {playAccess} from './play-pad.js';
import {components,patch} from './evidence.js';
import {readSurvey,tintOver} from './read-play-survey.js';
import {looseCell,looseFinish,woodFinish,rubberPanels,blueMats} from './play-surface.js';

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
  if (name==='green') return tone.ndvi>.07?'turf-green':'rubber-green';
  if (name==='blue') return tone.cls==='teal'?'rubber-teal':'rubber-blue';
  if (name==='red') return 'rubber-red';
  if (name==='grey') return tone.l<125?'rubber-black':'woodchips';
  return loose(region);
}

// The map can identify the material even when the photo is in shadow.
// Keep the observed shade within that family and any secondary zones.
function surfaceFinish(surface,fallback,bed) {
  if (/^(woodchips|wood_chips|bark|mulch|woodchip|wood_mulch|engineered_wood_fiber)$/.test(surface)) return bed?woodFinish(bed):'woodchips';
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
    const hue=/^(blue|red|yellow|orange|purple|teal|pink|green|brown|black)$/.test(color)?color:/^#[\da-f]{6}$/.test(color)?playColour(color.slice(1).match(/../g).map(v=>parseInt(v,16))):null;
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
  const shape={outer:p.outer,holes:p.holes ?? []},frame=rectFrame(shape.outer),area=areaOf(shape);
  const mapped=equipmentOn(shape,tile.vectors.landmarks);
  const base={id:String(p.id),shape,frame,area,finish:surfaceFinish(p.surface,finishOf('none',null,tile.region)),zones:[],blobs:[],hues:{},mapped,region:tile.region,seen:false,canopy:tile.streetPlan?.shade.some(c=>insideShape(c.x,c.z,shape)),...approach(tile,frame,shape)};
  if (frame.hu<3 || frame.hv<2 || area<30) return null;
  const look=patch(tile,frame,frame.hu,frame.hv,STEP);
  // The tile that holds its middle builds everything on it: only that one has the survey of the whole ground.
  base.home=[frame.x,frame.z];
  base.survey=readSurvey(tile.lidar?.grounds?.[base.id],{nearEdge:(x,z)=>depthInside(x,z,shape)<1,tint:look?tintOver(look,frame):undefined});
  const school=area>600 && schoolSite(tile,frame.x,frame.z);
  const marked=/^(asphalt|paved|concrete)$/.test(p.surface);
  if (area>600 && !p.surface) base.finish=school?'asphalt':'turf-green';
  if (marked) base.finish='asphalt';
  if (!look) return base;
  const {cols,rows,n}=look,inside=new Uint8Array(n),fam=new Array(n);
  let total=0;
  const count={};
  for (let o=0;o<n;o++) {
    const [x,z]=frame.at(look.u(o%cols),look.v(Math.floor(o/cols)));
    if (!insideShape(x,z,shape) || !Number.isFinite(look.lum[o])) continue;
    if (base.accessZones.some(q=>insideShape(x,z,q.shape))) continue;
    inside[o]=1;total++;
    const rgb=[look.rgb[o*3],look.rgb[o*3+1],look.rgb[o*3+2]];
    fam[o]=look.lum[o]<30?'dark':family(colourClass(rgb),look.lum[o],look.ndvi[o]);
    count[fam[o]]=(count[fam[o]] ?? 0)+1;
  }
  if (total<60) return base;
  const main=Object.entries(count).filter(([k])=>k!=='dark' && k!=='plant').sort((a,b)=>b[1]-a[1])[0];
  if (!main || main[1]<total*.16) {
    if (count.plant>total*.65) {
      const grass=look.tone((u,v,o)=>inside[o] && fam[o]==='plant');
      if (grass.cls==='green' && grass.ndvi>.2) base.finish=surfaceFinish(p.surface,'turf-green');
    }
    return base;
  }
  const tones={};
  const toneOf=name=>tones[name] ??= look.tone((u,v,o)=>inside[o] && fam[o]===name);
  const mainName=main[0],fill=looseCell(mainName);
  // Grey shadows can outvote either part of a mottled bed separately.
  // Only combine them for material choice, keeping the equipment signal.
  const aggregate=mainName==='grey' && (count.loose ?? 0)+(count.pale ?? 0)>main[1];
  const bed=fill || aggregate?look.tone((u,v,o)=>inside[o] && looseCell(fam[o])):null;
  const ground=fill?bed:toneOf(mainName);
  const finish=bed?rubberPanels(count,total,toneOf) ?? looseFinish(look,fam,bed,tile.region):
    finishOf(mainName,ground,tile.region);
  base.finish=surfaceFinish(p.surface,finish,bed);
  // Exposed granules alone can give the same bright median for an
  // open, pale bed and a warm, partly overgrown one. Keep the material
  // fixed and use the share of pale stone to distinguish the finishes.
  if (base.finish==='peagravel' && bed) {
    if (count.pale>total*.25 && bed.l>160) base.finish='peagravel-light';
    else if (count.plant>total*.2 && !(count.pale>total*.1) && bed.rgb[0]-bed.rgb[2]>18) base.finish='peagravel-brown';
  }
  // Selecting only the pale/loose cells can exclude most of a darker
  // weathered bed. Include neutral greys for shade, never for material.
  if ((base.finish==='woodchips-pale' || base.finish==='woodchips' && !bed) && count.grey>total*.25) {
    const surface=look.tone((u,v,o)=>inside[o] && (looseCell(fam[o]) || fam[o]==='grey'));
    if (surface.l<140 && surface.rgb[0]>surface.rgb[2]+5) base.finish='woodchips-aged';
  }
  base.seen=true;
  if (marked || area>600 && !p.surface && /chips|gravel|playsand|rubber-black/.test(base.finish)) {
    const yard=playBeds(look,inside,shape);
    if (marked || yard && (school || yard.paved>.6) && (yard.pads.length || school && yard.paved>.68)) {
      base.finish='asphalt';
      base.beds=yard?.pads ?? [];
      base.paved=pavement(tile,frame.x,frame.z,look.tone((u,v,i)=>inside[i] && look.ndvi[i]<.16 && Math.abs(look.rgb[3*i]-look.rgb[3*i+2])<26)?.l);
      if (school) {base.school=true;base.games=recessPaint(tile,base,look);}
      for (const pad of base.beds) base.zones.push({shape:pad,finish:'woodchips-blond',name:'loose'});
    }
  }
  // Pick a rectangular inset or a straight walk from the component's
  // principal axes. A canopy is not a hole in the mapped surface.
  for (const name of ['pale','green','blue','red','grey']) {
    if (base.beds) break;
    const walk=name==='pale',min=walk?16:Math.max(72,Math.ceil(total*.06));
    if (fill && name==='blue' || name===mainName || !(count[name]>=min)) continue;
    const mask=Uint8Array.from(fam,(f,o)=>inside[o] && f===name?1:0);
    for (const c of components(mask,cols,rows,STEP,{min,diagonal:false,origin:[-frame.hu,-frame.hv]})) {
      if (c.fill<.62) continue;
      if (walk && (c.long<4 || c.short<1 || c.short>3.5 || c.long<3*c.short)) continue;
      if (!walk && (c.short<3.5 || name==='grey' && toneOf(name).l>115)) continue;
      const [x,z]=frame.at(c.u,c.v),f=makeFrame(x,z,frame.ux*c.ux-frame.uz*c.uz,frame.uz*c.ux+frame.ux*c.uz);
      const hu=c.long/2,hv=walk?Math.min(1.5,Math.max(.75,Math.round(c.area/c.long*4)/8)):c.short/2;
      const inset={outer:f.rect(-hu,-hv,hu,hv),holes:[]};
      const finish=walk?'concrete':finishOf(name,toneOf(name),tile.region);
      if (finish===base.finish) continue;
      for (const q of meet(inset,shape)) {
        if (walk) base.accessZones.push({shape:q,finish,access:true});
        else base.zones.push({shape:q,finish,name});
      }
      if (walk) base.access.push({points:[f.at(-hu,0),f.at(hu,0)],half:hv});
    }
  }
  // Blobs: cells unlike the surface they stand on.
  const mask=new Uint8Array(n);
  for (let o=0;o<n;o++) {
    if (!inside[o] || fam[o]==='plant') continue;
    const [x,z]=frame.at(look.u(o%cols),look.v(Math.floor(o/cols)));
    if (base.accessZones.some(q=>insideShape(x,z,q.shape))) continue;
    const zone=base.zones.find(q=>insideShape(x,z,q.shape));
    if (base.beds && !zone) continue;
    const t=zone && count[zone.name]?toneOf(zone.name):ground;
    const d=Math.hypot(look.rgb[o*3]-t.rgb[0],look.rgb[o*3+1]-t.rgb[1],look.rgb[o*3+2]-t.rgb[2]);
    if (d<34 || depthInside(x,z,shape)<.7) continue;
    mask[o]=1;
  }
  if (mapped.some(m=>m.equipment==='slide')) base.slides=readExposed(look,mask,frame);
  base.blobs=components(mask,cols,rows,STEP,{min:5,origin:[-frame.hu,-frame.hv]}).filter(b=>b.fill>.3 || b.area<40).slice(0,14).map(b=>{
    const [x,z]=frame.at(b.u,b.v);
    let dark=0;
    for (const o of b.cells) if (look.lum[o]<70) dark++;
    // Small solid dark roofs and beams still vote. A broad region of tree
    // shadow must not recolour the entire installation.
    const compact=b.area<=25 && b.fill>.55;
    const hue=blobHue(look,b.cells,b.area<area*.4 && (compact || dark<b.cells.length*.85)?base.hues:null);
    return {x,z,hue,confidence:b.fill*(compact && hue?1:1-dark/b.cells.length),ux:frame.ux*b.ux-frame.uz*b.uz,uz:frame.uz*b.ux+frame.ux*b.uz,long:b.long,short:b.short,area:b.area,dark:dark/b.cells.length};
  });
  // Recover mats after reading the equipment. Their extent must not
  // erase the very clusters they support.
  if (fill && !base.beds && !base.finish.startsWith('rubber')) base.zones.push(...blueMats(look,inside,ground,shape));
  return base;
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

/** The scheme whose roofs, slides and panels best answer the colours seen; a quiet woodland set without evidence. */
export const schemeFor=(hues,unit=0)=>{
  const seen=Object.values(hues).reduce((a,b)=>a+b,0);
  if (!seen) return 1;
  let best=null;
  for (const k of PLAY_SCHEMES) {
    const [posts,,slide,roof,panel,accent]=playSlots[k];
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

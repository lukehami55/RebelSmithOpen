// Puts a chain's recipe on a building recipe: finishes, roof form and accents. Evidence still rules the massing:
// a sloped roof needs slopes in the survey, a coloured one needs that colour in the picture.
import {frontRecipe,generation} from './generation.js';
import {mappedForm} from '../buildings/roof.js';
import {WALL,ROOF,mix,rgb,luminance} from '../buildings/style.js';
import {WALLS,ROOFS,nearest} from '../buildings/palette.js';

const hue=c=>{
  const [r,g,b]=c.map(v=>Math.sqrt(v)),m=Math.max(r,g,b),d=m-Math.min(r,g,b);
  if (d<.06) return null;
  return ((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360;
};
const apart=(a,b)=>Math.abs(((a-b)%360+540)%360-180);

export function brandFinish(p) {
  let r=frontRecipe(p);
  const f=p.finish;
  if (!r) return;
  if (p.kind==='canopy') {
    if (r.fuel) f.fuel={fascia:rgb(r.fuel.fascia),stripe:rgb(r.fuel.stripe),second:r.fuel.second?rgb(r.fuel.second):null,ink:rgb(r.ink),panel:r.panel?rgb(r.panel):null,text:r.text || p.biz?.anchor?.text || r.label};
    return;
  }
  if (p.kind==='hotel') {f.sign={ink:r.ink,panel:r.panel};return;}
  const planes=p.obs?.good?p.obs.planes.filter(q=>q.pitch>11).reduce((s,q)=>s+q.area,0)/p.f.area:null;
  const variant=generation(p,r,planes);
  if (variant) {f.generation=variant;r=frontRecipe(p);}
  const wall=p.b?.facadeColor || p.b?.facadeMaterial?f.pal.wall:r.match?rgb(r.wall[1]):mix(rgb(r.wall[1]),f.pal.wall,.24),trim=rgb(r.trim);
  f.pal={...f.pal,code:p.b?.facadeMaterial?f.pal.code:WALL[r.wall[0]],wall,base:r.base?{code:WALL[r.base[0]],colour:rgb(r.base[1])}:null,accent:rgb(r.accent),coping:trim,
    upper:nearest(WALLS.commercial,mix(wall,[1,1,1],.2)),frame:luminance(wall)>.1?[.05,.048,.045]:[.4,.39,.37]};
  // What the survey and the picture allow.
  const sloped=r.roof==='mansard' || r.roof==='hip';
  const tint=r.tint?rgb(r.tint):null,want=tint && hue(tint),seen=p.tint?.colour && hue(p.tint.colour);
  const agrees=want==null || !p.tint || p.tint.share<.04?null:seen!=null && apart(want,seen)<45;
  f.form=sloped && (planes===null?agrees!==false:planes>.16 || agrees===true)?(planes!==null && planes<.5 || r.roof==='mansard'?'mansard':'hip'):'parapet';
  if (variant==='earlier' || variant==='classic') f.form='mansard';
  if (planes===null) {
    const mapped=mappedForm(p.b);
    if (mapped) f.form=mapped==='flat'?'parapet':mapped;
    else if (p.b?.roofShape==='mansard') f.form='mansard';
  }
  // Behind a coloured skirt the deck is ordinary membrane.
  if (f.form==='mansard') f.roof={colour:ROOFS.membrane[p.seed%3],code:ROOF.membrane};
  // A coloured roof the picture does not show was repainted: take what it shows.
  f.tint=!tint?null:variant==='classic'?tint:want!=null && p.tint?.clear && p.tint.share<.02?nearest(ROOFS.seam,p.seen ?? tint):tint;
}

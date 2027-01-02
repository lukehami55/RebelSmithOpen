// What the game needs to take a building apart, as plain data.
import {WALL} from './style.js';

const WOODEN=new Set(['house','mobilehome','tripledecker','townhouse','garage','shed','strip-garage','apartment','barn']);
/** 'wood'|'brick'|'metal'|'concrete'|'glass': what most of its walls are made of. */
export function materialOf(p) {
  const f=p.finish ?? {},code=f.pal?.code ?? f.code ?? p.style?.code;
  if (p.parts) return p.parts.finish.brick?'brick':p.parts.tower?.style===3?'glass':'concrete';
  if (p.kind==='canopy' || p.kind==='tank') return 'metal';
  if (p.kind==='parking') return 'concrete';
  if (['tower','midrise','office','hotel'].includes(p.kind)) return f.style===3?'glass':f.clad===1?'brick':'concrete';
  if (code===WALL.metal) return 'metal';
  if (code===WALL.brick || code===WALL.stone) return 'brick';
  if (WOODEN.has(p.kind)) return 'wood';
  return code===WALL.lap || code===WALL.batten || code===WALL.shake?'wood':'concrete';
}

/**
 * {id, kind, name, material, height, floors, centre:[x,y,z], box:[x0,y0,z0,x1,y1,z1], ring, base, roof,
 *  colours:{wall,roof} (linear), windows:Float32Array xyz..., certain:{wall,roof, a house's form} 0..1} or null.
 * Wall panels: one per ring edge from `base` to `roof`. Roof panels: the ring itself at `roof`.
 */
export function structureOf(p,id,material,colliders,panes) {
  const body=colliders.filter(c=>c.id===id && !c.steeple && (c.kind==='building' || c.kind==='post'));
  if (!body.length) return null;
  let y0=Infinity,y1=-Infinity,w=Infinity,n=Infinity,e=-Infinity,s=-Infinity;
  for (const c of body) {
    y0=Math.min(y0,c.y0);y1=Math.max(y1,c.y1);
    for (const [x,z] of c.ring ?? [[c.x-c.r,c.z-c.r],[c.x+c.r,c.z+c.r]]) {w=Math.min(w,x);e=Math.max(e,x);n=Math.min(n,z);s=Math.max(s,z);}
  }
  const base=Math.min(y1-1,y0+1),f=p.finish ?? {},ring=p.reg.ring;
  // A dome does not stand for the walls around it.
  if (p.parts) y1=Math.min(y1,base+Math.max(3,p.parts.body));
  return {id,kind:p.kind,trade:p.trade || undefined,name:p.biz?.anchor?.text ?? (p.biz?.tenants?.length===1?p.biz.tenants[0].text:''),material,height:y1-base,floors:Math.max(1,Math.round(p.massing?.floors ?? p.massing?.storeys ?? 1)),
    centre:[(w+e)/2,(base+y1)/2,(n+s)/2],box:[w,y0,n,e,y1,s],ring,base,roof:y1,
    colours:{wall:f.pal?.wall ?? f.colour ?? p.style?.wall ?? [.5,.5,.5],roof:f.roof?.colour && !p.design?f.roof.colour:p.style?.roof ?? [.2,.2,.2]},
    certain:p.certain ?? {wall:0,roof:0},windows:Float32Array.from(panes ?? []),
    look:p.design?{storeys:p.design.storeys,hip:Boolean(p.design.hipped),clad:p.style?.main,year:p.built?.year ?? null,garage:p.design.garage?p.design.garage.side:null,front:p.front}:null};
}

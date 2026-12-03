import {hashString} from '../../core/rng.js';
import {FORM_SIZE} from '../vegetation/species.js';
import {at,clamp,inside,lattice,put,recipe,rect,stableLimit,unit} from './layout.js';
import {HEIGHT,ROWS} from './read-field.js';

export function planField(obs,tile,options={}) {
  const {shape,box}=obs,crop=options.crop ?? obs.crop,yaw=options.yaw ?? obs.yaw;
  const orchard=crop==='orchard',vine=crop==='vineyard',across=options.across ?? obs.across;
  const n=orchard?1:vine?4:ROWS[crop] ?? 12;
  const along=orchard?(options.along ?? obs.along):vine?(options.along ?? obs.along*4)*3:clamp(320/(across*n),14,39);
  const r=recipe(crop,obs.id),gap=options.gaps ?? (orchard?.035:.018),stage=options.growth ?? obs.growth;
  const fields=obs.other ?? [],v=tile.vectors;
  const obstacles=[...(v.woods ?? []),...(v.nearBuildings ?? []),...(v.water ?? []),...(v.golf ?? []),...(v.parking ?? [])].filter(p=>p.box[0]<box[2]+12 && p.box[2]>box[0]-12 && p.box[1]<box[3]+12 && p.box[3]>box[1]-12);
  const fits=(x,z)=>inside(shape,x,z) && !obstacles.some(p=>inside(p,x,z)) && (!obs.cdlOnly || !fields.some(p=>inside(p,x,z)) && tile.cdl?.(x,z)===obs.crop);
  lattice(box,yaw,across*n,along,(x,z)=>{
    if (unit(x,z,11)<gap || !fits(x,z)) return;
    const width=orchard?1:across*(n-.35);
    let len=orchard?1:along*.995;
    // Shorten the last run at a headland, access strip or visible crop boundary.
    const same=(a,b)=>{
      if (!fits(a,b)) return false;
      if (obs.ndvi==null || !tile.imagery) return true;
      const nd=tile.imagery.ndvi(a,b);
      if (nd==null || Math.abs(nd-obs.ndvi)<.22) return true;
      const rgb=tile.imagery.color(a,b);
      return !rgb || Math.abs(rgb[0]*.27+rgb[1]*.58+rgb[2]*.15-obs.luminance)<27;
    };
    while (len>=4 && rect(x,z,yaw,width,len).some(p=>!same(...p))) len*=.62;
    if (orchard?!same(x,z):len<4) return;
    if (orchard) {
      const form=options.form ?? (/pear|pistachio/.test(shape.raw?.trees ?? '')?'linden':'ornamental');
      const h=options.height ?? obs.height ?? clamp(4.1*stage,2,5),rad=Math.min(across,along)*.40*(.9+unit(x,z,1)*.13);
      put(r,'veg:'+form,x,z,unit(x,z,3)*6.28,{sx:rad/FORM_SIZE[form][1],sz:rad/FORM_SIZE[form][1],sy:h/FORM_SIZE[form][0],r:.15,h,tint:[.9,1,.81],margin:rad*.65});
    } else {
      const height=(options.height ?? (vine?1.7:HEIGHT[crop]))*stage;
      put(r,vine?(options.trellis==='double' || shape.raw?.trellis==='double'?'vineDoubleBlock':'vineBlock'):crop,x,z,yaw,{sx:vine?across/3:across,sy:height,sz:len,open:true,trellisRows:vine?4:0,box:undefined,h:height,foot:[width,len],margin:.3});
    }
  },obs.phase ?? [0,0]);
  return r;
}

export function planPivot(o,options={}) {
  const r=recipe('pivot',o.id),height=options.height ?? 3.8;
  let yaw=options.yaw ?? hashString(String(o.id))/4294967296*Math.PI*2;
  // A sector may have only a quarter turn of irrigated ground.
  if (o.shape) for (let k=0;k<32;k++,yaw+=Math.PI/16) if ([.25,.55,.9].every(f=>inside(o.shape,...at(o.x,o.z,yaw,0,o.r*f)))) break;
  const count=options.count ?? clamp(Math.round(o.r/48),1,16),length=options.length ?? (o.r-4)/count;
  put(r,'pivotHead',o.x,o.z,yaw,{r:1,h:height,sy:height/3.8});
  for (let i=0;i<count;i++) {
    const mid=at(o.x,o.z,yaw,0,(i+.5)*length),end=at(o.x,o.z,yaw,0,(i+1)*length);
    put(r,'pivotSpan',...mid,yaw,{sy:height/3.8,sz:length/48,open:true,bridgeLength:length});
    put(r,'pivotTower',...end,yaw,{sy:height/3.8,box:[1.9,.42],h:height});
  }
  put(r,'endGun',...at(o.x,o.z,yaw,0,count*length),yaw,{dy:height,open:true});
  return r;
}
export function limitFields(recipes) {
  const limited=stableLimit(recipes.flatMap(r=>r.pieces),192,23),keep=new Set(limited);
  for (const r of recipes) r.pieces=r.pieces.filter(p=>keep.has(p));
}

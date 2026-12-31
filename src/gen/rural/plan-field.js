import {grow,boundsOf} from '../recreation/geometry.js';
import {fieldRuns} from './field-runs.js';
import {hashString} from '../../core/rng.js';
import {FORM_SIZE,treeHabitat} from '../vegetation/species.js';
import {area,at,clamp,inside,lattice,put,recipe,rect,touches,unit,unitAt} from './layout.js';
import {HEIGHT,ROWS} from './read-field.js';

export function planField(obs,tile,options={}) {
  const {shape,box}=obs,crop=options.crop ?? obs.crop,yaw=options.yaw ?? obs.yaw;
  const r=recipe(crop,obs.id);
  // Unknown and fallow parcels have a ground finish only. So has hay: it lies in rows a few days of the year, in curves as the machine went,
  // and what the photo seemed to say of rows was wrong each time on sixteen fields read by eye first.
  if (/^(bare|farmland|pasture|hay)$/.test(crop) && !options.crop) return r;
  const orchard=crop==='orchard',vine=crop==='vineyard',across=options.across ?? obs.across;
  const n=orchard?1:vine?4:ROWS[crop] ?? 6;
  const along=orchard?(options.along ?? obs.along):vine?(options.along ?? obs.block?.along ?? 12):Math.max(8,49/(across*n));
  const gap=options.gaps ?? (orchard?.015:0),stage=options.growth ?? obs.growth;
  const fields=obs.other ?? [],v=tile.vectors;
  const obstacles=[...(v.woods ?? []),...(v.nearBuildings ?? []),...(v.water ?? []),...(v.golf ?? []),...(v.parking ?? [])].filter(p=>p.box[0]<box[2]+12 && p.box[2]>box[0]-12 && p.box[1]<box[3]+12 && p.box[3]>box[1]-12);
  // Windbreaks often run down the middle of one coarse survey parcel.
  const rows=(v.treeRows ?? []).map(points=>({points,width:4}));
  for (const [x,z,t] of v.trees ?? []) {
    const d=clamp(t?.radius ?? 2,1,5)*1.5;
    if (ownsNear(box,x,z,d)) obstacles.push(area(rect(x,z,0,d,d)));
  }
  for (const road of [...(v.roads ?? []),...(v.paths ?? []),...rows]) {
    if (road.bridge || road.tunnel || !road.points || road.box && !touches(road.box,box,8)) continue;
    const width=clamp(parseFloat(road.width) || (/track|service/.test(road.cls)?4:6),2,18);
    for (let j=1;j<road.points.length;j++) {
      const [x,z]=road.points[j-1],[a,b]=road.points[j],dx=a-x,dz=b-z;
      if (!touches([Math.min(x,a),Math.min(z,b),Math.max(x,a),Math.max(z,b)],box,width)) continue;
      obstacles.push(area(rect((x+a)/2,(z+b)/2,Math.atan2(dx,dz),width,Math.hypot(dx,dz)+.5)));
    }
  }
  // Inset the actual parcel (including holes), never the tile window.
  // Without a measured block, leave cross alleys on a world lattice.
  const plots=obs.block?grow(shape,-3.5).map(p=>({...p,box:boundsOf(p.outer)})):[shape];
  if (!plots.length) return r;
  if (obs.block && !obs.block.cover) {
    const c=Math.cos(yaw),s=Math.sin(yaw),span=box[2]-box[0]+box[3]-box[1]+32;
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2,mid=x*s+z*c;
    for (let j=Math.ceil((mid-span/2-90)/180);j*180+90<=mid+span/2;j++) {
      obstacles.push(area(rect(...at(x,z,yaw,0,j*180+90-mid),yaw,span,5)));
    }
  }
  if (!orchard) {
    for (const plot of plots) fieldRuns(r,{...obs,shape:plot},tile,{crop,yaw,across,along,obstacles:[...obstacles,...fields],gap,
      height:(options.height ?? (vine?obs.block?.height ?? 1.7:HEIGHT[crop]))*stage,trellis:options.trellis ?? shape.raw?.trellis});
    return r;
  }
  // Where crowns touch along a row, the exposed width matters more
  // than the area of a circle. Compensate for open tips on the canopy.
  const cover=obs.block?.cover;
  const radius=cover?Math.max(Math.sqrt(cover*across*along/Math.PI),cover*across*.68):Math.min(across,along)*.4;
  const fits=(x,z)=>plots.some(p=>inside(p,x,z)) && !obstacles.some(p=>inside(p,x,z)) && !fields.some(p=>inside(p,x,z));
  lattice(box,yaw,across*n,along,(x,z)=>{
    if (unitAt(tile?.origin,x,z,11)<gap || !fits(x,z) || tile.region && !treeHabitat(tile,x,z)) return;
    const form=options.form ?? obs.block?.form ?? (/pear|pistachio/.test(shape.raw?.trees ?? '')?'linden':'ornamental');
    const h=options.height ?? obs.height ?? (obs.block?obs.block.height*stage:null) ?? clamp(4.1*stage,2,5),rad=radius*(.9+unitAt(tile?.origin,x,z,1)*.13);
    put(r,'veg:'+form,x,z,unitAt(tile?.origin,x,z,3)*6.28,{sx:rad/FORM_SIZE[form][1],sz:rad/FORM_SIZE[form][1],sy:h/FORM_SIZE[form][0],r:.15,h,tint:obs.block?.tint ?? [.9,1,.81],margin:rad*.65});
  },obs.phase ?? [0,0]);
  return r;
}

const ownsNear=([w,n,e,s],x,z,d)=>x>=w-d && x<=e+d && z>=n-d && z<=s+d;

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

import {farmObjects} from './read-farm.js';
import {beachFurniture} from './read-coast.js';
import {centroid} from '../recreation/geometry.js';
import {sitesOf} from '../../data/sites.js';
import {axis,at,inside,owns,sampleLight,subset,touches,unit} from './layout.js';

const daylight=(l,x,z)=>[l(x,z),l(x+1,z),l(x-1,z),l(x,z+1),l(x,z-1)].reduce((a,b)=>a+b,0)/5;
// Harvested bales have similarly sized, isolated straw-coloured dots repeated in one line.
export function baleDots(photo,shape,box) {
  if (!photo) return [];
  // Read past the tile, so that a line of bales across its edge is one line in both.
  const light=sampleLight(photo),step=1.75,reach=40,dots=[],rgb=[0,0,0],[w,n,e,s]=box.map((v,k)=>k<2?Math.max(v-reach,shape.box[k]):Math.min(v+reach,shape.box[k]));
  for (let z=Math.ceil(n/step)*step;z<s;z+=step) for (let x=Math.ceil(w/step)*step;x<e;x+=step) {
    const c=photo.color(x,z,rgb);
    if (!c || c[0]<132 || c[0]-c[2]<23) continue;
    const l=light(x,z);
    if ([[-2,0],[2,0],[0,2],[0,-2]].some(([u,v])=>!(light(x+u,z+v)<l-16)) || !inside(shape,x,z)) continue;
    dots.push([x,z]);
    if (dots.length>1500) return []; // speckle, not bales
  }
  const near=(x,z,r)=>dots.filter(([a,b])=>Math.abs(a-x)<r && Math.abs(b-z)<r);
  return dots.filter(([x,z])=>owns(box,x,z) && near(x,z,9).length<4 && near(x,z,28).some(([a,b])=>{
    const dx=a-x,dz=b-z,d=dx*dx+dz*dz;
    return d>=25 && d<784 && dots.some(([p,q])=>Math.hypot(p-x+dx,q-z+dz)<step*1.1);
  }));
}
export function readMinor(tile) {
  const out=beachFurniture(tile),light=sampleLight(tile.imagery),bounds=tile.bounds,v=tile.vectors;
  for (const p of sitesOf(tile,'farm','allotments','camp')) {
    if (!touches(p.box,bounds,10)) continue;
    const kind=p.kind==='farm'?p.cls:p.kind;
    if (!['farmyard','paddock','animal_keeping','allotments','camp'].includes(kind)) continue;
    if (p.point && kind==='camp' && p.cls==='camp_pitch') {out.push({kind,cls:p.cls,id:p.id,slots:[{x:p.point[0],z:p.point[1],yaw:0}],confidence:1});continue;}
    if (!p.outer) continue;
    const f=axis(p),box=subset(bounds,p.box),slots=[];
    if (kind==='farmyard') for (const b of tile.buildingPlan?.buildings ?? []) {
      if (!b.owned || b.kind!=='tank' || !b.f?.round) continue;
      const [x,z]=centroid(b.reg.ring),r=Math.sqrt(b.f.area/Math.PI),top=b.f.height || (b.f.area<90?r*4.2:r*1.3);
      if (top>r*2.6 || !inside(p,x,z) || (v.landmarks ?? []).some(l=>/silo|storage_tank/.test(l.kind) && touches(l.box,[x,z,x,z],r+1))) continue;
      out.push({kind:'binFittings',id:b.id,x,z,r,h:Math.max(2.5,Math.min(30,top)-r*.18),ring:b.reg.ring,confidence:.96});
    }
    const livestock=/livestock|animal|cattle|dairy/i.test(JSON.stringify(p.raw)) || /paddock|animal/.test(kind);
    if (/paddock|animal_keeping/.test(kind) || livestock && p.raw?.fenced==='yes') out.push({id:p.id,kind:'corral',shape:p,yaw:f.yaw,confidence:.93});
    if (kind!=='allotments' && kind!=='camp' && tile.imagery) {
      const equipment=farmObjects(tile,p,livestock);
      if (equipment.length) out.push({id:p.id,kind,slots:equipment,livestock,confidence:.79});
    }
    if (kind==='allotments') out.push({kind,id:p.id,shape:p,...f,confidence:1});
    else if (kind==='camp' && p.cls==='camp_pitch') out.push({kind,id:p.id,cls:p.cls,slots:[f],confidence:1});
    else if (tile.imagery) {
      const step=kind==='camp'?12:10;
      for (let z=Math.ceil(box[1]/step)*step;z<box[3];z+=step) for (let x=Math.ceil(box[0]/step)*step;x<box[2];x+=step) {
        if (!inside(p,x,z) || (v.nearBuildings ?? []).some(b=>inside(b,x,z)) || (v.water ?? []).some(w=>inside(w,x,z))) continue;
        if(kind!=='camp' && !(v.nearBuildings??[]).some(b=>touches(b.box,[x,z,x,z],26)))continue;
        const l=daylight(light,x,z),ndvi=tile.imagery.ndvi(x,z);
        if (kind==='camp') {
          if (!(l>100 && ndvi<.17 && [-1,1].every(s=>tile.imagery.ndvi(...at(x,z,f.yaw,s*5,0))>.17))) continue;
        } else if (!(l>85 && ndvi<.19)) continue;
        if (!slots.some(q=>Math.hypot(q.x-x,q.z-z)<step*1.4)) slots.push({x,z,yaw:f.yaw,bright:l>163});
      }
      if (kind==='camp' && slots.length) out.push({id:p.id,kind,cls:p.cls,livestock:/livestock|animal|cattle|dairy/i.test(JSON.stringify(p.raw)) || /paddock|animal/.test(kind),slots:slots.sort((a,b)=>unit(a.x,a.z,11)-unit(b.x,b.z,11)).slice(0,kind==='camp'?14:6),confidence:.73});
      if (kind==='farmyard') {
        // A round unmodelled roof with a radial rim and a sunlit central cone.
        for (const q of slots) for (const r of [3,4.5,6]) {
          const rays=Array.from({length:12},(_,k)=>k*Math.PI/6),core=daylight(light,q.x,q.z);
          if (!(core>154 && rays.filter(a=>light(q.x+Math.cos(a)*r*.75,q.z+Math.sin(a)*r*.75)>core-23 && light(q.x+Math.cos(a)*(r+1.5),q.z+Math.sin(a)*(r+1.5))<core-32).length>=10)) continue;
          if (!(v.landmarks ?? []).some(l=>/silo|storage_tank/.test(l.kind) && touches(l.box,[q.x,q.z,q.x,q.z],r+6)) && !(v.nearBuildings ?? []).some(b=>touches(b.box,[q.x,q.z,q.x,q.z],r+1))) out.push({kind:'bin',id:p.id,...q,r,confidence:.82});
          break;
        }
      }
    }
  }
  const cemeteries=sitesOf(tile,'cemetery'),airfields=sitesOf(tile,'airport'),farmyards=sitesOf(tile,'farm').filter(p=>p.cls==='farmyard');
  for (const p of cemeteries.length || airfields.length || farmyards.length || v.sand?.length?v.places ?? []:[]) {
    const category=p.category ?? '',point=p.point ?? (Number.isFinite(p.x)?[p.x,p.z]:null);
    if (!point) continue;
    const label=category+' '+(p.name ?? '');
    const beacon=/airport beacon|aerodrome[_ ]beacon|rotating beacon/i.test(label) && airfields.some(s=>s.outer && inside(s,...point));
    const pump=/windpump|windmill[_ ]pump/i.test(label) && farmyards.some(s=>s.outer && inside(s,...point));
    if (beacon || pump) out.push({id:p.id,kind:beacon?'aerodrome_beacon':'windpump',x:point[0],z:point[1],yaw:0,confidence:.95});
    const cemetery=/columbarium|mausoleum|flag ?(pole|plaza)|avenue of flags|memorial bench/i.test(label) && cemeteries.find(s=>s.outer && inside(s,...point));
    if (cemetery && !v.nearBuildings?.some(b=>inside(b,...point))) {
      const text=category+' '+(p.name ?? ''),kind=/columbarium/i.test(text)?'columbarium':/mausoleum/i.test(text)?'mausoleum':/flag ?(pole|plaza)|avenue of flags/i.test(text)?'flag':/memorial bench/i.test(text)?'bench':null;
      if (kind && !(kind==='flag' && v.landmarks?.some(l=>l.kind==='flagpole' && touches(l.box,[...point,...point],7)))) out.push({id:p.id,kind,x:point[0],z:point[1],yaw:0,confidence:.9});
    }
    if (/lifeguard/.test(category) && (v.sand ?? []).some(s=>inside(s,...point))) out.push({kind:'lifeguard',id:p.id,x:point[0],z:point[1],yaw:0,confidence:1});
  }
  for (const l of v.landmarks ?? []) if (l.point && /^(mausoleum|columbarium|aerodrome_beacon|windpump)$/.test(l.kind)) out.push({id:l.id,kind:l.kind,x:l.point[0],z:l.point[1],yaw:0,confidence:1});
  return out;
}

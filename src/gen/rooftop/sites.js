import {sitesOf} from '../../data/sites.js';
import {frame,orientedBox,inside} from '../buildings/poly.js';
import {decompose} from '../buildings/wings.js';
import {clamp,hits,bounds,crosses,rectangle,fits,contains,owns,overlapsRect} from './geometry.js';
import {serviceTint} from './equipment.js';
import {piece} from './recipe.js';
import {pale} from './read.js';
import {directions,readBands,bandLength} from './read-rows.js';
import {join} from '../recreation/geometry.js';
import {planeOf} from '../recreation/grade.js';

const centre=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];
const boxShape=b=>({outer:[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],holes:[]});
const outline=(outer,holes=[])=>({outer,holes,box:bounds(outer)});
function protectedAt(tile,r) {
  const box=bounds(r);
  for (const shapes of [tile.vectors.nearBuildings,tile.vectors.parking,tile.vectors.pitches,tile.vectors.water]) for (const s of shapes ?? []) {
    if (!hits(s.box,box)) continue;
    if (r.some(q=>contains(s.outer,s.holes ?? [],...q)) || s.outer.some(q=>inside(...q,r))) return true;
    for (const ring of [s.outer,...(s.holes ?? [])]) if (ring.some((a,i)=>r.some((b,j)=>crosses(a,ring[(i+1)%ring.length],b,r[(j+1)%r.length])))) return true;
  }
  return false;
}
function claim(tile,ring,pad=false) {
  const s=outline(ring);(tile.kitOutlines ??=[]).push(s);
  if (pad) (tile.kitPads ??=[]).push({outline:s,plane:planeOf(tile.rawHeight,ring,0),ease:1.2});
}

// A nursery parcel alone may be open ground. For unnamed mapped roofs require a
// pale long span and another pale span beside it, on the same axis.
export function nurseryRoof(tile,p,farms,neighbours) {
  if (!tile.imagery || !farms.length || p.b.kind && !['yes','building','farm_auxiliary','agricultural','shed','barn','commercial','industrial'].includes(p.b.kind)) return false;
  const {cx,cz,angle,box}=p.reg,w=box[2]-box[0],d=box[3]-box[1],axis=angle+(w<d?Math.PI/2:0);
  if (Math.max(w,d)<12 || Math.max(w,d)<2.3*Math.min(w,d) || !farms.some(s=>owns(s.box,cx,cz) && contains(s.outer,s.holes ?? [],cx,cz))) return false;
  const white=q=>{
    const f=frame(q.reg.cx,q.reg.cz,q.reg.angle),[u,v,a,b]=q.reg.box;
    let count=0;
    for (const i of [.23,.5,.77]) for (const j of [.25,.75]) {
      const spot=f.world(u+(a-u)*i,v+(b-v)*j),c=tile.imagery.color(...spot);
      if (c && pale(c) && (tile.imagery.ndvi?.(...spot) ?? 0)<.17) count++;
    }
    return count>=5;
  };
  return white(p) && neighbours.some(q=>{
    if (q===p || Math.hypot(q.reg.cx-cx,q.reg.cz-cz)>70) return false;
    const [a,b,c,d]=q.reg.box,W=c-a,D=d-b,angle=q.reg.angle+(W<D?Math.PI/2:0);
    return Math.max(W,D)>2*Math.min(W,D) && Math.abs(Math.sin(angle-axis))<.13 && white(q);
  });
}
export function glassBays(p,im=null) {
  const f=frame(p.reg.cx,p.reg.cz,p.reg.angle),g=p.reg;
  const rects=p.reg.orthogonal?decompose(g.local)?.wings?.map(q=>q.rect):null;
  const out=[];
  for (const r of rects?.length?rects:[g.box]) {
    const [x,z]=f.world(...centre(r)),wu=r[2]-r[0],dv=r[3]-r[1],len=Math.max(wu,dv),w=Math.min(wu,dv);
    const angle=f.angle+(wu>dv?Math.PI/2:0),holes=p.b.holes ?? [];
    let scale=1;
    while (scale>.25 && !fits(x,z,w*scale,len*scale,angle,g.ring,holes,-.03)) scale-=.04;
    if (scale<=.25) continue;
    const bays=clamp(Math.round(w*scale/6),1,32),width=w*scale/bays;
    const cold=width<3 && len<14,height=clamp(p.b.height || p.obs?.ridge || (cold?.85:width*.56),cold?.65:1.5,7.5);
    const sample=im?.color(x,z),shade=sample && Math.max(...sample)<102 && Math.max(...sample)-Math.min(...sample)<34 && (im.ndvi?.(x,z) ?? 0)<.22;
    const roof=p.b.roofShape,form=cold || bays>1 || roof==='gabled'?'gable':roof==='round'?'tunnel':p.seed%3?'gothic':'tunnel';
    out.push({x,z,bays,width,length:len*scale,height,angle,form,glazing:shade?'shade':bays>1?'glass':'poly',doors:!cold,vents:!cold && w>=4 && len>12});
  }
  return out;
}

// One mapped power plant or generator can arrive in overlapping vector-tile fragments.
function solarSites(tile) {
  const groups=new Map(),out=[];
  for (const site of sitesOf(tile,'solar')) if (site.outer) {
    const key=site.id || site; if (!groups.has(key)) groups.set(key,[]);groups.get(key).push(site);
  }
  for (const group of groups.values()) {
    if (group.length===1) out.push(group[0]);
    else for (const shape of join(group)) out.push({...group[0],...shape,box:bounds(shape.outer)});
  }
  return out;
}
export function planSites(tile) {
  const mapped=solarSites(tile),farm=[...sitesOf(tile,'farm','nursery').filter(s=>s.outer),...(tile.vectors.farmland ?? [])];
  const panels=[],glass=[],equipment=[],fieldKeys=new Set();
  const ground=(x,z,o)=>{panels.push({x,z,...o});};
  const inverter=(x,z,angle)=>{
    equipment.push(piece('inverter',x,z,3.6,2,2.3,angle,{base:true,tint:serviceTint(x,z)}));
    const outer=rectangle(x,z,4,3,angle);claim(tile,outer,true);
    (tile.kitRegions ??=[]).push({kind:'court',outer,holes:[],finish:'concrete'});
  };
  const addGlass=o=>{
    const r=rectangle(o.x,o.z,o.width*o.bays,o.length,o.angle);
    if (protectedAt(tile,r) || glass.some(q=>overlapsRect({x:o.x,z:o.z,w:o.width*o.bays,d:o.length,angle:o.angle},{x:q.x,z:q.z,w:q.width*q.bays,d:q.length,angle:q.angle}))) return;
    glass.push(o);claim(tile,r,true);
  };
  const tileBox=tile.bounds,pad=22,near=tileBox.map((v,i)=>i<2?v-pad:v+pad);
  const extentArea=s=>(s.box[2]-s.box[0])*(s.box[3]-s.box[1]);
  const accepted=[];
  for (const s of mapped.sort((a,b)=>extentArea(b)-extentArea(a) || String(a.id).localeCompare(String(b.id)))) {
    if (!hits(s.box,near)) continue;
    // A mapped generator can sit on a roof or over parking. Its host supplies
    // the mounting plane and supports. Do not fence its projected ground area.
    const mid=centre(s.box);
    const overHost=[...(tile.vectors.nearBuildings ?? []),...(tile.vectors.parking ?? [])].some(b=>
      hits(b.box,s.box) && contains(b.outer,b.holes ?? [],...mid) &&
      s.outer.every(([x,z])=>contains(b.outer,b.holes ?? [],x*.98+mid[0]*.02,z*.98+mid[1]*.02)));
    if (overHost) continue;
    if (accepted.some(o=>o.id===s.id && o.box[0]<=s.box[0]+.1 && o.box[1]<=s.box[1]+.1 && o.box[2]>=s.box[2]-.1 && o.box[3]>=s.box[3]-.1)) continue;
    accepted.push(s);
    const key=s.box.map(Math.round).join(',');if (fieldKeys.has(key)) continue;fieldKeys.add(key);
    const ob=orientedBox(s.outer),narrow=ob.d<9 && ob.w>ob.d*2.5;
    const rowSites=mapped.filter(q=>q!==s && q.box[0]>=s.box[0] && q.box[2]<=s.box[2] && q.box[1]>=s.box[1] && q.box[3]<=s.box[3] && (q.box[2]-q.box[0])*(q.box[3]-q.box[1])<(s.box[2]-s.box[0])*(s.box[3]-s.box[1])*.65);
    const plant=s.cls==='plant' || s.raw?.power==='plant';
    const generators=plant && mapped.some(q=>q!==s && (q.cls==='generator' || q.raw?.power==='generator') && hits(q.box,s.box));
    const tracker=/track/i.test(JSON.stringify(s.raw ?? {})),axis=narrow?ob.angle:tracker?Math.PI/2:0,angle=axis+(Math.cos(axis)<0?Math.PI:0);
    const f=narrow?frame(ob.cx,ob.cz,angle):frame(0,0,angle),box=bounds(s.outer.map(q=>f.local(...q))),region=bounds(boxShape(near).outer.map(q=>f.local(...q)));
    const length=Math.min(ob.w,narrow?24:25.6),depth=narrow?ob.d*.92:3.55,spacing=tracker?7.1:6.3;
    const du=narrow?(box[2]-box[0])/Math.max(1,Math.ceil(ob.w/24)):length+.24,dv=narrow?ob.d:spacing;
    const u0=narrow?box[0]:Math.floor(box[0]/du)*du,v0=narrow?box[1]:Math.floor(box[1]/dv)*dv;
    const nx=Math.ceil((box[2]-u0)/du),nz=narrow?1:Math.ceil((box[3]-v0)/dv),w=Math.min(length,du-.16);
    for (let j=Math.max(0,Math.floor((region[1]-v0)/dv));!generators && j<Math.min(nz,Math.ceil((region[3]-v0)/dv));j++)
      for (let i=Math.max(0,Math.floor((region[0]-u0)/du));i<Math.min(nx,Math.ceil((region[2]-u0)/du));i++) {
        const [x,z]=f.world(u0+du*(i+.5),v0+dv*(j+.5));
        if (!owns(near,x,z) || rowSites.some(q=>contains(q.outer,q.holes ?? [],x,z)) || !fits(x,z,w,depth,angle,s.outer,s.holes ?? [],narrow?0:1)) continue;
        const reserve=!narrow && nx>=3 && nz>=4 && j%32===2 && i%24===1,r=rectangle(x,z,w,depth,angle);
        if (protectedAt(tile,r)) continue;
        if (reserve) inverter(x,z,angle);
        else ground(x,z,{w,d:depth,angle,cols:w>16?24:12,rows:2,blue:false,height:tracker?1.65:1.3,tilt:tracker?9:19,mount:'rack'});
      }
    if (!narrow && ob.w>30 && ob.d>15 && (plant || !mapped.some(q=>q!==s && (q.cls==='plant' || q.raw?.power==='plant') && hits(q.box,s.box)))) {
      if (!generators) (tile.kitOutlines ??=[]).push(outline(s.outer,s.holes ?? []));
      for (let k=0;k<s.outer.length;k++) {
        const a=s.outer[k],b=s.outer[(k+1)%s.outer.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.ceil(l/8);
        if (!l || !hits(bounds([a,b]).map((v,i)=>i<2?v-1:v+1),near)) continue;
        for (let i=0;i<n;i++) {
          if (!k && i===(n>>1)) continue;
          const t=(i+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t;
          if (owns(near,x,z)) equipment.push(piece('fence',x,z,l/n,1.9,.12,Math.atan2(dz,dx),{base:true}));
        }
      }
    }
  }
  // Stable 48 m blocks, sampled with a halo. The photo supplies the row phase.
  // Farm boundaries only constrain a nursery observation, never fill a farm with tunnels.
  if (tile.imagery) for (let j=Math.floor(near[1]/48);j<=Math.floor(near[3]/48);j++) for (let i=Math.floor(near[0]/48);i<=Math.floor(near[2]/48);i++) {
    const x=(i+.5)*48,z=(j+.5)*48,cell=[x-24,z-24,x+24,z+24];
    if (mapped.some(s=>contains(s.outer,s.holes ?? [],x,z))) continue;
    const ag=farm.find(s=>owns(s.box,x,z) && contains(s.outer,s.holes ?? [],x,z));
    if (protectedAt(tile,rectangle(x,z,12,12))) continue;
    const dir=ag?[orientedBox(ag.outer).angle,...directions]:directions;
    const solar=readBands(tile.imagery,x,z,dir),result=solar ?? (ag && readBands(tile.imagery,x,z,dir,'glass'));
    if (!result) continue;
    const f=frame(x,z,result.angle);
    for (const b of result.bands) {
      const length=bandLength(tile.imagery,f,b.v,solar?'solar':'glass',solar?36:22);
      const [cx,cz]=f.world(length.u,b.v);if (!owns(cell,cx,cz) || length.length<12) continue;
      if (solar) {
        // Clip the photo strip to this scan block. Rows in the next block carry on
        // from its edge, leaving only the normal joint between tables.
        const d=b.width*.88,edge=24,axis=[f.c,f.s],at=[-f.s*b.v,f.c*b.v];
        let lo=-length.left,hi=length.right;
        for (let k=0;k<2;k++) {
          const reach=edge-Math.abs(axis[1-k])*d/2;
          if (Math.abs(axis[k])<.001) {if (Math.abs(at[k])>reach) hi=lo;continue;}
          const a=(-reach-at[k])/axis[k],b=(reach-at[k])/axis[k];
          lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
        }
        const run=hi-lo;if (run<5.8) continue;
        const count=Math.ceil(run/26.5),w=run/count-.16;
        for (let k=0;k<count;k++) {
          const [tx,tz]=f.world(lo+(k+.5)*run/count,b.v),r=rectangle(tx,tz,w,d,f.angle);
          if (protectedAt(tile,r) || mapped.some(s=>contains(s.outer,s.holes ?? [],tx,tz))) continue;
          if (i%4===0 && j%4===0 && b===result.bands[0] && !k) inverter(tx,tz,f.angle);
          else {ground(tx,tz,{w,d,angle:f.angle+(f.c<0?Math.PI:0),cols:w>17?24:12,rows:2,blue:true,height:1.3,tilt:15,mount:'rack'});claim(tile,r);}
        }
        // A fence follows confirmed row ends. Crops or a gap inside the array do
        // not provide a boundary unless two other ends line up with this one.
        for (const side of [-1,1]) {
          const end=side<0?lo:hi,reach=side<0?length.left:length.right;
          if (reach>31 || Math.abs(Math.abs(end)-reach)>1 || reach<6) continue;
          const neighbours=result.bands.filter(q=>q!==b && Math.abs(q.v-b.v)<result.pitch*2.3);
          const aligned=neighbours.filter(q=>{const line=bandLength(tile.imagery,f,q.v,'solar',36);return Math.abs((side<0?line.left:line.right)-reach)<2.5;});
          const [fx,fz]=f.world(end+side*2.5,b.v);
          if (aligned.length>=2 && owns(cell,fx,fz)) equipment.push(piece('fence',fx,fz,result.pitch,1.9,.12,f.angle+Math.PI/2,{base:true}));
        }
      } else if (b.width>=2 && fits(cx,cz,length.length,b.width,f.angle,ag.outer,ag.holes ?? [],.3)) {
        const width=clamp(b.width,2,9);
        addGlass({x:cx,z:cz,width,bays:1,length:length.length,height:width<3.1?.95:Math.min(4,width*.55),angle:f.angle+Math.PI/2,form:width<3.1?'gable':'tunnel',glazing:'poly',doors:width>=3.1,vents:width>=5});
      }
    }
  }
  return {panels,glass,equipment};
}

// Goods stored in the open beside halls: what the laser survey saw standing on bare ground in an industrial zone, away from mapped parking.
// Each thing takes the size and direction it was seen with; what it is, only its size and the trade next door can say.
import {contains,overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {lineDistance,rectFrame,ringDistance,insideShape} from '../recreation/geometry.js';

const NEAR=60,CAR=[3.6,6.2,1.4,2.7]; // metres from a hall; the size of a car, which is the lots' business
const WORK=/^(industrial|works|depot|port|warehouse|storage)$/,HALL=/warehouse|industrial|manufacture|factory|hangar/;
const TRADES=[[/pipe|plumb|steel|metal|iron|rebar|tube/,'pipes'],[/lumber|timber|wood|truss|millwork|roofing|building_supply|fenc/,'lumber'],[/contain|storage|moving|freight|port/,'crate']];

const frames=new WeakMap(),trades=new WeakMap(),kept=(map,b,make)=>{if (!map.has(b)) map.set(b,make());return map.get(b);};

const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
/** Does the photograph show something there too, unlike the open ground round it? */
function shown(im,cells,xs,zs,on,box,cols,rows) {
  const ground=[],x0=Math.min(...xs)-6,x1=Math.max(...xs)+6,z0=Math.min(...zs)-6,z1=Math.max(...zs)+6;
  for (let x=x0;x<=x1;x+=1.5) for (let z=z0;z<=z1;z+=1.5) {
    const i=Math.floor(x-box[0]),j=Math.floor(z-box[1]),c=i>=0 && j>=0 && i<cols && j<rows && !on(j*cols+i)?im.color(x,z):null;
    if (c) ground.push(lum(c));
  }
  if (ground.length<12) return false;
  ground.sort((a,b)=>a-b);
  const mid=ground[ground.length>>1],spread=Math.max(9,(ground[Math.floor(ground.length*.8)]-ground[Math.floor(ground.length*.2)])*.8);
  let other=0;
  for (let k=0;k<cells.length;k++) {const c=im.color(xs[k],zs[k]);if (c && Math.abs(lum(c)-mid)>spread) other++;}
  return other>cells.length*.5;
}

/** -> [{key,x,z,yaw,w,l,h,colour,yard}] */
export function readYards(tile) {
  const seen=tile.lidar?.vehicles,im=tile.imagery,v=tile.vectors;
  if (!seen || !im?.ndvi || !((tile.lidar.stats?.density ?? 0)>=1)) return [];
  const inner=tile.bounds,box=seen.bounds,{cols,rows,car,tall,bare}=seen;
  const zones=[...(v.zones ?? []),...(v.sites ?? []).filter(q=>q.kind==='industrial')].filter(z=>z.outer && WORK.test(z.kind) && overlaps(z.box,inner));
  const built=(v.nearBuildings ?? []).filter(b=>overlaps(b.box,inner,NEAR)),halls=built.filter(b=>b.area>350 && (HALL.test(b.kind ?? '') || zones.some(z=>insideShape((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2,z))));
  if (!halls.length) return [];
  const other=[...(v.parking ?? []),...(v.sites ?? []).filter(q=>/^(quarry|wastewater|substation|railyard|construction|solar)$/.test(q.kind)),...(v.water ?? []),...(v.pitches ?? [])].filter(q=>q.outer && overlaps(q.box,inner,4));
  const roads=[...(v.roads ?? []),...(v.rails ?? [])].filter(r=>r.points?.length>1 && !r.tunnel && overlaps(r.box ?? inner,inner,4));
  const allowed=(x,z)=>halls.some(b=>x>b.box[0]-NEAR && x<b.box[2]+NEAR && z>b.box[1]-NEAR && z<b.box[3]+NEAR && ringDistance(x,z,b.outer)<NEAR) &&
    (zones.some(q=>insideShape(x,z,q)) || halls.some(b=>HALL.test(b.kind ?? '') && ringDistance(x,z,b.outer)<30)) && !other.some(q=>insideShape(x,z,q));
  const on=k=>car[k]+tall[k]>0,done=new Uint8Array(cols*rows),out=[];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const first=j*cols+i;
    if (done[first] || !on(first)) continue;
    const cells=[first];
    done[first]=1;
    for (let k=0;k<cells.length;k++) {
      const c=cells[k],a=c%cols,b=(c-a)/cols;
      for (let dj=-1;dj<=1;dj++) for (let di=-1;di<=1;di++) {
        const q=(b+dj)*cols+a+di;
        if (a+di>=0 && a+di<cols && b+dj>=0 && b+dj<rows && !done[q] && on(q)) {done[q]=1;cells.push(q);}
      }
    }
    if (cells.length<4 || cells.length>900) continue;
    const xs=cells.map(c=>box[0]+c%cols+.5),zs=cells.map(c=>box[1]+Math.floor(c/cols)+.5);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),x=(x0+x1)/2,z=(z0+z1)/2;
    // Whole and inside: a thing over the edge would be read differently from the next tile.
    if (x0<inner[0]+1 || x1>inner[2]-1 || z0<inner[1]+1 || z1>inner[3]-1 || !allowed(x,z)) continue;
    const green=cells.reduce((t,_,k)=>t+((im.ndvi(xs[k],zs[k]) ?? 0)>.12),0);
    if (green>cells.length*.2 || roads.some(r=>lineDistance(x,z,r.points)<4)) continue;
    const high=cells.filter(c=>tall[c]>0).length/cells.length,floor=cells.reduce((t,c)=>t+(bare[c]>1),0)/cells.length;
    // A row of cars on a lot nobody mapped is low; and what is gone from the newer photograph was a delivery, not a store.
    if (high<.3 || !shown(im,cells,xs,zs,on,box,cols,rows)) continue;
    // Rows stand as the hall stands.
    const hall=halls.reduce((m,b)=>{const d=ringDistance(x,z,b.outer);return d<m.d?{b,d}:m;},{d:Infinity}).b,f=kept(frames,hall,()=>rectFrame(hall.outer));
    let best=null;
    for (const [ux,uz] of [[f.ux,f.uz],[-f.uz,f.ux]]) {
      const U=xs.map((q,k)=>(q-x)*ux+(zs[k]-z)*uz),V=xs.map((q,k)=>(zs[k]-z)*ux-(q-x)*uz),u0=Math.min(...U),u1=Math.max(...U),v0=Math.min(...V),v1=Math.max(...V);
      if (!best || u1-u0>best.l) best={ux,uz,l:u1-u0,w:v1-v0,u:(u0+u1)/2,v:(v0+v1)/2,U,V};
    }
    out.push({...best,x,z,cells:cells.length,high,floor,hall});
  }
  return stock(tile,out,v);
}

/** What a seen body is, or the stacks that fill it. */
function stock(tile,bodies,v) {
  const parts=[],trade=b=>{
    const words=(v.places ?? []).filter(p=>ringDistance(p.x,p.z,b.outer)<14 || insideShape(p.x,p.z,b)).map(p=>`${p.category} ${p.name}`).join(' ').toLowerCase();
    return TRADES.find(([test])=>test.test(words))?.[1] ?? null;
  };
  for (const o of bodies) {
    const l=o.l+.9,w=o.w+.9,seed=hashPoint(...fixedOf(o.x,o.z,tile.origin),23),usual=kept(trades,o.hall,()=>trade(o.hall));
    const at=(u,q)=>[o.x+u*o.ux-q*o.uz,o.z+u*o.uz+q*o.ux],yaw=Math.atan2(o.ux,o.uz),yard=o.hall;
    const add=(key,u,q,pl,pw,h,colour)=>{const [x,z]=at(u,q);parts.push({key,x,z,yaw,l:pl,w:pw,h,colour,yard});};
    const paint=['blue','red','green','orange','tan','grey','white'][seed%7];
    if (o.high>.5 && w>=1.9 && w<4.2 && l>=11 && l<18.5) {add(l>14.4?'dryVan':'container',o.u,o.v,l>14.4?16.15:12.19,2.44,undefined,l>14.4?'white':paint);continue;}
    if (o.high>.4 && w>=1.9 && w<4.2 && l>=4.6 && l<8) {add('container',o.u,o.v,6.06,2.44,undefined,paint);continue;}
    if (o.high<.2 && l>=CAR[0] && l<=CAR[1] && w>=CAR[2] && w<=CAR[3] || w<1.2) continue;
    // Stacks side by side wherever something was seen, with room to walk between.
    const key=usual==='pipes'?'pipes':usual==='lumber'?'lumber':seed%5===0?'lumber':seed%7===1?'pipes':'pallets',pl=key==='pallets'?2.5:key==='pipes'?6:4.9,pw=key==='pallets'?1.25:2.2;
    const n=Math.max(1,Math.round(l/(pl+.5))),m=Math.max(1,Math.round(w/(pw+.45)));
    for (let a=0;a<n;a++) for (let b=0;b<m;b++) {
      const u=o.u+(a+.5-n/2)*l/n,q=o.v+(b+.5-m/2)*w/m,hit=o.U.filter((c,k)=>Math.abs(c-u)<l/n/2+.3 && Math.abs(o.V[k]-q)<w/m/2+.3).length;
      if (!hit) continue;
      const r=((seed>>>3)+a*7+b*13)%10;
      if (r===9) continue;
      add(key,u,q,Math.min(pl,l/n-.25),Math.min(pw,w/m-.2),o.high>.5?2.5+r*.12:1+r*.12,key==='pallets'?['tan','grey','white','tan','blue'][r%5]:key==='pipes'?['grey','dark','white','green'][seed%4]:'tan');
    }
  }
  return parts;
}

/** A wire fence about the goods beside one hall, its open side the hall itself. Only where all of it lies in this tile. */
export function yardFences(tile,parts,runFence) {
  const out=[],halls=new Map();
  for (const p of parts) if (p.yard) halls.set(p.yard,[...(halls.get(p.yard) ?? []),p]);
  for (const [b,list] of halls) {
    if (list.length<5) continue;
    const f=kept(frames,b,()=>rectFrame(b.outer)),U=[],V=[];
    for (const p of list) {const [u,v]=f.local(p.x,p.z),r=p.l/2+2.4;U.push(u-r,u+r);V.push(v-r,v+r);}
    const u0=Math.min(...U),u1=Math.max(...U),v0=Math.min(...V),v1=Math.max(...V),corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(q=>f.at(...q));
    if ((u1-u0)*(v1-v0)>14000 || !corners.every(q=>contains(tile.bounds,...q))) continue;
    const roads=(tile.vectors.roads ?? []).filter(r=>r.points?.length>1 && r.cls!=='service');
    if (roads.some(r=>r.points.some(([x,z])=>{const [u,v]=f.local(x,z);return u>u0 && u<u1 && v>v0 && v<v1;}))) continue;
    const near=(tile.vectors.nearBuildings ?? []).filter(q=>overlaps(q.box,tile.bounds,2));
    const fence=runFence({points:[...corners,corners[0]],style:'chain',height:2.1,gate:{at:.12,width:7},
      skip:(x,z)=>near.some(q=>insideShape(x,z,q) || ringDistance(x,z,q.outer)<.6) || roads.some(r=>lineDistance(x,z,r.points)<6)});
    if (fence) out.push(fence);
  }
  return out;
}

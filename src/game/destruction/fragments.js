// A prototype's geometry taken apart once: its own separate members first, then long members and shells cut by
// rough planes. Every fragment keeps the prototype's frame, attributes and materials, so it starts where it stood.
import * as THREE from 'three';
import {islands} from '../../world/support.js';
import {rng} from '../../core/rng.js';

const made=new Map();

function flat(geometry) { // corners of every triangle, all attributes interleaved
  const layout=Object.entries(geometry.attributes).filter(([k])=>!/^(aVariant|i[A-Z])/.test(k)).map(([name,a])=>({name,size:a.itemSize,normalized:a.normalized,type:a.array.constructor,a}));
  const stride=layout.reduce((s,l)=>s+l.size,0),ix=geometry.index,n=ix?ix.count:geometry.attributes.position.count,data=new Float32Array(n*stride);
  layout.sort((p,q)=>(q.name==='position')-(p.name==='position'));
  let o=0;
  for (let k=0;k<n;k++) {const v=ix?ix.getX(k):k;for (const l of layout) for (let i=0;i<l.size;i++) data[o++]=l.a.array[(l.a.isInterleavedBufferAttribute?l.a.data.stride*v+l.a.offset:v*l.size)+i];}
  return {layout,stride,data,n};
}
function rebuild(layout,stride,list) { // list of triangles, 3 corners of `stride` numbers each
  const g=new THREE.BufferGeometry(),n=list.length*3;
  let at=0;
  for (const l of layout) {
    const out=new l.type(n*l.size);
    list.forEach((tri,t)=>{for (let c=0;c<3;c++) for (let i=0;i<l.size;i++) {const v=tri[c][at+i];out[(t*3+c)*l.size+i]=out instanceof Float32Array?v:Math.round(v);}});
    g.setAttribute(l.name,new THREE.BufferAttribute(out,l.size,l.normalized));
    at+=l.size;
  }
  return g;
}
const middle=tri=>[0,1,2].map(i=>(tri[0][i]+tri[1][i]+tri[2][i])/3);
/** Split triangles by a plane n.p=d: [below, above]. */
function split(list,n,d) {
  const lo=[],hi=[],side=v=>v[0]*n[0]+v[1]*n[1]+v[2]*n[2]-d,fan=(poly,out)=>{for (let k=1;k<poly.length-1;k++) out.push([poly[0],poly[k],poly[k+1]]);};
  for (const tri of list) {
    const s=tri.map(side);
    if (s.every(v=>v<=0)) {lo.push(tri);continue;}
    if (s.every(v=>v>=0)) {hi.push(tri);continue;}
    const a=[],b=[];
    for (let k=0;k<3;k++) {
      const p=tri[k],q=tri[(k+1)%3],u=s[k],v=s[(k+1)%3];
      (u<=0?a:b).push(p);
      if ((u<=0)!==(v<=0)) {const t=u/(u-v),m=p.map((x,i)=>x+(q[i]-x)*t);a.push(m);b.push(m);}
    }
    if (a.length>2) fan(a,lo);
    if (b.length>2) fan(b,hi);
  }
  return [lo,hi];
}

/**
 * parts: [{geometry,material,castShadow}] of a prototype. -> [[{geometry,material,castShadow}]], one list a fragment,
 * or null when it cannot sensibly come apart.
 */
export function fragment(kind,parts,count,matter='wood') {
  const key=`${kind}#${count}`;
  if (made.has(key)) return made.get(key);
  const random=rng([...kind].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,7)>>>0),box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],members=[];
  let total=0;
  for (const part of parts) {
    const f=flat(part.geometry),pos=new Float32Array(f.n*3);
    total+=f.n/3;
    for (let k=0;k<f.n;k++) for (let i=0;i<3;i++) {const v=pos[k*3+i]=f.data[k*f.stride+i];box[i]=Math.min(box[i],v);box[i+3]=Math.max(box[i+3],v);}
    if (total>9000) break;
    for (const isle of islands(pos)) members.push({part,f,list:isle.map(t=>[0,1,2].map(c=>Array.from(f.data.subarray((t*3+c)*f.stride,(t*3+c+1)*f.stride))))});
  }
  if (total>9000 || !members.length) {made.set(key,null);return null;}
  const size=[0,1,2].map(i=>box[i+3]-box[i]),longest=Math.max(...size);
  // Members longer than half the thing break across, along their own long axis, by slanted planes.
  const pieces=[];
  for (const mem of members) {
    const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for (const tri of mem.list) for (const v of tri) for (let i=0;i<3;i++) {b[i]=Math.min(b[i],v[i]);b[i+3]=Math.max(b[i+3],v[i]);}
    const s=[0,1,2].map(i=>b[i+3]-b[i]),ax=s.indexOf(Math.max(...s)),cuts=mem.list.length>7 && s[ax]>longest*.45 && s[ax]>.7?Math.min(matter==='steel'?1:3,Math.max(1,Math.round(s[ax]/(matter==='concrete' || matter==='stone' || matter==='brick'?.6:1.1))-1)):0;
    let rest=mem.list;
    for (let k=1;k<=cuts;k++) {
      const n=[0,0,0];
      for (let i=0;i<3;i++) n[i]=i===ax?1:(random()-.5)*.7;
      const at=[0,1,2].map(i=>b[i]+s[i]*(i===ax?(k+(random()-.5)*.5)/(cuts+1):.5)),[lo,hi]=split(rest,n,n[0]*at[0]+n[1]*at[1]+n[2]*at[2]);
      if (lo.length && hi.length) {pieces.push({mem,list:lo});rest=hi;}
    }
    pieces.push({mem,list:rest});
  }
  // Gather them round seeds that lie far apart, so each fragment is a lump and not a scatter.
  const centre=p=>{const c=[0,0,0];for (const t of p.list) {const q=middle(t);for (let i=0;i<3;i++) c[i]+=q[i]/p.list.length;}return c;};
  for (const p of pieces) p.c=centre(p);
  const seeds=[pieces.reduce((x,p)=>p.list.length>x.list.length?p:x,pieces[0]).c],far=(c,s)=>Math.hypot((c[0]-s[0])/(size[0]+.2),(c[1]-s[1])/(size[1]+.2),(c[2]-s[2])/(size[2]+.2));
  while (seeds.length<Math.min(count,pieces.length)) {
    let best=null,d=.06;
    for (const p of pieces) {const q=Math.min(...seeds.map(s=>far(p.c,s)));if (q>d) {d=q;best=p;}}
    if (!best) break;
    seeds.push(best.c);
  }
  if (seeds.length<2) {made.set(key,null);return null;}
  const groups=seeds.map(()=>[]);
  for (const p of pieces) {let k=0;seeds.forEach((s,i)=>{if (far(p.c,s)<far(p.c,seeds[k])) k=i;});groups[k].push(p);}
  const out=groups.filter(g=>g.length).map(g=>{
    const byPart=new Map();
    for (const p of g) {if (!byPart.has(p.mem.part)) byPart.set(p.mem.part,{f:p.mem.f,list:[]});byPart.get(p.mem.part).list.push(...p.list);}
    return [...byPart].map(([part,{f,list}])=>({geometry:rebuild(f.layout,f.stride,list),material:part.material,castShadow:part.castShadow}));
  });
  made.set(key,out.length>1?out:null);
  return made.get(key);
}

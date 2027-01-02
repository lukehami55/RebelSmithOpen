// Water the map holds as a line. The level of other water is read off a coarse lattice (levels.js), which a brook that comes down a hill, or
// runs beside a lake above it, has no place on. This stands as high as its own bed is surveyed, from mark to mark down the line, and where
// it falls it stands at two heights.
import {AREA,BROAD} from './lines.js';

const BESIDE=6,ABOVE=24,LEAST=1.8,BINS=16,NEAR=14,HELD=15;

/**
 * The bed of one run, {bed: [[x,z,y,half]...], falls}: falls, [{i, x, z, mapped}] on its pieces i-1..i in their order, lie in it as two points at
 * one place. What stands across the bed for less than some 20 m is a road over a culvert or a log, and no more than that falls where a bed
 * rises first: such falls are left out, but those of a mapped weir. height(x,z): raw ground.
 */
export function bedOf(run,falls,height) {
  const long=[0];
  for (let i=1;i<run.length;i++) long.push(long[i-1]+Math.hypot(run[i][0]-run[i-1][0],run[i][1]-run[i-1][1]));
  const total=long.at(-1);
  const ground=s=>{
    s=Math.max(0,Math.min(total,s));
    let i=1;
    while (i<run.length-1 && long[i]<s) i++;
    const l=long[i]-long[i-1] || 1,t=(s-long[i-1])/l,dx=(run[i][0]-run[i-1][0])/l,dz=(run[i][1]-run[i-1][1])/l,x=run[i-1][0]+dx*t*l,z=run[i-1][1]+dz*t*l;
    return Math.min(height(x,z),height(x-dz,z+dx),height(x+dz,z-dx));
  };
  const steps=falls.map(f=>({...f,s:long[f.i-1]+Math.hypot(f.x-run[f.i-1][0],f.z-run[f.i-1][1])})).filter(f=>{
    if (f.mapped) return true;
    const a=ground(f.s-BESIDE),b=ground(f.s+BESIDE),up=a>b?-1:1,drop=Math.abs(a-b);
    if (drop<LEAST) return false;
    for (let d=BESIDE+2;d<=ABOVE;d+=2) if (ground(f.s+up*d)<Math.max(a,b)-.6-drop*.1) return false;
    return true;
  }),out=[];
  let from=0;
  for (let k=0;k<=steps.length;k++) {
    const a=steps[k-1],b=steps[k],part=[];
    if (a) part.push([a.x,a.z,ground(a.s+BESIDE),run[a.i][2]]);
    for (;from<run.length && (!b || long[from]<b.s);from++) {
      const s=long[from];
      part.push([run[from][0],run[from][1],ground(a && s<a.s+BESIDE?a.s+BESIDE:b && s>b.s-BESIDE?b.s-BESIDE:s),run[from][2]]);
    }
    if (b) part.push([b.x,b.z,ground(b.s-BESIDE),run[b.i-1][2]]);
    // (Past its ends a slope goes on up as it came.)
    const h=part.map(p=>p[2]),m=h.length-1,end=(a,b)=>h[a]+Math.max(0,h[a]-h[Math.max(0,Math.min(m,b))]),wider=[end(0,4),end(0,3),end(0,2),end(0,1),...h,end(m,m-1),end(m,m-2),end(m,m-3),end(m,m-4)];
    const over=(list,f)=>list.slice(4).map((_,i)=>f(...list.slice(i,i+5))),y=over(over(wider,Math.min),Math.max);
    part.forEach((p,i)=>out.push([p[0],p[1],(y[Math.max(0,i-1)]+y[i]*2+y[Math.min(y.length-1,i+1)])/4,p[3]]));
  }
  return {bed:out,falls:steps};
}

/** An end that runs out into open water meets its level: open(x,z) is that level, or NaN. What lies far off it does not flow into it there. */
export function settle(bed,open) {
  for (const list of [bed,bed.slice().reverse()]) {
    const [a,b]=list,l=Math.hypot(a[0]-b[0],a[1]-b[1]) || 1,y=open(a[0]+(a[0]-b[0])/l*5,a[1]+(a[1]-b[1])/l*5),off=y-a[2];
    if (!(Math.abs(off)<1.5)) continue;
    let s=0;
    for (let i=0;i<list.length && s<HELD;i++) {
      if (i) s+=Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1]);
      list[i][2]+=off*Math.max(0,1-s/HELD);
    }
  }
  return bed;
}

/** The water of the nearest bed, of the broad or the narrow ones: {level(x,z,broad), steep(x,z,broad) -> [dy/dx, dy/dz]}, NaN and null past its reach. beds: bedOf's. */
export function brookLevel(beds) {
  const bins=new Map();
  for (const bed of beds) for (let i=1;i<bed.length;i++) {
    const a=bed[i-1],b=bed[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.01 || a[3]+b[3]>AREA) continue;
    const broad=a[3]+b[3]>BROAD,far=Math.max(a[3],b[3])+NEAR,at=(v,o)=>Math.floor((v+o)/BINS),piece={a,broad,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,l,fall:(b[2]-a[2])/l,far:far*far};
    for (let p=at(Math.min(a[0],b[0]),-far);p<=at(Math.max(a[0],b[0]),far);p++) for (let q=at(Math.min(a[1],b[1]),-far);q<=at(Math.max(a[1],b[1]),far);q++) {
      const key=p*1048576+q;
      if (!bins.has(key)) bins.set(key,[]);
      bins.get(key).push(piece);
    }
  }
  let on=null,s=0;
  const find=(x,z,broad)=>{
    let least=Infinity;
    on=null;
    for (const p of bins.get(Math.floor(x/BINS)*1048576+Math.floor(z/BINS)) ?? []) {
      if (p.broad!==broad) continue;
      const px=x-p.a[0],pz=z-p.a[1],t=Math.max(0,Math.min(p.l,px*p.dx+pz*p.dz)),d=(px-p.dx*t)**2+(pz-p.dz*t)**2;
      if (d<least && d<p.far) {least=d;on=p;s=t;}
    }
    return on;
  };
  return {level:(x,z,broad=false)=>find(x,z,broad)?on.a[2]+on.fall*s:NaN,steep:(x,z,broad=false)=>find(x,z,broad)?[on.dx*on.fall,on.dz*on.fall]:null};
}

/** Where a run goes over a line the map draws across it (a weir, a dam): [{i, x, z}]. */
export function crossings(run,lines) {
  const out=[];
  for (let i=1;i<run.length;i++) for (const line of lines) for (let k=1;k<line.length;k++) {
    const [ax,az]=run[i-1],ux=run[i][0]-ax,uz=run[i][1]-az,[cx,cz]=line[k-1],vx=line[k][0]-cx,vz=line[k][1]-cz,m=ux*vz-uz*vx;
    if (Math.abs(m)<1e-6) continue;
    const t=((cx-ax)*vz-(cz-az)*vx)/m,u=((cx-ax)*uz-(cz-az)*ux)/m;
    if (t>=0 && t<1 && u>=0 && u<=1) out.push({i,x:ax+ux*t,z:az+uz*t,mapped:true});
  }
  return out;
}

import {computeWorldOrigin,geoBounds,toGeo,toWorld} from '../../data/geography.js';
import {hashString,rng} from '../../core/rng.js';
import {depthInside,lineDistance} from '../../gen/recreation/geometry.js';

export const feet=m=>Math.round(m/.3048)+' ft';
export const relative=n=>n===0?'E':n>0?'+'+n:String(n);
export const distance=(a,b)=>111320*Math.hypot((a.lon-b.lon)*Math.cos(a.lat*Math.PI/180),a.lat-b.lat);
export function hole({path,par},i) {
  const points=path.map(([lon,lat])=>({lat,lon}));
  const length=points.slice(1).reduce((m,p,k)=>m+distance(points[k],p),0);
  return {number:i+1,start:points[0],target:points.at(-1),length,path,estimated:!par,par:par || (length>230?5:length>122?4:3)};
}

/** What is still to come of the hole's way from a lie: the bends not yet passed, then the basket. way: [[x,z],...]. Pure. */
export function wayOn(s,way) {
  let near=Infinity,next=way.length-1;
  for (let i=1;i<way.length;i++) {
    const [ax,az]=way[i-1],[bx,bz]=way[i],dx=bx-ax,dz=bz-az,k=Math.max(0,Math.min(1,((s.x-ax)*dx+(s.z-az)*dz)/(dx*dx+dz*dz || 1)));
    const d=Math.hypot(ax+k*dx-s.x,az+k*dz-s.z);
    if (d<near-.01) {near=d;next=i;}
  }
  while (next<way.length-1 && Math.hypot(way[next][0]-s.x,way[next][1]-s.z)<15) next++;
  return way.slice(Math.max(0,next));
}
/** Which way to face at a lie: along the way of the hole where it bends, but never so far that the basket is off the picture. */
export function facing(s,target) {
  const direct=Math.atan2(target.x-s.x,target.z-s.z),on=wayOn(s,target.route ?? []);
  if (on.length<2) return direct;
  const turn=Math.atan2(on[0][0]-s.x,on[0][1]-s.z)-direct,aside=Math.atan2(Math.sin(turn),Math.cos(turn));
  return direct+Math.max(-.5,Math.min(.5,aside));
}

export function scorecard(holes,scores) {
  const par=holes.slice(0,scores.length).reduce((s,h)=>s+h.par,0);
  const total=scores.reduce((s,n)=>s+n,0);
  return {total,par,score:relative(total-par)};
}

// A generated round is planned together, in metres, before any 3D tiles load.
// Cache an 8 m clearance grid, then choose short walks between non-crossing lanes.
export function layout(site,v,count=18) {
  const origin=computeWorldOrigin(site.lat,site.lon);
  const seed=hashString(site.lat.toFixed(5)+','+site.lon.toFixed(5)),random=rng(seed);
  const park=site.outline?{outer:site.outline.map(([x,y])=>toWorld(y,x,origin))}:
    v.grounds.find(p=>/^(park|recreation_ground|village_green|school|university|college)$/.test(p.kind) && depthInside(0,0,p)>4);
  const blocks=[...v.nearBuildings,...v.water,...v.parking,...v.pitches,...v.playgrounds,...v.pools];
  const roads=[...v.roads,...v.rails].filter(p=>!p.bridge);
  const near=(x,z,p,d)=>x>=p.box[0]-d && x<=p.box[2]+d && z>=p.box[1]-d && z<=p.box[3]+d;
  const clear=(x,z)=>(!park || depthInside(x,z,park)>5) &&
    !blocks.some(p=>near(x,z,p,7) && depthInside(x,z,p)>-7) &&
    !roads.some(p=>near(x,z,p,11) && lineDistance(x,z,p.points)<11);
  // A fairway can cross a creek, but a tee or basket must stand clear.
  const dryPad=(x,z)=>!(v.streams ?? []).some(p=>near(x,z,p,8) && lineDistance(x,z,p.points)<8) &&
    !v.paths.some(p=>near(x,z,p,4) && lineDistance(x,z,p.points)<4);
  const cells=new Set(),points=[],key=(i,j)=>i+100*j;
  for (let j=-32;j<=32;j++) for (let i=-32;i<=32;i++) {
    const x=i*8,z=j*8;
    if (!clear(x,z)) continue;
    cells.add(key(i,j));
    if (dryPad(x,z)) points.push([x,z]);
  }
  const candidates=[];
  for (const a of points) for (let k=0;k<4;k++) {
    const angle=random()*Math.PI*2,len=44+random()**1.4*107;
    const b=[a[0]+len*Math.cos(angle),a[1]+len*Math.sin(angle)];
    if (!cells.has(key(Math.round(b[0]/8),Math.round(b[1]/8))) || !clear(...b) || !dryPad(...b)) continue;
    const samples=[];
    for (let n=0;n<=Math.ceil(len/4);n++) {
      const t=n/Math.ceil(len/4),x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
      if (!cells.has(key(Math.round(x/8),Math.round(z/8)))) {samples.length=0;break;}
      samples.push([x,z]);
    }
    if (samples.length) candidates.push({a,b,len,samples});
  }
  // A long fairway can split a narrow park. Try a shorter sequence
  // before offering a partial round. Keep the longer holes on ties.
  const full=sequence(candidates,origin,count,1);
  if (full.length===count) return full;
  const compact=sequence(candidates,origin,count,.75);
  return compact.length>full.length?compact:full;
}

function sequence(candidates,origin,count,scale) {
  let from=[0,0],remaining=candidates;
  const picked=[],gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  while (picked.length<count && remaining.length) {
    const desired=[75,95,55,125,84,62,100,145,80][picked.length%9]*scale;
    let best,cost=Infinity;
    for (const c of remaining) {
      const d=gap(c.a,from)+Math.abs(c.len-desired)*.65+(picked.length%9===8?gap(c.b,[0,0])*.45:0);
      if (d<cost) {best=c;cost=d;}
    }
    const path=[best.a,best.b];
    picked.push(hole({path:path.map(p=>toGeo(...p,origin).reverse())},picked.length));
    from=best.b;
    remaining=remaining.filter(c=>!c.samples.some(p=>lineDistance(...p,path)<14));
  }
  return picked;
}

export async function generate(site,signal) {
  const [{MapSource},{loadVectors}]=await Promise.all([import('../../data/sources.js'),import('../../data/vectors.js')]);
  const origin=computeWorldOrigin(site.lat,site.lon),bounds=[-280,-280,280,280];
  const v=await loadVectors(new MapSource(()=>{}),bounds,bounds,origin,geoBounds(bounds,origin),{signal,allow:false,count(){}});
  const holes=layout(site,v);
  if (!holes.length) throw new Error('No open fairway here. Try a larger park or move the pin.');
  const nearest=v.discGolf.find(p=>Math.hypot(p.x,p.z)<140);
  return {name:site.name || nearest?.name || 'Custom course',holes,mapped:false};
}

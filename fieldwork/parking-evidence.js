import {contains,extent,insidePolygon,overlaps} from './geography.js';
import {traceGroundPolygons} from './ground-contour.js';
import {spatialBins} from './spatial-bins.js';

const STEP=1.5;
const offsets=[[-.43,-.43],[.43,-.43],[-.43,.43],[.43,.43],[0,0]];
const sides=[[-1,0],[1,0],[0,-1],[0,1]];
const key=(i,j)=>`${i},${j}`;

function appearance(rgb) {
  if (!rgb) return -1;
  const [r,g,b]=rgb, brightness=(r+2*g+b)*.25;
  if (brightness<57 || brightness>225) return -1;
  if (brightness>=76 && g-r>=2 && g-b>=12 && g-.65*r-.35*b>=8) return 1;
  if (brightness>=108 && r-g>=4 && r-g<=28 && g-b>=15 && g-b<=48 && r-b<=65) return 2;
  if (Math.abs(r-g)<=12 && Math.abs(g-b)<=14 && Math.abs(r-b)<=19) return 0;
  return -1;
}

function groundExclusions(vectors,bounds) {
  const areas=spatialBins(bounds), paths=spatialBins(bounds);
  for (const feature of [...vectors.buildings,...vectors.water,...vectors.courts]) areas.add(feature,feature.box,1);
  for (const road of vectors.roads) {
    if (road.bridge) continue;
    const half=road.width*.5+.36, points=road.stations ?? road.points;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      paths.add({a,b,half},extent([a,b]),half);
    }
  }
  const opaque=(x,z)=>areas.at(x,z).some(p=>contains(p.box,x,z) && insidePolygon(x,z,p));
  const roadAt=(x,z)=>paths.at(x,z).some(({a,b,half})=>{
    const [ax,az]=a, dx=b[0]-ax,dz=b[1]-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
    return (x-ax-dx*t)**2+(z-az-dz*t)**2<half*half;
  });
  return {opaque,excluded:(x,z)=>opaque(x,z)||roadAt(x,z)};
}

function connected(cells) {
  const clusters=[];
  while (cells.size) {
    const id=cells.keys().next().value;
    const component=new Map([[id,cells.get(id)]]);
    cells.delete(id);
    for (const {i,j} of component.values()) for (const [a,b] of sides) {
      const neighbor=key(i+a,j+b), cell=cells.get(neighbor);
      if (!cell) continue;
      component.set(neighbor,cell);
      cells.delete(neighbor);
    }
    if (component.size>=5) clusters.push(component);
  }
  return clusters;
}

function support(cluster,lot,bounds,sample,obscured) {
  if (cluster.size>230) return null;
  let tested=0, paved=0, turf=0, votes=0;
  const points=[];
  for (const {i,j,c,d} of cluster.values()) {
    turf+=c;votes+=c+d;
    const x=(i+.5)*STEP,z=(j+.5)*STEP;
    points.push([x,z]);
    for (const [a,b] of sides) {
      if (cluster.has(key(i+a,j+b))) continue;
      // The visible belt establishes an island inside an existing lot.
      // Roof edges, grass beyond the lot and unknown shadow do not count.
      let supported=false;
      for (const distance of [2.05,2.85]) {
        const u=x+a*distance,v=z+b*distance;
        if (!contains(bounds,u,v) || !insidePolygon(u,v,lot) || obscured(u,v)) return null;
        if (appearance(sample(u,v))===0) supported=true;
      }
      tested++;
      paved+=Number(supported);
    }
  }
  const box=extent(points),w=box[2]-box[0]+STEP,h=box[3]-box[1]+STEP;
  const finish=turf/votes>=.52?'turf':'dry';
  if (!tested || paved/tested<(finish==='dry'?.74:.60) || Math.min(w,h)<(finish==='dry'?4:2.9) ||
      cluster.size*STEP**2/(w*h)<.37) return null;
  return {finish,confidence:Math.round(1000*(.6*votes/(cluster.size*5)+.4*paved/tested))/1000};
}

export function inferParkingIslands(vectors,bounds,sample) {
  const lots=(vectors.parking ?? []).filter(p=>overlaps(p.box,bounds) &&
    (p.box[2]-p.box[0])*(p.box[3]-p.box[1])<=48000);
  if (!lots.length) return [];
  const {opaque,excluded}=groundExclusions(vectors,bounds);
  const islands=[];
  for (const lot of lots) {
    const [w,n,e,s]=lot.box;
    const left=Math.ceil(Math.max(w,bounds[0])/STEP),right=Math.floor(Math.min(e,bounds[2])/STEP);
    const top=Math.ceil(Math.max(n,bounds[1])/STEP),bottom=Math.floor(Math.min(s,bounds[3])/STEP);
    const cells=new Map();
    for (let j=top;j<bottom;j++) for (let i=left;i<right;i++) {
      const x=(i+.5)*STEP,z=(j+.5)*STEP;
      if (!insidePolygon(x,z,lot)) continue;
      let c=0,d=0,misses=0;
      for (const [dx,dz] of offsets) {
        const classes=appearance(sample(x+dx,z+dz));
        if (classes<=0 && ++misses===2) break;
        c+=Number(classes===1);d+=Number(classes===2);
      }
      if (c+d>=4 && !excluded(x,z)) cells.set(key(i,j),{i,j,c,d});
    }
    for (const cluster of connected(cells)) {
      const evidence=support(cluster,lot,bounds,sample,opaque);
      if (!evidence) continue;
      const fit=traceGroundPolygons(cluster,lot,bounds,STEP,(x,z)=>{
        if (excluded(x,z) || sides.some(([a,b])=>excluded(x+a*.58,z+b*.58))) return -1;
        const cls=appearance(sample(x,z));
        return cls>0 ? .92 : -1;
      });
      for (const polygon of fit) {
        if (polygon.holes.length || polygon.outer.some(([x,z])=>excluded(x,z))) continue;
        const [a,b,c,d]=polygon.box;
        if (Math.min(c-a,d-b)<2.25 || islands.some(island=>
          contains(island.box,(a+c)*.5,(b+d)*.5) && overlaps(island.box,polygon.box))) continue;
        islands.push({...polygon,...evidence,lotId:lot.id});
      }
    }
  }
  return islands;
}

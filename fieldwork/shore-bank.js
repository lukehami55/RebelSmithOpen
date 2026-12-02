import {Color} from '../vendor/three.module.js';
import {contains,extent,insidePolygon,overlaps} from './geography.js';
import {groundContact} from './ground-pavement.js';
import {segmentLimits} from './polygon-geometry.js';
import {spatialBins} from './spatial-bins.js';
import {coveringWater} from './water-geometry.js';

const skin=.036;
const spacing=1.45;
const maximumWidth=2.1;
const positionKey=([x,z],level)=>[x,z,level].map(value=>Math.round(value*1e4)).join(':');

function segmentIndex(bounds,lines) {
  const index=spatialBins(bounds);
  for (const {points,radius} of lines) for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],box=extent([a,b]);
    if (!overlaps(box,bounds,radius)) continue;
    index.add({a,b,radius},box,radius);
  }
  return index;
}

function closeToSegment(x,z,{a,b,radius}) {
  const dx=b[0]-a[0],dz=b[1]-a[1],distance=dx*dx+dz*dz;
  if (distance<1e-8) return false;
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/distance));
  return (x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2<radius*radius;
}

function shorelineContext(vectors,bodies,bounds) {
  const water=spatialBins(bounds), solids=spatialBins(bounds), cover=spatialBins(bounds);
  for (const body of bodies) water.add(body,body.p.box);
  for (const f of [...(vectors.buildings ?? []),...vectors.parking,...vectors.courts]) solids.add(f,f.box);
  const features=vectors.landmarks ?? [];
  const structures=features.filter(f=>f.profile==='deck' || ['seawall','retaining_wall','breakwater'].includes(f.kind));
  for (const f of structures) if (f.outer) solids.add(f,f.box);
  for (const f of features) {
    if (f.kind==='beach') cover.add(f,f.box);
    if (f.kind==='plaza') solids.add(f,f.box);
  }
  for (const f of vectors.woods ?? []) cover.add({...f,kind:'wood'},f.box);
  for (const f of vectors.land ?? []) cover.add({...f,kind:'park'},f.box);
  const lines=[
    ...(vectors.roads ?? []).filter(f=>!f.bridge).map(f=>({points:f.stations ?? f.points,radius:(f.width ?? 4)*.5+.23})),
    ...structures.filter(f=>f.points).map(f=>({points:f.points,radius:(f.width ?? (f.profile==='deck'?2.5:.75))*.5+.23})),
  ];
  const corridors=segmentIndex(bounds,lines);
  const inside=(f,x,z)=>contains(f.box,x,z) && insidePolygon(x,z,f);
  return {
    wet:(x,z)=>Boolean(coveringWater(water.at(x,z),x,z)),
    blocked:(x,z)=>solids.at(x,z).some(f=>inside(f,x,z)) || corridors.at(x,z).some(f=>closeToSegment(x,z,f)),
    cover:(x,z)=>cover.at(x,z).find(f=>inside(f,x,z))?.kind,
  };
}

function sectionJoins(edges) {
  const ends=new Map();
  for (const edge of edges) for (const point of [edge.start,edge.end]) {
    const key=positionKey(point,edge.level);
    const adjacent=ends.get(key);
    if (adjacent) adjacent.push(edge);
    else ends.set(key,[edge]);
  }
  return (point,edge)=>{
    const adjacent=ends.get(positionKey(point,edge.level));
    if (adjacent.length!==2) return [edge.nx,edge.nz,1];
    const [a,b]=adjacent;
    const x=a.nx+b.nx,z=a.nz+b.nz,length=Math.hypot(x,z);
    const alignment=length*.5;
    return alignment>.36 ? [x/length,z/length,Math.min(1.8,1/alignment)] : [edge.nx,edge.nz,1];
  };
}

// Place stations at world-aligned intervals along each source segment. This
// keeps neighboring chunk clips on the same section even with different padding.
function sectionPoints({start:a,end:b,nx,nz},bounds) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const limits=segmentLimits(a,b,bounds);
  if (!limits || length<.035) return [];
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const measure=a[0]*dx+a[1]*dz;
  const cuts=[limits[0]*length];
  for (let at=Math.ceil((measure+cuts[0]+.005)/spacing)*spacing-measure;at<limits[1]*length-.005;at+=spacing) {
    cuts.push(at);
  }
  cuts.push(limits[1]*length);
  return cuts.map(distance=>({
    point:[a[0]+dx*distance,a[1]+dz*distance],
    direction:[nx,nz,1],
    endpoint:distance<.001 ? a : distance>length-.001 ? b : null,
  }));
}

function profile(point,[nx,nz,miter],context) {
  const [x,z]=point;
  const along=distance=>[x+nx*distance,z+nz*distance];
  let width=Math.min(maximumWidth,1.65*miter);
  for (const fraction of [.15,.45,1]) {
    const distance=width*fraction;
    const near=along(distance);
    if (context.wet(...near) || context.blocked(...near)) width=Math.min(width,distance*.75);
  }
  return {
    width,
    point,
    rows:[
      [x,z,1,0],
      [...along(width*.19),.66,.14],
      [...along(width*.52),.19,.69],
      [...along(width),0,1],
    ],
  };
}

const finishes={
  beach:['#887a60','#c6b18a'],
  wood:['#494b37','#4e5c3b'],
  park:['#726d53','#607447'],
  grass:['#71674d','#617748'],
};

function crossesInterior({start,end},strip,sign) {
  let first=0,last=1;
  for (let i=0;i<strip.length;i++) {
    const [x,z]=strip[i], [a,b]=strip[(i+1)%strip.length];
    const dx=a-x,dz=b-z,run=Math.hypot(dx,dz);
    if (run<1e-7) continue;
    const distance=([u,v])=>sign*(dx*(v-z)-dz*(u-x))-.001*run;
    const from=distance(start),to=distance(end);
    if (from<=0 && to<=0) return false;
    if (from<=0) first=Math.max(first,from/(from-to));
    if (to<=0) last=Math.min(last,from/(from-to));
    if (first>=last) return false;
  }
  return last-first>1e-5;
}

function placeStrip(place,strip,shore) {
  let left=false,right=false;
  for (let i=0;i<strip.length;i++) {
    const [x,z]=strip[i], [a,b]=strip[(i+1)%strip.length], [c,d]=strip[(i+2)%strip.length];
    const turn=(a-x)*(d-b)-(b-z)*(c-a);
    left ||= turn>1e-7;
    right ||= turn<-1e-7;
  }
  if (left===right) return;
  const box=extent(strip);
  for (const edge of shore.over(box)) {
    if (overlaps(edge.box,box) && crossesInterior(edge,strip,left?1:-1)) return;
  }
  place(strip);
}

export function appendShoreBanks(buffer,vectors,terrain,bodies,edges,ground) {
  const plan={segments:0,fittedMetres:0,drapedMetres:0};
  if (terrain.missing===terrain.heights.length || !edges.length) return plan;
  const bounds=terrain.bounds.map((n,i)=>n+(i<2?-3:3));
  const context=shorelineContext(vectors,bodies,bounds);
  const join=sectionJoins(edges);
  const shore=spatialBins(bounds);
  for (const edge of edges) shore.add(edge,edge.box);
  const levels=new Map();
  for (const edge of edges) {
    if (!overlaps(edge.box,terrain.bounds,maximumWidth)) continue;
    const rise=height=>{
      if (terrain.missing) return 0;
      const needed=Math.max(0,edge.level+.012-height-skin);
      return Math.max(0,Math.min(needed,(.58-needed)*2.4));
    };
    if (!levels.has(edge.level)) {
      levels.set(edge.level,new Map(Object.entries(finishes).map(([cover,[wet,dry]])=>[cover,
        groundContact(terrain,buffer,new Color(wet),new Color(dry),false,0,(height,weight)=>skin+weight*rise(height)),
      ])));
    }
    const finishesByCover=levels.get(edge.level);
    const stations=sectionPoints(edge,bounds).map(({point,direction,endpoint})=>
      profile(point,endpoint?join(endpoint,edge):direction,context));
    for (let i=1;i<stations.length;i++) {
      const a=stations[i-1],b=stations[i];
      if (Math.min(a.width,b.width)<.20) continue;
      const sample=(layer,t)=>{
        const [x,z]=a.rows[layer], [u,v]=b.rows[layer];
        return [x+(u-x)*t,z+(v-z)*t];
      };
      if ([.25,.5,.75].some(t=>[1,2,3].some(layer=>{
        const point=sample(layer,t);
        return context.wet(...point) || context.blocked(...point);
      }))) continue;
      const [x,z]=sample(1,.5);
      const finish=context.cover(x,z);
      const place=finishesByCover.get(finish) ?? finishesByCover.get('grass');
      const start=buffer.positions.length;
      for (let layer=1;layer<a.rows.length;layer++) {
        // A tightly folded miter can cross the adjacent row. Leave that
        // tiny wedge to the underlying terrain instead of drawing two faces.
        placeStrip(place,[a.rows[layer-1],b.rows[layer-1],b.rows[layer],a.rows[layer]],shore);
      }
      if (buffer.positions.length===start) continue;
      plan.segments++;
      const limits=segmentLimits(a.point,b.point,terrain.bounds);
      if (!limits) continue;
      const metres=(limits[1]-limits[0])*Math.hypot(b.point[0]-a.point[0],b.point[1]-a.point[1]);
      if (rise(ground(...a.point))>.01 || rise(ground(...b.point))>.01) plan.fittedMetres+=metres;
      else plan.drapedMetres+=metres;
    }
  }
  return plan;
}

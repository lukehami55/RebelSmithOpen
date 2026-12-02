import {extent,overlaps} from './geography.js';
import {groundContact} from './ground-pavement.js';
import {MeshBuffer} from './mesh.js';
import {concreteSurface,isGroundRoad,pavementLift,pavementShoulder} from './roads.js';
import {Color} from '../vendor/three.module.js';
import {filletPolyline} from '../vendor/citygen/road-geometry.js';

const asphalt=new Color('#575b58'), concrete=new Color('#88877d'), turf=new Color('#68744d');
const cross=([x,z],[u,v])=>x*v-z*u;
const shift=([x,z],[u,v],length)=>[x+u*length,z+v*length];
const subtract=([x,z],[u,v])=>[x-u,z-v];

function roadArm(road,index,step) {
  const start=road.stations[index];
  const delta=subtract(road.stations[index+step],start);
  const length=Math.hypot(...delta);
  if (length<.12) return null;
  const direction=delta.map(value=>value/length);
  let run=length;
  for (let i=index+step*2;road.stations[i] && run<16;i+=step) {
    const offset=subtract(road.stations[i],start);
    if (Math.abs(cross(direction,offset))>.16) break;
    run=Math.hypot(...offset);
  }
  return {road,direction,run,start,angle:Math.atan2(direction[1],direction[0])};
}

function junctionNodes(roads) {
  const nodes=new Map();
  for (const road of roads) {
    if (!isGroundRoad(road)) continue;
    for (const [index] of road.junctionClearance ?? []) {
      const point=road.stations[index];
      const id=point.map(value=>Math.round(value*20)).join(',');
      if (!nodes.has(id)) nodes.set(id,{id,point,arms:[]});
      const {arms}=nodes.get(id);
      for (const step of [-1,1]) {
        if (!road.stations[index+step]) continue;
        const arm=roadArm(road,index,step);
        if (arm) arms.push(arm);
      }
    }
  }
  return nodes.values();
}

function cornerSection(a,b) {
  if (concreteSurface(a.road)!==concreteSurface(b.road) || a.road.curbSides?.length || b.road.curbSides?.length ||
      [a,b].some(({road})=>/^(driveway|motorway|trunk)|_link$/.test(road.kind))) return null;
  const [ax,az]=a.direction, [bx,bz]=b.direction;
  const determinant=cross(a.direction,b.direction);
  const cosine=ax*bx+az*bz;
  if (determinant<.78 || Math.abs(cosine)>.60) return null;
  const left=shift(a.start,[-az,ax],a.road.width*.5);
  const right=shift(b.start,[bz,-bx],b.road.width*.5);
  const gap=subtract(right,left);
  const from=cross(gap,b.direction)/determinant, to=cross(gap,a.direction)/determinant;
  if (from<.3 || to<.3) return null;
  const length=Math.min(3.2,Math.min(a.road.width,b.road.width)*.47,a.run-from-.4,b.run-to-.4);
  if (length<1.4) return null;
  const corner=shift(left,a.direction,from);
  const turn=Math.acos(-cosine);
  const radius=length/Math.tan(turn/2);
  const edge=filletPolyline([shift(corner,a.direction,length*2),corner,shift(corner,b.direction,length*2)],radius).slice(1,-1);
  const center=shift(edge[0],[-az,ax],radius);
  const outer=edge.map((point,i)=>{
    const t=i/(edge.length-1);
    const shoulder=pavementShoulder(a.road)*(1-t)+pavementShoulder(b.road)*t;
    return shift(point,subtract(center,point),shoulder/radius);
  });
  return {corner,edge,outer};
}

export function buildJunctionAprons({terrain,features,materials}) {
  const buffer=new MeshBuffer(true), records=[];
  const obstructions=[...(features.buildings ?? []),...(features.water ?? []),...(features.parking ?? []),
    ...(features.courts ?? []),...(features.landmarks ?? []).filter(feature=>feature.profile==='deck' || feature.profile==='barrier')];
  for (const {id,point,arms} of junctionNodes(features.roads)) {
    if (arms.length<3 || arms.length>4 || !overlaps([point[0],point[1],point[0],point[1]],terrain.bounds,14)) continue;
    arms.sort((a,b)=>a.angle-b.angle);
    if (arms.some((a,i)=>{
      const b=arms[(i+1)%arms.length];
      return a.direction[0]*b.direction[0]+a.direction[1]*b.direction[1]>.94;
    })) continue;
    const footprints=[];
    for (const [i,a] of arms.entries()) {
      const b=arms[(i+1)%arms.length];
      const shape=cornerSection(a,b);
      if (!shape) continue;
      const {corner,edge,outer}=shape, box=extent([corner,...outer]);
      if (!overlaps(box,terrain.bounds) || obstructions.some(f=>overlaps(f.box,box,.35))) continue;
      const before=buffer.positions.length, lift=pavementLift(a.road);
      const tint=concreteSurface(a.road)?concrete:asphalt;
      const deck=groundContact(terrain,buffer,tint,null,true);
      const verge=groundContact(terrain,buffer,tint,turf,false);
      const top=([x,z])=>[x,z,lift,0], ground=([x,z])=>[x,z,.025,.90];
      for (let j=1;j<edge.length;j++) {
        deck([corner,edge[j-1],edge[j]].map(top));
        verge([top(edge[j-1]),ground(outer[j-1]),ground(outer[j]),top(edge[j])]);
      }
      if (buffer.positions.length>before) footprints.push({box,outer:[corner,...outer],holes:[]});
    }
    if (footprints.length) records.push({id:`junction:${id}`,point,kind:'rounded junction',corners:footprints.length,footprints,
      source:[...new Set(arms.map(({road})=>road.source).filter(Boolean))].join(', '),representative:true});
  }
  const mesh=buffer.mesh(materials.roads);
  if (mesh) mesh.receiveShadow=true;
  return {mesh,records};
}

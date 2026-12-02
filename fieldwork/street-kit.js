import {contains, overlaps, surfaceHeight} from './geography.js';
import {MeshBuffer} from './mesh.js';
import {appendGroundPolygon,groundContact} from './ground-pavement.js';
import {pavementLift,roadPoint,roadSection} from './roads.js';
import {Color} from '../vendor/three.module.js';
import {appendCorridorPaint} from './corridor-paint.js';

const paint=new Color('#e9e3cd');
const curbTop=new Color('#a3a298'), curbFace=new Color('#87877f');
const excluded=/^(motorway|trunk|motorway_link|trunk_link)$/;

function roadHit(roads,point) {
  const [x,z]=point;
  let selected, best=3.6;
  for (const road of roads) {
    if (!road.paved || road.walk || road.bridge || excluded.test(road.kind) ||
        x<road.box[0]-best || x>road.box[2]+best || z<road.box[1]-best || z>road.box[3]+best) continue;
    for (let i=0;i<road.stations.length-1;i++) {
      const [a,b]=road.stations[i], [c,d]=road.stations[i+1];
      const dx=c-a,dz=d-b, span=Math.hypot(dx,dz);
      if (span<.1) continue;
      const along=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(span*span)));
      const xAt=a+dx*along, zAt=b+dz*along;
      const distance=Math.hypot(x-xAt,z-zAt);
      if (distance>=best || distance>road.width*.58) continue;
      best=distance;
      selected={x:xAt,z:zAt,tx:dx/span,tz:dz/span,road,i,along};
    }
  }
  return selected;
}

function crosswalk(buffer,hit,finish,edges,terrain) {
  const {x,z,tx,tz,road,i,along}=hit;
  const spans=edges?.get(road.id);
  const width=side=>{
    if (!spans) return road.width*.5;
    return spans[i][side]+(spans[i+1][side]-spans[i][side])*along;
  };
  const left=width(0)-.18, right=width(1)-.18;
  const world=(u,v)=>[x+tx*u-tz*v,z+tz*u+tx*v];
  const stripe=(a,b,c,d)=>appendGroundPolygon(buffer,[[world(a,c),world(b,c),world(b,d),world(a,d)]],
    terrain,paint,pavementLift(road)+.019);
  if (finish==='lines') {
    stripe(-1.24,-1.13,-left,right);
    stripe(1.13,1.24,-left,right);
  } else {
    const stride=(left+right)/Math.max(3,Math.ceil((left+right)/.8));
    for (let v=-left+stride*.16;v<right;v+=stride) stripe(-1.22,1.22,v,Math.min(right,v+stride*.65));
  }
}

function kerbs(buffer,road,terrain,edges,ground,crossings) {
  const spans=edges?.get(road.id);
  const stations=road.stations, lift=pavementLift(road), top=lift+.133;
  const drape=groundContact(terrain,buffer,curbTop);
  for (const side of road.curbSides ?? []) {
    const point=(i,offset)=>{
      const section=roadSection(road,i,spans);
      const width=side<0?section.left:section.right;
      return roadPoint(section,side*(width+offset));
    };
    // Leave an opening at each source segment junction.
    for (let i=2;i<stations.length-3;i++) {
      const a=point(i,-.02), b=point(i+1,-.02), c=point(i+1,.15), d=point(i,.15);
      const run=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (run<.025) continue;
      const nearby=crossings.filter(hit=>Math.abs(hit.i-i)<4);
      const pieces=nearby.length?Math.ceil(run/.50):1;
      const section=t=>{
        const [x,z]=a.map((value,j)=>value+(b[j]-value)*t);
        const [u,v]=d.map((value,j)=>value+(c[j]-value)*t);
        const offsets=nearby.map(({x:cx,z:cz,tx,tz})=>Math.abs((x-cx)*tx+(z-cz)*tz));
        const ramp=Math.max(0,Math.min(1,(Math.min(...offsets)-1.17)/.92));
        const height=lift+.025+(top-lift-.025)*ramp;
        return [[x,z,height,0],[u,v,height,0]];
      };
      let [near,outer]=section(0);
      for (let part=1;part<=pieces;part++) {
        const [end,far]=section(part/pieces);
        drape([near,end,far,outer]);
        const [x,z,h]=near,[u,v,k]=end;
        if (contains(terrain.bounds,x,z) && contains(terrain.bounds,u,v)) {
          const y=ground(x,z),w=ground(u,v);
          buffer.quad([x,y+lift-.004,z],[u,w+lift-.004,v],[u,w+k,v],[x,y+h,z],curbFace);
        }
        near=end;outer=far;
      }
    }
  }
}

// An approach needs both a mapped traffic control and a connected road node.
// Locate the stop bar upstream of the cleared intersection along its grade.
function approachStation(road,index,direction,distance) {
  const {stations}=road;
  for (let i=index,j=i+direction;j>=0 && j<stations.length;i=j,j+=direction) {
    const [x,z]=stations[i],[a,b]=stations[j];
    const length=Math.hypot(a-x,b-z);
    if (length<.12) continue;
    if (distance<=length) {
      const t=distance/length;
      return {point:[x+(a-x)*t,z+(b-z)*t],outward:[(a-x)/length,(b-z)/length],i,j,t};
    }
    distance-=length;
  }
  return null;
}

function signalStopBars(buffer,features,terrain,edges) {
  const nodes=new Map();
  for (const road of features.roads) for (const [index,clearance] of road.junctionClearance ?? []) {
    if (!road.paved || road.walk || road.bridge || excluded.test(road.kind) ||
        /^(service|driveway)$/.test(road.kind)) continue;
    const point=road.stations[index];
    const key=point.map(n=>Math.round(n*4)).join(',');
    if (!nodes.has(key)) nodes.set(key,{point,approaches:[]});
    nodes.get(key).approaches.push({road,index,clearance});
  }
  const used=new Set(),marks=new Set(),records=[];
  for (const fixture of features.landmarks ?? []) {
    if (fixture.kind!=='traffic_signals' || !fixture.point) continue;
    const [x,z]=fixture.point;
    let node,nearest=21;
    for (const entry of nodes.values()) {
      const d=Math.hypot(x-entry.point[0],z-entry.point[1]);
      if (d>=nearest) continue;
      nearest=d;
      node=entry;
    }
    if (!node || used.has(node)) continue;
    used.add(node);
    for (const {road,index,clearance} of node.approaches) for (const direction of [-1,1]) {
      const toward=direction===-1?'forward':'backward';
      if (road.oneway && road.onewayHeading!==toward) continue;
      const bar=approachStation(road,index,direction,clearance+2.65);
      if (!bar) continue;
      const [x,z]=bar.point, [dx,dz]=bar.outward;
      const key=[Math.round(x/1.5),Math.round(z/1.5),Math.round(dx*2),Math.round(dz*2)].join(',');
      if (marks.has(key)) continue;
      const spans=edges?.get(road.id), nominal=road.width*.5;
      const width=side=>spans?spans[bar.i][side]*(1-bar.t)+spans[bar.j][side]*bar.t:nominal;
      const positive=direction===-1?width(1):width(0),negative=direction===-1?width(0):width(1);
      const left=road.oneway?-negative+.22:.12,right=positive-.23;
      // The road direction reverses relative to the outward approach. Paint
      // only the inbound carriageway on two-way roads.
      const world=(advance,offset)=>[x+dx*advance+dz*offset,z+dz*advance-dx*offset];
      const start=buffer.positions.length;
      appendGroundPolygon(buffer,[[world(-.16,left),world(.16,left),world(.16,right),world(-.16,right)]],
        terrain,paint,pavementLift(road)+.017);
      if (start===buffer.positions.length) continue;
      marks.add(key);
      records.push({id:fixture.id,kind:'signal stop bar',source:fixture.source,point:bar.point,representative:true});
    }
  }
  return records;
}

export function buildStreetDetails({terrain,features,materials},edges=null) {
  const buffer=new MeshBuffer(), records=[];
  const roadCrossings=new Map();
  const ground=(x,z)=>surfaceHeight(terrain,x,z);
  for (const crossing of features.crossings ?? []) {
    const [x,z]=crossing.point;
    if (!overlaps([x-14,z-14,x+14,z+14],terrain.bounds)) continue;
    const match=roadHit(features.roads,crossing.point);
    if (!match) continue;
    const matches=roadCrossings.get(match.road) ?? [];
    matches.push(match);
    roadCrossings.set(match.road,matches);
    const start=buffer.positions.length;
    crosswalk(buffer,match,crossing.finish,edges,terrain);
    if (start!==buffer.positions.length) records.push({id:crossing.id,kind:'marked crossing',
      source:'Overture',point:crossing.point,representative:true});
  }
  for (const road of features.roads) {
    const stripes=appendCorridorPaint(buffer,road,terrain,edges?.get(road.id));
    if (stripes) records.push({id:road.id,kind:'corridor paint',source:road.source,triangles:stripes,representative:true});
    if (!road.paved || road.walk || road.bridge || !road.curbSides?.length) continue;
    const start=buffer.positions.length;
    kerbs(buffer,road,terrain,edges,ground,roadCrossings.get(road) ?? []);
    if (start!==buffer.positions.length) records.push({id:road.id,kind:'raised curb',
      source:road.source,representative:true});
  }
  records.push(...signalStopBars(buffer,features,terrain,edges));
  const mesh=buffer.mesh(materials.landmarks);
  if (mesh) mesh.receiveShadow=true;
  return {mesh,records};
}

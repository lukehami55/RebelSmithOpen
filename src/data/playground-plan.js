import {contains,insidePolygon,surfaceHeight} from './geography.js';

export const playgroundEquipment=new Set(['swing','slide','climbingframe','seesaw','springy',
  'basket_swing','nest_swing','sandpit','sandbox','balancebeam','balance_beam','roundabout','spinner',
  'playhouse','monkey_bars','climbing_net','climbing_dome','boulder','musical_instrument','spring_rider']);

const areaOf=({outer})=>Math.abs(outer.reduce((sum,[x,z],i)=>{
  const [a,b]=outer[(i+1)%outer.length];
  return sum+x*b-a*z;
},0))*.5;
const centerOf=([w,n,e,s])=>[(w+e)/2,(n+s)/2];
const sizes={compact:[1.52,2.72],connected:[2.76,3.02],swing:[2.15,1.52],
  slide:[.91,2.21],climbingframe:[1.57,1.41],seesaw:[1.63,.53],springy:[.64,.66]};

export function playPoint({anchor,axis},x,z) {
  return [anchor[0]+axis[0]*x-axis[1]*z,anchor[1]+axis[1]*x+axis[0]*z];
}

function longestEdge(shape) {
  let length=0, axis=[1,0];
  for (const [i,[x,z]] of shape.outer.entries()) {
    const [u,v]=shape.outer[(i+1)%shape.outer.length],d=Math.hypot(u-x,v-z);
    if (d<=length) continue;
    const sign=(u-x || v-z)>=0?1:-1;
    axis=[sign*(u-x)/d,sign*(v-z)/d];
    length=d;
  }
  return axis;
}

function probePoints(plan) {
  const [w,d]=sizes[plan.model];
  return [-1,0,1].flatMap(x=>[-1,0,1].map(z=>playPoint(plan,x*w,z*d)));
}

function roadOccupies(plan,roads) {
  const {anchor:[x,z],axis:[ux,uz]}=plan;
  const [w,d]=sizes[plan.model],radius=Math.hypot(w,d);
  const local=([a,b])=>[(a-x)*ux+(b-z)*uz,(b-z)*ux-(a-x)*uz];
  function reaches([a,b],[c,d],width,depth) {
    let enter=0,leave=1;
    for (const [origin,end,limit] of [[a,c,width],[b,d,depth]]) {
      const delta=end-origin;
      if (Math.abs(delta)<1e-8) {
        if (Math.abs(origin)>limit) return false;
        continue;
      }
      const first=(-limit-origin)/delta,last=(limit-origin)/delta;
      enter=Math.max(enter,Math.min(first,last));leave=Math.min(leave,Math.max(first,last));
    }
    return enter<=leave;
  }
  for (const road of roads) {
    const half=road.width/2+.22;
    const [west,n,e,s]=road.box,range=half+radius;
    if (x<west-range || x>e+range || z<n-range || z>s+range) continue;
    const points=(road.stations ?? road.points).map(local);
    for (let i=1;i<points.length;i++) {
      if (reaches(points[i-1],points[i],w+half,d+half)) return true;
    }
  }
  return false;
}

export function planPlaygrounds(features,terrain,hints=null) {
  const {landmarks=[]}=features;
  // This older preview has a smaller library than the recreation kit.
  const equipment=landmarks.filter(f=>f.profile==='play-equipment' && f.point && sizes[f.equipment]);
  const pads=landmarks.filter(f=>f.kind==='playground' && f.outer);
  if (!equipment.length && !pads.length) return [];
  const blockers=['water','buildings','parking','courts'].flatMap(key=>features[key] ?? []);
  const roads=(features.roads ?? []).filter(r=>!r.bridge && !r.tunnel && r.width>0);
  const {bounds}=terrain;
  function fits(candidate,pad=null) {
    if (!contains(bounds,...candidate.anchor)) return false;
    const points=probePoints(candidate);
    if (roadOccupies(candidate,roads) || points.some(([x,z])=>pad && !insidePolygon(x,z,pad) ||
        !contains(bounds,x,z) || blockers.some(p=>contains(p.box,x,z) && insidePolygon(x,z,p)))) return false;
    const heights=points.map(([x,z])=>surfaceHeight(terrain,x,z));
    return Math.max(...heights)-Math.min(...heights)<=.67;
  }
  const plans=[];
  if (hints===null) {
    for (const feature of equipment) {
      const {point:anchor,orientation,equipment:model}=feature;
      const angle=Number.isFinite(orientation)?(orientation+180)*Math.PI/180:0;
      const axis=[Math.cos(angle),Math.sin(angle)];
      const plan={feature,anchor,axis,model,placement:'Mapped equipment point'};
      if (fits(plan)) plans.push(plan);
    }
  }
  for (const feature of pads) {
    const [w,n,e,s]=feature.box;
    const center=centerOf(feature.box);
    if (!contains(bounds,...center) || (e-w)*(s-n)>15000 ||
        equipment.some(item=>insidePolygon(...item.point,feature))) continue;
    const hintsForPad=hints?.find(hint=>hint.id===feature.id);
    if (hints && !hintsForPad) continue;
    const axis=longestEdge(feature);
    const points=hintsForPad?.anchors ?? [{point:center}];
    if (!hintsForPad) {
      for (let j=1;j<8;j++) for (let i=1;i<8;i++) points.push({point:[w+(e-w)*i/8,n+(s-n)*j/8]});
      const distance=({point:[x,z]})=>Math.hypot(x-center[0],z-center[1]);
      points.sort((a,b)=>distance(a)-distance(b));
    }
    const models=areaOf(feature)>185?['connected','compact']:['compact'];
    let accepted=null;
    for (const model of models) {
      for (const {point:anchor,confidence} of points) {
        const plan={feature,anchor,axis,model,placement:hints?'NAIP-supported play surface':'Mapped play area',confidence};
        if (fits(plan,feature)) {accepted=plan;break;}
      }
      if (accepted) break;
    }
    if (accepted) plans.push(accepted);
  }
  return plans;
}

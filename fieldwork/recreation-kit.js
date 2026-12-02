import {Color} from '../vendor/three.module.js';
import {contains,insidePolygon,surfaceHeight} from './geography.js';
import {MeshBuffer} from './mesh.js';
import {compileCourtPlans,courtPoint} from './recreation-plan.js';
import {courtGrade} from './court-grade.js';

const paint=new Color('#e8e4d4'), metal=new Color('#515a52'), net=new Color('#4a524b');
const playColors={tennis:'#405d82',pickleball:'#506b7b',basketball:'#5f746e'};
const apron=new Color('#536e5e'),edge=new Color('#525550'),basecourse=new Color('#737060');
const hoopBoard=new Color('#d3d6ca'), rim=new Color('#a5573a');

function basketballHoops(buffer,plan,level) {
  const {halfLength:a}=plan;
  let rendered=0;
  for (const s of [-1,1]) {
    const post=s*(a+.62), backboard=s*(a-1.22), center=s*(a-1.60);
    if (![-.29,.29].every(du=>[-.29,.29].every(v=>
      insidePolygon(...courtPoint(plan,post+du,v),plan.outline)))) continue;
    const y=level(...courtPoint(plan,post,0));
    const point=(u,v,h)=>{const [x,z]=courtPoint(plan,u,v);return [x,y+h,z];};
    const box=(u,v,h,length,width,height,tint)=>{
      const ring=[[-1,-1],[-1,1],[1,1],[1,-1]];
      const lower=ring.map(([i,j])=>point(u+i*length/2,v+j*width/2,h-height/2));
      const upper=ring.map(([i,j])=>point(u+i*length/2,v+j*width/2,h+height/2));
      buffer.quad(...upper,tint);
      for (let i=0;i<4;i++) buffer.quad(lower[i],lower[(i+1)%4],upper[(i+1)%4],upper[i],tint);
    };
    box(post,0,.54,.24,.23,1.12,metal);
    box(post,0,1.69,.115,.115,3.42,metal);
    box((post+backboard)/2,0,3.24,Math.abs(post-backboard),.11,.09,metal);
    box(backboard,0,3.42,.06,1.8,1.05,hoopBoard);
    box(backboard-s*.035,0,3.24,.015,.59,.038,metal);
    box(backboard-s*.18,0,3.045,.30,.11,.045,rim);
    const ring=(i,r,h)=>point(center+r*Math.cos(i*Math.PI/10),r*Math.sin(i*Math.PI/10),h);
    for (let i=0;i<20;i++) {
      buffer.quad(ring(i,.24,3.057),ring(i+1,.24,3.057),ring(i+1,.222,3.057),ring(i,.222,3.057),rim);
      buffer.quad(ring(i,.24,3.044),ring(i+1,.24,3.044),ring(i+1,.24,3.057),ring(i,.24,3.057),rim);
      // The crossed cords taper to the lower opening.
      buffer.quad(ring(i,.225,3.044),ring(i+.07,.225,3.044),ring(i+1,.135,2.68),ring(i+.93,.135,2.68),paint);
    }
    rendered++;
  }
  return rendered;
}

export function buildRecreationDetails({terrain,features,materials}) {
  const playing=new MeshBuffer(), runoffs=new MeshBuffer(), markings=new MeshBuffer(), equipment=new MeshBuffer(), records=[];
  const courtSpans=new Map();
  const ground=(x,z)=>surfaceHeight(terrain,x,z);
  const plans=features.courtPlans ?? compileCourtPlans(features.courts);
  for (const [index,plan] of plans.entries()) {
    const {halfLength:a,halfWidth:b,sport,netHeight}=plan;
    const grade=courtGrade(plan,terrain);
    const level=grade?.height ?? ((x,z)=>ground(x,z)+.146);
    const at=(u,v)=>courtPoint(plan,u,v);
    const surface=(u,v)=>{const [x,z]=at(u,v);return [x,level(x,z)+.006,z];};
    const corners=[at(-a,-b),at(a,-b),at(a,b),at(-a,b)];
    const lines=playing.positions.length;
    const surfaceColor=new Color(playColors[sport]);
    const draw=(buffer,points,lift,color)=>{
      const polygon={outer:points,holes:[]};
      const height=(x,z)=>level(x,z)+lift;
      if (grade) buffer.flatPolygon(polygon,height,color);
      else buffer.draped(polygon,terrain.bounds,height,color,1.6);
    };
    if (grade) {
      runoffs.flatPolygon({...plan.outline,holes:[corners]},grade.height,apron);
      const ring=plan.outline.outer;
      for (let i=0;i<ring.length;i++) {
        const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
        const near=grade.height(x,z),far=grade.height(u,v);
        const lower=Math.max(near-.075,grade.bottom),upper=Math.max(far-.075,grade.bottom);
        runoffs.quad([x,lower,z],[u,upper,v],[u,far,v],[x,near,z],edge);
        runoffs.quad([x,grade.bottom,z],[u,grade.bottom,v],[u,upper,v],[x,lower,z],basecourse);
      }
    }
    draw(playing,corners,0,surfaceColor);
    const stroke=(u0,v0,u1,v1,width=.06)=>{
      const length=Math.hypot(u1-u0,v1-v0);
      const du=(v1-v0)*width*.5/length,dv=(u0-u1)*width*.5/length;
      draw(markings,[at(u0+du,v0+dv),at(u1+du,v1+dv),at(u1-du,v1-dv),at(u0-du,v0-dv)],grade ? .012 : .021,paint);
    };
    const curve=(u,v,r,start,end,sign,segments)=>{
      const points=Array.from({length:segments+1},(_,i)=>{
        const t=start+(end-start)*i/segments;
        return [u+sign*r*Math.cos(t),v+r*Math.sin(t)];
      });
      for (let i=1;i<points.length;i++) stroke(...points[i-1],...points[i]);
      return points;
    };
    for (const u of [-a,a]) stroke(u,-b,u,b);
    for (const v of [-b,b]) stroke(-a,v,a,v);
    if (sport==='tennis' || sport==='pickleball') {
      const service=sport==='tennis'?6.4:2.13;
      const inner=sport==='tennis'?Math.min(4.115,b):b;
      if (inner<b) for (const v of [-inner,inner]) stroke(-a,v,a,v);
      for (const u of [-service,service]) stroke(u,-inner,u,inner);
      if (sport==='tennis') stroke(-service,0,service,0);
      else for (const s of [-1,1]) stroke(s*service,0,s*a,0);
    } else {
      stroke(0,-b,0,b);
      curve(0,0,1.83,0,2*Math.PI,1,48);
      for (const s of [-1,1]) {
        const end=s*(a-5.8);
        for (const v of [-2.45,2.45]) stroke(s*a,v,end,v);
        stroke(end,-2.45,end,2.45);
        curve(end,0,1.83,-Math.PI/2,Math.PI/2,-s,24);
        const radius=6.75;
        const angle=Math.asin(Math.min(b-.9,radius-.08)/radius);
        const arc=curve(s*(a-1.6),0,radius,-angle,angle,-s,36);
        for (const [u,v] of [arc[0],arc.at(-1)]) stroke(s*a,v,u,v);
      }
    }
    if (playing.positions.length===lines) continue;
    courtSpans.set(index,[lines,playing.positions.length]);
    const owned=contains(terrain.bounds,...plan.center);
    if (netHeight && owned) {
      const y=(u,v,h)=>{const p=surface(u,v);p[1]+=h;return p;};
      const extended=b+(sport==='tennis'?.914:.27);
      const halfNet=[-extended,extended].every(v=>insidePolygon(...at(0,v),plan.outline))?extended:b-.04;
      for (const v of [-halfNet,halfNet]) {
        equipment.quad(y(-.045,v,0),y(.045,v,0),y(.045,v,netHeight+.075),y(-.045,v,netHeight+.075),metal);
        equipment.quad(y(0,v-.045,0),y(0,v+.045,0),y(0,v+.045,netHeight+.075),y(0,v-.045,netHeight+.075),metal);
      }
      const top=v=>netHeight-(1-Math.abs(v/halfNet))*.075;
      const tracks=Math.ceil(2*halfNet/.24);
      for (let i=0;i<tracks;i++) {
        const left=-halfNet+i*2*halfNet/tracks,right=-halfNet+(i+1)*2*halfNet/tracks;
        equipment.quad(y(0,left,top(left)-.042),y(0,right,top(right)-.042),y(0,right,top(right)),y(0,left,top(left)),paint);
        equipment.quad(y(0,left,.10),y(0,left+.011,.10),y(0,left+.011,top(left)-.02),y(0,left,top(left)-.02),net);
        for (const h of [.24,.44,.64]) {
          equipment.quad(y(0,left,h),y(0,right,h),y(0,right,h+.009),y(0,left,h+.009),net);
        }
      }
    }
    if (owned) {
      const hoops=sport==='basketball'?basketballHoops(equipment,plan,level):0;
      records.push({id:plan.id,source:plan.source,kind:sport,point:plan.center,outline:plan.outline.box,
        representative:true,hoops,gradeFitted:Boolean(grade),
        ...(grade?{gradeSlope:grade.slope,maxRaise:grade.maxRaise}:{})});
    }
  }
  const surround=runoffs.mesh(materials.court),courtSurface=playing.mesh(materials.court);
  const lines=markings.mesh(materials.courtMarkings),props=equipment.mesh(materials.landmarks);
  for (const mesh of [surround,courtSurface,lines]) if (mesh) mesh.receiveShadow=true;
  if (props) props.castShadow=props.receiveShadow=true;
  return {objects:[surround,courtSurface,lines,props].filter(Boolean),records,courtSurface,courtSpans};
}

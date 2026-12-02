import {BoxGeometry,Color,CylinderGeometry,Quaternion,Vector3} from '../vendor/three.module.js';
import {surfaceHeight} from './geography.js';
import {MeshBuffer} from './mesh.js';
import {planPlaygrounds,playPoint} from './playground-plan.js';

const cube=new BoxGeometry(),cylinder=new CylinderGeometry(1,1,1,8);
const up=new Vector3(0,1,0),identity=new Quaternion();
const finish=hex=>new Color(hex);
const steel=finish('#424c4d'), hardware=finish('#889091'),deck=finish('#60594c'),rope=finish('#b6a588');
const palettes=[
  {roof:finish('#365e7e'),slide:finish('#c9a14b'),panels:finish('#537d78')},
  {roof:finish('#945c44'),slide:finish('#c5a466'),panels:finish('#426b85')},
  {roof:finish('#547157'),slide:finish('#42848e'),panels:finish('#b78e4f')},
];

function drawPlan(buffer,plan,terrain) {
  const {anchor,model,feature}=plan;
  const lift=feature.profile==='surface'?.095:0;
  const y=surfaceHeight(terrain,...anchor)+lift;
  const ground=(x,z)=>surfaceHeight(terrain,...playPoint(plan,x,z))-y+lift;
  const seed=Array.from(String(feature.id),c=>c.charCodeAt(0)).reduce((n,k)=>n+k,0);
  const palette=palettes[seed%palettes.length];
  const local=(x,h,z)=>{const [u,v]=playPoint(plan,x,z);return [u,y+h,v];};
  const vector=new Vector3();
  function part(geometry,center,scale,tint,rotation=identity) {
    const {position}=geometry.attributes, {index}=geometry;
    const points=Array.from({length:position.count},(_,i)=>{
      vector.fromBufferAttribute(position,i).multiply(scale).applyQuaternion(rotation).add(center);
      return local(vector.x,vector.y,vector.z);
    });
    for (let i=0;i<index.count;i+=3) {
      buffer.triangle(points[index.getX(i)],points[index.getX(i+1)],points[index.getX(i+2)],tint);
    }
  }
  const box=(x,h,z,w,d,t,tint)=>part(cube,new Vector3(x,h,z),new Vector3(w,d,t),tint);
  function beam(a,b,radius,tint=steel) {
    const from=new Vector3(...a), to=new Vector3(...b), diff=to.clone().sub(from);
    const length=diff.length();
    if (length<.001) return;
    part(cylinder,from.addScaledVector(diff,.5),new Vector3(radius,length,radius),tint,
      new Quaternion().setFromUnitVectors(up,diff.normalize()));
  }
  const quad=(a,b,c,d,tint)=>buffer.quad(local(...a),local(...b),local(...c),local(...d),tint);
  function post(x,z,top,radius=.062) {
    const base=ground(x,z);
    beam([x,base-.21,z],[x,top,z],radius);
    beam([x,base-.035,z],[x,base+.085,z],radius*1.34,hardware);
    beam([x,top-.024,z],[x,top+.016,z],radius*1.05);
  }
  function slide(x,from,to,top) {
    const base=ground(x,to)+.17;
    let previous=[from,top];
    for (let i=1;i<=18;i++) {
      const t=i/18,z=from+(to-from)*t,h=top+(base-top)*t*t*(3-2*t);
      const [p,k]=previous;
      quad([x-.32,k,p],[x-.32,h,z],[x+.32,h,z],[x+.32,k,p],palette.slide);
      quad([x+.32,k-.065,p],[x+.32,h-.065,z],[x-.32,h-.065,z],[x-.32,k-.065,p],palette.slide);
      for (const s of [-1,1]) {
        const u=x+s*.32,v=x+s*.352;
        quad([u,k-.065,p],[u,h-.065,z],[u,h+.13,z],[u,k+.13,p],palette.slide);
        quad([u,k+.13,p],[u,h+.13,z],[v,h+.13,z],[v,k+.13,p],palette.slide);
        quad([v,k+.13,p],[v,h+.13,z],[v,h-.065,z],[v,k-.065,p],palette.slide);
      }
      previous=[z,h];
    }
    beam([x-.21,ground(x-.21,to-.17)-.04,to-.17],[x-.21,base-.03,to-.17],.037);
    beam([x+.21,ground(x+.21,to-.17)-.04,to-.17],[x+.21,base-.03,to-.17],.037);
  }
  function ladder(x,z,top) {
    const base=Math.max(ground(x-.36,z-.45),ground(x+.36,z-.45));
    for (const a of [-.36,.36]) {
      beam([x+a,ground(x+a,z-.45)-.05,z-.45],[x+a,top+.63,z+.1],.039);
    }
    for (let h=base+.22;h<top-.05;h+=.22) {
      const t=(h-base)/(top+.63-base);
      beam([x-.36,h,z-.45+t*.55],[x+.36,h,z-.45+t*.55],.035,hardware);
    }
  }
  function guard(x,z,a,b,h) {
    const [l,r]=a;
    const point=(t,height)=>[x+l+(r-l)*t,height,z+b[0]+(b[1]-b[0])*t];
    for (const height of [h+.12,h+.76]) beam(point(0,height),point(1,height),.035);
    const count=Math.max(2,Math.ceil(Math.hypot(r-l,b[1]-b[0])/.15));
    for (let i=0;i<=count;i++) beam(point(i/count,h+.12),point(i/count,h+.76),.018,palette.panels);
  }
  function tower(x,z,h,door) {
    for (const a of [-.71,.71]) for (const b of [-.72,.72]) post(x+a,z+b,h+1.55);
    box(x,h-.10,z,1.56,.17,1.56,steel);
    for (let i=-3;i<=3;i++) box(x,h-.013,z+i*.215,1.53,.057,.208,deck);
    for (const side of [-1,1]) {
      if (door!==side) guard(x,z,[side*.72,side*.72],[-.72,.72],h);
      guard(x,z,[-.72,-.39],[side*.72,side*.72],h);
      guard(x,z,[.39,.72],[side*.72,side*.72],h);
    }
    const e=h+1.5,peak=e+.43;
    const shade=seed%2===0;
    const radius=shade?1.18:.97;
    const ring=[[-radius,-.95],[-radius,.95],[radius,.95],[radius,-.95]].map(([a,b])=>[x+a,e,z+b]);
    for (let i=0;i<4;i++) {
      const a=ring[i],b=ring[(i+1)%4],c=[x,peak,z];
      if (shade) {
        const middle=(a,b)=>a.map((value,j)=>(value+b[j])*.5);
        const p=middle(a,b),q=middle(a,c),r=middle(b,c);
        p[1]-=.085;q[1]-=.063;r[1]-=.063;
        for (const [u,v,w] of [[a,p,q],[p,b,r],[q,r,c],[p,r,q]]) buffer.triangle(local(...u),local(...v),local(...w),palette.roof);
        beam(a,p,.013,palette.roof);beam(p,b,.013,palette.roof);
      } else buffer.triangle(local(...a),local(...b),local(...c),palette.roof);
      quad([a[0],a[1]-.055,a[2]],[b[0],b[1]-.055,b[2]],b,a,palette.roof);
      beam(a,c,.019,palette.roof);
    }
  }
  if (model==='connected' || model==='compact') {
    const connected=model==='connected',a=connected?-1.32:0;
    tower(a,-.18,1.18,connected?1:0);
    slide(a,.58,2.58,1.18);
    ladder(a,-.96,1.18);
    if (connected) {
      tower(1.32,-.18,1.04,-1);
      for (let i=0;i<7;i++) {
        const t=i/6;
        box((t-.5)*.96,1.10+(.5-t)*.14-.018,-.18,.17,.079,.96,deck);
      }
      for (const z of [-.64,.28]) {
        beam([-.58,1.13,z],[.58,.99,z],.055);
        beam([-.58,1.94,z],[.58,1.8,z],.038);
        for (const x of [-.52,-.26,0,.26,.52]) beam([x,1.08-x*.13,z],[x,1.87-x*.13,z],.022,palette.panels);
      }
      ladder(1.32,-.96,1.04);
      box(1.32,1.53,.53,.75,.64,.074,palette.panels);
    }
  } else if (model==='swing') {
    const top=Math.max(1.85,Math.min(3.35,feature.height ?? 2.6));
    const span=Math.min(1.9,Math.max(1.48,(feature.width ?? 3.62)*.5));
    for (const x of [-span,span]) for (const d of [-1,1]) {
      beam([x,ground(x,d*1.02)-.04,d*1.02],[x,top,0],.069);
    }
    beam([-span-.11,top,0],[span+.11,top,0],.071,palette.roof);
    for (const x of [-.83,.83]) {
      const h=ground(x,0)+.53;
      for (const s of [-1,1]) beam([x+s*.27,top-.06,0],[x+s*.23,h,0],.014,hardware);
      box(x,h,0,.55,.053,.25,deck);
    }
  } else if (model==='slide') {
    const top=Math.max(.78,Math.min(2.1,feature.height ?? 1.28));
    for (const x of [-.42,.42]) for (const z of [-1.36,-.67]) post(x,z,top+.65,.051);
    box(0,top-.035,-1.01,.94,.075,.77,deck);
    for (const x of [-.42,.42]) guard(0,-1.01,[x,x],[-.35,.35],top-.12);
    ladder(0,-1.41,top);
    slide(0,-.63,2.04,top);
  } else if (model==='climbingframe') {
    for (const x of [-1.34,1.34]) for (const z of [-.85,.85]) post(x,z,2.15);
    for (const z of [-.85,.85]) beam([-1.34,2.13,z],[1.34,2.13,z],.05,palette.panels);
    for (let i=-3;i<=3;i++) beam([i*.40,2.13,-.86],[i*.40,2.13,.86],.038,hardware);
    for (const x of [-1.34,1.34]) for (let i=1;i<=6;i++) {
      beam([x,ground(x,0)+i*.27,-.85],[x,ground(x,0)+i*.27,.85],.034,rope);
    }
  } else if (model==='seesaw') {
    post(0,0,.77,.093);
    box(0,.78,0,2.98,.13,.135,palette.roof);
    for (const x of [-1.26,1.26]) {
      box(x,.875,0,.42,.074,.31,deck);
      beam([x*.77,.86,-.11],[x*.77,1.13,-.11],.03);
      beam([x*.77,1.13,-.11],[x*.77,1.13,.11],.03);
      beam([x*.77,1.13,.11],[x*.77,.86,.11],.03);
    }
  } else {
    let previous=[.12,.04,0];
    for (let i=1;i<=30;i++) {
      const angle=i*Math.PI/3,p=[.12*Math.cos(angle),.04+.014*i,.12*Math.sin(angle)];
      beam(previous,p,.029,steel);
      previous=p;
    }
    box(0,.60,0,.87,.19,.33,palette.slide);
    box(0,.715,0,.45,.072,.35,deck);
    beam([.3,.67,0],[.3,.97,0],.045);
    beam([.3,.97,-.21],[.3,.97,.21],.031,hardware);
  }
}

export function buildPlaygroundDetails({terrain,features,materials},hints=null,baseline=null) {
  const results=new Map();
  for (const plan of planPlaygrounds(features,terrain,hints)) {
    const {feature,anchor,model,placement,confidence}=plan;
    const previous=baseline?.get(feature.id)?.record;
    if (previous?.model===model && Math.hypot(anchor[0]-previous.anchor[0],anchor[1]-previous.anchor[1])<1) continue;
    const buffer=new MeshBuffer();
    drawPlan(buffer,plan,terrain);
    const mesh=buffer.mesh(materials.landmarks);
    mesh.castShadow=mesh.receiveShadow=true;
    const record={id:feature.id,kind:feature.kind,box:feature.box,source:feature.source,anchor,model,placement,
      representative:true,...(confidence==null?{}:{confidence})};
    results.set(feature.id,{mesh,record});
  }
  return results;
}

// Car pose jitter on a place's lane network, in node: node tools/roads/curves/jitter.mjs --root <tree> --place plymouth [--seconds 120]
// Builds each saved tile's network and lanes, merges them as the world does, runs the real traffic, and from every driven car's posed
// position and yaw each frame measures sideways acceleration (a kink driven at speed is a spike) and yaw-rate jumps.
import {readdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import * as THREE from 'three';

const arg=(k,d)=>{const i=process.argv.indexOf(`--${k}`);return i>0?process.argv[i+1]:d;};
const root=path.resolve(arg('root','.')),place=arg('place','plymouth'),seconds=Number(arg('seconds','120'));
const imp=f=>import(pathToFileURL(path.join(root,f)).href);
const {buildNetwork}=await imp('src/gen/roads/network.js'),{buildLanes}=await imp('src/gen/roads/lanes.js');
const {World}=await imp('src/world/world.js'),{createTraffic}=await imp('src/game/traffic.js');

const w=Object.create(World.prototype);
Object.assign(w,{tiles:new Map(),openLanes:new Map(),joints:new Map(),network:{lanes:[],links:[],walks:[],byId:new Map(),version:0},tileAt:()=>null});
const dir=path.resolve(`${process.env.ROAD_PLACES ?? 'work/roads-a/places'}/${place}`);
let cx=0,cz=0,n=0;
for (const file of readdirSync(dir).filter(f=>f.endsWith('.json')).sort()) {
  const t=JSON.parse(readFileSync(path.join(dir,file),'utf8'));
  const net=buildNetwork(t.roads,null,t.buildings,t.padded,t.origin,null),{lanes,links}=buildLanes(net,new Map(),t.bounds);
  for (const l of [...lanes,...links]) l.points=l.points.map(p=>[p[0],p[1],p[2] ?? 0]);
  w.mergeLanes({key:`${t.tx},${t.tz}`,tx:t.tx,tz:t.tz,meta:{lanes,links,walks:[]}});
  cx+=(t.bounds[0]+t.bounds[2])/2;cz+=(t.bounds[1]+t.bounds[3])/2;n++;
}
for (const l of w.network.lanes) for (const p of l.points) if (Number.isNaN(p[1])) p[1]=0;
cx/=n;cz/=n;
const fleet={add:o=>({...o,lights:{head:0,brake:0,turn:0,reverse:0},lamps:[0,0,0,0],wear:new Float32Array(4),door:0,steer:0,wheelAngle:0,spin:0}),remove() {},parkedNear() {},hourly:()=>[],taken:()=>false,parkedAt:()=>null,take:f=>f,changes:0};
const world={network:w.network,groundAt:()=>null,colliders:()=>[],ready:()=>true,waterAt:()=>null,raycast:()=>null,solids:{indexed:()=>false},source:{tiles:new Map()},damage:()=>false};
const camera=new THREE.PerspectiveCamera(60,16/9,.1,3000);
// Looking at the sky from the middle: cars may appear anywhere out of sight.
camera.position.set(cx,1.7,cz);camera.lookAt(cx,100,cz+1);camera.updateMatrixWorld();
const traffic=createTraffic({world,fleet,effects:{crash() {},sparks() {},dust() {},skids:{add() {},lift() {}},tyreSmoke() {}},events:{emit() {}},camera,
  burner:{state:()=>({lit:0,after:0,soot:0}),tick:()=>false,ignite() {},blow() {}},density:1,hour:()=>12});
traffic.index.refresh(w.network);
const dt=1/30,steps=Math.round(seconds/dt),hist=new Map(),lat=[],yawJerk=[];
let frames=0,spikes=0,yawSpikes=0,ms=0,shown=0;const farHist=new Map(),farRatio=[];const why={};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
for (let k=0;k<steps;k++) {
  const t0=performance.now();
  traffic.update(dt,k*dt,{own:[],driving:false,walker:null,people:[],hazards:[]});
  ms+=performance.now()-t0;
  if (k<150) continue;
  for (const c of traffic.cars) {
    const dd=Math.hypot(c.x-cx,c.z-cz);
    if (c.mode!=='drive' || c.latT>0 || dd>420) {hist.delete(c);continue;}
    if (dd>230) {
      // Far cars (decided every 2 or 4 frames): the speed their poses move at against the speed they say they drive.
      const f=farHist.get(c) ?? [];f.push({x:c.x,z:c.z,v:c.v});if (f.length>2) f.shift();farHist.set(c,f);
      if (f.length===2 && f[1].v>3) {const seen=Math.hypot(f[1].x-f[0].x,f[1].z-f[0].z)/dt;farRatio.push(seen/f[1].v);}
      hist.delete(c);continue;
    }
    const h=hist.get(c) ?? [];
    h.push({x:c.x,z:c.z,yaw:c.yaw,v:c.v,a:c.a,lane:c.lane,s:c.s});
    if (h.length>3) h.shift();
    hist.set(c,h);
    if (h.length<3 || h[1].v<2) continue;
    const [p,q,r]=h,ax=(r.x-2*q.x+p.x)/dt/dt,az=(r.z-2*q.z+p.z)/dt/dt,s=Math.sin(q.yaw),co=Math.cos(q.yaw);
    // Sideways part of the acceleration (the car's own braking and speeding up is along it).
    const side=Math.abs(ax*co-az*s);
    const w1=wrap(q.yaw-p.yaw)/dt,w2=wrap(r.yaw-q.yaw)/dt,jerk=Math.abs(w2-w1)/dt;
    lat.push(side);yawJerk.push(jerk);frames++;
    if (side>6) {
      spikes++;
      const where=(r.lane!==q.lane || q.lane!==p.lane?'switch ':'')+(r.lane.isLink?'link:'+r.lane.turn+(r.lane.length<.05?'0':''):'lane')+(r.s<6?' start':r.lane.length-r.s<6?' end':' mid');
      why[where]=(why[where] ?? 0)+1;
      if (process.argv.includes('--show') && shown++<400) console.log(where,side.toFixed(1),'v',r.v.toFixed(1),'s',r.s.toFixed(1),'/',r.lane.length.toFixed(1),r.lane.id.slice(0,60),r.x.toFixed(1),r.z.toFixed(1));
    }
    if (jerk>8) yawSpikes++;
  }
}
const q=(list,f)=>{const s=list.toSorted((a,b)=>a-b);return +(s[Math.floor(s.length*f)] ?? 0).toFixed(2);};
console.log(JSON.stringify({place,lanes:w.network.lanes.length,frames,lateral:{p50:q(lat,.5),p99:q(lat,.99),p999:q(lat,.999),over6_per_1000:+(1000*spikes/frames).toFixed(2)},
  yawJerk:{p50:q(yawJerk,.5),p99:q(yawJerk,.99),p999:q(yawJerk,.999),over8_per_1000:+(1000*yawSpikes/frames).toFixed(2)},far:{n:farRatio.length,speedRatio_p50:q(farRatio,.5),p10:q(farRatio,.1),p90:q(farRatio,.9)},ms_per_frame:+(ms/steps).toFixed(2),why}));

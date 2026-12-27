import test from 'node:test';
import assert from 'node:assert/strict';
import {carveDitches,levelBeds,ditchAt,ditchDepth,ditched} from './ditches.js';
import {splineSampler} from '../ground/field.js';
import {STEP,createCar} from '../../game/physics/car.js';

const road=(extra={})=>({cls:'tertiary',rural:true,curbed:false,half:3.5,box:[0,100,200,100],points:[[0,100],[200,100]],length:200,...extra});
const lattice=()=>{const side=101,step=2,out=new Float32Array(side*side).fill(10);return {out,at:{bounds:[0,0],side,step}};};
const distance=half=>(x,z)=>Math.max(0,Math.abs(z-100)-half);
function cut(edge,{away=()=>99,shape=()=>{}}={}) {
  const {out,at}=lattice();
  shape(out,at.side);
  carveDitches(out,at,[edge],{roadDistance:distance(edge.half),away});
  const y=splineSampler({...at,heights:out});
  return {out,y};
}

test('a kerbless country road has a ditch on both sides, and its own bed lies as it lay',()=>{
  const edge=road(),{y}=cut(edge);
  const deep=Array.from({length:30},(_,i)=>30+i*5).filter(x=>ditchDepth(edge,x,100)>.35);
  assert.ok(deep.length>8);
  for (const x of deep) for (const side of [-1,1]) {
    const [u,v]=ditchAt(edge,{x,z:100,dx:1,dz:0},side);
    assert.ok(y(u,v)<9.82,`${x} ${side} ${y(u,v)}`);
    assert.ok(Math.abs(y(x,100)-10)<1e-4 && y(x,100+side*3.5)>9.985);
    assert.ok(y(x,100+side*13)>9.85 && y(x,100+side*17)>9.99);
  }
  // Slopes a car can take, and no edge sharper than a mower leaves.
  const at=o=>y(deep[0],103.5+o);
  for (let o=0;o<12;o+=.5) {
    assert.ok(Math.abs(at(o+.5)-at(o))<.5/3,`slope at ${o}`);
    assert.ok(Math.abs(at(o+1)-2*at(o+.5)+at(o))<.08,`edge at ${o}`);
  }
});

test('a car that leaves the road at 90 km/h goes through the ditch: it bounces, it does not fly',()=>{
  const edge=road(),{y}=cut(edge),x=Array.from({length:60},(_,i)=>40+i*2).sort((a,b)=>ditchDepth(edge,b,100)-ditchDepth(edge,a,100))[0],e=.05;
  const ground=(u,v)=>{const nx=(y(u-e,v)-y(u+e,v))/(2*e),nz=(y(u,v-e)-y(u,v+e))/(2*e),l=Math.hypot(nx,1,nz);return {y:y(u,v),nx:nx/l,ny:1/l,nz:nz/l,surface:'ground'};};
  for (const lean of [0,60]) {
    const car=createCar(),s=car.state,yaw=lean*Math.PI/180;
    car.place(x-Math.sin(yaw)*8/Math.cos(yaw),95.5,yaw,ground);s.vx=Math.sin(yaw)*25;s.vz=Math.cos(yaw)*25;
    let high=0,up=1;
    for (let i=0;i<3/STEP;i++) {car.step({throttle:0,steer:0},ground);high=Math.max(high,s.y-y(s.x,s.z)-car.spec.cg);up=Math.min(up,s.upY);}
    assert.ok(high<1.5 && up>.8,`${lean}: ${high.toFixed(2)} m, ${up.toFixed(2)}`);
  }
});

test('none in town, beside a kerb or where a walk runs; none across a drive; never higher ground',()=>{
  for (const e of [{rural:false},{curbed:true},{bridge:true},{edging:{walks:[{share:.9},{share:0}]}}]) assert.ok(!ditched(road(e)));
  const {out}=cut(road(),{away:x=>Math.abs(x-100)});
  for (const z of [92,94,106,108]) assert.equal(out[z/2*101+50],10);
  // The survey's own deeper cut stays.
  const {out:deep}=cut(road(),{shape:(h,side)=>{for (let k=0;k<side;k++) h[46*side+k]=7;}});
  for (let k=3;k<98;k++) assert.equal(deep[46*101+k],7);
  assert.ok(out.every(v=>v<=10));
});

test('no ditch is dug through a wall of rock: it stands as the survey has it, and so does what lies on top',()=>{
  const {out}=cut(road(),{shape:(h,side)=>{for (let j=54;j<side;j++) for (let k=0;k<side;k++) h[j*side+k]=22;}});
  for (let k=3;k<98;k++) for (let j=54;j<60;j++) assert.ok(out[j*101+k]>21.9,`${j} ${out[j*101+k]}`);
  // A bank of soil is still shaped.
  const bank=(h,side)=>{for (let j=52;j<side;j++) for (let k=0;k<side;k++) h[j*side+k]=10+(j-52);},{out:soil}=cut(road(),{shape:bank}),{out:plain}=lattice();
  bank(plain,101);
  assert.ok(Array.from({length:90},(_,k)=>plain[54*101+k+5]-soil[54*101+k+5]).some(v=>v>.5));
});

test('a road mapped half over the foot of a wall is cut into it; one on a plain slope stays as it lies',()=>{
  const {out,at}=lattice(),side=at.side;
  for (let j=51;j<side;j++) for (let k=0;k<side;k++) out[j*side+k]=22;
  levelBeds(out,at,[road()]);
  const bed=[48,49,50,51,52].map(j=>out[j*side+50]);
  assert.ok(Math.max(...bed)-Math.min(...bed)<2 && Math.max(...bed)<13,bed.map(v=>v.toFixed(1)).join());
  assert.equal(out[55*side+50],22);
  const slope=lattice().out.map((_,o)=>10+.1*Math.floor(o/side)*2),same=slope.slice();
  levelBeds(same,at,[road()]);
  assert.deepEqual(same,slope);
});

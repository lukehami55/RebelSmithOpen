import test from 'node:test';
import assert from 'node:assert/strict';
import {carveDitches,levelBeds,ditchAt,ditchDepth,ditched} from './ditches.js';
import {splineSampler} from '../ground/field.js';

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
    assert.ok(y(x,100+side*13)>9.99);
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

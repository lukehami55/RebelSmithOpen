import test from 'node:test';
import assert from 'node:assert/strict';
import {lotField} from './field.js';
import {agree,solveRows} from './solve.js';
import {layRows} from './lay.js';
import {smooth} from '../contour.js';

// Asphalt in one box on lawn, with painted rows.
function scene(rows,pad=[20,20,236,150]) {
  const paved=(x,z)=>x>=pad[0] && x<pad[2] && z>=pad[1] && z<pad[3],lit=(x,z)=>rows.some(r=>{
    const c=Math.cos(r.angle ?? 0),s=Math.sin(r.angle ?? 0),u=(x-r.x)*c+(z-r.z)*s,v=-(x-r.x)*s+(z-r.z)*c;
    if (u<0 || u>r.length || v<0 || v>r.depth) return false;
    const k=(((u-(v-r.depth/2)*(r.shear ?? 0))/r.pitch)%1+1)%1;
    return Math.min(k,1-k)*r.pitch<.28;
  });
  const color=(x,z,out=[0,0,0])=>{const g=lit(x,z)?150:paved(x,z)?112:null;if (g===null) {out[0]=86;out[1]=112;out[2]=70;} else {out[0]=g;out[1]=g;out[2]=g-2;}return out;};
  const lot=[[pad[0],pad[1]],[pad[2],pad[1]],[pad[2],pad[3]],[pad[0],pad[3]]];
  return (tx,tz)=>{const bounds=[tx*256,tz*256,tx*256+256,tz*256+256];return {bounds,padded:bounds.map((v,i)=>i<2?v-64:v+64),imagery:{color,ndvi:(x,z)=>paved(x,z)?-.05:.35,nir:()=>100},
    vectors:{roads:[],nearBuildings:[],built:[],water:[],parking:[{outer:lot,holes:[],box:pad}],pitches:[],playgrounds:[]}};};
}
const solve=tile=>solveRows(tile,lotField(tile),tile.bounds);

test('a double row is one module: both halves on one set of marks, at its true pitch and direction',()=>{
  const tile=scene([{x:60,z:60,length:99,depth:11,pitch:2.75,angle:.06}])(0,0),rows=solve(tile).filter(r=>r.double);
  assert.ok(rows.length>=2,`${rows.length} halves`);
  const [a,b]=rows.slice(0,2);
  assert.ok(Math.abs(a.pitch-2.75)<.02,`pitch ${a.pitch}`);
  assert.equal(a.pitch,b.pitch);
  assert.ok(Math.abs(Math.atan2(a.uz,a.ux)-.06)<.012,'direction');
  const u=(b.x-a.x)*a.ux+(b.z-a.z)*a.uz;
  assert.ok(Math.abs(u)<.02,`halves jog ${u}`);
  // Divisions fall on paint.
  const [x,z]=[a.x-a.ux*a.count/2*a.pitch,a.z-a.uz*a.count/2*a.pitch],s=(x-60)*Math.cos(.06)+(z-60)*Math.sin(.06),off=s/2.75-Math.round(s/2.75);
  assert.ok(Math.abs(off)<.12,`phase ${off}`);
  assert.ok(a.count>=30 && a.count<=38,`count ${a.count}`);
});

test('tiles on both sides of a seam solve the same rows',()=>{
  const at=scene([{x:200,z:60,length:110,depth:5.5,pitch:2.7},{x:200,z:80,length:110,depth:11,pitch:2.7}],[190,50,330,120]);
  const key=r=>`${r.x.toFixed(4)},${r.z.toFixed(4)},${r.pitch.toFixed(4)},${r.count}`,A=solve(at(0,0)).map(key).sort(),B=solve(at(1,0)).map(key).sort();
  assert.ok(A.length>=3);
  assert.deepEqual(A,B);
});

test('slanted stalls keep their lean',()=>{
  const tile=scene([{x:60,z:60,length:99,depth:5.4,pitch:3,shear:.58}])(0,0),r=solve(tile).sort((a,b)=>b.weight-a.weight)[0];
  assert.ok(Math.abs(r.shear)>.4 && Math.abs(r.shear)<.8,`shear ${r.shear}`);
  const [s]=layRows([r],lotField(tile));
  assert.ok(Math.abs(Math.abs(s.fx*s.ux+s.fz*s.uz)-.5)<.14,'stall leans');
});

test('pieces of one row take the surer one\'s marks; rows apart do not',()=>{
  const row=(x,z,o={})=>({x,z,mx:x,mz:z,ux:1,uz:0,pitch:2.75,count:10,shear:0,module:{},...o}),a=row(0,0),b=row(38.9,.5,{pitch:2.76}),c=row(0,40);
  agree([a,b,c]);
  assert.ok(Math.abs(b.z)<1e-6 && Math.abs((b.x/2.75)-Math.round(b.x/2.75))<1e-6);
  assert.equal(b.pitch,2.75);assert.equal(c.x,0);
});

test('a traced edge comes out straight with its corners kept',()=>{
  const ring=[],box=[[0,0],[60,0],[60,40],[0,40]];
  box.forEach((p,i)=>{const q=box[(i+1)%4],l=Math.hypot(q[0]-p[0],q[1]-p[1]);for (let s=0;s<l;s+=1) ring.push([p[0]+(q[0]-p[0])*s/l+Math.sin(s*1.9)*.5*(i%2),p[1]+(q[1]-p[1])*s/l+Math.sin(s*1.9)*.5*(1-i%2)]);});
  const out=smooth(ring);
  for (const [x,z] of out) if (x>6 && x<54 && z<20) assert.ok(Math.abs(z)<.3,`edge ${z}`);
  assert.ok(out.some(([x,z])=>Math.hypot(x-60,z-40)<2.4),'corner kept');
});

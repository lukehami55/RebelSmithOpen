import test from 'node:test';
import assert from 'node:assert/strict';
import {wiresOf} from './wires.js';

const cloud=list=>{
  const n=list.length,p={n,x:new Float32Array(n),z:new Float32Array(n),hag:new Float32Array(n),cls:new Uint8Array(n)};
  list.forEach(([x,z,h,c=1],i)=>{p.x[i]=x;p.z[i]=z;p.hag[i]=h;p.cls[i]=c;});
  return p;
};

test('a wire along a road is found, a crown is not', () => {
  const list=[];
  for (let x=0;x<60;x+=.4) list.push([x,10+(x%1.2)*.05,8.5-.3*Math.sin(x/12)]);
  // A crown: a ball of returns from 3 to 11 m.
  for (let k=0;k<400;k++) {const a=k*2.4,r=(k%7)/2;list.push([30+Math.cos(a)*r,30+Math.sin(a)*r,3+(k%9)]);}
  const found=wiresOf(cloud(list),null,[0,0,64,64]);
  assert.ok(found.filter(([,z])=>Math.abs(z-11)<2).length>=15,`wire cells ${found.length}`);
  assert.equal(found.filter(([x,z])=>Math.hypot(x-30,z-30)<6).length,0);
});

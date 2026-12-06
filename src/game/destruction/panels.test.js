import test from 'node:test';
import assert from 'node:assert/strict';
import {panels} from './panels.js';

// A piece as world/destruction lift() gives it: corners of x,y,z, end to end.
const piece=tris=>({material:'bldgRoof',stride:3,data:new Float32Array(tris.flat(2)),count:tris.length*3});
/** A square of side s at (x,y,z), tilted deg about the x axis then turned yaw about y, as two triangles. */
function square(x,y,z,s,deg,yaw=0) {
  const t=deg*Math.PI/180,c=Math.cos(yaw),n=Math.sin(yaw);
  const at=(u,v)=>{const a=u*s,b=v*s*Math.cos(t),h=v*s*Math.sin(t);return [x+a*c+b*n,y+h,z-a*n+b*c];};
  const p=[at(0,0),at(1,0),at(1,1),at(0,1)];
  return [[p[0],p[2],p[1]],[p[0],p[3],p[2]]];
}

test('a panel lies where its triangles are, flat or tilted, far from the origin',()=>{
  for (const deg of [0,4,7,9,12,14,20,40]) for (const yaw of [0,.4,1.1,2.5]) {
    const clusters=panels([piece(square(6031,303,-3187,6,deg,yaw))],{cell:1.5,seed:3});
    assert.ok(clusters.length>1,`cut at ${deg} deg`);
    for (const c of clusters) {
      const ys=c.tris.flatMap(([,t])=>t.map(v=>v[1])),xs=c.tris.flatMap(([,t])=>t.map(v=>v[0])),zs=c.tris.flatMap(([,t])=>t.map(v=>v[2]));
      const inside=(v,l)=>v>=Math.min(...l)-.5 && v<=Math.max(...l)+.5; // the frame is the quantised face's, a little off the triangles' own
      assert.ok(inside(c.c[0],xs) && inside(c.c[1],ys) && inside(c.c[2],zs),`centre ${c.c.map(v=>v.toFixed(1))} at ${deg} deg, yaw ${yaw}`);
      for (let i=0;i<3;i++) for (let j=0;j<3;j++) assert.ok(Math.abs(c.axes[i].reduce((s,v,k)=>s+v*c.axes[j][k],0)-(i===j?1:0))<1e-6,'square frame');
      assert.ok(c.half[0]<6*1.5 && c.half[2]<.2,`size ${c.half} at ${deg} deg`);
    }
  }
});

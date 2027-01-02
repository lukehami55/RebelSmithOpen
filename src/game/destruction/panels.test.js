import test from 'node:test';
import assert from 'node:assert/strict';
import {panels,skinIn} from './panels.js';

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

test('past the limit it is cut coarser, and nothing of it is left out',()=>{
  // The low part's many fittings come first and use the limit up; the tower's four walls come after them.
  const low=[],walls=[];
  for (let i=0;i<40;i++) low.push(...square(i*3,0,0,2.5,90));
  for (let k=0;k<4;k++) walls.push(...square(k*80,20,40,60,90));
  const all=[piece(low),piece(walls)],cut=panels(all,{cell:2,seed:3,limit:300}),size=([a,b,c])=>{const u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>c[i]-a[i]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;};
  const area=cut.reduce((s,c)=>s+c.tris.reduce((q,[,t])=>q+size(t),0),0),want=40*2.5**2+4*60**2;
  assert.ok(Math.abs(area-want)<want*.001,`${area} of ${want} m2`);
  assert.ok(cut.length<1200,`${cut.length} panels`);
  const g=skinIn(all);let n;do n=g.next(); while (!n.done);
  assert.ok(Math.abs(n.value.area-want)<1 && n.value.faces===88);
});

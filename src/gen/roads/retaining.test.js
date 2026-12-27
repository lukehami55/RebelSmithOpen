import test from 'node:test';
import assert from 'node:assert/strict';
import {buildWalls,gradeWalls,planWalls,withWalls} from './retaining.js';

const edge=(z,half=5)=>({points:[[-80,z],[80,z]],half,box:[-80,z,80,z],bridge:false,tunnel:false});
// A frontage road at 10 m and a freeway at 15 m whose pavements are `gap` apart; the survey steps between them.
const site=(gap,rise=5)=>{
  const zHigh=5+gap+5,edge0=(zHigh+0)/2;
  return {tile:{padded:[-100,-100,100,100],rawHeight:(x,z)=>z<edge0?10:10+rise},network:{edges:[edge(0),edge(zHigh)]}};
};

test('a wall where the rise cannot be banked in the room between the roads, none where it can', () => {
  const tight=site(4);
  const walls=planWalls(tight.tile,tight.network);
  assert.equal(walls.length,1);
  const mid=walls[0].line[Math.floor(walls[0].line.length/2)];
  assert.ok(Math.abs(mid.z-5.8)<.6,`wall just off the lower road's edge: ${mid.z}`);
  assert.ok(mid.nz>.9,'its high side faces the upper road');
  assert.equal(planWalls(site(14).tile,site(14).network).length,0);
  assert.equal(planWalls(site(3,1).tile,site(3,1).network).length,0);
});

test('the field steps at the wall: level road below, upper ground above', () => {
  const {tile,network}=site(4),walls=planWalls(tile,network);
  const lattice={bounds:[-96,-96],side:97,step:2};
  const out=new Float32Array(97*97);
  for (let j=0;j<97;j++) for (let i=0;i<97;i++) out[j*97+i]=tile.rawHeight(-96+i*2,-96+j*2);
  gradeWalls(walls,out,lattice);
  const sample=(x,z)=>out[Math.round((z+96)/2)*97+Math.round((x+96)/2)];
  const field=withWalls({base:sample,height:sample},walls);
  const z=walls[0].line[Math.floor(walls[0].line.length/2)].z;
  assert.ok(Math.abs(field.height(0,z-.4)-10)<.3,`foot ${field.height(0,z-.4)}`);
  assert.ok(Math.abs(field.height(0,z+.4)-15)<.3,`top ${field.height(0,z+.4)}`);
  assert.ok(Math.abs(field.height(0,2)-10)<.3,'the lower road stays level to its edge');
  assert.ok(Math.abs(field.height(0,14)-15)<.3,'the upper road keeps its grade');
});

test('retaining wall finishes follow the local cap and foot continuously across tiles',()=>{
  for (const nz of [-1,1]) {
    const line=[-3,0,3].map(x=>({x,z:0,nx:0,nz,yLow:10+.1*x,yHigh:15+.2*x,taper:1}));
    const emit=(w,e)=>buildWalls([{line}],{bounds:[w,-5,e,5]});
    const profiles=[];
    for (const {meshes,colliders} of [emit(-4,0),emit(0,4)]) {
      assert.equal(meshes.length,1);
      assert.equal(colliders.length,1);
      const [p]=meshes,a=p.extra.aWallEdge.array;
      assert.equal(p.index.length,18);
      assert.equal(a.byteLength,4*p.position.length/3);
      const seam=[];
      for (let i=0;i<a.length/2;i++) {
        const [x,y]=p.position.subarray(i*3,i*3+2),q=line.find(v=>v.x===x);
        assert.ok(Math.abs(a[2*i]/100-(y-q.yLow+.4))<.0051);
        assert.ok(Math.abs(a[2*i+1]/100-(q.yLow+(q.yHigh-q.yLow+.9)-y))<.0051);
        if (!x) seam.push([a[2*i],a[2*i+1]]);
      }
      profiles.push(seam.sort());
    }
    assert.deepEqual(profiles[0],profiles[1]);
  }
});

test('a wall ends square: its top comes down in level steps, and a cheek closes every one',()=>{
  const line=[0,3,6].map((x,i)=>({x,z:0,nx:0,nz:1,yLow:10,yHigh:13,s:x,taper:i?1:0})),{meshes:[p],colliders}=buildWalls([{line}],{bounds:[-5,-5,10,5]});
  const y=[...p.position].filter((v,i)=>i%3===1),x=[...p.position].filter((v,i)=>i%3===0);
  assert.equal(Math.max(...y),Math.fround(13.9));
  // Upright where it ends, and no triangle of the top leans.
  assert.ok(Math.max(...y.filter((v,i)=>x[i]===0))>11.5);
  for (let i=0;i<p.normal.length;i+=3) assert.ok(Math.abs(p.normal[i+1])<.01 || p.normal[i+1]>.99);
  assert.ok(x.some((v,i)=>v===0 && p.normal[i*3]<-.99) && x.some((v,i)=>v===1.5 && p.normal[i*3]<-.99));
  assert.equal(colliders.length,3);
});

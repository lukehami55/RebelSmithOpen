import test from 'node:test';
import assert from 'node:assert/strict';
import {gradeWalls,planWalls,withWalls} from './retaining.js';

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

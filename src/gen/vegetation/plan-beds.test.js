import test from 'node:test';
import assert from 'node:assert/strict';
import {footOf,planSignBeds} from './plan-beds.js';
import {spaceOf} from '../../world/clearance.js';

const grid={index:(x,z)=>x>=0 && z>=0 && x<40 && z<40?Math.floor(z)*40+Math.floor(x):-1},canopy={grid,seg:{vegMean:new Float32Array(1600).fill(.5),floor:.2}},site={open:()=>true,free:()=>true};
const survey=at=>{const rise=new Uint8Array(1600);for (let z=0;z<40;z++) for (let x=0;x<40;x++) rise[z*40+x]=at(x,z);return {lidar:{vehicles:{bounds:[0,0,40,40],cols:40,rows:40,rise}}};};

test('a wall has a planting where the laser met it low and green, not where it met lawn, a hedge of eaves or a tree',()=>{
  const wall=[[10,20],[30,20]],share=(at,c=canopy,crowns=[])=>Math.max(...[1,-1].map(s=>footOf(survey(at),{site,canopy:c,crowns})(...wall,s)));
  const row=(x,z)=>z===21 && x>9 && x<31?9:0;
  assert.equal(share(row),1);
  assert.equal(share((x,z)=>2),0);
  assert.equal(share((x,z)=>z===21?26:0),0);
  assert.equal(share((x,z)=>z===24?9:0),0);
  assert.equal(share(row,{grid,seg:{vegMean:new Float32Array(1600),floor:.2}}),0);
  assert.equal(share(row,canopy,[{x:20,z:21,radius:12,height:6}]),0);
  assert.equal(footOf({},{site,canopy,crowns:[]}),null);
});
test('a bed about a sign hides no word of it and stays off the paving',()=>{
  const run=surface=>{const beds=[],pieces=[];for (let i=0;i<40;i++) {
    const tile={bounds:[0,0,256,256],origin:{x:0,z:0},region:{biome:'midwest',lat:42,lon:-90},buildingPlan:{},surfaceAt:surface};
    const shape={x:20+i*5,z:100,ux:1,uz:0,hu:1.5,hv:.3};
    spaceOf(tile).claim('siteSign',shape,{id:`s${i}`,owner:`s${i}`,y1:2}).foot=shape;
    planSignBeds(tile,site,(piece,x,z,o)=>pieces.push({piece,x,z,...o}),beds);
  }return {beds,pieces};};
  const {beds,pieces}=run(()=>'ground');
  assert.ok(beds.length>6 && beds.length<28);
  assert.ok(pieces.length>40 && pieces.every(p=>p.sy<1.6));
  assert.ok(pieces.every(p=>Math.abs(p.z-100)>.4 || Math.abs((p.x-17.5)%5-2.5)>1.6)); // none in the stone
  assert.equal(run(()=>'parking').beds.length,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from './raster.js';
import {Near} from './near.js';
import {fuseCrowns} from './fuse.js';
import {beamsAt} from './wood-edge.js';

const SIZE=80;
/** What the laser met, by the metre: at(x,z) -> [bare, brush, high, top in decimetres]. */
const survey=(at,size=SIZE)=>{
  const layers=[0,1,2,3].map(()=>new Uint8Array(size*size));
  for (let j=0,o=0;j<size;j++) for (let i=0;i<size;i++,o++) at(i,j).forEach((v,k)=>{layers[k][o]=v;});
  const [bare,brush,high,top]=layers;
  return {bounds:[0,0,size,size],step:1,cols:size,rows:size,bare,brush,high,top};
};
const photo=crowns=>{
  const grid=makeGrid([0,0,SIZE,SIZE],.5),mask=new Uint8Array(grid.size),vegMean=new Float32Array(grid.size).fill(.05),luma=new Float32Array(grid.size).fill(90),valid=new Uint8Array(grid.size).fill(1);
  for (let k=0,j=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) if (crowns.some(c=>Math.hypot(c.x-grid.x(i),c.z-grid.z(j))<=c.radius)) {mask[k]=1;vegMean[k]=.3;}
  const list=crowns.map(c=>({solitary:1,conifer:.1,finish:'mid',...c}));
  return {grid,seg:{mask,vegMean,floor:.1,count:grid.size,bright:100,lawn:100,rough:new Float32Array(grid.size).fill(.12)},layers:{luma,valid},crowns:list,index:new Near(list)};
};

test('the beams of a square are told apart by how high they were met',()=>{
  const at=beamsAt(survey((x)=>x<40?[4,0,0,0]:[2,2,1,24]));
  assert.deepEqual(at(20,20),{n:100,bare:1,brush:0,high:0,top:0});
  const met=at(60,20);
  assert.ok(Math.abs(met.brush-.4)<1e-9 && Math.abs(met.high-.2)<1e-9 && met.top===2.4);
  assert.equal(at(0,0),null);
  assert.equal(beamsAt(null)(3,3),null);
});

test('a crown only the photograph shows is no tree where the survey met nothing as high',()=>{
  const crowns=[{x:15,z:15,radius:3},{x:35,z:15,radius:3},{x:55,z:15,radius:3},{x:15,z:55,radius:1.4}],read=at=>fuseCrowns({lidar:{year:2020,vehicles:survey(at)}},photo(crowns),[]);
  // Weeds over open ground, brush, a tree, and a small one that may have come up since.
  const out=read((x,z)=>z>40?[4,0,0,0]:x<25?[4,0,0,0]:x<45?[3,1,0,20]:[1,1,3,60]),by=x=>out.find(c=>Math.abs(c.x-x)<1 && (x!==15 || c.z>40));
  assert.equal(out.length,3);
  assert.ok(by(35).low && !by(55).low && by(55).most===undefined);
  assert.equal(fuseCrowns({lidar:{year:2020}},photo(crowns),[]).length,4);
  assert.ok(out.every(c=>c.z<40 || !(c.radius>2) && c.most<6.5));
});

test('the wires of a pole line are not a row of trees, a tree that looks like them or stands beneath them is one',()=>{
  const crowns=[10,20,30,40,47,60].map(x=>({x,z:40,radius:3})),tile={lidar:{year:2020,vehicles:survey((x,z)=>z>36 && z<44?x<50?[3,0,1,0]:[1,1,3,60]:z<20?[3,0,1,0]:[4,0,0,0])}};
  const wire=(x,z=40)=>({x,z,height:9,hang:6.3,radius:2.6}),out=fuseCrowns(tile,photo([...crowns,{x:20,z:10,radius:3}]),[...[10,20,30,40].map(x=>wire(x)),wire(20,10),{x:47,z:40,height:9,hang:2,radius:2.6},{x:60,z:40,height:9,hang:2,radius:2.6}]);
  assert.deepEqual(out.map(c=>[c.x,c.z]).sort(),[[20,10],[47,40],[60,40]]);
});

test('a wood that has come up since an old survey stands, no higher than its years; a shadow does not',()=>{
  const stand=[[20,20],[27,20],[20,27],[27,27]].map(([x,z])=>({x,z,radius:3.9,area:48,solitary:.3})),shade={x:60,z:60,radius:3.6,area:41,solitary:.6};
  const read=year=>fuseCrowns({lidar:{year,vehicles:survey(()=>[4,0,0,0])}},photo([...stand.map(c=>({...c,nir:100,luma:70})),{...shade,nir:55,luma:50}]),[]);
  const out=read(2016);
  assert.equal(out.length,4);
  assert.ok(out.every(c=>c.x<40 && c.most>6.5 && c.most<7));
  assert.equal(read(2022).length,0);
  // An old survey has no say against leaves, whatever stands there.
  assert.equal(read(2009).length,5);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {ledgeGrid,ledgesOf} from '../../data/lidar/ledges.js';
import {frame} from './poly.js';
import {ringEdges} from './flat.js';
import {readPublicWalls,touchesWall,venueOf} from './public-wall.js';
import {planGallery,buildGallery} from './gallery.js';
import {Sink} from './mesh.js';
import {WALL} from './style.js';

const ring=[[0,0],[24,0],[24,16],[0,16]],building={id:'hall',box:[0,0,24,16],area:384,outer:ring};
function block() {
  return {id:'hall',kind:'mainstreet',owned:true,b:{...building},reg:{frame:frame(12,8,0),ring},front:1,corner:[0],
    massing:{height:13,storeys:3},door:{x:12,z:16,dirX:0,dirZ:1,width:2}};
}
function survey(depth=3) {
  const g=ledgeGrid([building],[-8,-8,32,24]);
  for (let x=0;x<24;x++) for (let d=1;d<=depth;d++) g.data[(24+d)*g.cols+x+8]=52+x%3;
  for (let z=0;z<16;z++) for (let d=1;d<=depth;d++) g.data[(z+8)*g.cols+32+d]=53;
  return g;
}
const roof={ridge:14,confidence:.76,ground:2};
const scene=()=>({vectors:{},lidar:{roofs:{hall:{...roof,ledges:ledgesOf(survey(),building,roof)}}},rawHeight:()=>2,height:()=>2,surfaceAt:()=>'sidewalk'});

test('two coherent exterior roof strips support a return regardless of ring winding',()=>{
  const g=survey(),strips=ledgesOf(g,building,roof);
  assert.equal(strips.length,2);
  assert.deepEqual(strips.map(q=>q.depth),[3,3]);
  assert.equal(ledgesOf(g,{...building,outer:ring.toReversed()},roof).length,2);
  assert.equal(ledgesOf(survey(1),building,roof),undefined);
  assert.equal(ledgesOf(g,building,{...roof,confidence:.3}),undefined);
  // Discontinuous, unrelated tops cannot be joined into a canopy.
  g.data.forEach((v,i)=>{if (v && i%5!==0) g.data[i]=0;});
  assert.equal(ledgesOf(g,building,roof),undefined);
});

test('a gallery reaches the outer corner, keeps the entrance clear and reserves actual post locations',()=>{
  const tile=scene(),p=block(),covers=[],sink=new Sink();
  planGallery(p,tile,covers);
  assert.equal(covers.length,2);
  assert.equal(p.gallery[0].a,-3);
  assert.ok(covers[0].outer.some(([x,z])=>x===27 && z===19));
  assert.ok(covers[1].posts.every(([x])=>Math.abs(x-12)>1.2));
  for (const g of p.gallery) buildGallery(sink,ringEdges(ring,p)[g.i],g,tile,{trim:[.4,.4,.4],shop:[.3,.3,.3]});
  const {meshes,colliders}=sink.output();
  assert.ok(meshes.every(m=>m.position.every(Number.isFinite)));
  assert.deepEqual(colliders.map(c=>[c.x,c.z]),covers.flatMap(c=>c.posts));
});

test('a measured return ties shop finishes together while keeping the mapped material and entrance choices',()=>{
  const p=block(),tile=scene();
  p.seed=15;p.b.facadeMaterial='stone';
  const front={look:'modern',code:WALL.stone,colour:[.52,.4,.34],door:1};
  p.finish={main:{fronts:[front,{...front,door:2,colour:[.05,.06,.07]}]},pal:{}};
  planGallery(p,tile,[]);
  const {fronts,side}=p.finish.main;
  assert.equal(fronts[0].look,'bracket');
  assert.equal(fronts[0].colour,fronts[1].colour);
  assert.equal(side.code,WALL.stone);
  assert.deepEqual(fronts.map(f=>f.door),[1,2]);
});

test('a service lane, mapped walk or missing survey prevents unsafe gallery supports',()=>{
  for (const kind of ['roads','paths','missing']) {
    const p=block(),tile=scene(),covers=[];
    if (kind==='missing') delete tile.lidar;
    else tile.vectors[kind]=[{points:[[0,18.8],[24,18.8]],width:4}];
    planGallery(p,tile,covers);
    assert.ok(!p.gallery?.some(q=>q.i===2));
    if (kind==='missing') assert.equal(covers.length,0);
  }
});

test('do not reserve a canopy where a party wall or a venue replaces the storefront',()=>{
  for (const flags of [{contacts:{2:[[4,8]]}},{frontUses:{2:'closed'}},{auditorium:{edge:2,s:8}}]) {
    const p=Object.assign(block(),flags),covers=[];
    planGallery(p,scene(),covers);
    assert.ok(!p.gallery?.some(g=>g.i===2));
    assert.ok(!covers.some(c=>c.id.endsWith('/2')));
    if (p.auditorium) assert.equal(covers.length,0);
  }
});

test('wall access distinguishes a public return, partial party wall and loading alley',()=>{
  const p=block();
  readPublicWalls(p,{sides:[{street:{weight:1,d:9}},{street:{weight:1,d:13}},{street:{cls:'service',d:6}},{}],
    contacts:{2:[[0,9]]}},[{points:[[27,0],[27,16]],sidewalk:true}]);
  assert.equal(p.frontUses[1],'public');
  assert.equal(p.frontUses[3],'closed');
  assert.equal(touchesWall(p,{i:2},6,11),true);
  assert.equal(touchesWall(p,{i:2},10,14),false);
});

test('a theatre gets a single public lobby, without overriding a measured roof or a namesake shop',()=>{
  const p=block();
  p.b.name='Bijou Theatre';p.b.kind='entertainment';
  assert.equal(venueOf(p),false);
  p.biz={tenants:[{place:{category:'theatre_venue',confidence:.95}}]};
  p.massing={height:4.7,storeys:1};
  const t=structuredClone(p.massing);
  readPublicWalls(p,null,[{points:[[8,16],[8,23]]}]);
  assert.equal(p.door.x,8);
  assert.ok(p.massing.height>7);
  p.obs={ridge:4.7};p.massing=t;
  readPublicWalls(p,null,[]);
  assert.equal(p.massing.height,4.7);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {houseFloor,gradeAlong} from './site.js';
import {ringEdges} from './flat.js';
import {hallFloor,plinth} from './retail.js';
import {Sink} from './mesh.js';
import {against} from './signs.js';
import {luminance,WALL} from './style.js';
import {wallTop} from './massroof.js';

const ring=[[0,0],[24,0],[24,14],[0,14]],edges=ringEdges(ring);
edges[0].role='front';
const tile={height:(x,z)=>40+.26*Math.max(0,z),surfaceAt:()=>'ground'};
const door={x:12,z:0,dirX:0,dirZ:-1};

test('an uphill back wall does not set the entrance level or move the surveyed roof',()=>{
  const p={kind:'civic',door,massing:{height:5,seen:true},obs:{good:true,ground:41.7}};
  const g=gradeAlong(tile,ring),floor=hallFloor(p,tile,edges,g);
  assert.ok(g.hi-floor>3);
  assert.equal(floor,40.12);
  assert.equal(wallTop(p,floor),46.7);
  const cross={height:(x,z)=>40+.19*x};
  assert.ok(Math.abs(hallFloor(p,cross,edges,gradeAlong(cross,ring))-cross.height(12,0))<.3);
});

test('a bank preserves the house landing and deliberate basement lift',()=>{
  const bank={...tile,height:(x,z)=>40+.13*Math.max(0,z)};
  assert.equal(houseFloor(bank,ring,door,true).floor,40.14);
  assert.equal(houseFloor(bank,ring,door,false,.43).floor,40.77);
  assert.equal(houseFloor({...tile,height:()=>40},ring,door,false).floor,40.34);
});

test('a daylight basement can open onto the low garden but not through a shallow skirt',()=>{
  const wall=(floor)=>{
    const sink=new Sink(),e={...edges[0],role:'rear'};
    sink.grade=tile.height;sink.ground=tile.surfaceAt;
    plinth(sink,e,tile,39,floor,WALL.brick,[.3,.2,.1],3,floor+4);
    return sink.output().meshes.find(m=>m.material==='bldgOpening');
  };
  assert.equal(wall(40.5),undefined);
  const m=wall(42.8),open=m.extra.aOpen.array;
  assert.ok(open.some((v,i)=>i%4===2 && (v>>8)===11));
  for (let j=1;j<m.position.length;j+=3) assert.ok(m.position[j]>=40 && m.position[j]<42.8);
});

test('small letters keep their pigment only when it contrasts with the actual sign backing',()=>{
  const blue=[.01,.025,.07];
  assert.equal(against([.74,.68,.65],blue),blue);
  for (const value of [.01,.12,.19,.25,.68,.92]) {
    const wall=[value,value,value],ink=against(wall,wall);
    const a=value+.05,b=luminance(ink)+.05;
    assert.ok(Math.max(a,b)/Math.min(a,b)>3.9);
  }
});

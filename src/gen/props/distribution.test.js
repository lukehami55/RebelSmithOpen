import test from 'node:test';
import assert from 'node:assert/strict';
import {Space} from '../../world/clearance.js';
import {Placer} from './place.js';
import {Sink} from '../buildings/mesh.js';
import {gutterDrain} from './drain.js';
import {conductors,distributionPoles,relayCabinet,spanClear,transformer} from './distribution.js';

function site(surfaceAt=()=> 'ground') {
  const tile={bounds:[0,0,256,256],height:()=>0,surfaceAt};
  tile.space=new Space(tile);
  return new Placer(tile);
}

test('mapped supports move off paving once and the bent conductors terminate at their sockets',()=>{
  const put=site((x,z)=>x<40 && z<=10?'sidewalk':'ground');
  put.tile.vectors={powerPoles:[[58,10],[20.4,10],[20,10]]};
  const [a,b]=distributionPoles(put.tile,put,()=>({dx:1,dz:0,side:1}));
  assert.equal(put.colliders.length,2);
  assert.ok(a.spot[1]>10 && a.spot[1]<13);
  assert.equal(put.colliders[0].z,a.spot[1]);
  assert.equal(put.colliders[0].y1,10);
  const {runs,jumpers}=conductors(a,{...b,yaw:1.3});
  assert.equal(jumpers.length,3);
  for (const [i,{tip,socket}] of jumpers.entries()) {
    assert.deepEqual(tip,runs[i][1]);
    assert.ok(Math.abs(socket[1]-b.spot[1]+Math.sin(1.3)*[-1.1,-.45,1.1][i])<1e-5);
  }
  assert.equal(conductors({...a,spot:[20,10]},b).jumpers.length,0);
});

test('a power span rejects a crest or low bridge between the poles',()=>{
  const tile={height:x=>x===20?3.5:0},fits=()=>spanClear(tile,[0,0],[40,0],9.3,9.3);
  assert.equal(fits(),false);
  tile.height=()=>0;
  tile.structures={at:x=>[{d:Math.abs(x-20),edge:{half:4},y:8}]};
  assert.equal(fits(),false);
  tile.structures.at=()=>[{d:0,edge:{half:5},y:14}];
  assert.ok(fits());
});

test('grates follow the gutter on both sides, skip lowered curbs and leave walks clear',()=>{
  const put=site((x,z)=>Math.abs(z-60)<4?'road':'sidewalk'),sink=new Sink(),edge={half:4};
  put.tile.field={base:x=>x*.03,curbStep:(x,z)=>x<65 && Math.abs(z-60)>3.6?.15:0};
  for (const side of [-1,1]) for (const x of [40,65,80]) gutterDrain(put.tile,sink,edge,{x,z:60,dx:1,dz:0},x,side);
  const [m]=sink.output().meshes;
  assert.equal(m.index.length/3,32);
  const faces=new Set();
  for (let i=0;i<m.position.length;i+=3) {
    const [x,y,z]=m.position.slice(i,i+3);
    assert.ok(x>39.59 && x<40.85 && Math.abs(z-60)>3.6 && Math.abs(z-60)<4);
    assert.ok(y>x*.03 && y<x*.03+.14 && m.normal[i+1]>0);
    if (y>x*.03+.013) {
      assert.ok(Math.abs(z-60)>3.87 && m.normal[i+2]*(z-60)<0);
      faces.add(Math.sign(z-60));
    }
  }
  assert.equal(faces.size,2);
  assert.equal(m.position.filter((x,i)=>i%3===0 && x>40.8).length,4);
  assert.equal(put.fits('hydrant',60,65),false);
});

test('dry gutter deposits feed a sag on both sides and stop at a crest without adding faces',()=>{
  for (const sign of [-1,1]) {
    const {tile}=site((x,z)=>Math.abs(z-60)<4?'road':'sidewalk'),sink=new Sink();
    tile.field={base:x=>sign*.018*Math.abs(x-40),curbStep:(x,z)=>Math.abs(z-60)>3.6?.15:0};
    gutterDrain(tile,sink,{half:4},{x:40,z:60,dx:1,dz:0},40,1);
    const [m]=sink.output().meshes;
    assert.equal(m.index.length/3,16);
    for (const side of [-1,1]) assert.equal(m.position.some((x,i)=>i%3===0 && side*(x-40)>.8),sign>0);
  }
});

test('relay cabinets choose an open quadrant and pad transformers respect walks, corners and other equipment',()=>{
  const edge={points:[[0,60],[200,60]],length:200,trimA:2,trimB:2,rank:4,half:4};
  const put=site((x,z)=>z>60?'path':'ground');
  relayCabinet(put,{edge,from:100,to:100,at:[{sin:1,track:{points:[[100,0],[100,200]]}}]});
  assert.equal(put.colliders.length,1);
  assert.ok(put.colliders[0].z<55 && put.colliders[0].x>=105);
  const serve=x=>transformer(put,{edge,mouth:{x,z:55,dirX:0,dirZ:1,width:5}},1);
  serve(8);serve(100);serve(40);serve(47);
  assert.deepEqual(put.colliders.map(c=>c.kind),['utility.cabinet','utility.transformer']);
  assert.ok(put.colliders[1].z<53);
});

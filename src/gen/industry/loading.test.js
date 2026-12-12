import test from 'node:test';
import assert from 'node:assert/strict';
import {Space,meets} from '../../world/clearance.js';
import {ringEdges} from '../buildings/flat.js';
import {Sink} from '../buildings/mesh.js';
import {rectPoly,frame} from '../buildings/poly.js';
import {apronDepth,loadingBank,serviceBay,trailerDoors} from './loading.js';

function yard(angle=0,depth=24) {
  const f=frame(12,-21,angle),e=ringEdges(rectPoly([0,-15,32,0]).map(q=>f.world(...q)))[2];
  const tile={bounds:[-128,-128,128,128],height:()=>5,surfaceAt:(x,z)=>f.local(x,z)[1]<depth?'hard':'sidewalk'};
  tile.space=new Space(tile);
  const sink=new Sink(),p={id:'shed'},opts={floor:5,top:12,pal:{wall:[.4,.4,.4]},random:()=>.1,seed:13,grade:()=>5,share:.6};
  const build=()=>{loadingBank(sink,p,e,tile,opts);return sink.output();};
  return {e,tile,sink,p,opts,build};
}

test('observed rear seals set the dock rhythm, including empty intervals and rotated walls',()=>{
  for (const angle of [0,.29,1.2,3.4]) {
    const {e,tile,build}=yard(angle);
    const parts=[[4,8,0],[8,8,0],[17,8,0],[21,8,Math.PI],[26,13,0],[30,8,Math.PI/2]].map(([s,d,a])=>{
      const [x,z]=e.at(s,d);
      return {x,z,l:15.5,yaw:Math.atan2(e.nx,e.nz)+a,key:'dryVan',slot:true};
    });
    tile.industryPlan={parts};
    assert.deepEqual(trailerDoors(e,parts).map(Math.round),[4,8,17]);
    const out=build(),doors=out.instances.find(q=>q.kind==='bldgDockGear');
    assert.equal(doors.count,3);
    assert.ok(out.meshes.every(m=>m.position.every(Number.isFinite)));
    assert.equal(out.colliders.length,0);
    assert.equal(tile.space.claims.filter(q=>q.id==='loading').length,3);
  }
});

test('shallow courts get one grade bay with paired guards outside the vehicle sweep',()=>{
  for (const angle of [0,.61,2]) {
    const {build,tile}=yard(angle,10),out=build();
    assert.ok(!out.instances.some(q=>q.kind==='bldgDockGear'));
    const lanes=tile.space.claims.filter(q=>q.id==='loading');
    assert.equal(lanes.length,1);
    assert.equal(out.colliders.length,2);
    assert.ok(out.colliders.every(c=>!meets(lanes[0].shape,c,.1)));
    assert.ok(out.meshes.filter(q=>q.lod==='near').reduce((n,m)=>n+m.index.length/3,0)<80);
  }
});

test('stairs, standing claims, cross streets and other buildings interrupt an approach',()=>{
  for (const surface of ['road','sidewalk','building','water','ground']) {
    const {tile,e,build}=yard();
    tile.surfaceAt=()=>surface;
    assert.equal(apronDepth(tile,e,9,'b:shed'),0);
    assert.ok(!build().instances.some(q=>q.kind==='bldgDockGear'));
  }
  const {tile,e,sink,p}=yard(),[x,z]=e.at(14,4);
  tile.space.claim('stall',{x,z,r:1});
  assert.equal(apronDepth(tile,e,14,'b:shed'),0);
  serviceBay(sink,p,e,tile,{s:14,top:11,y:5,seed:42,colour:[.4,.4,.4]});
  const claim=tile.space.claims.find(q=>q.id==='loading');
  assert.ok(claim && !meets(claim.shape,{x,z,r:1}));
  tile.height=(x,z)=>z*.25;
  assert.ok(apronDepth(tile,e,24,'b:shed')<7);
});

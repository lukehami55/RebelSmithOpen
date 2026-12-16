import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink} from '../buildings/mesh.js';
import {roadNames} from './names.js';
import {lampFrontage} from './index.js';
import {poleKinds} from '../../render/props-poles.js';
import {merge} from '../../render/props-shapes.js';

function onMast(name,distances,yaw=0,span=null) {
  const arm={dir:[0,1],edge:{name:'State Street'}},across={dir:[1,0],edge:{name}};
  const sink=new Sink();
  roadNames({height:()=>0},sink).mast({arms:[arm,across]},arm,[0,0],yaw,{distances,reach:Math.max(...distances)+.4},span);
  return sink.output().meshes;
}

test('mast legends fit real openings between heads and stay above the travel lane',()=>{
  const prototype=poleKinds(a=>merge(a).attributes.position.count/3)['signal.mast'];
  for (const yaw of [0,.82,Math.PI]) for (const name of ['Main Street','Northwest Boulevard','West Saint Anthony Parkway']) {
    const distances=[8.2,1.1,4.7],meshes=onMast(name,distances,yaw);
    const panel=meshes.find(p=>p.material==='bldgTrim'),letters=meshes.find(p=>p.material==='bldgSign');
    assert.ok(panel && letters);
    assert.ok(panel.index.length/3+prototype<=426);
    const along=({position:p})=>Array.from({length:p.length/3},(_,i)=>Math.sin(yaw)*p[3*i+2]-Math.cos(yaw)*p[3*i]);
    const face=along(panel),start=Math.min(...face),end=Math.max(...face);
    assert.ok(start>1.5 && end<4.3 && panel.bounds[1]>5);
    assert.ok(letters.bounds[1]>panel.bounds[1] && letters.bounds[4]<5.59);
    assert.ok(along(letters).every(x=>x>=start && x<=end));
    assert.ok(letters.bounds[4]-letters.bounds[1]>.2);
  }
  for (const [name,distances] of [['',[4]],['State Street',[4]],['Oak Road',[.75,1.7]]]) {
    assert.equal(onMast(name,distances).length,0);
  }
});

test('a wire span retains the street legend with both hangers reaching the cable',()=>{
  const span={elevation:d=>6.5-.88*(d/12)*(1-d/12)};
  const meshes=onMast('Main Street',[8.2,1.1,4.7],0,span);
  assert.ok(meshes.some(m=>m.material==='bldgSign'));
  const {position:p}=meshes.find(m=>m.material==='bldgTrim'),tips=new Set();
  for (let i=0;i<p.length;i+=3) if (p[i+1]>6) {
    assert.ok(Math.abs(p[i+1]-span.elevation(-p[i]))<.004);
    tips.add(p[i+1]);
  }
  assert.equal(tips.size,2);
});

test('inferred street lamps stop at an open field while served frontages keep them',()=>{
  const p={x:23,z:3},fields=[{box:[0,10,130,220]}],edge={density:.75};
  assert.equal(lampFrontage(edge,p,fields,[]),false);
  assert.equal(lampFrontage(edge,p,fields,[{box:[1,-18,21,-9]}]),true);
  assert.equal(lampFrontage(edge,{x:180,z:3},fields,[]),true);
  assert.equal(lampFrontage({...edge,facts:{tags:{lit:'yes'}}},p,fields,[]),true);
  assert.equal(lampFrontage({...edge,curbed:true},p,fields,[]),true);
});

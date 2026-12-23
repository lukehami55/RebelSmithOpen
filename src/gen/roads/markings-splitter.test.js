import test from 'node:test';
import assert from 'node:assert/strict';
import {lengthOf} from '../../core/line.js';
import {buildMarkings} from './markings.js';
import {layoutOf} from './sections.js';

// A driveway breaks one side of the V into a short connector before the
// roundabout. The two offsets have no measured separation at the split.
function approach(reverse,skew) {
  const node=(x,z)=>({x,z,key:x+','+z,edges:[]});
  const start=node(-60,0),fork=node(0,0),access=node(10,4+skew),exit=node(32,-8);
  function road(a,b,oneway,roundApproach,bends=[]) {
    const points=[[a.x,a.z],...bends,[b.x,b.z]];
    const edge={id:a.key+'>'+b.key,a,b,points,length:lengthOf(points),cls:'tertiary',rank:5,name:'Market',oneway,roundApproach,
      half:oneway?2.25:5.1,laneWidth:3.3,lanes:[1,oneway?0:1],centre:0,divided:oneway,curbed:false,box:[-70,-20,40,20]};
    a.edges.push({edge,out:true});b.edges.push({edge,out:false});
    return edge;
  }
  const stem=reverse?road(fork,start,false):road(start,fork,false);
  return [stem,road(fork,access,true,false),road(exit,fork,true,true,[[12,-4],[6,-3+skew]])];
}

function stripes(edges,bounds=[-2,-10,9,10],surface=()=>'road') {
  const p=buildMarkings({edges},new Map(),{paths:[]},bounds,{base:()=>0,normal:()=>{}},surface);
  const out=[];
  const at=i=>[(p.position[i]+p.position[i+3])/2,(p.position[i+2]+p.position[i+5])/2];
  for (let i=0;i<p.position.length;i+=12) out.push({yellow:p.color[i+2]<.3,a:at(i),b:at(i+6)});
  return out;
}

test('splitter stripes leave both solid centre lines in order and carry the outside boundaries through the fork',()=>{
  for (const reverse of [true,false]) for (const skew of [-.8,0,.8]) {
    const edges=approach(reverse,skew),before=edges.map(e=>structuredClone(e.points));
    const paint=stripes(edges),seam=paint.flatMap(q=>[q.a,q.b]).filter(([x])=>Math.abs(x)<1e-6);
    for (const q of layoutOf(edges[0])) assert.equal(seam.filter(([,z])=>Math.abs(z-q.off)<1e-6).length,2);
    for (const q of paint) {
      assert.ok(q.a[1]*q.b[1]>0);
      for (const [,z] of [q.a,q.b]) assert.ok(q.yellow?Math.abs(z)>=.129:Math.abs(z)>2.85);
    }
    assert.deepEqual(edges.map(e=>e.points),before);
  }
});

test('splitter taper is clipped by the surface and tile ownership is independent of draw order',()=>{
  const edges=approach(false,.3),surface=(x,z)=>x>5 && Math.abs(z)<1?'walk':'road';
  const all=stripes(edges,undefined,surface);
  for (const {a,b} of all) assert.equal(surface((a[0]+b[0])/2,(a[1]+b[1])/2),'road');
  const sort=rows=>rows.map(q=>JSON.stringify(q)).sort();
  assert.deepEqual(sort([...stripes(edges,[-2,-10,2,10],surface),...stripes(edges.toReversed(),[2,-10,9,10],surface)]),sort(all));
});

test('shallow forks keep the yellow lines apart until both branches have cleared each other',()=>{
  const edges=approach(false,0);
  for (const e of edges.slice(1)) {
    const end=e.roundApproach?e.a:e.b;
    end.x=30;end.z=e.roundApproach?-5:5;
    e.points=[[e.a.x,e.a.z],[e.b.x,e.b.z]];e.length=lengthOf(e.points);
  }
  const yellow=stripes(edges,[0,-10,20,10]).filter(q=>q.yellow);
  assert.ok(yellow.some(q=>q.a[1]<0) && yellow.some(q=>q.a[1]>0));
  for (const q of yellow) {
    assert.ok(q.a[1]*q.b[1]>0);
    assert.ok(Math.min(Math.abs(q.a[1]),Math.abs(q.b[1]))>.1);
  }
});

test('a surveyed broken centre line is left alone',()=>{
  const edges=approach(false,0);
  edges[0].facts={tags:{divider:'dashed'}};
  const paint=stripes(edges);
  edges[2].roundApproach=false;
  assert.deepEqual(paint,stripes(edges));
});

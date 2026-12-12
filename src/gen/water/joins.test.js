import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from '../ground/clip.js';
import {roundBank} from './region.js';
import {readShores} from './shore.js';
import {fitLaunches} from './plan.js';
import {fingerSlips,planMoorings} from './moorings.js';
import {deckBoxes} from './docks.js';
import {planShore} from '../rural/plan-shore.js';
import {minorGround} from '../rural/grade.js';
import {CODE} from './kinds.js';
import {boxesOverlap} from '../recreation/geometry.js';

test('gentle bends round locally while a narrow inlet, hard corners and protected works survive',()=>{
  const ring=[[0,0],[20,7],[40,0],[55,0],[55,16],[56,16],[56,0],[78,0],[78,40],[0,40]];
  const region=clip.polygonRegion([{outer:ring}]),tile={padded:[-20,-20,100,100],vectors:{}};
  const run=()=>clip.fromRing(roundBank(region,tile,2.6)[0]);
  const smooth=run();
  assert.ok(smooth.length>ring.length && !smooth.some(([x,z])=>x===20 && z===7));
  for (const [x,z] of ring.slice(3,8)) assert.ok(smooth.some(([a,b])=>a===x && b===z));
  tile.vectors.works=[{kind:'dam',points:[[19,7],[22,7]]}];
  assert.ok(run().some(([x,z])=>x===20 && z===7));
});

test('opposite banks of a narrow reach keep their own slope and finish',()=>{
  const tile={padded:[-64,-64,64,64],vectors:{sand:[],wetland:[],nearBuildings:[]},rawHeight:x=>10+Math.max(0,Math.abs(x)-8)*(x<0?.42:.05)};
  const shore=readShores(tile,{distance:x=>Math.abs(x)-8,kindAt:()=> 'lake',level:()=>10,hard:x=>x<0?1:0});
  assert.equal(shore.name(-8,0),'quay');
  assert.notEqual(shore.name(8,0),'quay');
  assert.ok(shore.slope(-8,0)>shore.slope(8,0));
});

test('an oblique launch uses the settled water and the approach grade despite a bad shore elevation',()=>{
  const yaw=.72,l=30,dx=Math.sin(yaw),dz=Math.cos(yaw);
  const r=planShore({kind:'ramp',id:'test',x:0,z:0,yaw,length:l,width:8,slope:.13});
  const tile={ruralPlan:[r],rawHeight:(x,z)=>Math.hypot(x,z)<5?103:100-(x*dx+z*dz)*.09};
  minorGround(tile,r);
  fitLaunches(tile,()=>100);
  const p=tile.kitPads[0].plane;
  assert.ok(Math.abs(r.ramp.slope-.09)<1e-6);
  for (let v=-19;v<=10;v++) for (const u of [-4,0,4]) {
    const y=p.y+p.sx*(v*dx+u*dz)+p.sz*(v*dz-u*dx);
    assert.ok(Math.abs(y-(100-v*.09))<1e-6);
  }
  tile.vectors={sites:[{kind:'ramp',id:'test',raw:{incline:'13%'}}]};
  r.ramp.slope=.13;
  fitLaunches(tile,()=>100);
  assert.equal(r.ramp.slope,.13);
});

test('reversed through fingers define paired berths, clear of the launch and other decks',()=>{
  const line=(a,b,width=1.2)=>({points:[a,b],width,mapped:true,x:a[0],z:a[1],style:'plain',fetch:250});
  const spine=line([10,50],[50,50],2),docks=[spine];
  for (let i=0;i<=5;i++) docks.push(line([10+i*8,i%2?41:59],[10+i*8,i%2?59:41]));
  const solids=docks.flatMap(deckBoxes);
  for (const side of [-1,1]) {
    const slots=fingerSlips(solids[0],solids,side);
    assert.equal(slots.length,10);
    assert.ok(slots.every(s=>s.beam>2.55 && s.beam<3 && s.length>=8));
  }
  const tile={bounds:[0,0,64,64],vectors:{paths:[]},height:()=>5,ruralPlan:[{ramp:{x:22,z:39,w:5,l:25,yaw:0}}]};
  const plan={shore:{data:[]},kindAt:()=>CODE.lake,level:()=>10,distance:()=>-12,bed:()=>5};
  const boats=[],count=planMoorings(tile,plan,docks,{put:()=>{},collide:c=>boats.push(c)});
  assert.ok(count.boats>=6);
  const occupied=[...solids,{x:22,z:48.25,ux:0,uz:1,hu:9.25,hv:3.15}];
  for (const b of boats) {
    const [a,c,d]=b.ring,l=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const box={x:b.x,z:b.z,ux:(c[0]-a[0])/l,uz:(c[1]-a[1])/l,hu:l/2,hv:Math.hypot(d[0]-c[0],d[1]-c[1])/2};
    assert.ok(!occupied.some(q=>boxesOverlap(q,box)));
    occupied.push(box);
  }
});

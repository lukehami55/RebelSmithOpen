import test from 'node:test';
import assert from 'node:assert/strict';
import {approachOf,createWay,inTheWay,planApproach} from './approach.js';

const block=(x,z,w,d,height)=>({outer:[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],height});
/** Houses everywhere but along the named streets. */
function town(height,streets) {
  const buildings=[];
  for (let z=-820;z<=820;z+=30) for (let x=-820;x<=820;x+=30) if (!streets.some(([ax,w])=>Math.abs(x-ax)<w/2+12)) buildings.push(block(x,z,24,24,height));
  return buildings;
}

test('it comes down the widest street when the town is close about it',()=>{
  const roads=[{points:[[0,-830],[0,830]],width:15},{points:[[-830,0],[830,0]],width:7}];
  const {path,length,from}=planApproach({roads,buildings:town(20,[[0,15]])});
  assert.equal(from,'street');
  assert.ok(length>600 && length<900,`${length}`);
  assert.ok(path.every(p=>Math.abs(p[0])<20),'along the avenue');
  assert.ok(Math.hypot(...path.at(-1))<90 && Math.hypot(...path.at(-1))>30,'it stops where it can reach the place');
});

test('it wades ashore where there is water to come out of',()=>{
  const roads=[{points:[[0,-830],[0,830]],width:15}],water=[{outer:[[300,-840],[840,-840],[840,840],[300,840]]}];
  const plan=planApproach({roads,water});
  assert.equal(plan.from,'water');
  assert.ok(plan.path[0][0]>300);
});

test('it goes round a tower and over low houses, and any place has a way in',()=>{
  const tower=block(0,300,160,120,180),plan=planApproach({roads:[{points:[[0,-100],[0,830]],width:15}],buildings:[tower,block(0,-300,160,120,180),block(300,0,120,160,180),block(-300,0,120,160,180)]});
  for (const [x,z] of plan.path) for (const b of [[0,300,80,60],[0,-300,80,60],[300,0,60,80],[-300,0,60,80]]) assert.ok(Math.abs(x-b[0])>b[2]-9 || Math.abs(z-b[1])>b[3]-9,`${x},${z}`);
  const field=planApproach({});
  assert.ok(field.length>600);
  assert.equal(field.from,'land');
});

test('the way is walked evenly and faces where it goes',()=>{
  const way=createWay(planApproach({}).path);
  let last=way.at(0);
  for (let s=5;s<=way.length;s+=5) {
    const p=way.at(s);
    assert.ok(Math.abs(Math.hypot(p.x-last.x,p.z-last.z)-5)<.6);
    assert.ok(Math.abs(Math.hypot(p.dx,p.dz)-1)<1e-6);
    last=p;
  }
});

test('a house across the way is met where its wall is, one beside it keeps its distance',()=>{
  const stations=Array.from({length:60},(_,k)=>({s:k*6,x:0,z:k*6})),box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const across=approachOf(stations,box(-6,120,6,134),9.2,0,127);
  assert.equal(across.gap,0);assert.ok(across.s>=110 && across.s<=120,String(across.s));
  const beside=approachOf(stations,box(20,200,34,214),10,27,207);
  assert.ok(Math.abs(beside.gap-20)<1.5);assert.ok(beside.s>=196 && beside.s<=216);
});

test('a way keeps its heading before its start and past its end',()=>{
  const w=createWay([[0,0],[0,100],[60,160]]);
  for (const [d,x,z] of [[-62,0,1],[0,0,1],[w.length+200,Math.SQRT1_2,Math.SQRT1_2]]) {const p=w.at(d);assert.ok(Math.hypot(p.dx-x,p.dz-z)<.01,`${d}: ${p.dx},${p.dz}`);}
});

test('past a town on a boulevard is not enough: it comes through the houses',()=>{
  const roads=[{points:[[0,-830],[0,830]],width:32}],buildings=town(7,[[0,32]]).filter(b=>Math.abs(b.outer[0][0])>40),{path}=planApproach({roads,buildings});
  assert.ok(inTheWay(path,buildings)>=8,`${inTheWay(path,buildings)}`);
  assert.ok(inTheWay(path,buildings)<50);
});

test('up a harbour to the very place is not enough either: it wades ashore and comes through the town',()=>{
  const harbour=[[-150,20],[150,20],[150,840],[-150,840]],buildings=town(7,[]).filter(b=>!b.outer.some(([x,z])=>Math.abs(x)<165 && z>5)),{path,from}=planApproach({water:[{outer:harbour}],buildings});
  assert.equal(from,'water');
  assert.ok(inTheWay(path,buildings)>=8,`${inTheWay(path,buildings)}`);
});

test('wherever there is water enough it comes out of it, and a pond is not enough',()=>{
  // Basin before it, town a good way behind it.
  const basin=[[-840,30],[840,30],[840,840],[-840,840]],buildings=town(7,[]).filter(b=>b.outer.every(([,z])=>z<-300));
  assert.equal(planApproach({water:[{outer:basin}],buildings}).from,'water');
  const pond=[[-20,740],[20,740],[20,775],[-20,775]];
  assert.notEqual(planApproach({water:[{outer:pond}],buildings:town(7,[])}).from,'water');
});

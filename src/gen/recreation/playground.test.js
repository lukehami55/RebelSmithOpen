import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFrame,insideShape,wholeBoxInside,areaOf,meet} from './geometry.js';
import {readPlayground,schemeFor} from './read-playground.js';
import {planPlayground,program} from './plan-playground.js';
import {playSlots} from './palette.js';

const frame=makeFrame(0,0,1,0);
const pad=(w=40,h=24)=>({id:1,outer:frame.rect(-w/2,-h/2,w/2,h/2),holes:[]});
const read=(p,colour,paths=[],region={})=>readPlayground({region,vectors:{landmarks:[],paths},
  imagery:colour?{ndvi:()=>0,color(x,z,out) {const c=colour(x,z);for (let i=0;i<3;i++) out[i]=c[i];return out;}}:null},p);

test('the area budget counts independent groups, with one composite and one edge beam',()=>{
  const sizes=[80,200,500,950,1800].map(a=>program(a));
  assert.ok(sizes.every((p,i)=>!i || p.groups>sizes[i-1].groups && p.decks>=sizes[i-1].decks));
  for (const turn of [0,.36,1.48]) {
    const f=makeFrame(35,-52,Math.cos(turn),Math.sin(turn)),p={...pad(),outer:f.rect(-20,-12,20,12)};
    const plan=planPlayground(read(p));
    assert.ok(Object.values(plan.counts).reduce((a,b)=>a+b,0)<=program(areaOf(p)).groups);
    const decks=plan.pieces.filter(q=>q.kind==='play.deck' && q.id==='set1');
    assert.ok(decks.length>=4);
    const row=plan.pieces.filter(q=>q.kind.startsWith('play.swing'));
    assert.ok(row.length>=2);
    assert.equal(new Set(row.map(q=>q.id)).size,1);
    const local=row.map(q=>f.local(q.x,q.z));
    const axis=Math.abs(local[1][0]-local[0][0])<1e-6?1:0,edge=axis?20:12;
    assert.ok(local.every(q=>Math.abs(q[1-axis]-local[0][1-axis])<1e-6 && Math.abs(Math.abs(q[1-axis])-edge+4.3)<1e-5));
    assert.ok(Math.abs(Math.abs(local[1][axis]-local[0][axis])-3.4)<1e-6);
  }
});

test('a blank survey leaves open space and the same muted palette at every seed',()=>{
  for (const u of [0,.1,.49,.99]) assert.equal(schemeFor({},u),1);
  const o=read(pad(50,30),()=>[218,208,188]);
  assert.equal(o.finish,'woodchips');
  assert.deepEqual(o.hues,{});
  assert.deepEqual(planPlayground(o).counts,{structure:1,swing:1});
});

for (const [colour,rgb] of Object.entries({green:[28,57,39],brown:[101,73,54],black:[36,36,35],pink:[184,118,148]})) {
  test('a compact '+colour+' roof votes even on pale wood chips',()=>{
    const o=read(pad(),(x,z)=>Math.abs(x)<2 && Math.abs(z)<2?rgb:[218,208,188]);
    assert.ok(o.hues[colour]>0);
    const r=planPlayground(o);
    assert.equal(playSlots[r.scheme][3],colour);
    assert.equal(playSlots[r.pieces.find(p=>p.kind==='play.deck').variant][2],colour);
  });
}

test('rubber, sand, washed wood fibre and map overrides remain distinct',()=>{
  const surface=(rgb,tag,region)=>read({...pad(),surface:tag},()=>rgb,[],region).finish;
  assert.equal(surface([174,147,128]),'woodchips');
  assert.equal(surface([218,208,188]),'woodchips');
  assert.equal(surface([45,45,45]),'rubber-black');
  assert.equal(surface([61,94,149]),'rubber-blue');
  assert.equal(surface([226,210,165],null,{arid:true}),'playsand');
  assert.equal(surface([61,94,149],'woodchips'),'woodchips');
  assert.equal(surface([174,147,128],'sand'),'playsand');
  assert.match(surface([218,208,188],'rubber'),/^rubber-/);
});

test('a narrow pale inset survives below five percent of the pad and stays clear',()=>{
  const p=pad(50,30);
  const o=read(p,(x,z)=>Math.abs(x)<1?[218,217,216]:[174,147,128]);
  const plan=planPlayground(o);
  assert.ok(plan.regions.some(g=>g.finish==='concrete' && insideShape(0,0,g)));
  assert.ok(plan.placed.every(b=>Math.abs(b.x)>Math.abs(b.ux)*b.hu+Math.abs(b.uz)*b.hv+1));
});

test('map vertices, courtyard and intersecting concrete walks survive as a partition',()=>{
  const p={...pad(),holes:[frame.rect(-13,-4,-11,-2)]};
  const paths=[{points:[[0,-22],[0,22]],box:[0,-22,0,22],cls:'footway',sidewalk:true,width:2},
    {points:[[-30,4],[30,4]],box:[-30,4,30,4],cls:'footway',width:2}];
  const plan=planPlayground(read(p,null,paths)),walks=plan.regions.filter(g=>g.finish==='concrete');
  assert.deepEqual(plan.outline,{outer:p.outer,holes:p.holes});
  assert.ok(Math.abs(walks.reduce((a,g)=>a+areaOf(g),0)-124)<.1);
  assert.ok(Math.abs(plan.regions.reduce((a,g)=>a+areaOf(g),0)-areaOf(p))<.1);
  assert.ok(plan.placed.every(q=>wholeBoxInside(q,p)));
  for (const b of plan.placed) {
    const f=makeFrame(b.x,b.z,b.ux,b.uz),shape={outer:f.rect(-b.hu,-b.hv,b.hu,b.hv),holes:[]};
    for (const g of walks) assert.equal(meet(g,shape).length,0);
  }
});

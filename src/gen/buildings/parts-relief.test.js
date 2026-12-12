import test from 'node:test';
import assert from 'node:assert/strict';
import {area,inside,frame} from './poly.js';
import {buildParts,farParts,partsOf,planParts} from './parts.js';
import {massParts} from './masses.js';
import {readParts} from './parts-read.js';
import {openDeck,raise,settleParts} from './parts-walls.js';
import {courtPrisms} from './parts-roof.js';
import {Sink} from './mesh.js';
import {penthouse} from './highrise.js';
import {bounds,rectangle,fits,overlapsRect} from '../rooftop/geometry.js';
import {emitPlant,plantBank} from '../rooftop/plant.js';

const F=frame(0,0,0);
const solid=(id,outer,height,extra={})=>({id,outer,area:Math.abs(area(outer)),box:bounds(outer),height,holes:[],roofShape:'flat',...extra});
const shaped=(ring,parts)=>solid('block',ring,0,{parts,kind:'office'});
const round=(x,z,r)=>Array.from({length:20},(_,i)=>[x+r*Math.cos(i*Math.PI/10),z+r*Math.sin(i*Math.PI/10)]);
const visible=(list,id)=>openDeck(list,list.findIndex(q=>q.id===id)).reduce((a,d)=>a+Math.abs(area(d.outer))-d.holes.reduce((t,h)=>t+Math.abs(area(h)),0),0);

test('a lower roof sharing a facade needs a nested level or survey evidence to cut the tall part',()=>{
  const outline=[[-30,-20],[30,-20],[30,20],[12,20],[12,21],[-12,21],[-12,20],[-30,20]];
  const base=solid('main',outline,52),low=solid('low',[[-12,21],[-12,20],[-12,6],[-7,1],[7,1],[12,6],[12,20],[12,21]],28);
  const core=solid('core',round(0,11,5),34);
  const read=parts=>settleParts(raise(readParts(shaped(outline,parts),F).solids));
  assert.ok(visible(read([base,low]),'low')<5);
  const all=read([core,low,base]);
  assert.ok(visible(all,'low')>low.area-core.area-2);
  assert.ok(visible(all,'core')>70);
  assert.ok(Math.abs(visible(all,'main')+low.area-base.area)<2);
});

test('survey planes stay in their measured frame when the mapped walls have another axis',()=>{
  const outer=rectangle(0,0,50,40),low=rectangle(14,0,12,12);
  const b=shaped(outer,[solid('main',outer,32),solid('court',low,15)]);
  const surveyFrame=frame(0,0,Math.PI/2);
  const obs={good:true,planes:[{poly:low.map(q=>surveyFrame.local(...q)),a:0,b:0,c:15}]};
  const list=settleParts(raise(readParts(b,F,{obs,surveyFrame}).solids));
  assert.ok(visible(list,'court')>140);
  assert.ok(list.find(s=>s.id==='main').holes.length===1);
});

test('small enclosed measured levels survive broad roof cuts while masts and tree returns do not',()=>{
  const ring=rectangle(60,30,120,60),b=solid('hall',ring,0),reg={ring,local:ring,box:b.box,frame:F};
  const probe=(radius,tree=0)=>{
    const y=Float32Array.from({length:1800},(_,i)=>Math.hypot(2*(i%60)+1-60,2*Math.floor(i/60)+1-30)<radius?121:109);
    return massParts(b,reg,{ground:100,tree,cells:{x0:0,z0:0,cols:60,rows:30,step:2,y}},inside);
  };
  assert.equal(probe(3),null);
  assert.equal(probe(8,.6),null);
  for (const r of [8,10,12]) {
    const m=probe(r);
    assert.equal(m.solids.length,2);
    assert.equal(m.top,21.55);
    assert.ok(Math.abs(m.solids.reduce((t,s)=>t+s.area,0)-b.area)<1);
    const roof=m.solids.find(q=>q.y1===m.top);
    assert.equal(m.solids.find(q=>q!==roof).holes.length,1);
    assert.ok(roof.ring.length>=6 && Math.abs(roof.area-Math.PI*r*r)<r*r*.45);
  }
});

test('court colliders retain oblique corners and leave the opening clear of plant',()=>{
  const ring=rectangle(0,0,46,33),hole=rectangle(2,3,10,8,.71),parts=courtPrisms(ring,[hole]);
  assert.ok(Math.abs(parts.reduce((s,r)=>s+Math.abs(area(r)),0)-(46*33-80))<.1);
  assert.ok(parts.every(r=>!inside(2,3,r)));
  assert.equal(penthouse({reg:{ring,frame:F,box:bounds(ring)},b:{holes:[hole]}},45),null);
});

test('cabinet banks use roof coordinates, avoid occupied areas and fit whole units inside an angled terrace',()=>{
  const f=frame(15,-120,.74),outer=rectangle(15,-120,62,31,.74),holes=[rectangle(15,-120,18,12,.74)];
  const [x,z]=f.world(-12,-6),reserved=[{x,z,w:9,d:6,angle:.74}];
  const bank=plantBank({outer,holes},f,21,6,reserved);
  assert.deepEqual(bank,plantBank({outer,holes},f,21,6,reserved));
  assert.ok(bank.length>=3 && bank.length<=6);
  for (const q of bank) {
    assert.ok(fits(q.x,q.z,q.w,q.d,q.angle,outer,holes,1.2));
    assert.ok(![...reserved,...bank].some(o=>o!==q && overlapsRect(q,o)));
    assert.equal(q.angle,bank[0].angle);
  }
});

test('an observed plant room suppresses generic cabinets on that level only',()=>{
  const sink=new Sink(),deck={outer:rectangle(0,0,40,30),holes:[],y:28};
  const p={seed:4,roofPieces:[{kind:'roof.hvacTwin',x:5,z:0,y:28,w:4,d:3,angle:0}]};
  assert.equal(emitPlant(sink,p,deck,F,6),0);
  assert.equal(emitPlant(sink,p,{...deck,y:41},F,3),3);
  assert.equal(sink.output().instances[0].count,3);
});

test('a transverse walk or a plain civic roof alone is insufficient for a ceremonial stair',()=>{
  const outer=rectangle(0,0,60,30),hall=solid('hall',outer,18),tower=solid('tower',round(0,0,8),25,{minHeight:18});
  const b={...shaped(outer,[hall,tower]),kind:'government',facadeMaterial:'stone'};
  const p={id:b.id,b,kind:'civic',reg:{ring:outer,frame:F,cx:0,cz:0},seed:7,f:{seed:7},front:1};
  const tile={height:()=>0,vectors:{paths:[{points:[[0,15],[0,35]]}]}};
  const choose=()=>planParts(p,partsOf(b,F,null),tile,true);
  assert.equal(choose().approach,null);
  tower.roofShape='dome';
  tile.vectors.paths=[{points:[[-30,21],[30,21]]}];
  assert.equal(choose().approach,null);
});

test('a domed hall follows its formal axis, shares stairs with collision and leaves streets clear',()=>{
  const outline=rectangle(0,0,68,32),hall=solid('hall',outline,21);
  const dome=solid('dome',round(0,0,9),38,{roofShape:'dome',minHeight:21});
  const b={...shaped(outline,[hall,dome]),kind:'government'};
  const p={id:b.id,b,kind:'civic',reg:{ring:outline,frame:F,cx:0,cz:0},seed:3,f:{seed:3},front:3};
  const tile={height:()=>120,vectors:{paths:[{points:[[0,16],[0,41]]}]}};
  const choose=()=>planParts(p,partsOf(b,F,null),tile,true);
  p.parts=choose();
  const a=p.parts.approach;
  assert.ok(a && a.door.dirZ>.99 && a.door.z>22 && Math.abs(a.door.x)<.01);
  const sink=new Sink();
  buildParts(sink,p,tile,{});
  const stairs=sink.colliders.filter(c=>c.kind==='stairs');
  assert.ok(stairs.length>10 && stairs.length<=37);
  for (const [i,q] of stairs.entries()) if (i) assert.ok(stairs[i-1].y1-q.y1>0 && stairs[i-1].y1-q.y1<=.18);
  assert.ok(Math.abs(stairs.at(-1).y1-120)<.18);
  const n=sink.colliders.length;
  farParts(sink,p,tile,{farWall:(_,c)=>c,farRoof:(_,c)=>c});
  assert.equal(sink.colliders.length,n);
  assert.ok(sink.output().meshes.every(m=>m.position.every(Number.isFinite)));
  tile.vectors.roads=[{points:[[-35,22],[35,22]],half:2.6}];
  assert.equal(choose().approach,null);
  tile.vectors={};
  assert.equal(choose().approach,null);
  p.kind='church';
  assert.equal(choose().approach,null);
});

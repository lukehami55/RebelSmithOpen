import test from 'node:test';
import assert from 'node:assert/strict';
import {area,frame,inside} from './poly.js';
import {partFloor,buildParts,planParts,partsOf} from './parts.js';
import {planServiceCourts,divisionCaps,courtStock} from './service-courts.js';
import {roofLevels} from './massroof.js';
import {Sink} from './mesh.js';
import {bounds,rectangle,fits,overlapsRect} from '../rooftop/geometry.js';
import {decksOf} from '../rooftop/decks.js';
import {roofPieces} from '../rooftop/plan-roof.js';
import {planRooftop,rearScreens} from '../rooftop/index.js';
import {ringEdges} from './flat.js';
import {formalGrounds} from './formal-grounds.js';
import {wingOrder} from './civic-wing.js';

const F=frame(0,0,0);
function building(ring,kind='warehouse') {
  const box=bounds(ring),size=Math.abs(area(ring));
  return {id:'a',b:{id:'a',outer:ring,area:size,box,holes:[]},reg:{cx:0,cz:0,angle:0,frame:F,box,ring,local:ring,orthogonal:true},
    f:{area:size,seed:12},kind,face:{links:new Set()},seed:12,finish:{},front:1};
}
const level=(ring,y1,id)=>({id,ring,box:bounds(ring),y0:0,y1,holes:[],rh:0,shape:'flat',area:Math.abs(area(ring)),span:16,length:28});
const ground=(surfaceAt=()=> 'hard')=>({bounds:[-128,-128,128,128],height:()=>0,surfaceAt,clearance:()=>10,vectors:{roads:[],paths:[],buildings:[],sites:[],nearBuildings:[],parking:[],pitches:[],farmland:[]}});

test('an open loading court retains both returns, two wing seams, a drive and unobstructed loading doors',()=>{
  const ring=[[0,0],[42,0],[42,28],[30,28],[30,10],[12,10],[12,28],[0,28]];
  const p=building(ring),t=ground(),sink=new Sink();
  planServiceCourts([p],t);
  assert.deepEqual(p.f.courts,[{edge:4,depth:18}]);
  assert.equal(p.f.roofBreaks.length,2);
  assert.equal(inside(20,20,p.reg.ring),false);
  divisionCaps(sink,p,7,[]);assert.ok(sink.counts().all>0);
  courtStock(sink,p,t);assert.ok(sink.colliders.length>=4);
  for (const c of sink.colliders) for (const [x,z] of c.ring) {
    assert.ok(!inside(x,z,ring) && Math.abs(x-21)>3 && z>12 && z<26);
  }
  const blocked=new Sink();courtStock(blocked,p,ground(()=> 'driveway'));assert.equal(blocked.colliders.length,0);
});

test('on a roof at two heights a division ends where its part ends, and one beside the part is not drawn over it',()=>{
  const ring=[[0,0],[40,0],[40,12],[39,12],[39,26],[0,26]],p=building(ring,'mainstreet'),caps=part=>{const s=new Sink();divisionCaps(s,p,7,[],part);return [...s.buf('bldgTrim').p.subarray(0,s.buf('bldgTrim').count*3)].filter((_,i)=>i%3===0);};
  p.face.links.add({});planServiceCourts([p],ground());
  const all=caps(null),half=caps([[0,0],[20,0],[20,26],[0,26]]);
  assert.ok(all.length && Math.max(...all)>35);
  assert.ok(half.length && Math.max(...half)<20.2);
  assert.equal(caps([[0,0],[40,0],[40,9],[0,9]]).length,0);
});
test('shared frontage jogs split the roof without erasing floor area or placing a cap through a fixture',()=>{
  const ring=[[0,0],[40,0],[40,12],[39,12],[39,26],[0,26]],p=building(ring,'mainstreet');
  planServiceCourts([p],ground());assert.ok(!p.f.roofBreaks);
  p.face.links.add({});planServiceCourts([p],ground());
  assert.equal(p.f.roofBreaks.length,1);assert.equal(p.b.area,1026);
  const sink=new Sink();p.roofPieces=[{...p.f.roofBreaks[0],w:2,d:2,y:7}];
  divisionCaps(sink,p,7,[]);assert.equal(sink.counts().all,0);
  p.front=0;
  assert.equal(rearScreens(ground(),p).length,1);
  assert.equal(rearScreens(ground(x=>x<-5?'building':'hard'),p).length,0);
  assert.equal(rearScreens(ground(()=> 'driveway'),p).length,0);
});

test('an access lane needs missing roof returns between surveyed wings, with no mapped parts over it',()=>{
  const t=ground();t.vectors.roads=[{cls:'service',service:'driveway',points:[[20,36],[20,15]]}];
  function plan(mode) {
    const p=building(rectangle(20,15,40,30));
    const y=Float32Array.from({length:300},(_,i)=>mode==='missing' || mode!=='solid' && Math.abs(i%20-9.5)<1 && i>=120?NaN:108);
    p.obs={ground:100,flat:true,good:true,cells:{x0:0,z0:0,cols:20,rows:15,step:2,y}};
    if (mode==='mapped') p.b.parts=[{}];
    planServiceCourts([p],t);return p;
  }
  for (const mode of ['missing','solid','mapped']) assert.equal(plan(mode).b.area,1200);
  const open=plan('clear');
  assert.ok(open.b.area<1150 && open.b.area>1100);
  assert.equal(inside(20,22,open.reg.ring),false);assert.equal(inside(20,6,open.reg.ring),true);
});

test('surveyed roof boxes never bridge a light well or the open side of a U',()=>{
  const ring=[[0,0],[42,0],[42,28],[30,28],[30,10],[12,10],[12,28],[0,28]],p=building(ring);
  p.b.holes=[rectangle(6,7,2,2)];
  const part=(x,z,w,d)=>({poly:rectangle(x,z,w,d),area:w*d});
  p.obs={levels:[{y:7,area:600,parts:[]},{y:11,area:220,parts:[part(6,7,9,9),part(21,16,35,10),part(36,12,8,9)]}]};
  const {raised}=roofLevels(p);assert.equal(raised.length,1);assert.equal(raised[0].u,36);
});

test('independent east and west roof reads agree on the seam regardless of far and near build order',()=>{
  const make=()=>{
    const p=building(rectangle(256,16,64,32),'tower');
    p.parts={masses:true,ground:100,top:40,body:20,style:'tower',solids:[level(rectangle(256,16,64,32),20,'base'),level(rectangle(256,16,20,14),40,'upper')]};
    return p;
  };
  const east={bounds:[256,0,512,256],height:()=>103},west={bounds:[0,0,256,256],height:()=>101};
  const read=(p,t)=>{
    const decks=decksOf(p,t);
    return decks.map(d=>[d.y,...[d.outer,...d.holes].map(r=>r.flatMap(([x,z],i)=>{
      const [u,v]=r[(i+1)%r.length];
      return (x<256)===(u<256)?[]:[z+(v-z)*(256-x)/(u-x)];
    }).sort((a,b)=>a-b))]);
  };
  const a=make(),b=make(),before=structuredClone(a.parts);
  const w=read(a,west),e=read(b,east);
  assert.deepEqual(w,e);assert.deepEqual(read(a,east),e);assert.deepEqual(read(b,west),w);
  assert.deepEqual(a.parts,before);assert.equal(w.length,2);assert.equal(w[0].length,3);
  for (const t of [east,west]) {const {floor,parts}=partFloor(a,t);assert.equal(floor+parts.top,140);}
});

test('a pool follows a single full supporting level, including a setback on a mixed use tower',()=>{
  const p=building(rectangle(0,0,50,40),'tower'),tile=ground();
  p.b.kind='office';p.parts={style:'tower',solids:[],top:45};
  tile.buildingPlan={buildings:[p],frontage:[]};
  tile.imagery={color:(x,z)=>Math.abs(x)<5 && Math.abs(z)<2.5?[55,145,180]:[194,188,180],ndvi:()=>0};
  planRooftop(tile);
  const pool=p.roofObjects.find(q=>q.type==='pool');assert.ok(pool);
  const deck={outer:p.reg.ring,holes:[],slope:0,y:35};
  const built=roofPieces(tile,p,[deck]);
  assert.ok(built.some(q=>q.kind==='roof.pool' && q.y===35));
  assert.ok(built.some(q=>q.kind==='roof.terrace' && q.y===35));
  for (const change of [{holes:[rectangle(0,0,1,1)]},{slope:.2},{plantRoom:true}]) {
    const out=roofPieces(tile,p,[{...deck,...change}]);assert.ok(!out.some(q=>/pool|terrace/.test(q.kind)));
  }
  const clipped={...deck,outer:rectangle(pool.x+Math.cos(pool.angle),pool.z+Math.sin(pool.angle),pool.w+1,pool.d+4,pool.angle)};
  const fitted=roofPieces(tile,p,[clipped]).find(q=>q.kind==='roof.pool');
  assert.ok(fitted && fitted.w<pool.w && fits(fitted.x,fitted.z,fitted.w,fitted.d,fitted.angle,clipped.outer,[],.8));
});

test('a raised tower crown keeps the same rim in both shells and fits paired cooling banks and service runs',()=>{
  const p=building(rectangle(0,0,58,42),'tower'),t=ground();
  const part=(ring,id,height,minHeight=0)=>({id,outer:ring,holes:[],height,minHeight,area:area(ring),box:bounds(ring),roofShape:'flat'});
  p.b.kind='office';p.b.parts=[part(p.b.outer,'main',103),part(rectangle(0,0,32,26),'crown',116,103)];
  p.massing={height:116};p.f.zone={};p.random=()=>.3;
  p.parts=planParts(p,partsOf(p.b,F,null),t,true);p.roofObjects=[];
  const decks=decksOf(p,t),d=decks.find(q=>q.y>110);
  assert.ok(d && Math.abs(d.y-113.24)<.01);
  const pieces=roofPieces(t,p,decks),bank=pieces.filter(q=>q.kind==='roof.coolingCell');
  assert.ok(bank.length>=4 && pieces.some(q=>q.kind==='roof.duct'));
  for (const q of bank) {
    assert.ok(!bank.some(o=>o!==q && overlapsRect(o,q)));
    assert.ok(decks.some(k=>Math.abs(k.y-q.y)<.4 && fits(q.x,q.z,q.w,q.d,q.angle,k.outer,k.holes,1)));
  }
  const sink=new Sink();
  buildParts(sink,p,t,{});
  const ys=sink.output().meshes.flatMap(m=>Array.from(m.position).filter((_,i)=>i%3===1));
  assert.ok(ys.some(y=>Math.abs(y-d.y)<.01) && ys.some(y=>Math.abs(y-116.04)<.01));
});

test('formal grounds follow the entrance, admit rear access and stop at the road and stall bank',()=>{
  const p=building(rectangle(0,0,60,32),'civic'),walls=ringEdges(p.reg.ring).map(edge=>({solid:0,edge,spans:[{ground:true,s0:0,s1:edge.len}]}));
  p.parts={approach:{solid:0,edge:2,s:30,half:8,reach:10}};
  const sink=new Sink(),doors=new Map(),t=ground((x,z)=>z>35?'road':x>31?'parking':'hard');
  formalGrounds(sink,p,walls,t,[.6,.6,.6],doors,0);
  assert.ok(doors.has(walls[0]));assert.ok(sink.colliders.length>1);
  assert.ok(sink.colliders.every(c=>c.ring.every(([x,z])=>x<=31 && z<=35 && Math.abs(x)>8)));
  const order=wingOrder(28,26);
  assert.ok(order.n>=5 && order.rows===3 && Math.abs(order.floor*order.rows+order.ent+order.base-26)<.001);
});

test('nothing stands above the one deck of a low trade, however high the survey saw the building',()=>{
  for (const [trade,top] of [['bank',7],['dealer',8.5],['autoshop',6.5],['carwash',7]]) for (const kind of ['office','retail','mainstreet']) {
    const p=building(rectangle(0,0,34,24),kind),t=ground();
    Object.assign(p,{trade,massing:{storeys:4,height:16.8,seen:true},obs:{good:true,flat:true,ground:0,eave:16.8,ridge:16.8,planes:[],levels:[{y:12,area:90,u:0,v:0,w:10,d:9}]},lift:0});p.f.height=16.8;p.f.zone={};
    t.buildingPlan={buildings:[p],frontage:[]};
    const decks=decksOf(p,t);
    assert.equal(decks.length,1,`${trade} ${kind}`);
    assert.ok(decks[0].y<=top && decks[0].y>3,`${trade} ${kind} ${decks[0].y}`);
  }
});

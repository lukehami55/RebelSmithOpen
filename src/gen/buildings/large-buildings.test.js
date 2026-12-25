import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink} from './mesh.js';
import {FINISH,WALL,ROOF} from './style.js';
import {OPEN} from './openings.js';
import {frame} from './poly.js';
import {buildCivic,buildChurch} from './civic.js';
import {buildTank,farTank,tankForm} from './tanks.js';
import {towerBalconies} from './highrise.js';
import {buildSkyways,farSkyways} from './skyways.js';
import {loft,ribs} from './parts-emit.js';
import {churchWall,classicalWall} from './parts-dress.js';
import {circleRing} from './parts-read.js';
import {roofOf} from './parts-roof.js';
import {seats} from './parts-stadium.js';
import {rng} from '../../core/rng.js';
import {clinicalBlock} from './plan.js';

const rect=(w,d)=>[[-w,-d],[w,-d],[w,d],[-w,d]];
const tile={bounds:[-256,-256,256,256],height:()=>0};
const colour=[.3,.25,.21],trim=[.5,.55,.62],roof={code:ROOF.membrane,colour};
const hall=()=>({reg:{ring:rect(15,10),local:rect(15,10),orthogonal:true,frame:frame(0,0,0),box:[-15,-10,15,10]},
  seed:3,random:rng(5),b:{},front:1,kind:'school',f:{area:600},massing:{height:9,storeys:2},
  style:{roof:colour,roofCode:ROOF.shingle,foundation:trim,metalGutter:trim},
  finish:{code:WALL.brick,colour,trim,roof,church:{code:WALL.brick,colour}}});

test('both skyway faces carry a complete glazed storey and the roof faces up at both distances',()=>{
  const t={...tile,skyways:[{id:'x',points:[[-18,0],[18,0]],width:4.2,level:1}]},sink=new Sink();
  buildSkyways(sink,t,{});
  assert.ok(sink.counts().all+sink.counts().near<=756);
  farSkyways(sink,t,{});
  const {meshes,colliders}=sink.output(),find=name=>meshes.find(m=>m.material===name);
  assert.equal(colliders.length,1);
  const walls=find('bldgFacade'),cap=find('bldgRoof'),far=find('bldgFar');
  assert.equal(walls.index.length,12);
  assert.ok(walls.normal[2]*walls.normal[14]<0);
  const [floorH,height]=walls.extra.aFacade.array;
  assert.equal(walls.extra.aFacade.array[3],9*256+42);
  assert.ok(height>=floorH && walls.uv[1]>=.93 && walls.uv[5]<floorH);
  assert.ok(cap.normal[1]>0 && Math.max(...cap.uv)-Math.min(...cap.uv)>=36);
  assert.ok(far.normal[25]>0 && far.normal[37]<0);
  assert.ok(meshes.every(m=>m.position.every(Number.isFinite)));
});

test('tower guard glass sits on the balcony and meets the metal cap on each storey',()=>{
  const sink=new Sink();
  towerBalconies(sink,{len:9,F:(x,y,z)=>[x,y,z]},4,3,4,{bay:3},()=>0);
  const {meshes}=sink.output(),rail=meshes.find(m=>!m.castShadow),slab=meshes.find(m=>m.castShadow);
  const heights=(m,finish)=>Array.from(new Set(Array.from(m.position).filter((v,i)=>i%3===1 && m.extra.aTrim.array[2*(i-1)/3]===finish))).sort((a,b)=>a-b);
  const glass=heights(rail,FINISH.glass),metal=heights(rail,FINISH.metal),deck=heights(slab,FINISH.concrete);
  assert.deepEqual([glass.length,metal.length,deck.length],[8,8,8]);
  for (let k=0;k<8;k+=2) {
    assert.equal(glass[k],deck[k+1]);
    assert.equal(glass[k+1],metal[k]);
  }
  assert.ok(sink.counts().all<=4*38);
});

test('co-located practices can share a clinic, with mixed shops and weak listings protected',()=>{
  const record={...hall(),kind:'retail'},pin=(category,x=1,confidence=.9)=>({place:{x,z:0,confidence,category}});
  const practice=[pin('surgery'),pin('doctors_office',-3)];
  assert.ok(clinicalBlock(record,practice));
  assert.ok(!clinicalBlock({...record,b:{kind:'retail'}},practice));
  assert.ok(!clinicalBlock(record,[...practice,pin('pharmacy')]));
  assert.ok(!clinicalBlock(record,[practice[0],pin('doctor',0,.4)]));
  assert.ok(!clinicalBlock(record,[practice[0],pin('dentist',25)]));
  const sink=new Sink();
  buildCivic(sink,{...hall(),kind:'civic',clinic:true},{...tile,surfaceAt:()=> 'road'});
  const meshes=sink.output().meshes,open=meshes.find(m=>m.material==='bldgOpening');
  const types=Array.from({length:open.position.length/12},(_,i)=>Math.floor(open.extra.aOpen.array[i*16+2]/256)%32);
  assert.equal(types.filter(t=>t===OPEN.entrance).length,1);
  assert.equal(types.filter(t=>t===OPEN.lobby).length,2);
  assert.ok(!types.includes(OPEN.store));
  for (const m of meshes.filter(q=>q.material==='bldgTrim')) {
    for (let i=2;i<m.position.length;i+=3) assert.ok(m.position[i]<11.2);
  }
});

test('a civic service entrance has no crossing window and a split church gable has one door',()=>{
  const school=new Sink(),church=new Sink();
  buildCivic(school,hall(),tile);
  buildChurch(church,{...hall(),kind:'church',front:0},tile);
  const openings=sink=>{
    const m=sink.output().meshes.find(q=>q.material==='bldgOpening');
    return Array.from({length:m.position.length/12},(_,i)=>({
      type:Math.floor(m.extra.aOpen.array[i*16+2]/256)%32,
      x:(m.position[12*i]+m.position[12*i+3])/2,y:m.position[12*i+1],z:m.position[12*i+2],w:m.extra.aOpen.array[i*16]
    }));
  };
  const panes=openings(school),door=panes.find(q=>q.type===OPEN.service);
  assert.ok(door);
  for (const q of panes) if (q.type===OPEN.punched && q.y<2.2 && q.z===door.z)
    assert.ok(Math.abs(q.x-door.x)>(q.w+door.w)/2);
  const band=school.output().meshes.find(m=>m.material==='bldgTrim' && !m.castShadow);
  for (const d of panes.filter(q=>q.type===OPEN.service || q.type===OPEN.entrance)) {
    for (let i=0;i<band.position.length;i+=12) {
      const x=band.position[i],y=band.position[i+1],z=band.position[i+2];
      if (Math.abs(d.z-z)>.05 || y>.91 || y<.73) continue;
      const x2=band.position[i+3];
      assert.ok(Math.max(x,x2)<d.x-d.w/2 || Math.min(x,x2)>d.x+d.w/2);
    }
  }
  assert.equal(openings(church).filter(q=>q.type===OPEN.entrance).length,1);
});

test('stone bases and buttresses stop clear of grouped doors on mapped wings',()=>{
  for (const build of [classicalWall,churchWall]) {
    const sink=new Sink(),e={len:20,F:(x,y,z=0)=>[x,y,z]};
    build(sink,{e,s0:0,s1:20,y0:0,y1:9,ground:true,floor:0,seed:7,wall:{code:WALL.brick,colour},
      fin:{brick:true,trim,frame:colour},budget:{panes:50,columns:10},doors:[7,10,13].map(s=>({s,w:2,y:.05,h:3.2}))});
    const pieces=sink.output().meshes.filter(m=>m.material==='bldgTrim');
    assert.ok(pieces.length);
    for (const {position:p} of pieces) for (let i=0;i<p.length;i+=12) {
      if (p[i+1]>.8) continue;
      const xs=[p[i],p[i+3],p[i+6],p[i+9]];
      for (const s of [7,10,13]) assert.ok(Math.max(...xs)<=s-1 || Math.min(...xs)>=s+1);
    }
  }
});

test('round roofs have upright crown normals and continuous ribs',()=>{
  const round={x:0,z:0,r:8},s={round,ring:circleRing(round),shape:'dome',rh:6,y1:20},r=roofOf(s),sink=new Sink();
  loft(sink,s,r,0,{metal:true,colour,code:ROOF.seam},3);
  ribs(sink,s,r,0,colour,true);
  const {meshes}=sink.output(),cap=meshes.find(q=>q.material==='bldgRoof'),rib=meshes.find(q=>q.material==='bldgTrim');
  assert.equal(cap.normal.at(-2),32767);
  assert.ok(rib.bounds[4]>20 && rib.index.length/3<16*16);
  for (const [area,height] of [[64,20],[250,15]]) {
    const tank=new Sink();
    buildTank(tank,{...hall(),f:{area,height}},tile);
    const shell=tank.output().meshes.find(q=>q.lod==='all');
    assert.ok(shell.normal.some((v,i)=>i%3===1 && v>0 && v<32767));
    assert.ok(Math.abs(shell.bounds[4]-height)<1e-4);
  }
});

test('round buildings are told by slenderness and by the land around them, alike near and far',()=>{
  const at=(r,height,zone={},kind='')=>tankForm({seed:1,b:{kind},f:{area:Math.PI*r*r,height,zone}});
  assert.equal(at(5,9).trade,'bin');assert.equal(at(3,18).trade,'silo');
  assert.equal(at(5,22,{residential:true}).trade,'standpipe');
  assert.equal(at(12,14,{industrial:true}).trade,'tank');assert.equal(at(12,14,{},'storage_tank').trade,'tank');
  // Without a height a bin of that girth still is one.
  assert.equal(at(5,0).trade,'bin');
  for (const height of [9,20]) {
    const p={...hall(),f:{area:78,height}},near=new Sink(),far=new Sink();
    buildTank(near,p,tile);farTank(far,p,tile);
    const a=near.output().meshes.find(q=>q.lod==='all'),b=far.output().meshes[0];
    assert.ok(Math.abs(a.bounds[4]-b.bounds[4])<.25,`${a.bounds[4]} ${b.bounds[4]}`);
    assert.ok(b.index.length/3<160);
  }
});

test('stadium rake shares survey samples but keeps its two deck edges distinct',()=>{
  const sink=new Sink(),s={ring:rect(100,78),area:28000,holes:[rect(54,35)],y1:32,
    seating:{field:rect(50,31),d0:4,d1:67,colour,low:1.4}};
  let reads=0;
  seats.bowl(sink,s,1,9,'all',{height:()=>{reads++;return 0;}});
  const roof=sink.output().meshes.find(q=>q.material==='bldgRoof');
  assert.ok(roof.position.every(Number.isFinite));
  assert.ok(reads<roof.index.length/2);
  const lip=[];
  for (let i=0;i<roof.uv.length;i+=2) if (Math.abs(roof.uv[i]-15.75)<.01) lip.push(roof.position[i/2*3+1]);
  assert.ok(Math.max(...lip)-Math.min(...lip)>=3.2);
});

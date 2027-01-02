import test from 'node:test';
import assert from 'node:assert/strict';
import {deckLaid,deckSeen,deckShown,deckZones,decked,emitDeck} from './deckroof.js';
import {deckHall,hallRoof,measuredPitch,notArched,pitchRefused} from './massroof.js';
import {heightAt,solid,within} from './roof.js';
import {frame} from './poly.js';

/** A hall of 40 by 20 m as the survey met it: `met` (how far in from the walls, u, v) -> height over the ground. */
function hall(met,{campus={age:'old'},...obs}={}) {
  const ring=[[-20,-10],[20,-10],[20,10],[-20,10]],cells={x0:-20,z0:-10,step:1,cols:40,rows:20,y:[]};
  for (let j=0;j<20;j++) for (let i=0;i<40;i++) {const u=-19.5+i,v=-9.5+j;cells.y.push(100+met(Math.min(20-Math.abs(u),10-Math.abs(v)),u,v));}
  return {kind:'school',campus,b:{outer:ring,holes:[],height:14,area:800},f:{area:800,height:14,levels:3,x:0,z:0},reg:{ring,local:ring,orthogonal:true,box:[-20,-10,20,10],frame:frame(0,0,0)},
    obs:{good:true,flat:true,tree:0,ground:100,eave:14,ridge:14.4,pitch:2,cells,planes:[],...obs},massing:{},finish:{},district:{},style:{roof:[.3,.3,.3]},seed:3};
}
const slopes=d=>14-Math.max(0,4-d);

test('a roof that falls on every side from a level middle is a deck roof, and one that steps or ends at a wall is not',()=>{
  const q=deckSeen(hall(slopes));
  assert.ok(q && Math.abs(q.top-114)<.1 && Math.abs(q.rise-4)<.7 && Math.abs(q.wide-4)<.9,JSON.stringify(q));
  const other={
    level:()=>14,
    'a low ridge over steep feet':d=>d<4?10+d:14+(d-4)*.25,
    'half of its edge lawn':d=>d<1?7:14,
    'a storey set back':d=>d<4?10:14,
    'a parapet':d=>d<1?15:14,
    'one side that goes straight up':(d,u,v)=>v>6?14:slopes(d),
    'a ridge':(d,u,v)=>10+(10-Math.abs(v))*.5,
  };
  for (const [what,met] of Object.entries(other)) assert.equal(deckSeen(hall(met)),null,what);
});

test('a level middle sunk behind the edge of its slopes is a deck roof too, one behind a parapet is not',()=>{
  const sunk=(d,u=0)=>d<5?10+d*.8:12,p=hall(sunk),q=deckSeen(p);
  assert.ok(q && Math.abs(q.top-114)<.6 && Math.abs(q.well-2)<.6 && Math.abs(q.wide-5)<.9,JSON.stringify(q));
  assert.equal(deckHall(p),true);
  const at=hallRoof(p).at;
  for (const [u,v,y] of [[0,0,12],[0,6.5,12.8],[17.5,0,12],[0,8.5,11.2]]) assert.ok(Math.abs(at(u,v)-y)<.8,`${u} ${v} ${at(u,v)}`);
  // One side may be open: another building stands there, or the level runs out to the wall.
  assert.ok(deckSeen(hall((d,u)=>u>14?12:sunk(d)))?.well>1);
  const other={'a parapet':d=>d<2?14:12,'a parapet in the outline by two metres':d=>d<2?4:d<4?14:12,'two open sides':(d,u)=>Math.abs(u)>14?12:sunk(d),'a court roofed low':d=>d<5?14:10,'a terrace':d=>d<5?10:13};
  for (const [what,met] of Object.entries(other)) assert.ok(!(deckSeen(hall(met))?.well),what);
  const ys=[],buf=()=>({vertex(x,y){ys.push(y);this.count++;},tri(){},count:0}),sink={buf,near:buf,instance(){}};
  emitDeck(sink,p,100,measuredPitch(p,100).solids);
  assert.ok(Math.min(...ys)>111 && Math.max(...ys)<117,`${Math.min(...ys)} ${Math.max(...ys)}`);
});

test('a hall with a deck roof is pitched though most of it lies level, and only a hall is',()=>{
  const p=hall(slopes),roof=measuredPitch(p,100.1);
  assert.equal(deckHall(p),true);
  assert.equal(pitchRefused(p),false);
  assert.deepEqual(roof.solids.map(s=>s.type),['deck']);
  for (const [u,v,y] of [[0,0,14],[18,0,12],[-18,0,12],[0,8,12],[0,-8,12],[0,5,14]]) assert.ok(Math.abs(hallRoof(p).at(u,v)-y)<.5,`${u} ${v}`);
  const flat=hall(slopes);
  assert.equal(notArched(flat,{rect:[-20,-10,20,10],along:false,eave:10,top:14.5,rest:null},hallRoof(flat)),true,'no arch');
  for (const r of [hall(slopes,{campus:null}),hall(()=>14),hall(d=>d<4?10:14)]) assert.equal(deckHall(r),false);
});

test('two pieces of one deck roof meet without a valley, and the level middle is laid once behind a rim',()=>{
  const piece=rect=>solid({rect,eave:10,slope:1,axis:'u',type:'gable',walls:true,over:[.5,.5,.5,.5]}),roofs=decked([piece([0,0,40,16]),piece([0,16,16,40])],{wide:4,slope:1,rise:4},10),top=(u,v)=>Math.max(...roofs.filter(s=>within(s,u,v)).map(s=>heightAt(s,u,v)));
  for (const v of [6,12,15.9,16.1,20,30]) assert.ok(Math.abs(top(8,v)-14)<1e-6,`${v}`);
  assert.ok(Math.abs(top(30,15)-11)<1e-6 && Math.abs(top(15,30)-11)<1e-6 && Math.abs(top(8,39)-11)<1e-6);
  // A piece that juts out at both ends of another one and is a little narrower shares its slopes.
  const cross=decked([piece([0,0,40,20]),piece([-3,3,43,17])],{wide:5,slope:1,rise:5},10),over=(u,v)=>Math.max(...cross.filter(s=>within(s,u,v)).map(s=>heightAt(s,u,v)));
  for (const [v,y] of [[1,11],[3.5,13.5],[4.5,14.5],[10,15],[16.5,13.5]]) assert.ok(Math.abs(over(20,v)-y)<.02,`${v} ${over(20,v)}`);
  const tris=[],buf=()=>({vertex(...q){tris.push(q);this.count++;},tri(){},count:0}),all={},sink={buf:k=>all[k] ??= buf(),near:k=>all[k] ??= buf(),instance(){}};
  emitDeck(sink,hall(slopes),100,roofs);
  const ys=tris.map(q=>q[1]);
  assert.ok(ys.length && ys.every(y=>y>113.7),'nothing of it lies under the deck');
  assert.ok(tris.some(q=>q[1]===114));
});

test('a narrow strip of the level middle is covered too',()=>{
  const piece=rect=>solid({rect,eave:10,slope:.7,axis:'u',type:'gable',walls:true,over:[.5,.5,.5,.5]}),roofs=decked([piece([-13.7,-16.8,15.8,16.6]),piece([-19.6,-4.6,-13.7,4.8]),piece([-14.55,4.8,-13.7,16.6])],{wide:7.5,slope:.7,rise:5.25},10);
  const at=[],none={vertex(){},tri(){},count:0},roof={count:0,vertex(x,y,z){at.push([x,z]);this.count++;},tri(a,b,c){const [p,q,r]=[a,b,c].map(i=>at[i]);area+=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2;}};
  let area=0,level=0;
  emitDeck({buf:k=>k==='bldgRoof'?roof:none,near:()=>none,instance(){}},hall(slopes),0,roofs);
  for (let u=-16;u<17;u+=.1) for (let v=-18;v<18;v+=.1) level+=.01*Number(roofs.some(s=>within(s,u,v) && heightAt(s,u,v)>15.2499));
  assert.ok(Math.abs(area-level)<4,`${area} of ${level}`);
  assert.ok(Math.min(...at.map(q=>q[0]))<-7,'as far as the strip goes');
});

test('the photograph has to show the level middle as well',()=>{
  const p=hall(slopes),tile=at=>({imagery:at && {color:(x,z,out=[])=>{const v=at(Math.min(20-Math.abs(x),10-Math.abs(z)));out[0]=out[1]=out[2]=v;return out;}}});
  p.b.box=p.reg.box;
  assert.equal(deckShown(p,tile(d=>d<4?60:200)),true);
  assert.equal(deckShown(p,tile(d=>d<4?180:90)),true,'a dark one');
  assert.equal(deckShown(p,tile(()=>120)),false,'one colour all over');
  assert.equal(deckShown(p,tile(null)),false,'no photograph');
  assert.equal(deckHall(p),true);assert.equal(deckHall({...p,obs:{...p.obs,noDeck:true}}),false);
});

test('a roof pictured beside its outline is read where the picture has it',()=>{
  const p=hall(slopes),grey=[110,112,116],red=[176,96,84],lawn=[96,120,80];
  p.b.box=p.reg.box;
  const tile={imagery:{color:(x,z,out=[])=>{const d=Math.min(20-Math.abs(x-4),10-Math.abs(z+3)),c=d<0?lawn:d<4?grey:red;for (let k=0;k<3;k++) out[k]=c[k];return out;}}};
  const q=deckLaid(p,tile),zone=deckZones(p,tile),all=at=>{const s=new Set();for (let x=-26;x<30;x+=.5) for (let z=-18;z<16;z+=.5) if (at(x,z)) s.add(tile.imagery.color(x,z).join());return [...s];};
  assert.ok(q.sure && Math.abs(q.dx-4)<=1 && Math.abs(q.dz+3)<=1,JSON.stringify(q));
  assert.deepEqual(all(zone.middle),[red.join()]);
  assert.deepEqual(all(zone.slope),[grey.join()]);
  assert.equal(deckShown(p,tile),true);
});

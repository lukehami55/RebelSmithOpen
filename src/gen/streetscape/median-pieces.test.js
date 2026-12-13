import test from 'node:test';
import assert from 'node:assert/strict';
import {widthPieces,medianJoint,leftBay} from './medians.js';
import {accessApron} from './access.js';

test('an inferred turn arrow cannot claim a second lane through a median',()=>{
  const turns={forward:[['left'],['through'],['through']],inferred:true};
  assert.equal(leftBay({turns}),false);
  assert.equal(leftBay({turns:{...turns,inferred:false}}),true);
  assert.equal(leftBay({turns,facts:{turns:{forward:[['left']]}}}),true);
  assert.equal(leftBay({turns,facts:{hpms:{turnL:2}}}),true);
});

test('concrete median joints face each other on the same axis and street',()=>{
  const end=(x,z,dir)=>({name:'Main',tip:{mx:x,mz:z,nx:0,nz:dir,gap:4,x,z:z-dir*2,ox:x,oz:z+dir*2},back:{mx:x-dir*2,mz:z}});
  const a=end(0,0,1);
  assert.deepEqual(medianJoint(a,end(4,0,-1)).outer,[[0,-2],[4,-2],[4,2],[0,2]]);
  assert.ok(!medianJoint(a,end(4,0,1)));
  assert.ok(!medianJoint(a,end(6,0,-1)));
  assert.ok(!medianJoint(a,end(3,1,-1)));
  assert.ok(!medianJoint(a,{...end(3,0,-1),name:'Other'}));
});

test('a wide lot throat needs a median opening and a sustained pair of planted borders',()=>{
  const road={half:6,oneway:true,rank:7,length:70,points:[[-70,0],[0,0]]};
  const node={x:0,z:0,edges:[{out:false,edge:road}]};
  const e={a:{},b:node,service:'driveway',length:28,points:[[0,28],[0,0]]};
  const photo={ndvi:x=>Math.abs(x)>7?.24:-.04};
  assert.ok(!accessApron(e,photo));
  node.medianAccess=[];
  const a=accessApron(e,photo);
  assert.ok(a && a.outer[11][0]===-7.5 && a.outer[12][0]===7.5);
  assert.ok(!a.path);
  const split=accessApron(e,{...photo,color:(x,z)=>Array(3).fill(x>2 && x<5 && z<10?184:99)});
  assert.equal(split.arrows.length,3);
  assert.ok(Math.abs(split.path[0][0]+split.cut)<.001);
  assert.ok(split.path.at(-1)[1]>split.path[0][1]+8);
  assert.ok(!accessApron(e,{ndvi:x=>x>7?.24:-.04}));
  assert.ok(!accessApron(e,{ndvi:x=>Math.abs(x)>3?.24:-.04}));
});

test('a median is finished piece by piece where its width changes (a turn pocket beside a planted stretch)', () => {
  const run=[...Array(20)].map((_,i)=>({s:i*2,gap:i<10?6:2.5}));
  const pieces=widthPieces(run);
  assert.equal(pieces.length,2);
  assert.ok(pieces[0].every(q=>q.gap===6));
  // Pieces meet with a sample's overlap, so no ground shows between them.
  assert.equal(pieces[1][0],pieces[0].at(-1));
  // A steady median is one piece.
  assert.equal(widthPieces(run.slice(0,10)).length,1);
});

test('a turn bay lies within a bay length of an opening, or where the median narrows toward its end',async ()=>{
  const {turnBay,BAY}=await import('./medians.js');
  const run=Array.from({length:101},(_,i)=>({s:i*2,gap:12})),r=(open)=>({run,open});
  const at=(a,b)=>run.slice(a,b);
  assert.ok(turnBay(r([true,false]),at(0,12),12,12));
  assert.ok(!turnBay(r([true,false]),at(50,62),12,12));
  assert.ok(!turnBay(r([false,false]),at(0,12),12,12),'an end with no street across it is no opening');
  assert.ok(turnBay(r([false,true]),at(90,101),12,12));
  assert.ok(turnBay(r([false,false]),at(0,8),7,12),'a taper toward the end');
  assert.ok(BAY>=45);
});

test('a left-turn bay is cut into the median before an opening, on the side of the carriageway driving toward it',async ()=>{
  const {bayStrips,BAY,BAY_LANE}=await import('./medians.js');
  // A median 12 m wide along x (its own carriageway at z=0, the twin at z=12), 200 m long, a street across it at x=200.
  const run=Array.from({length:101},(_,i)=>({s:i*2,x:i*2,z:0,ox:i*2,oz:12,nx:0,nz:1,gap:12}));
  const [ring]=bayStrips(run,[false,true],1);
  assert.ok(ring);
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  assert.ok(Math.min(...xs)>=200-BAY-.01 && Math.max(...xs)<=200);
  assert.ok(Math.min(...zs)>=-.01 && Math.max(...zs)<=BAY_LANE+.41,'from its own kerb, a lane wide');
  // Traffic on the twin drives toward the start: its bay lies at the start, off the twin's kerb.
  const [twin]=bayStrips(run,[true,false],1);
  assert.ok(twin.every(([x,z])=>x<=BAY+.01 && z>=12-BAY_LANE-.41));
  assert.equal(bayStrips(run,[false,false],1).length,0);
  // No room for a lane and a nose: no bay.
  assert.equal(bayStrips(run.map(q=>({...q,gap:3})),[false,true],1).length,0);
});

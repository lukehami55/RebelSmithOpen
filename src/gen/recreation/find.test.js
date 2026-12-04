import test from 'node:test';
import assert from 'node:assert/strict';
import {facingPairs} from './find-goals.js';
import {shareEdges} from './court-edges.js';
import {circleFit,outfieldLine,simplifyLine} from './outfield.js';
import {bare,fitInfield,partAt} from './fit-diamond.js';
import {openRun} from './gates.js';
import {runFence} from './fence.js';
import {boards,planRink} from './rink.js';
import {boardSegments,rinkSolids} from './rink-build.js';
import {boxCorners,makeFrame} from './geometry.js';

test('goals make a field only where two face one another',()=>{
  const g=(x,z,ux,uz,long=7)=>({x,z,ux,uz,long});
  assert.equal(facingPairs([g(0,0,0,1),g(60,0,0,1)]).length,1);
  assert.equal(facingPairs([g(0,0,1,0),g(60,0,1,0)]).length,0,'side by side');
  assert.equal(facingPairs([g(0,0,0,1),g(15,0,0,1)]).length,0,'too near');
  assert.equal(facingPairs([g(0,0,0,1),g(60,0,0,1),g(61,9,0,1)]).length,1,'each goal serves one field');
});

test('courts a stride apart share one edge, the same in any order',()=>{
  const pad=(id,x)=>({id,frame:makeFrame(x,0,1,0,10,18)}),a=[pad('a',0),pad('b',22)],b=[pad('b',22),pad('a',0)];
  shareEdges(a);shareEdges(b);
  assert.ok(Math.abs(a[0].frame.x+a[0].frame.hu-(a[1].frame.x-a[1].frame.hu))<1e-9,'edges meet');
  assert.equal(a[0].frame.hu,b[1].frame.hu);
  const far=[pad('a',0),pad('b',40)];shareEdges(far);
  assert.equal(far[0].frame.hu,10);
});

test('an outfield fence is one sweep or a few straights, never a tracing',()=>{
  const home=[0,0],ring=[[0,0]];
  for (let k=0;k<=12;k++) {const a=k/12*Math.PI/2,r=90+(k%2?1.2:-1.2);ring.push([Math.cos(a)*r,Math.sin(a)*r]);}
  const line=outfieldLine(home,Math.PI/4,ring);
  assert.equal(line.kind,'arc');
  for (let k=1;k<line.points.length-1;k++) {
    const [a,b,c]=line.points.slice(k-1,k+2),t=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
    assert.ok(Math.abs(t)/(Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1]))<.08,'smooth');
  }
  const box=outfieldLine(home,Math.PI/4,[[0,0],[95,0],[95,95],[0,95]]);
  assert.equal(box.kind,'straight');
  assert.ok(Math.abs(circleFit([[10,0],[0,10],[-10,0],[0,-10]]).r-10)<1e-6);
  assert.equal(simplifyLine([[0,0],[5,.2],[10,0]],1).length,2);
});

test('an infield is found where it lies, dirt parted from worn turf',()=>{
  const truth={d:6,e:1,turn:0,arc:18.3,disc:13,foul:2,grass:0},cells=[];
  for (let u=-8;u<62;u++) for (let v=-40;v<=40;v++) {const soil=bare(u-truth.d,v-truth.e,truth);cells.push(u,v,soil?1:(u+v)%7?-1:.2,soil?1:-1);}
  const fit=fitInfield(Float32Array.from(cells));
  assert.ok(Math.abs(fit.d+fit.disc-19)<1.6,`middle ${fit.d+fit.disc}`);
  assert.ok(Math.abs(fit.arc-18.3)<1.2,`arc ${fit.arc}`);
  assert.equal(fit.grass,0);
  const level=partAt([...Array(70).fill(0),...Array(30).fill(10)]);
  assert.ok(level>0 && level<10);
});

test('a path opens the fence it meets and nothing else',()=>{
  const run=runFence({points:[[0,0],[30,0]],style:'chain'}),open=openRun(run,[{points:[[16,-5],[16,5]]}]);
  assert.equal(open.spans.length,run.spans.length-1);
  assert.equal(open.gates.length,1);
  assert.equal(openRun(run,[{points:[[16,3],[16,9]]}]).spans.length,run.spans.length);
});

test('a hockey rink has rounded boards, two goals facing one another and doors; a pond has none',()=>{
  const f=makeFrame(0,0,1,0,30.5,13),ring=boxCorners(f),obs=(sport,boards)=>({id:sport,p:{outer:ring},frame:f,r:8.53,boards,soft:false,finish:'rink',hockey:boards,lit:false,dry:false});
  const r=planRink(obs('hockey',true)),goals=r.pieces.filter(p=>p.kind==='sport.hockeyGoal');
  assert.equal(goals.length,2);
  assert.ok(Math.abs(Math.sin(goals[0].yaw-goals[1].yaw))<1e-6 && Math.cos(goals[0].yaw-goals[1].yaw)<-.99);
  for (const g of goals) assert.ok(Math.sin(g.yaw)*-Math.sign(g.x)>.9,'faces the middle');
  assert.ok(boards(f).every(([x,z])=>Math.abs(x)<=30.51 && Math.abs(z)<=13.01));
  const segments=boardSegments(r.rink),open=r.rink.doors.filter(d=>!d.shut).length;
  assert.equal(segments.filter(s=>s.door).length>=open,true);
  // Panels close up all round but for the open doors.
  const gaps=segments.filter((s,i)=>Math.hypot(s.b.x-segments[(i+1)%segments.length].a.x,s.b.z-segments[(i+1)%segments.length].a.z)>.05).length;
  assert.equal(gaps,open);
  assert.equal(rinkSolids(r.rink).length,segments.length);
  const pond=planRink(obs('pond',false));
  assert.equal(pond.pieces.length,0);
  assert.equal(rinkSolids(pond.rink).length,0);
});

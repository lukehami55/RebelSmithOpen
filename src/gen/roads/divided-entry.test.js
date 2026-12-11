import assert from 'node:assert/strict';
import test from 'node:test';
import {dividerOffset,sharedArrow,slipMouth} from './divided-entry.js';
import {lengthOf,pointAt} from '../../core/line.js';
import {neighbours,exchangesBays} from './gores.js';
import {easedLane} from './sections.js';
import {outerTurnMarks} from './transitions.js';

const axis=(s,r)=>[s,r],grey=v=>[v,v,v];
test('a narrow divider requires sustained contrast on both sides of its axis',()=>{
  assert.equal(dividerOffset((s,r)=>grey(Math.abs(r-.5)<=.5?190:146),axis),.5);
  assert.equal(dividerOffset((s,r)=>grey(Math.abs(r)<.75 && s<38?200:126),axis),null);
  assert.equal(dividerOffset(()=>grey(200),axis),null);
  assert.equal(dividerOffset(()=>null,axis),null);
  assert.equal(dividerOffset((s,r)=>grey(Math.abs(r)<.75?165:52),axis),null);
});
test('a shared arrow needs a shaft and a left branch, away from the shoulder',()=>{
  const at=d=>({x:d,z:0,dx:1,dz:0});
  const read=rule=>sharedArrow({color:(x,z)=>grey(rule(x,z)?220:120)},at,0,8,32);
  assert.equal(read((x,z)=>x>=20 && x<23 && (z===0 || x>=22 && z>=.75 && z<=1)),20);
  assert.equal(read((x,z)=>z===0),null);
  assert.equal(read((x,z)=>x>=20 && x<23),null);
  assert.equal(read((x,z)=>Math.abs(z)>1),null);
});

test('a slip starts tangent to the kerb and carries the outer pocket into the bend',()=>{
  const main={points:[[-2,35],[-2,0]],half:3.45,laneSpec:[{}, {from:.2,to:3.45}]};
  const points=[[-2.5,35],[4,12],[19,0]],link={a:{gore:true},oneway:true,lanes:[1,0],half:3,points,length:lengthOf(points)};
  slipMouth(main,link,true);
  const p=pointAt(link.points,0);
  assert.ok(Math.abs(p.x+link.half-1.45)<1e-6 && p.dz<-.999);
  assert.deepEqual(link.points.at(-1),points.at(-1));
  const lane=easedLane(link,link.points,-.6,'f',0,0);
  assert.ok(Math.abs(lane[0][0]-(-2+main.pocketCentre))<.05);
  for (const [i,a] of lane.entries()) if (i && i<15) assert.ok(a[1]<lane[i-1][1]);
});

test('a sibling slip cannot turn the fitted separator into ramp dots',()=>{
  const fork={channelised:true},e={a:fork,b:{},oneway:true,rank:6,box:[0,0,30,0],half:3.45};
  const link={...e,link:true,half:3,points:[[0,1],[30,1]],length:30,lanes:[1,0],laneWidth:3.3};
  assert.equal(neighbours(e,[e,link]),null);
  fork.channelised=false;
  assert.equal(neighbours(e,[e,link])(10,0,1,0,true),'dot');
});

test('a turn exchange requires complementary exclusive roles and matching through lanes',()=>{
  const edge={lanes:[3,0],oneway:true,name:'Test',laneWidth:3.2,half:5.625};
  const a={...edge,shift:1.675,turns:{forward:[[],[],['right']]}};
  const b={...edge,shift:-1.675,turns:{forward:[['left'],[],[]]}};
  const slip={oneway:true,link:true,lanes:[1,0]};
  assert.ok(exchangesBays(a,b,slip));
  assert.ok(!exchangesBays(a,{...b,shift:0},slip));
  assert.ok(!exchangesBays(a,b,{...slip,freeway:true}));
  a.turns.forward[2].push('through');
  assert.ok(!exchangesBays(a,b,slip));
});

test('outer pocket inference needs repeated directional paint on a paved strip',()=>{
  const read=(bright,ndvi=0)=>outerTurnMarks([[100,0],[0,0]],100,5,
    {color:(x,z)=>grey(bright(x,-z-5)?225:143),ndvi:()=>ndvi});
  const mark=(x,y)=>x>=0 && (x<=.5 && y>=-.3 && y<=1.2 || x<=3 && Math.abs(y)<=.31);
  const pair=(x,y)=>mark(x-43,y) || mark(x-69,y);
  assert.deepEqual(read(pair),[43,69]);
  assert.equal(read((x,y)=>mark(x-43,y)),false);
  assert.equal(read((x,y)=>Math.abs(y)<.5),false);
  assert.equal(read(pair,.3),false);
});

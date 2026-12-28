import test from 'node:test';
import assert from 'node:assert/strict';
import {centreLine,crossesBetween,isDivided,isSlip,leftYellow,roleOf} from './marking-rules.js';
import {specLines} from '../streets2/lines.js';
import {layoutOf,partsOf} from './sections.js';
import {taperLength} from './gores.js';

const street=(o={})=>({cls:'residential',oneway:false,rural:false,rank:4,curbed:true,half:4.75,facts:{tags:{}},...o});
const two=[{kind:'parking',dir:-1,from:-4.75,to:-2.6},{kind:'lane',dir:-1,from:-2.6,to:0},{kind:'lane',dir:1,from:0,to:2.6},{kind:'parking',dir:1,from:2.6,to:4.75}];
const yellow=lines=>lines.filter(q=>q.color[2]<.3);

test('a residential street the map counts two lanes on carries no centre line, nor edge lines', () => {
  const e=street({facts:{lanes:2,tags:{lanes:'2'}}});
  assert.equal(centreLine(e,6.2),null);
  assert.deepEqual(specLines(e,two),[]);
});

test('centre lines follow the survey, then traffic and function (MUTCD 3B.01)', () => {
  assert.equal(centreLine(street({facts:{tags:{lane_markings:'yes'}}}),6.2),'double');
  assert.equal(centreLine(street({cls:'primary',rank:7,facts:{tags:{lane_markings:'no'},unmarked:true}}),7),null);
  assert.equal(centreLine(street({facts:{tags:{divider:'dashed_line'}}}),6.2),'dash');
  // A local street with town traffic is marked, one of few cars is not; the map's collectors are however few, but for a slow local street.
  assert.equal(centreLine(street({aadt:5200}),6.2),'double');
  assert.equal(centreLine(street({facts:{tags:{},hpms:{fsys:6,aadt:370}}}),6.2),null);
  assert.equal(centreLine(street({cls:'tertiary',rank:5,facts:{tags:{},hpms:{fsys:6,aadt:370}}}),6.2),'double');
  assert.equal(centreLine(street({cls:'tertiary',rank:5,facts:{speed:20,tags:{},hpms:{fsys:7,aadt:370}}}),6.2),'double');
  assert.equal(centreLine(street({cls:'tertiary',rank:5,facts:{speed:11.2,tags:{},hpms:{fsys:7,aadt:370}}}),6.2),null);
  assert.equal(centreLine(street({facts:{tags:{},hpms:{fsys:5,aadt:3700}}}),6.6),'double');
  assert.equal(centreLine(street({cls:'secondary',rank:6}),6.8),'double');
  // However few cars: paint the aerial shows, and the numbered highways.
  assert.equal(centreLine(street({edging:{line:true}}),6.2),'double');
  assert.equal(centreLine(street({cls:'secondary',rank:6,facts:{tags:{},hpms:{fsys:5,aadt:370}}}),6.6),'double');
  // Too narrow a travelled way.
  assert.equal(centreLine(street({cls:'secondary',rank:6}),5),null);
  assert.equal(roleOf(street({cls:'tertiary'})),'collector');
});

test('a rural two-lane road is broken unless the survey or a low limit says no passing; four lanes are double', () => {
  assert.equal(centreLine(street({cls:'primary',rank:7,rural:true}),7.4),'dash');
  assert.equal(centreLine(street({cls:'primary',rank:7,rural:true,facts:{tags:{overtaking:'no'}}}),7.4),'double');
  assert.equal(centreLine(street({cls:'primary',rank:7,rural:true,facts:{tags:{},speed:13.4}}),7.4),'double');
  assert.equal(centreLine(street({cls:'primary',rank:7,rural:true}),14,2),'double');
});

test('a yellow left edge only beside a median, on a freeway or a ramp; slip lanes carry none', () => {
  const one=o=>street({cls:'secondary',rank:6,oneway:true,...o});
  assert.equal(leftYellow(one({})),false);
  assert.equal(leftYellow(one({gap:12})),true);
  assert.equal(leftYellow(one({facts:{tags:{},hpms:{ft:2,median:3}}})),true);
  assert.equal(isDivided(one({facts:{tags:{},hpms:{ft:1}}})),false);
  assert.equal(leftYellow(one({cls:'motorway',link:true})),true);
  const slip=one({link:true});
  assert.equal(isSlip(slip),true);
  assert.equal(leftYellow(slip),false);
  const spec=[{kind:'lane',dir:1,from:-1.8,to:1.8},{kind:'shoulder',dir:1,from:1.8,to:3}];
  assert.equal(yellow(specLines({...slip,half:3,curbed:false},spec)).length,0);
});

test('a divided street one-lane carriageway keeps its yellow left edge beside the median (Zachary south)', () => {
  const e=street({cls:'tertiary',rank:5,oneway:true,gap:8.2,half:1.95});
  const spec=[{kind:'lane',dir:1,from:-1.95,to:1.65},{kind:'shoulder',dir:1,from:1.65,to:1.95}];
  assert.equal(yellow(specLines(e,spec)).length,1);
  // a narrow one-way street that is no carriageway of a divided road still carries none
  assert.equal(yellow(specLines(street({cls:'tertiary',rank:5,oneway:true,half:1.95}),spec)).length,0);
});

test('a one-way couplet street paints its lanes and no yellow; one rule whichever planner drew the piece', () => {
  const e=street({cls:'secondary',rank:6,oneway:true,half:5.1,lanes:[3,0],laneWidth:3.2,curbed:true});
  const old=layoutOf(e);
  assert.equal(yellow(old).length,0);
  assert.equal(old.filter(q=>q.group==='lane').length,2);
  const planned=specLines(e,partsOf(e,e.half,e.half));
  assert.deepEqual(planned.map(q=>q.group),old.map(q=>q.group));
});

test('a short one-way piece crossing between the carriageways of a divided street carries no lines', () => {
  const node=(x,z)=>({x,z,edges:[]}),A=node(0,0),B=node(0,14);
  const piece={cls:'secondary',oneway:true,rank:6,points:[[0,0],[0,14]],length:14,a:A,b:B,half:3.5,lanes:[1,0],laneWidth:3.3,facts:{tags:{}}};
  const carriage=(n,dx)=>[{edge:{cls:'secondary',oneway:true,points:[[n.x-60*dx,n.z],[n.x,n.z]],length:60},out:false},{edge:{cls:'secondary',oneway:true,points:[[n.x,n.z],[n.x+60*dx,n.z]],length:60},out:true}];
  A.edges.push({edge:piece,out:true},...carriage(A,1));
  B.edges.push({edge:piece,out:false},...carriage(B,-1));
  assert.equal(crossesBetween(piece),true);
  assert.deepEqual(layoutOf(piece),[]);
});

test('width changes taper over MUTCD merging lengths', () => {
  assert.equal(taperLength(.2,11),12);
  assert.ok(Math.abs(taperLength(3.3,20)-3.3*44.74*44.74/60)<.5);
  assert.ok(taperLength(3.6,29)>taperLength(3.6,20));
});

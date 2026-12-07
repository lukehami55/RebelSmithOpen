import test from 'node:test';
import assert from 'node:assert/strict';
import {centreAlong,centreFact,centreQuestion} from './centre-lane.js';
import {surveyedLanes} from './lane-count.js';

const road=(tags,hpms)=>({cls:'primary',oneway:0,facts:{lanes:Number(tags.lanes),tags,hpms}});
const ask=r=>centreQuestion(r,surveyedLanes(r),null);

test('a 2+2 count the inventory says turns in the middle gains the centre lane', () => {
  assert.equal(ask(road({lanes:'4'},{lanes:4,turnL:3,median:1})),'hpms');
});
test('the inventory silent: other evidence decides; a known other answer or explained room rules it out', () => {
  assert.equal(ask(road({lanes:'4'},{lanes:4,median:1})),'read');
  assert.equal(ask(road({lanes:'4'},{lanes:4,turnL:1,median:1})),null);
  assert.equal(ask(road({lanes:'4','parking:both':'parallel'},{lanes:4})),null);
  assert.equal(ask(road({lanes:'4','turn:lanes:forward':'left|through'},{lanes:4,turnL:3})),null);
  assert.equal(ask(road({lanes:'5'},{lanes:4,turnL:3})),null);
  assert.equal(ask({...road({lanes:'2'},{lanes:2,turnL:3}),oneway:1}),null);
  assert.equal(ask({...road({lanes:'4'},{lanes:4,turnL:3}),cls:'residential'}),null);
});
test('another run of the same way with a continuous turn lane, none saying otherwise, answers for a silent run', () => {
  assert.equal(ask({...road({lanes:'4'},{lanes:4,median:1}),facts:{lanes:4,tags:{lanes:'4'},hpms:{lanes:4,median:1},wayTurn:'centre'}}),'hpms');
  assert.equal(centreFact({cls:'primary',oneway:0,facts:{lanes:4,tags:{lanes:'4'},hpms:{lanes:4},wayTurn:'centre'}}),true);
  assert.equal(centreFact({cls:'primary',oneway:0,facts:{lanes:4,tags:{lanes:'4'},hpms:{lanes:4}}}),null);
  assert.equal(centreFact({cls:'primary',oneway:0,facts:{lanes:4,tags:{lanes:'4'},hpms:{lanes:4,turnL:4}}}),false);
  assert.equal(centreFact({cls:'primary',oneway:0,facts:{lanes:4,tags:{lanes:'4'},hpms:{lanes:4,median:3}}}),false);
  assert.equal(centreFact({cls:'primary',oneway:0,facts:{lanes:5,both:1,tags:{lanes:'5','lanes:both_ways':'1'}}}),true);
});

// Pieces of one straight street along x, joined end to end: [x0,x1,hpms,{name,lanes}].
const street=list=>list.map(([x0,x1,h,o={}],i)=>({id:'p'+i,cls:'primary',oneway:0,name:o.name ?? 'Main',points:[[x0,0],[(x0+x1)/2,0],[x1,0]],
  joints:[{i:0,key:'j'+x0},{i:2,key:'j'+x1}],facts:{lanes:o.lanes ?? 4,tags:{lanes:String(o.lanes ?? 4)},hpms:h}}));
test('a silent piece takes the centre lane its street is surveyed with straight on, within reach and past no other answer', () => {
  const s=street([[0,150,{lanes:4,turnL:3}],[150,300,{lanes:4}],[300,450,{lanes:4}]]);
  const near=centreAlong(s);
  assert.ok(near.has(s[1]) && near.has(s[2]) && !near.has(s[0]));
  // Too far: 150 + 150 + 150 m of silent street before the answer.
  const far=street([[0,150,{lanes:4,turnL:3}],[150,300,{lanes:4}],[300,450,{lanes:4}],[450,600,{lanes:4}]]);
  assert.ok(!centreAlong(far).has(far[3]));
  // A known other answer between stops the walk; so does another street, another lane count, or a bend.
  const no=street([[0,150,{lanes:4,turnL:3}],[150,300,{lanes:4,turnL:4}],[300,450,{lanes:4}]]);
  assert.ok(!centreAlong(no).has(no[2]));
  assert.ok(!centreAlong(street([[0,150,{lanes:4,turnL:3},{name:'Oak'}],[150,300,{lanes:4}]])).size);
  assert.ok(!centreAlong(street([[0,150,{lanes:4,turnL:3},{lanes:2}],[150,300,{lanes:4}]])).size);
  const bent=street([[0,150,{lanes:4,turnL:3}],[150,300,{lanes:4}]]);
  bent[1].points=[[150,0],[150,75],[150,150]];
  assert.ok(!centreAlong(bent).size);
});

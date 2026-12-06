import test from 'node:test';
import assert from 'node:assert/strict';
import {centreQuestion,holdsCentre} from './centre-lane.js';
import {surveyedLanes} from './lane-count.js';

const road=(tags,hpms)=>({cls:'primary',oneway:0,facts:{lanes:Number(tags.lanes),tags,hpms}});
const ask=r=>centreQuestion(r,surveyedLanes(r),null);

test('a 2+2 count the inventory says turns in the middle gains the centre lane', () => {
  assert.equal(ask(road({lanes:'4'},{lanes:4,turnL:3,median:1})),'hpms');
});
test('the inventory silent: the width decides; a known other answer or explained room does not', () => {
  assert.equal(ask(road({lanes:'4'},{lanes:4,median:1})),'read');
  assert.equal(ask(road({lanes:'4'},{lanes:4,turnL:1,median:1})),null);
  assert.equal(ask(road({lanes:'4','parking:both':'parallel'},{lanes:4})),null);
  assert.equal(ask(road({lanes:'4','turn:lanes:forward':'left|through'},{lanes:4,turnL:3})),null);
  assert.equal(ask(road({lanes:'5'},{lanes:4,turnL:3})),null);
  assert.equal(ask({...road({lanes:'2'},{lanes:2,turnL:3}),oneway:1}),null);
  assert.equal(ask({...road({lanes:'4'},{lanes:4,turnL:3}),cls:'residential'}),null);
});
test('a centre lane needs a lane of room more than the through lanes and their gutters', () => {
  assert.equal(holdsCentre(16.4,2),false);
  assert.equal(holdsCentre(18.4,2),true);
  assert.equal(holdsCentre(null,2),false);
  assert.equal(holdsCentre(12.4,1),true);
  assert.equal(holdsCentre(11.2,1),false);
});

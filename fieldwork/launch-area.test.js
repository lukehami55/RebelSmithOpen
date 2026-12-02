import assert from 'node:assert/strict';
import {test} from 'node:test';
import {launchPhase} from './launch-area.js';

const base = {complete:true,baseReadyMs:3000};
const absent = {...base,aerial:'unavailable'};
const empty = {...base,aerial:'interpreted',aerialApplied:true};
const refined = {...empty,refinementBuilt:true};

test('opening waits for launch geometry and application of aerial records', () => {
  assert.equal(launchPhase([undefined,refined,empty],6000),'building');
  assert.equal(launchPhase([refined,undefined,empty],7000),'building');
  assert.equal(launchPhase([refined,{...base,aerial:'interpreted'},empty],7000),'building');
  assert.equal(launchPhase([refined,absent,empty],8000),'ready');
});

test('the launch gate keeps missing, unconfident, and delayed imagery separate', () => {
  assert.equal(launchPhase([absent,absent,absent],4400),'no-imagery');
  assert.equal(launchPhase([empty,absent,absent],4400),'no-features');
  assert.equal(launchPhase([base,absent,absent],15500),'delayed');
  assert.equal(launchPhase([refined,undefined,absent],15500),'ready');
  assert.equal(launchPhase([{failed:true}],4000),'failed');
});

test('missing elevation is disclosed even with usable imagery',()=>{
  const terrain={missing:4,heights:[0,0,0,0]};
  assert.equal(launchPhase([{...refined,terrain},empty,empty],8000),'flat-ready');
  assert.equal(launchPhase([{...refined,terrain,terrainWithheld:true},empty,empty],8000),'flat-no-features');
  assert.equal(launchPhase([{...absent,terrain},absent,absent],8000),'flat-no-imagery');
  assert.equal(launchPhase([{...refined,terrain:{...terrain,missing:1}},empty,empty],8000),'ready');
});

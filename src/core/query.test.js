import test from 'node:test';
import assert from 'node:assert/strict';
import {numberParam,radiusParam,crewParam} from './query.js';
import {loadSettings} from '../settings.js';
import {setSched,sideWait,WAY,SCHED_LIST} from '../world/scheduler.js';

test('world links bound tile and worker demand, including fractional crew sizes',()=>{
  for (const [raw,radius,crew] of [['1e300',768,6],['-99',128,1],['0.3',128,1],['3.8',128,3],['170',170,6]]) {
    const query=new URLSearchParams({radius:raw,crew:raw});
    assert.equal(radiusParam(query,640),radius);
    assert.equal(crewParam(query,8),crew);
    assert.equal(crewParam(query,4),Math.min(3,crew));
  }
});

test('missing, zero, malformed and non-finite overrides keep automatic defaults',()=>{
  for (const raw of ['',' ','0','bad','NaN','Infinity','1e400',null]) {
    const query=new URLSearchParams(raw===null?'':{radius:raw,crew:raw});
    assert.equal(radiusParam(query,512),512);
    assert.equal(crewParam(query,8),0);
  }
});

test('finite bounded hours and counts, and only named quality tiers',()=>{
  const query=new URLSearchParams('quality=__proto__&hour=1e250&far=Infinity&tiles=-9');
  assert.equal(loadSettings(query).hour,24);
  assert.equal(loadSettings(query).quality,'balanced');
  assert.equal(numberParam(query,'far',0,0,100000),0);
  assert.equal(numberParam(query,'tiles',1,0,2),0);
  query.set('hour','-5');
  assert.equal(loadSettings(query).hour,0);
});

test('scheduler tuning cannot turn a speed threshold or delay into infinity',()=>{
  const huge='9'.repeat(400);
  try {
    setSched(['way'+huge,'wait'+huge,'side'+huge]);
    assert.equal(WAY,1024);
    assert.equal(sideWait(0),0);
    assert.equal(sideWait(150),60);
  } finally {setSched(SCHED_LIST);}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {fixedOf} from './fixed.js';
import {toWorld} from '../data/geography.js';

const originAt=(lat,lon)=>({centerLat:lat,centerLon:lon,mPerDegLat:111132,mPerDegLon:111320*Math.cos(lat*Math.PI/180)});

test('the same place has the same fixed metres from any origin', () => {
  const a=originAt(40.1,-90.2),b=originAt(40.104,-90.21),[lat,lon]=[40.1023,-90.2071];
  const p=fixedOf(...toWorld(lat,lon,a),a),q=fixedOf(...toWorld(lat,lon,b),b);
  assert.ok(Math.abs(p[0]-q[0])<.01 && Math.abs(p[1]-q[1])<.01);
  assert.equal(Math.floor(p[0]/240),Math.floor(q[0]/240));
});
test('no origin: world metres as they are', () => assert.deepEqual(fixedOf(3,4,{}),[3,4]));

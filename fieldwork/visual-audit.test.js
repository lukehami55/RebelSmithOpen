import assert from 'node:assert/strict';
import {test} from 'node:test';
import {computeWorldOrigin} from './geography.js';
import {addAuditMetadata,auditLink,auditPoseInCoverage,readAuditPose} from './visual-audit.js';

test('a visual audit link keeps the camera pose and comparison mode',()=>{
  const origin=computeWorldOrigin(45.0358835,-93.4235244,'Plymouth');
  const pose={x:125.25,z:-31.007,height:1.72,heading:.61,pitch:-.4,comparison:'base'};
  const url=new URL(auditLink('https://example.com/view/?qa=1#old',origin,pose));
  const expected=readAuditPose(url.searchParams.get('audit'));
  assert.deepEqual(expected,pose);
  assert.deepEqual(url.searchParams.get('at').split(',').map(Number),[origin.centerLat,origin.centerLon]);
  assert.ok(auditPoseInCoverage(expected,origin));
  assert.equal(url.hash,'');
  assert.equal(readAuditPose('NaN,3,1,0,0,base'),null);
  assert.equal(readAuditPose('31,,2,0,0,base'),null);
});

test('a visual audit PNG carries its metadata before IEND without altering image data',async()=>{
  const source=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQL4AAAAASUVORK5CYII=','base64');
  const audit={location:'Zachary Playfield',height:1.72,note:'Grass observed at eye level'};
  const png=await addAuditMetadata(new Blob([source]),audit);
  const bytes=Buffer.from(await png.arrayBuffer()), end=source.length-12;
  assert.deepEqual(bytes.subarray(0,end),source.subarray(0,end));
  assert.deepEqual(bytes.subarray(-12),source.subarray(end));
  assert.equal(bytes.subarray(end+4,end+8).toString(),'iTXt');
  const record=bytes.subarray(end+8,end+8+bytes.readUInt32BE(end)).toString();
  assert.deepEqual(JSON.parse(record.split('\u0000').at(-1)),audit);
});

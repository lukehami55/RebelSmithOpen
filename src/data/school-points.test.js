import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SchoolCells} from './school-cells.js';
import {schoolKeys,schoolPoints} from './school-points.js';

const base='https://example.invalid/assets/';
const data=readFileSync(new URL('../../public/assets/buildings/schools-2324.bin',import.meta.url));

test('the index addresses only the requested degree and contains no names',async()=>{
  const cells=new SchoolCells(base),requests=[];
  cells.range=async(a,n)=>{requests.push([a,n]);return Uint8Array.from(data.subarray(a,a+n)).buffer;};
  const x=data.readInt16LE(4),y=data.readInt16LE(6);
  const first=await cells.read(x+','+y);
  assert.equal(first.byteLength,data.readUInt16LE(12)*5);
  assert.deepEqual(requests,[[0,4+10*data.readUInt32LE(0)],[requests[0][1],first.byteLength]]);
  assert.equal((await cells.read('0,0')).byteLength,0);
  let offset=0;
  for (let i=4;i<requests[0][1];i+=10) {
    assert.equal(data.readUInt32LE(i+4),offset);
    offset+=data.readUInt16LE(i+8)*5;
  }
  assert.equal(requests[0][1]+offset,data.length);
});

test('a late school cell stays absent across neighbours and replacement workers',async()=>{
  let finish;
  const cells=new SchoolCells(base),cached=new ArrayBuffer(5);
  cells.read=()=>new Promise(resolve=>{finish=resolve;});
  cells.warm(['a']);
  assert.equal(cells.take('a'),null);
  finish(cached);
  await Promise.resolve();
  assert.equal(cells.take('a',cached),null);
  assert.equal(cells.take('b',cached),cached);
  assert.equal(cells.take('b'),cached);
  cells.read=async()=>{throw Error('offline');};
  cells.warm(['c']);
  await Promise.resolve();
  assert.equal(cells.take('c'),null);
});

test('both tiles see the same public and private primary schools across the degree line',()=>{
  const origin={centerLat:40.5,centerLon:-90,mPerDegLat:110000,mPerDegLon:80000};
  const cells=['-91,40','-90,40'].map((key,i)=>{
    const v=new DataView(new ArrayBuffer(10));
    v.setUint16(0,i?10:49990,true);
    v.setUint16(2,25000,true);
    v.setUint8(4,i?9:1);
    v.setUint16(5,i?1:49999,true);
    v.setUint16(7,25000,true);
    v.setUint8(9,4);
    return [key,v.buffer];
  });
  for (const bounds of [[-256,0,0,256],[0,0,256,256]]) {
    assert.deepEqual(schoolKeys(bounds,origin),cells.map(c=>c[0]));
    assert.deepEqual(schoolPoints(cells,bounds,origin).map(p=>Math.round(p.x)),[-16,16]);
  }
});

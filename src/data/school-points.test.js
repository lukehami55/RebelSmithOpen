import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SchoolCells} from './school-cells.js';
import {schoolKeys,schoolPoints,visitSchools} from './school-points.js';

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

test('a school cell is waited for a moment, and one still late stays absent across neighbours and replacement workers',async()=>{
  let finish;
  const cells=new SchoolCells(base,30),cached=new ArrayBuffer(5);
  cells.read=()=>new Promise(resolve=>{finish=resolve;});
  cells.warm(['a']);
  assert.equal(await cells.take('a'),null);
  finish(cached);
  await Promise.resolve();
  assert.equal(await cells.take('a',cached),null);
  assert.equal(await cells.take('b',cached),cached);
  assert.equal(await cells.take('b'),cached);
  // It comes while two wait for it.
  const both=[cells.take('d'),cells.take('d')];
  finish(cached);
  assert.deepEqual(await Promise.all(both),[cached,cached]);
  // Or a kept tile brings it: nobody waits on.
  const waiting=cells.take('e');
  assert.equal(await cells.take('e',cached),cached);
  assert.equal(await waiting,cached);
  cells.read=async()=>{throw Error('offline');};
  cells.warm(['c']);
  assert.equal(await cells.take('c'),null);
});

test('an index whose first answer failed is asked for again, and is not lost for the visit',async()=>{
  const cells=new SchoolCells(base),x=data.readInt16LE(4),y=data.readInt16LE(6),size=data.readUInt16LE(12)*5;
  let asked=0;
  cells.range=async(a,n)=>{if (++asked===1) throw new DOMException('late','TimeoutError');return Uint8Array.from(data.subarray(a,a+n)).buffer;};
  assert.equal((await cells.take(x+','+y)).byteLength,size);
  assert.equal(asked,3,'the index twice, the cell once');
  // One that never comes is given up after three tries.
  const none=new SchoolCells(base);
  asked=0;
  none.range=async()=>{asked++;return null;};
  assert.equal(await none.take('1,1'),null);
  assert.equal(asked,3);
});

test('a read that stalls is asked for beside itself, in time for the tiles that wait',async t=>{
  const x=data.readInt16LE(4),y=data.readInt16LE(6),size=data.readUInt16LE(12)*5,before=globalThis.fetch;
  t.after(()=>{globalThis.fetch=before;});
  const part=how=>{const [a,b]=how.headers.Range.slice(6).split('-').map(Number);return {ok:true,status:206,arrayBuffer:async()=>Uint8Array.from(data.subarray(a,b+1)).buffer};};
  let asked=0;
  globalThis.fetch=async(url,how)=>{if (++asked===1) await new Promise(done=>setTimeout(done,400));return part(how);};
  const cells=new SchoolCells(base,200,20);
  assert.equal((await cells.take(x+','+y)).byteLength,size);
  assert.equal(asked,3,'the index twice, the cell once');
  // One that is only slow keeps its first read when the second fails.
  asked=0;
  globalThis.fetch=async(url,how)=>{const n=++asked;if (n===1) await new Promise(done=>setTimeout(done,60));if (n===2) throw new TypeError('no line');return part(how);};
  assert.equal((await new SchoolCells(base,1000,20).take(x+','+y)).byteLength,size);
});

test('a worker that asks before the file is here gets its answer on the line it asked by',async t=>{
  let finish;
  const cells=new SchoolCells(base,5000),before=globalThis.postMessage,cell=new ArrayBuffer(5);
  cells.read=()=>new Promise(resolve=>{finish=resolve;});
  t.after(()=>{globalThis.postMessage=before;});
  globalThis.postMessage=m=>{if (m.type==='schoolWarm') cells.warm(m.keys);else cells.answer(m.port,m.cell,m.cached);};
  const visit=visitSchools(1);
  visit.warm(['-94,41']);
  const asked=visit.take(['-94,41']);
  setTimeout(()=>finish(cell),20);
  const [[key,data]]=await asked;
  assert.equal(key,'-94,41');
  assert.equal(data.byteLength,5);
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

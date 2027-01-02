import test from 'node:test';
import assert from 'node:assert/strict';
import {askCanopy,attachCanopy,pictureOf,serveCanopy} from './remote-canopy.js';
import {Turns} from './turns.js';
import {buildSite} from '../gen/vegetation/site.js';
import {canopyFrom} from '../gen/vegetation/read.js';
import {imagerySampler} from '../data/imagery.js';
import {makeGrid} from '../gen/vegetation/raster.js';

test('scout transfers repeatable canopy results without detaching photos or site masks',async()=>{
  const bounds=[192,192,224,224],vectors={
    buildings:[{outer:[[196,196],[214,196],[214,206],[196,206]]}],
    farmland:[{outer:[[206,206],[226,206],[226,226],[206,226]]}]
  };
  const full=buildSite({bounds,vectors}),early=buildSite({bounds,vectors},{masksOnly:true});
  assert.deepEqual(early.kind,full.kind);
  assert.deepEqual(early.crop,full.crop);
  assert.equal(early.roofDistance,undefined);
  const size=512,rgb=new Uint8ClampedArray(4*size*size),cir=new Uint8ClampedArray(rgb.length);
  for (let i=0;i<rgb.length;i+=4) {
    rgb[i]=40+i%53;rgb[i+1]=rgb[i]+35;rgb[i+2]=42;
    cir[i]=185;cir[i+1]=55;
  }
  const block={key:'0,0',bounds:[0,0,512,512],size,rgb,cir,stamp:'a'};
  // Force the reference through point lookups, independent of the row shortcut.
  const expected=canopyFrom(imagerySampler([block]),bounds,{kindAt:full.kindAt,cropAt:full.cropAt});
  assert.ok(expected);
  const {grid,kind,crop}=early;
  let answer;
  const port={postMessage(message,transfer) {answer=structuredClone(message,{transfer});}};
  serveCanopy(port,()=>({imagery:{retained:()=>block}}));
  for (let id=1;id<=2;id++) {
    await port.onmessage({data:{id,bounds,keys:['0,0'],pictures:[pictureOf(block)],box:[grid.w,grid.n,grid.e,grid.s],step:grid.step,kind,crop}});
    assert.equal(answer.error,undefined);
    assert.equal(answer.id,id);
    assert.ok(rgb.byteLength && cir.byteLength && kind.byteLength && crop.byteLength);
    const {grid:_,...layers}=expected.layers;
    assert.deepEqual(answer.canopy.layers,layers);
    for (const k of ['seg','depth','crowns']) assert.deepEqual(answer.canopy[k],expected[k]);
  }
  // A tile made of another picture of the same ground (the infrared came in between) is not given the crowns of this one.
  for (const other of [{source:'naip without infrared'},{survey:'two'},{stamp:'b'}]) {
    await port.onmessage({data:{id:3,bounds,keys:['0,0'],pictures:[pictureOf({...block,...other})],box:[grid.w,grid.n,grid.e,grid.s],step:grid.step,kind,crop}});
    assert.deepEqual(answer,{id:3,evicted:true});
  }
});

test('the scout reads the crowns of the tile wanted soonest first, whoever asked first, and none that was given up',async()=>{
  const turns=new Turns(),busy={tx:0,tz:0},order=[],port={postMessage:m=>order.push(m.id)};
  turns.player={x:0,z:0,vx:0,vz:0,deadlines:new Map([['3,0',-30]])};
  await turns.take(busy);
  serveCanopy(port,()=>({imagery:{retained:()=>null}}),turns);
  const ask=(id,tx)=>port.onmessage({data:{id,bounds:[tx*256,0,(tx+1)*256,256],keys:['0,0']}});
  const all=[ask(1,1),ask(2,9),ask(3,3),ask(4,2)];
  port.onmessage({data:{cancel:4}});
  turns.give(busy);
  await Promise.all(all);
  assert.deepEqual(order,[3,1,2]);
});

test('a crown reading that does not come is given up: the worker reads for itself, and a late answer does no harm',async()=>{
  const sent=[],port={postMessage:m=>sent.push(m)};
  attachCanopy(port);
  const site={grid:makeGrid([0,0,8,8],1),kind:new Uint8Array(64),crop:new Uint8Array(64)};
  const job=askCanopy({bounds:[0,0,256,256],origin:{},imagery:{},imageBlocks:[{key:'0,0'}]},site);
  job.late();
  assert.equal(await job,undefined,'as for photographs the scout has let go (read.js)');
  assert.deepEqual(sent.at(-1),{cancel:sent[0].id});
  port.onmessage({data:{id:sent[0].id,canopy:null}});
});

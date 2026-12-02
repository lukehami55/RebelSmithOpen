import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inferPavement} from './refinement.js';
import {prepareRoads} from './roads.js';
import {roadWidths} from './road-widths.js';
import {surfaceHeight} from './geography.js';
import {sharedRead} from './requests.js';

function crop(boundary,opposite=boundary) {
  const bounds=[-30,-20,30,20], width=240, height=160;
  const data=new Uint8ClampedArray(width*height*4);
  for (let row=0;row<height;row++) for (let col=0;col<width;col++) {
    const z=bounds[1]+(row+.5)*40/height;
    const x=bounds[0]+(col+.5)*60/width;
    const strip=z<0?boundary:opposite;
    const edge=typeof strip==='function'?strip(x):strip;
    const rgb=edge && Math.abs(z)>=edge ? [89,125,59] : [111,110,108];
    data.set([...rgb,255],(row*width+col)*4);
  }
  return {bounds,frame:{data,width,height}};
}

const road={points:[[-20,0],[20,0]],kind:'residential',paved:true,width:6.3};
const scene=roads=>({roads:prepareRoads(roads),buildings:[],water:[],courts:[]});

test('A supported grass boundary adjusts mapped pavement but keeps endpoint widths',()=>{
  const map=scene([road]);
  const result=inferPavement(map,[-25,-23,25,23],crop(5.5));
  assert.equal(result.roads.length,1);
  assert.ok(result.meanConfidence>.65);
  assert.ok(result.maxAdjustment>1.4 && result.maxAdjustment<3.4);
  const [{stations}]=map.roads;
  const widths=roadWidths(map.roads[0],result.roads[0].records);
  for (let i=0;i<stations.length;i++) {
    const x=stations[i][0];
    if (Math.abs(x)>12) assert.deepEqual(widths[i],[3.15,3.15]);
    if (i>0) assert.ok(Math.abs(widths[i][0]-widths[i-1][0])/(x-stations[i-1][0])<=.184);
  }
});

test('a short one-sided apron cannot build a bulge on a mapped road',()=>{
  const imagery=crop(x=>Math.abs(x)<7 ? 6.6 : 3.15,3.15);
  const result=inferPavement(scene([road]),[-25,-23,25,23],imagery);
  assert.equal(result.candidates,1);
  assert.deepEqual(result.roads,[]);
});

test('An ambiguous crop returns no adjustment',()=>{
  const result=inferPavement(scene([road]),[-25,-15,25,15],crop());
  assert.equal(result.candidates,1);
  assert.equal(result.edited,0);
});

test('A narrow apparent pavement boundary cannot pinch a mapped driveway',()=>{
  const bounds=[-25,-15,25,15], imagery=crop(1.9);
  const street=inferPavement(scene([road]),bounds,imagery);
  assert.ok(street.roads[0].records.every(([,left,right])=>left<road.width/2 && right<road.width/2));

  const mapped=scene([{...road,kind:'driveway'}]);
  assert.equal(mapped.roads[0].width,road.width);
  const driveway=inferPavement(mapped,bounds,imagery);
  assert.equal(driveway.edited,0);
  assert.deepEqual(driveway.roads,[]);
});

test('Road handoff preserves mapped junctions, endpoints and sharp bends',()=>{
  const junction=[0,0], corner=[12,1];
  const [a,b]=prepareRoads([
    {points:[[-14,-1],junction,corner,[12,20]],kind:'residential'},
    {points:[junction,[2,14]],kind:'residential'},
  ]);
  assert.deepEqual(a.stations[0],[-14,-1]);
  assert.ok(a.stations.some(([x,z])=>x===junction[0] && z===junction[1]));
  assert.ok(a.stations.some(([x,z])=>x===corner[0] && z===corner[1]));
  assert.deepEqual(a.stations.at(-1),[12,20]);
  assert.deepEqual(b.stations[0],junction);
});

test('Height queries use the same diagonal as the rendered terrain',()=>{
  const data={bounds:[0,0,4,4],side:2,heights:[0,4,8,24]};
  assert.equal(surfaceHeight(data,1,1),3);
  assert.equal(surfaceHeight(data,3,3),15);
});

test('Shared tile reads survive one leaving chunk and cancel when everyone leaves',async()=>{
  const pending=new Map(), a=new AbortController(), b=new AbortController();
  let started=0, complete, workerSignal;
  const fetch=signal=>{started++;workerSignal=signal;return new Promise(resolve=>{complete=resolve;});};
  const first=sharedRead(pending,'tile',a.signal,fetch);
  const second=sharedRead(pending,'tile',b.signal,fetch);
  await Promise.resolve();
  a.abort();
  await assert.rejects(first,{name:'AbortError'});
  assert.equal(workerSignal.aborted,false);
  complete('map');
  assert.equal(await second,'map');
  assert.equal(started,1);

  const c=new AbortController();
  const only=sharedRead(pending,'tile',c.signal,fetch);
  await Promise.resolve();
  c.abort();
  await assert.rejects(only,{name:'AbortError'});
  assert.equal(workerSignal.aborted,true);
});

test('resolved pavement can widen a mapped path with sustained grass on both sides',()=>{
  const path={...road,kind:'footway',width:1.8};
  const result=inferPavement(scene([path]),[-25,-15,25,15],crop(1.53));
  assert.equal(result.roads.length,1);
  assert.equal(result.roads[0].walk,true);
  assert.ok(result.roads[0].records.every(([,left,right,a,b])=>left>1.1 && right>1.1 && a>=.65 && b>=.65));
  for (const imagery of [crop(1.53,null),crop(2.15,.88)]) {
    assert.deepEqual(inferPavement(scene([path]),[-25,-15,25,15],imagery).roads,[]);
  }
});

test('disconnected width changes do not produce bulges along a path',()=>{
  const stations=Array.from({length:13},(_,i)=>[(i-6)*3,0]);
  const path={...road,stations,kind:'footway',id:0,walk:true,width:1.8};
  const imagery=crop(x=>Math.abs(x)>1.5 && Math.abs(x)<7.5 ? 1.53 : .9);
  const map={...scene([]),roads:[path]};
  const result=inferPavement(map,[-25,-15,25,15],imagery);
  assert.equal(result.candidates,1);
  assert.deepEqual(result.roads,[]);
  assert.equal(result.edited,0);
});

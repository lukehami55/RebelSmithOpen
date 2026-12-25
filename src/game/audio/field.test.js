import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonSounds,grove} from './field.js';
import {recordings,soundField} from './recordings.js';

const eye={x:252,y:1.5,z:2,fx:0,fz:-1};

test('song follows local daylight, crickets need warmth, summer cicadas need the east and gulls need salt water',()=>{
  const e={season:{tempC:23,month:6},place:{lat:36,lon:-86},uLeaf:{value:1},uNight:{value:0},uSnow:{value:0}};
  const at=(hour,coast=false)=>seasonSounds(e,hour,{coast});
  assert.ok(at(6).dawn && at(12).cicadas && !at(12).gull);
  e.uNight.value=1;
  assert.ok(at(23).crickets && !at(23).singing && !at(23).cicadas && !at(6).dawn);
  e.season.tempC=-1;
  assert.ok(!at(23).crickets);
  e.uNight.value=0;e.season.tempC=25;e.place.lon=-122;
  assert.ok(!at(12).cicadas && !at(12).gull && at(12,true).gull);
  e.place.lat=21;e.place.lon=-158;
  assert.ok(!at(6).singing && !at(23).crickets);
});

test('wind points to the tree across a tile boundary and disappears outside its reach',()=>{
  const tree={x:264,z:2,y1:6,kind:'tree'},world={colliders:()=>[tree,{...tree,x:220,kind:'sign'}]};
  const g=grove(world,eye);
  assert.ok(g.x>0 && g.cover>0 && g.trees.length===1);
  tree.x=320;
  assert.equal(g.trees[0].x,264);
  assert.equal(grove(world,eye).cover,0);
});

test('only a distant residential yard fence offers a position for a dog',()=>{
  const c={kind:'fence',box:[271,0,275,3],y0:0,id:'f:sport:7'};
  const world={colliders:()=>[c]};
  assert.equal(grove(world,eye).yard,null);
  c.id='f:yard:7:2';
  assert.equal(grove(world,eye).yard.x,273);
  assert.equal(grove(world,{...eye,x:272}).yard,null);
});

test('request only when used, decode one at a time, fall back to MP3 and abort on disposal',async t=>{
  const urls=[],now=()=>new Promise(done=>setImmediate(done));
  let signal;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    urls.push(url);signal=options.signal;
    return {ok:true,arrayBuffer:async()=>url};
  });
  const clips=recordings({async decodeAudioData(url) {if (url.endsWith('.ogg')) throw Error();return url;}});
  assert.equal(urls.length,0);
  clips.get('bare');clips.get('leaves');
  await now();
  assert.ok(clips.get('bare').endsWith('bare.mp3'));
  assert.equal(urls.length,2);
  clips.get('leaves');await now();
  assert.equal(urls.length,3);
  clips.dispose();assert.ok(signal.aborted);
});

test('loop points exclude codec padding, rotating the listener moves a fixed voice, and the pool is bounded',()=>{
  const sources=[],pans=[],node=()=>({connect:n=>n,disconnect(){},gain:{},pan:{},playbackRate:{}});
  const ctx={currentTime:0,createGain:node,createStereoPanner(){const p=node();pans.push(p);return p;},
    createBufferSource(){const s={...node(),start(at){this.at=at;},stop(){this.stopped=true;}};sources.push(s);return s;}};
  const v=soundField(ctx,node(),(p,x)=>p.value=x),b={duration:37.04};
  for (let i=0;i<20;i++) {v.bed('leaves',b,.1,.1);v.call(b,{x:270,y:4,z:2},.1,18);}
  assert.equal(sources.length,3);
  assert.equal(sources[0].loopEnd-sources[0].loopStart,36);
  assert.equal(sources[1].at,18/343);
  v.update(eye,1);assert.ok(pans[1].pan.value>0);
  v.update({...eye,fz:1},1);assert.ok(pans[1].pan.value<0);
  ctx.currentTime=3;v.update(eye,1);assert.ok(sources[0].stopped);
});

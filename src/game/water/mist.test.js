import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {env} from '../../render/environment.js';
import {sprayAt} from '../../gen/water/falls.js';
import {createMist,sprayOf} from './mist.js';

const world=spray=>({tiles:new Map([['0,0',{meta:{waterBodies:{spray}}}]])}),eye=(x=0)=>({position:{x,y:5,z:0}});
const run=(spray,camera,seconds)=>{const out=[],mist=createMist({world:world(spray),particles:{smoke:p=>out.push({...p})}});for (let t=0;t<seconds;t+=.05) mist.update(.05,camera);return out;};
const high={x:100,y:2,z:0,dx:0,dz:1,l:12,drop:50,full:1};

test('a high fall stands in spray, a low or a far one in little or none, and there is a limit to it',()=>{
  const many=run([high],eye(),20),low=run([{...high,drop:8}],eye(),20);
  assert.ok(many.length>10 && low.length<many.length/3,`${many.length} ${low.length}`);
  assert.equal(run([high],eye(-900),20).length,0);
  const great=run(Array.from({length:80},(_,i)=>({...high,z:i*12})),eye(),30);
  const first=great.filter(p=>p.delay<0).length;
  assert.ok(first>20 && first<=44 && (great.length-first)/30*8.5<46,`${first} ${great.length}`);
  for (const p of great) assert.ok(p.weak && p.y>=high.y && p.sizeEnd<46 && p.alpha<.75);
  assert.ok(sprayOf(high,50).size>sprayOf({...high,drop:10},50).size);
});

test('spray hangs there when a fall comes in sight, and no more of it where falls come one by one',()=>{
  const spray=[],out=[],mist=createMist({world:world(spray),particles:{smoke:p=>out.push(p)}});
  for (let i=0;i<60;i++) {spray.push({...high,z:i*12});for (let t=0;t<.8;t+=.1) mist.update(.1,eye());if (!i) assert.ok(out.some(p=>p.delay<-1));}
  assert.ok(out.length/48*8.5<2*46,`${out.length}`);
});

test('the game gives it the world that has the tiles, not its own view of it',()=>{
  assert.match(readFileSync(new URL('../index.js',import.meta.url),'utf8'),/createMist\(\{world:source,/);
});

test('no spray stands before frozen falls',()=>{
  const was=env.season.ice;
  env.season.ice=1;
  try {assert.equal(run([high],eye(),5).length,0);} finally {env.season.ice=was;}
});

test('a tile tells of the spray of its own high falls alone, one place for some twelve metres',()=>{
  const f=(x,drop)=>({x,z:10,dx:1,dz:0,l:4,o:1,high:drop,low:0,half:.3,run:.68*Math.sqrt(drop),wild:true}),falls=[f(1,20),f(5,20),f(9,20),f(40,20),f(60,3),f(300,20)];
  const out=sprayAt(falls,[0,0,256,256]);
  assert.equal(out.length,2);
  assert.ok(Math.abs(out[0].x-5)<.01 && out[0].l===12 && out[0].z>12);
});

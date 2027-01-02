import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {env} from '../../render/environment.js';
import {sprayAt} from '../../gen/water/falls.js';
import {BURST,CLOUD,createMist,sprayOf} from './mist.js';

const world=spray=>({tiles:new Map([['0,0',{meta:{waterBodies:{spray}}}]])}),eye=(x=0)=>({position:{x,y:5,z:0}});
const run=(spray,camera,seconds)=>{const out=[],mist=createMist({world:world(spray),particles:{smoke:p=>out.push({...p})}});for (let t=0;t<seconds;t+=.05) mist.update(.05,camera);return out;};
const high={x:100,y:2,z:0,dx:0,dz:1,l:12,drop:50,full:1};

const cloud=p=>p.life>10;

test('a high fall stands in spray, a low or a far one in little or none, and there is a limit to it',()=>{
  const many=run([high],eye(),30),low=run([{...high,drop:8}],eye(),30);
  assert.ok(many.length>25 && low.length<many.length/3,`${many.length} ${low.length}`);
  assert.equal(run([high],eye(-1300),20).length,0);
  const great=run(Array.from({length:80},(_,i)=>({...high,z:i*12})),eye(),60);
  for (const [kind,{most,life}] of [[cloud,CLOUD],[p=>!cloud(p),BURST]]) {
    const all=great.filter(kind),first=all.filter(p=>p.delay<0).length;
    assert.ok(first>most/4 && first<=most && (all.length-first)/60*life<most*1.1,`${first} ${all.length} of ${most}`);
  }
  for (const p of great) assert.ok(p.weak && p.y>=high.y && p.alpha<.8 && (!cloud(p) || p.alpha<.5));
});

test('the cloud of a great river stands higher and thicker than that of a narrow one, and far above the burst',()=>{
  const narrow=sprayOf(high,50,15),wide=sprayOf(high,50,400),top=({cloud:{size,rise}})=>size+rise*CLOUD.life*.6;
  assert.ok(top(narrow)>high.drop*.5 && top(narrow)<high.drop*1.1,`${top(narrow)}`);
  assert.ok(top(wide)>high.drop*1.2 && wide.cloud.alpha>narrow.cloud.alpha*1.5,`${top(wide)}`);
  assert.ok(sprayOf(high,50).cloud.size>sprayOf({...high,drop:10},50).cloud.size);
});

test('spray hangs there when a fall near by comes in sight, gathers by itself at a far one, and is no more where falls come one by one',()=>{
  const spray=[],out=[],mist=createMist({world:world(spray),particles:{smoke:p=>out.push(p)}});
  for (let i=0;i<60;i++) {spray.push({...high,z:i*12});for (let t=0;t<.8;t+=.1) mist.update(.1,eye());if (!i) assert.ok(out.some(p=>p.delay<-1));}
  for (const [kind,{most,life}] of [[cloud,CLOUD],[p=>!cloud(p),BURST]]) assert.ok(out.filter(kind).length/48*life<2.2*most,`${out.filter(kind).length}`);
  const far=run([high],eye(-600),30);
  assert.ok(far.length && far.every(p=>p.delay>=0));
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

test('no spray rises from a tile that is not shown yet',()=>{
  const w=world([high]),tile=w.tiles.get('0,0'),out=[],mist=createMist({world:w,particles:{smoke:p=>out.push(p)}}),go=()=>{for (let t=0;t<5;t+=.1) mist.update(.1,eye());};
  tile.shown=false;go();assert.equal(out.length,0);
  tile.shown=true;go();assert.ok(out.length>0);
});

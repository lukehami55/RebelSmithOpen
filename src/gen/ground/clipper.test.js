// clipper.js against clipper-lib, point for point, over shapes of the kinds the ground is cut from.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from './clip.js';
import * as wide from './clip-wide.js';

function random(seed) {
  let s=seed;
  return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
}
const plain=regions=>regions.map(r=>r.map(p=>[p.X+0,p.Y+0]));
const trees=list=>list.map(p=>[plain([p.outer])[0],plain(p.holes)]);
function shape(next,size,coarse) {
  const q=v=>Math.round(v/coarse)*coarse,x=(next()-.5)*size,y=(next()-.5)*size,kind=next();
  if (kind<.35) {
    const w=next()*size*.4,h=next()*size*.4;
    return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,b])=>({X:q(a),Y:q(b)}));
  }
  const n=3+Math.floor(next()*(kind<.7?9:30)),ring=[];
  for (let i=0;i<n;i++) {
    const a=i/n*Math.PI*2,r=size*.3*(kind<.9?.4+next()*.6:next()*2-1);
    ring.push({X:q(x+Math.cos(a)*r),Y:q(y+Math.sin(a)*r)});
  }
  return next()<.2?ring.reverse():ring;
}
const region=(next,size,coarse,most)=>Array.from({length:1+Math.floor(next()*most)},()=>shape(next,size,coarse));

test('a lone bend survives crossing swaps, new minima, shared heights and horizontal steps',()=>{
  const path=points=>points.map(([X,Y])=>({X,Y}));
  const block=[path([[0,0],[180,0],[160,51],[190,71],[190,108],[171,108],[170,160],[0,160]])];
  const cuts=[path([[12,8],[178,135],[153,153],[17,19]]),
    path([[15,138],[161,9],[182,20],[41,149]]),path([[31,51],[80,51],[86,108],[27,108]])];
  for (let n=1;n<=cuts.length;n++) {
    const lanes=cuts.slice(0,n);
    assert.deepEqual(plain(clip.subtract(block,lanes)),plain(wide.run(2,block,lanes)));
    assert.deepEqual(plain(clip.intersect(block,lanes)),plain(wide.run(0,block,lanes)));
    assert.deepEqual(trees(clip.toPolygons([...block,...lanes])),trees(wide.toPolygons([...block,...lanes])));
  }
});

test('booleans, offsets and nesting come out as the library makes them',()=>{
  const next=random(20261203);
  for (let k=0;k<1500;k++) {
    const size=[200,4000,90000,400000][k&3],coarse=[1,1,10,250,1000][k%5],a=region(next,size,coarse,k%9===0?40:7),b=region(next,size,coarse,5);
    for (const [type,fast] of [[0,clip.intersect],[1,(p,q)=>clip.union(p)],[2,clip.subtract]])
      assert.deepEqual(plain(fast(a,b)),plain(wide.run(type,a,type===1?null:b)),`${type} of ${k}`);
    assert.deepEqual(trees(clip.toPolygons(a)),trees(wide.toPolygons(a)),`nesting of ${k}`);
    const tidy=clip.union(a),by=(next()-.45)*size*.06;
    for (const round of [true,false]) assert.deepEqual(plain(clip.offset(tidy,by/1000,{round})),plain(wide.offset(tidy,by,round,2,20)),`offset of ${k}`);
    const line=Array.from({length:1+Math.floor(next()*9)},()=>[(next()-.5)*size/1000,(next()-.5)*size/1000]),cap=['butt','round','square'][k%3];
    assert.deepEqual(plain(clip.corridor(line,size/30000,{cap})),plain(wide.corridor([clip.toRing(line)],size/30,cap,30)),`corridor ${k}`);
  }
});
test('cleaning keeps what the library keeps',async ()=>{
  const {default:ClipperLib}=await import('clipper-lib'),next=random(7);
  for (let k=0;k<400;k++) {
    const a=clip.union(region(next,k&1?3000:60000,k%3?1:50,6));
    for (const d of [.02,.3,2]) assert.deepEqual(plain(clip.clean(a,d)),plain(ClipperLib.Clipper.CleanPolygons(a,d*1000).filter(r=>r.length>2)));
  }
});
test('shapes far from the origin still cut',()=>{
  const at=(x,z,s)=>clip.polygonRegion([{outer:[[x,z],[x+s,z],[x+s,z+s],[x,z+s]]}]);
  assert.equal(Math.round(clip.areaOf(clip.subtract(at(90000,90000,100),at(90050,90000,100)))),5000);
});

test('local cuts hundreds of miles away match wide coordinates, including holes and offsets',()=>{
  const next=random(96721);
  for (const [x,y] of [[47453133,0],[-160934400,452000000],[950000000,-810000000],[-1500000000,1300000000]]) {
    const move=paths=>paths.map(r=>r.map(p=>({X:x+p.X,Y:y+p.Y})));
    for (let i=0;i<80;i++) {
      const a=move(region(next,420000,1,8)),b=move(region(next,370000,10,4));
      assert.deepEqual(plain(clip.intersect(a,b)),plain(wide.run(0,a,b)));
      assert.deepEqual(plain(clip.subtract(a,b)),plain(wide.run(2,a,b)));
      const tidy=clip.union(a);
      assert.deepEqual(plain(tidy),plain(wide.run(1,a,null)));
      assert.deepEqual(trees(clip.toPolygons(a)),trees(wide.toPolygons(a)));
      const by=i%2?840:-650;
      assert.deepEqual(plain(clip.offset(tidy,by/1000)),plain(wide.offset(tidy,by,true,2,20)));
    }
  }
  const long=clip.rectRegion([-200000,-500,800000,500]);
  assert.deepEqual(plain(clip.union(long)),plain(wide.run(1,long,null)));
});

test('regions joined into one never come to less than a part or more than all of them, where Clipper loses an outline',()=>{
  const parts=[[[[0,0],[109125,213384],[109882,227061]]],[[[173269,197288],[109882,227061],[109882,227056]]],
    [[[183912,197946],[108644,205651],[109125,213385],[109126,213385],[109127,213421],[109125,213384],[107801,192083]]]].map(r=>r.map(q=>q.map(([X,Y])=>({X,Y}))));
  const sizes=parts.map(clip.areaOf),all=sizes.reduce((a,b)=>a+b,0),raw=clip.areaOf(clip.union(...parts)),out=clip.areaOf(clip.joined(...parts));
  assert.ok(raw<Math.max(...sizes)-1 || raw>all+1,'the case no longer breaks a plain union: joined may not be needed');
  assert.ok(out>=Math.max(...sizes)-1 && out<=all+1,`${out} of ${all}`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from '../ground/clip.js';
import {project} from '../../core/line.js';
import {planLandings} from './landings.js';

const line={x:0,z:0,dx:1,dz:0,left:3,right:3,edge:{link:true,oneway:true}};
const street=clip.rectRegion([-30,-3,30,3]);
const trail=points=>({points,half:1.4,kind:'path',path:{surface:'paved'}});
const plan=(paths,pave=street,c=line)=>clip.union(...planLandings([c],pave,[],paths).walks);
const has=(r,x,z)=>clip.areaOf(clip.intersect(r,clip.rectRegion([x-.1,z-.1,x+.1,z+.1])))>.02;

test('a split trail receives one curved concrete landing with a throat through the verge',()=>{
  const road=clip.polygonRegion([{outer:[[-20,-3],[20,-3],[20,8],[8,5],[4,3.5],[0,3],[-4,3.5],[-8,5],[-20,8]]}]);
  const paths=[-1,1].map(sign=>trail([[0,6.5],[4*sign,7],[8*sign,8.5],[15*sign,10]]));
  const walk=clip.subtract(plan(paths,road),road);
  assert.equal(clip.toPolygons(walk).length,1);
  assert.ok(has(walk,0,3.2) && has(walk,0,6.5));
  for (const sign of [-1,1]) {
    assert.ok(has(walk,7*sign,9));
    assert.ok(!has(walk,7*sign,5) && !has(walk,11*sign,9));
  }
  assert.deepEqual(plan(paths,road),plan(paths.toReversed(),road));
});

test('a terminal trail gets a bounded square end and no invented continuation',()=>{
  const path=trail([[0,4.5],[22,4.5]]);
  const walk=plan([path]);
  assert.ok(has(walk,7,4.5) && has(walk,-2,5.7));
  assert.ok(!has(walk,-5,4.5) && !has(walk,0,-4));
  assert.ok(!has(plan([path],street,{...line,edge:{}}),7,4.5));
});

test('a trail clipped by the flare reconnects on both sides without a spur to the bypass',()=>{
  const paths=[trail([[-12,7],[0,1.5],[12,7]]),trail([[-12,12],[12,12]])];
  const walk=plan(paths);
  for (const x of [-7,0,7]) assert.ok(has(walk,x,4.5));
  assert.ok(!has(walk,0,10));
});

test('missing, transverse and unpaved trails give no evidence for a concrete run',()=>{
  assert.equal(plan([]).length,0);
  const path=trail([[-15,5],[15,5]]);
  for (const w of [{...path,path:{surface:'gravel'}},{...path,crossing:true},trail([[0,4],[0,20]])]) {
    assert.ok(!has(plan([w]),6,5));
  }
  const divided=clip.union(street,clip.rectRegion([-30,5,30,8]));
  assert.ok(!has(plan([trail([[-10,9],[10,9]])],divided),0,4));
});

test('a slip refuge still has a passage when the outer approach has no trail',()=>{
  const island={form:'channelising',outer:[[-8,-1],[8,-1],[8,1],[-8,1]]};
  const pave=clip.subtract(clip.rectRegion([-20,-7,20,7]),clip.polygonRegion([island]));
  const lines=[-4,4].map(z=>({...line,z}));
  const out=planLandings(lines,pave,[island],[]);
  assert.equal(out.islands.length,2);
  const walk=clip.union(...out.walks);
  assert.ok(has(walk,0,0) && !has(walk,0,8));
});

const bare={color:()=>[155,151,149],ndvi:()=>0};
const approach=clip.rectRegion([-90,-3,90,3]);

test('a close walk receives the entire ramp throat without bridging a real grass strip',()=>{
  const crossing={...line,edge:{}};
  const landing=z=>plan([trail([[-18,z],[18,z]])],street,crossing);
  assert.ok(has(landing(6.15),1.32,4.65));
  assert.ok(!has(landing(7.4),1.32,4.9));
});

test('a shared fork follows the fitted trail while retaining its far endpoint',()=>{
  const paths=[trail([[-45,6],[0,6]]),trail([[0,6],[45,6]]),trail([[0,6],[0,28]])];
  planLandings([line],approach,[],paths,bare);
  assert.ok(paths[1].points[0][1]<5);
  assert.deepEqual(paths[2].points[0],paths[1].points[0]);
  assert.deepEqual(paths[2].points.at(-1),[0,28]);
});

test('a bare slip fits both mapped pieces to one curve and eases back to their original ends',()=>{
  const kerb=x=>3+x*x/100;
  const xs=Array.from({length:81},(_,i)=>i-40);
  const pave=clip.polygonRegion([{outer:[[-40,-3],[40,-3],...xs.toReversed().map(x=>[x,kerb(x)])]}]);
  const paths=[-1,1].map(sign=>trail([0,7,14,21,28,35,40].map((x,i)=>[sign*x,kerb(x)+3+(i%2)*.35])));
  const ends=paths.map(w=>w.points.at(-1));
  const walk=clip.union(...planLandings([line],pave,[],paths,bare).walks);
  assert.deepEqual(paths[0].points[0],paths[1].points[0]);
  assert.ok(has(walk,0,6) && !has(walk,0,7));
  for (const [j,w] of paths.entries()) {
    assert.deepEqual(w.points.at(-1),ends[j]);
    for (let i=1;i<=18;i++) {
      const x=i*(j?1:-1),gap=project(w.points,x,kerb(x)).distance-w.half;
      assert.ok(gap<=0 && gap>-.4,`gap at ${x} m: ${gap}`);
    }
  }
});

test('a terminal trail follows the kerb past the slab, without extending across the crossing',()=>{
  const w=trail([[0,5.5],[14,6.2],[30,5.4],[65,5.4]]);
  const walk=clip.union(...planLandings([line],approach,[],[w],bare).walks);
  assert.ok(has(walk,-2,5) && !has(walk,-5,5) && !has(walk,10,5));
  assert.ok(project(w.points,20,3).distance<=w.half);
  assert.deepEqual(w.points.at(-1),[65,5.4]);
});

test('a long verge, missing imagery and another carriageway cannot pull in the trail',()=>{
  for (const im of [null,{...bare,ndvi:()=>.35},{...bare,color:()=>null},{...bare,color:()=>[185,130,85]}]) {
    const w=trail([[-60,6.5],[60,6.5]]),original=w.points;
    const walk=clip.union(...planLandings([line],approach,[],[w],im).walks);
    assert.equal(w.points,original);
    assert.ok(!has(walk,4,3.5));
  }
  const w=trail([[-60,7],[60,7]]),original=w.points;
  const divided=clip.union(approach,clip.rectRegion([-90,4,90,6]));
  planLandings([line],divided,[],[w],bare);
  assert.equal(w.points,original);
});

test('a direct paved bypass can span two forks, but cannot shortcut a planted bed',()=>{
  const original=[[-14,10],[0,11.5],[14,10]];
  for (const planted of [true,false]) {
    const bypass=trail(original);
    const legs=[-1,1].map(sign=>trail([[0,4],[14*sign,10],[22*sign,16]]));
    const imagery={...bare,ndvi:(x,z)=>planted && z>=9 && Math.abs(x)<8 ? .4 : 0};
    planLandings([line],approach,[],[bypass,...legs],imagery);
    assert.deepEqual(bypass.points,planted?original:[original[0],original[2]]);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {acrossKerb,depthOf,entrancesOf,frontReader,fronting,frontWalks,layFronts,openness,signs,standardDepth} from './fronts.js';
import {insidePolygon} from '../../data/geography.js';

// A street along z=0, 5 m from its middle to each kerb, and what the aerial shows behind the right-hand one: look(depth, x).
const LOOK={road:[[96,97,99],-.05],lot:[[88,89,92],-.05],lawn:[[88,120,70],.42],walk:[[190,186,178],-.03]};
const imagery=look=>{
  const at=(x,z)=>LOOK[Math.abs(z)<=5?'road':z<0?'lawn':look(z-5,x)];
  return {ndvi:(x,z)=>at(x,z)[1],color:(x,z,o=[])=>{const [c]=at(x,z);o[0]=c[0];o[1]=c[1];o[2]=c[2];return o;}};
};
const edge=(id,x0,x1,extra={})=>({id,cls:'secondary',half:5,curbed:true,oneway:0,facts:{},points:[[x0,0],[x1,0]],length:x1-x0,box:[x0,0,x1,0],a:{edges:[]},b:{edges:[]},...extra});
const join=(...edges)=>{edges.forEach((e,i)=>{if (!i) return;const n={edges:[{edge:edges[i-1],out:false},{edge:e,out:true}]};edges[i-1].b=n;e.a=n;});return edges;};
const aisle=(node,x,z=40)=>{const e={id:'aisle'+x,cls:'service',service:'parking_aisle',half:3.3,points:[[x,0],[x,z]],length:z,a:node,b:{edges:[]}};node.edges.push({edge:e,out:true});return e;};
const state=(look,e=edge('e',0,100))=>[...frontReader({imagery:imagery(look)}).of(e,1).state];

test('a lawn, a bed or a walk behind the kerb closes a front; bare asphalt all along leaves it open',()=>{
  const e=edge('e',0,100),z=look=>openness(signs(acrossKerb(e,1,50,imagery(look))));
  assert.ok(z(d=>d<3?'lawn':'lot')<-1);
  assert.ok(z(()=>'lot')>1);
  assert.ok(state(d=>d<3?'lawn':'lot').every(v=>!v));
  assert.ok(state(()=>'lot').every(v=>v));
});

test('an entrance is a gap in the strip, and a car or a tree\'s width is not one',()=>{
  const wide=state((d,x)=>d<3 && !(x>40 && x<50)?'lawn':'lot'),thin=state((d,x)=>d<3 && !(x>40 && x<43)?'lawn':'lot');
  const at=wide.flatMap((v,i)=>v?[i*2]:[]);
  assert.ok(at.length>=4 && at[0]>=38 && at.at(-1)<=52,`open at ${at}`);
  assert.equal(thin.filter(Boolean).length,0);
});

test('the strip is as deep as the picture shows it, in standard sizes',()=>{
  const e=edge('e',0,100),deep=d0=>standardDepth(depthOf(acrossKerb(e,1,50,imagery(d=>d<d0?'lawn':'lot'))));
  assert.equal(deep(1.6),1.5);assert.equal(deep(4),4);assert.equal(deep(6),6);
  assert.equal(depthOf(acrossKerb(e,1,50,imagery(()=>'lot'))),null);
});

test('two tiles that see different ends of a street read the piece they share alike',()=>{
  const look=(d,x)=>d<2.5 && !(x>96 && x<104)?'lawn':'lot',tile={imagery:imagery(look)};
  const short=join(edge('a',40,100),edge('b',100,160)),long=join(edge('z',0,40),edge('a',40,100),edge('b',100,160),edge('c',160,220));
  assert.deepEqual([...frontReader(tile).of(short[0],1).state].slice(15),[...frontReader(tile).of(long[1],1).state].slice(15));
});

test('the map\'s own aisle opens the front at its place, on its side only',()=>{
  const [a,b]=join(edge('a',0,50),edge('b',50,100));aisle(a.b,50);
  assert.equal(entrancesOf(a,1).length,1);assert.equal(entrancesOf(a,-1).length,0);
  assert.equal(entrancesOf(b,1)[0].s,0);
  const f=layFronts([a,b],frontReader({imagery:imagery(d=>d<3?'lawn':'lot')}),[0,-50,100,50]);
  const inside=(rings,x,z)=>rings.some(r=>insidePolygon(x,z,{outer:r,holes:[]}));
  assert.ok(inside(f.strips,20,6) && inside(f.strips,80,6));
  assert.ok(!inside(f.gaps.map(g=>g.ring),44,6) && inside(f.gaps.map(g=>g.ring),50,6));
  assert.equal(f.stubs.length,2);
});

test('a walk that only shows before a car park is laid, and meets the next piece of its street',()=>{
  const look=d=>d<1.6?'walk':'lot',edges=join(edge('a',0,60),edge('b',60,120)),reader=frontReader({imagery:imagery(look)});
  const walks=frontWalks(edges,reader).filter(w=>w.id.endsWith('walk1'));
  assert.equal(walks.length,2);
  assert.deepEqual(walks[0].points.at(-1),walks[1].points[0]);
  assert.ok(Math.abs(walks[0].points[3][1]-5.8)<.8);
  assert.equal(frontWalks(edges.map(e=>({...e,curbed:false})),frontReader({imagery:imagery(look)})).length,0);
  assert.equal(frontWalks(edges.map(e=>({...e,facts:{walks:['no','no']}})),frontReader({imagery:imagery(look)})).length,0);
});

test('a divided street has a front on its right only, a lawn needs none, and an entrance knows the ground it leads to',()=>{
  const look=imagery((d,x)=>d<3 && !(x>30 && x<70)?'lawn':'lot'),both={ndvi:(x,z)=>look.ndvi(x,Math.abs(z)),color:(x,z,o)=>look.color(x,Math.abs(z),o)};
  const lay=(extra,seen=both)=>layFronts([edge('e',0,100,extra)],frontReader({imagery:seen}),[0,-50,100,50]),left=({strips})=>strips.filter(r=>r.every(p=>p[1]<0)).length;
  const {gaps,strips}=lay({oneway:1,gap:12});
  assert.ok(strips.length && strips.every(r=>r.some(p=>p[1]>5)));
  assert.ok(left(lay({}))>0);assert.equal(left(lay({},look)),0);
  assert.equal(gaps.length,1);
  assert.ok(gaps[0].back.every(p=>p[1]>6.4 && p[1]<16),'behind the strip');
});

test('one dull reading does not break a strip, and a plain entrance still does',()=>{
  const strip=Array(40).fill(-1.5),dull=[...strip];dull[12]=.7;dull[13]=.6;dull[25]=1;
  assert.equal(fronting(dull,true).reduce((a,b)=>a+b),0);
  const real=[...strip];real.fill(1.9,18,23);
  assert.deepEqual([...fronting(real,true)].flatMap((v,i)=>v?[i]:[]),[18,19,20,21,22]);
  // The map's own entrance stands whatever the picture says, and no wider than the map has it.
  const mapped=[...strip];mapped[8]=mapped[9]=Infinity;
  assert.deepEqual([...fronting(mapped,true)].flatMap((v,i)=>v?[i]:[]),[8,9]);
});

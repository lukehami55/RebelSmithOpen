import test from 'node:test';
import assert from 'node:assert/strict';
import {easeEnds,pairEnds,shapeOf,smoothChain,smoothPieces} from './curves.js';
import {offsetLine,project} from '../../core/line.js';

const DEG=180/Math.PI;
const turns=p=>{const out=[];for (let i=1;i<p.length-1;i++) {const ux=p[i][0]-p[i-1][0],uz=p[i][1]-p[i-1][1],vx=p[i+1][0]-p[i][0],vz=p[i+1][1]-p[i][1];out.push(Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz));}return out;};
const most=p=>Math.max(0,...turns(p).map(t=>Math.abs(t)*DEG));
// Least radius along a line: the circle through each three points in a row that span at least `span` metres.
function leastRadius(p) {
  let r=Infinity;
  for (let i=1;i<p.length-1;i++) {
    const [a,b,c]=[p[i-1],p[i],p[i+1]],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]),ca=Math.hypot(a[0]-c[0],a[1]-c[1]);
    const cross=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    if (cross>1e-9) r=Math.min(r,ab*bc*ca/(2*cross));
  }
  return r;
}
const chain=(V,cls='residential')=>smoothChain(V,V.map((p,i)=>i===0 || i===V.length-1?'end':'free'),V.map(()=>shapeOf({cls})),new Set([0,V.length-1]));
const near=(p,q,e=1e-6)=>Math.hypot(p[0]-q[0],p[1]-q[1])<=e;

test('a straight street stays straight and keeps its ends',()=>{
  const V=[[0,0],[40,0],[95,0],[180,0]],{points}=chain(V);
  assert.ok(points.every(p=>Math.abs(p[1])<1e-9));
  assert.ok(near(points[0],V[0]) && near(points.at(-1),V.at(-1)));
  assert.ok(points.length<=V.length);
});

test('a 10 deg turn between 30 m legs is a long curve, not a fillet',()=>{
  const a=10/DEG,V=[[0,0],[30,0],[60,0],[60+30*Math.cos(a),30*Math.sin(a)],[60+60*Math.cos(a),60*Math.sin(a)]];
  const {points}=chain(V);
  assert.ok(most(points)<=2,`turn at a vertex ${most(points)}`);
  // The turn spreads over both legs: its tightest is far wider than the old 22 m fillet.
  assert.ok(leastRadius(points)>80,`radius ${leastRadius(points)}`);
  // and stays within a metre of the mapped vertex.
  assert.ok(project(points,60,0).distance<1);
});

test('vertices on a circle make an even curve close to it',()=>{
  const R=100,V=[];
  for (let k=0;k<=8;k++) {const t=k*15/R;V.push([R*Math.sin(t),R-R*Math.cos(t)]);}
  const {points}=chain(V),inner=points.filter(p=>Math.hypot(p[0],p[1]-R)>0 && p[0]>20 && p[0]<90);
  for (const p of inner) assert.ok(Math.abs(Math.hypot(p[0],p[1]-R)-R)<.4,`off the circle by ${Math.hypot(p[0],p[1]-R)-R}`);
  const r=leastRadius(inner);
  assert.ok(r>75,`tightest ${r}`);
  assert.ok(most(points)<=2);
});

test('a lone right-angle corner is rounded no tighter than its street allows',()=>{
  const V=[[0,0],[80,0],[80,80]];
  for (const cls of ['residential','secondary','service']) {
    const {points}=chain(V,cls),[rmin]=shapeOf({cls});
    assert.ok(leastRadius(points)>rmin*.9,`${cls}: ${leastRadius(points)} < ${rmin}`);
    assert.ok(most(points)<=2,`${cls}: turn ${most(points)}`);
  }
});

test('the curve is the same read either way',()=>{
  const V=[[0,0],[23,4],[41,15],[52,33],[55,61],[70,80],[100,85]];
  const kinds=V.map((p,i)=>i===0 || i===V.length-1?'end':i===3?'node':'free'),shapes=V.map(()=>shapeOf({cls:'tertiary'}));
  const f=smoothChain(V,kinds,shapes,new Set([0,3,6])),b=smoothChain(V.toReversed(),kinds.toReversed(),shapes,new Set([0,3,6]));
  assert.equal(f.points.length,b.points.length);
  f.points.forEach((p,i)=>assert.ok(near(p,b.points[b.points.length-1-i],1e-6),`point ${i}`));
  assert.ok(near(f.points[f.at[3]],b.points[b.at[3]],1e-6));
});

test('a node no other street passes moves onto the curve by a metre at most, and stays on it',()=>{
  const V=[[0,0],[40,0],[70,20],[100,20]],kinds=['end','free','node','end'],shapes=V.map(()=>shapeOf({cls:'residential'}));
  const {points,at}=smoothChain(V,kinds,shapes,new Set([0,2,3]));
  const p=points[at[2]];
  assert.ok(Math.hypot(p[0]-70,p[1]-20)<=1.05,`moved ${Math.hypot(p[0]-70,p[1]-20)}`);
  const pin=smoothChain(V,['end','free','pin','end'],shapes,new Set([0,2,3]));
  assert.ok(near(pin.points[pin.at[2]],[70,20]),'a node two streets pass stays put');
  assert.ok(most(pin.points)<=2.5);
});

const piece=(id,points,from,to,o={})=>({id,points,from,to,cls:'residential',name:'Main',oneway:0,...o});
test('a street mapped in pieces is smoothed as one, wherever its pieces are cut',()=>{
  const line=[[0,0],[30,2],[60,8],[90,18],[120,32],[150,50]];
  const whole=[piece('w',line,'A','F')],places=new Map([['A',{p:line[0]}],['F',{p:line.at(-1)}]]);
  smoothPieces(whole,places);
  const cut=[piece('a',line.slice(0,3),'A','C'),piece('b',line.slice(2),'C','F')],places2=new Map([['A',{p:line[0]}],['C',{p:line[2]}],['F',{p:line.at(-1)}]]);
  smoothPieces(cut,places2);
  const joined=[...cut[0].points,...cut[1].points.slice(1)];
  for (const p of joined) assert.ok(project(whole[0].points,p[0],p[1]).distance<.02);
  // The node between the pieces moved onto the curve, and both pieces meet there.
  assert.ok(near(cut[0].points.at(-1),places2.get('C').p) && near(cut[1].points[0],places2.get('C').p));
  assert.ok(most(joined)<=2);
});

test('pieces carry on straight through a junction on the same street, not into a side street',()=>{
  const P=[piece('w',[[-60,0],[0,0]],'W','X'),piece('e',[[0,0],[60,3]],'X','E'),piece('s',[[0,0],[2,-50]],'X','S',{name:'Side'})];
  const at=new Map();
  for (const p of P) for (const end of ['from','to']) {if (!at.has(p[end])) at.set(p[end],[]);at.get(p[end]).push({piece:p,end});}
  const pairs=pairEnds(at),ends=at.get('X');
  assert.equal(pairs.get(ends[0])?.piece.id,'e');
  assert.equal(pairs.has(ends[2]),false);
  // Two one-ways that both run into the node are never one street.
  const Q=[piece('a',[[-60,0],[0,0]],'W','X',{oneway:1}),piece('b',[[60,0],[0,0]],'E','X',{oneway:1})],at2=new Map();
  for (const p of Q) for (const end of ['from','to']) {if (!at2.has(p[end])) at2.set(p[end],[]);at2.get(p[end]).push({piece:p,end});}
  assert.equal(pairEnds(at2).size,0);
});

test('moved ends ease in without a corner; the rest stays',()=>{
  const line=[[0,0],[20,0],[40,0],[100,0]],out=easeEnds(line,[0,1],[0,0],24);
  assert.ok(near(out[0],[0,1]) && near(out.at(-1),[100,0]));
  assert.ok(out.filter(p=>p[0]>=30).every(p=>Math.abs(p[1])<1e-9));
  assert.ok(most(out)<2);
});

test('an offset deeper than a bend is tight never runs backwards',()=>{
  const arc=[];
  for (let k=0;k<=30;k++) {const t=k/30*Math.PI/2;arc.push([4*Math.sin(t),4-4*Math.cos(t)]);}
  const line=[[-20,0],...arc,[4,24]],inner=offsetLine(line,-6);
  for (let i=1;i<inner.length;i++) {
    const m=[(inner[i][0]+inner[i-1][0])/2,(inner[i][1]+inner[i-1][1])/2],q=project(line,...m),dx=inner[i][0]-inner[i-1][0],dz=inner[i][1]-inner[i-1][1];
    if (Math.hypot(dx,dz)>1e-6) assert.ok(q.dx*dx+q.dz*dz>=-1e-9,`step ${i} runs backwards`);
  }
});

test('walking a line answers as pointAt does, asked in any order',async()=>{
  const {walker,pointAt}=await import('../../core/line.js');
  const pts=[[0,0],[3,1],[3,1],[7,-2],[12,4],[12,4]],w=walker(pts);
  for (const s of [-1,0,.5,2,3.16,6,6,9,14,30,1,4]) {const a=w(s),b=pointAt(pts,s);for (const k of ['x','z','dx','dz']) assert.ok(Math.abs(a[k]-b[k])<1e-9,`${k} at ${s}`);}
});

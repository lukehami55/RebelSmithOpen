import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {buildLanes} from './lanes.js';
import {align,alignBlock} from './sections.js';

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const road=(id,points,extra={})=>({id,points,cls:'secondary',service:'',link:false,oneway:1,bridge:false,level:0,surface:'',name:'',box:box(points),...extra});
const toLine=(p,Q)=>{let d=Infinity;for (let k=1;k<Q.length;k++) {const a=Q[k-1],b=Q[k],ux=b[0]-a[0],uz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*ux+(p[1]-a[1])*uz)/(ux*ux+uz*uz || 1)));d=Math.min(d,Math.hypot(p[0]-a[0]-ux*t,p[1]-a[1]-uz*t));}return d;};

test('pairing is one to one, in order, and the same from either side',()=>{
  assert.deepEqual(align([-3.4,0,3.4],[-1.7,1.7],2.4),[0,1,-1]);
  assert.deepEqual(align([-1.7,1.7],[-3.4,0,3.4],2.4),[0,1]);
  assert.deepEqual(align([-1.7,1.7],[0,3.4],2.4),[0,1]);
  assert.deepEqual(align([0,9],[0.5],2.4),[0,-1]);
  // Lanes pair as a block: a lane never drops out between two that carry on.
  assert.deepEqual(alignBlock([-4.19,-1.4,1.4,4.19],[-3.4,0,3.4]),[0,1,2,-1]);
  assert.deepEqual(alignBlock([-3.4,0,3.4],[-4.19,-1.4,1.4,4.19]),[0,1,2]);
  assert.deepEqual(alignBlock([-1.7,1.7],[0,3.4,6.8]),[0,1]);
  assert.deepEqual(alignBlock([0,3.4,6.8],[-1.7,1.7]),[0,1,-1]);
});

test('neighbouring lanes stay a lane apart where a street gains or loses lanes',()=>{
  for (const counts of [[2,3,4],[4,3,2],[2,3,4,5],[1,2,3],[3,2,3],[2,4,2],[3,2],[2,3],[3,4,3],[2,4,3]]) {
    const net=buildNetwork(counts.map((n,i)=>road('r'+i,[[i*100,0],[i*100+100,0]],{facts:{lanes:n},segment:'q',from:i/counts.length,to:(i+1)/counts.length})));
    const {lanes}=buildLanes(net,new Map(),[-500,-500,2000,500]),by=new Map(lanes.map(l=>[l.id,l]));
    let worst=9;
    for (const l of lanes) {const r=by.get(l.right);if (r) for (const p of l.points) worst=Math.min(worst,toLine(p,r.points)/l.width);}
    assert.ok(worst>.9,`${counts}: ${worst.toFixed(2)} of a lane`);
  }
});

test('a short piece that walls squeeze takes the lanes of the street it is part of',()=>{
  const two={cls:'primary',oneway:0,facts:{lanes:8}},parts=[[0,300],[300,345],[345,700]];
  // A wall 4.2 m from the middle along the short piece only.
  const wall={outer:[[300,4.2],[345,4.2],[345,20],[300,20]],box:[300,4.2,345,20],solid:true,area:700};
  const net=buildNetwork(parts.map(([a,b],i)=>road('p'+i,[[a,0],[b,0]],{...two,segment:'s'+i})),null,[wall]);
  const mid=net.edges.find(e=>e.length<60);
  assert.ok(mid && mid.length<60);
  assert.ok(!net.edges.find(e=>e!==mid).squeezed);
  assert.deepEqual(mid.lanes,net.edges.find(e=>e!==mid).lanes);
});

test('a short piece the survey gives fewer lanes than the street on both sides carries the street on',()=>{
  const net=buildNetwork([[0,300,8],[300,345,2],[345,700,6]].map(([a,b,n],i)=>road('d'+i,[[a,0],[b,0]],{cls:'primary',oneway:0,name:'Main',facts:{lanes:n},segment:'d'+i})));
  const mid=net.edges.find(e=>e.length<60);
  assert.deepEqual(mid.lanes,[3,3]);
  const keep=buildNetwork([[0,300,2],[300,345,2],[345,700,6]].map(([a,b,n],i)=>road('k'+i,[[a,0],[b,0]],{cls:'primary',oneway:0,name:'Main',facts:{lanes:n},segment:'k'+i})));
  assert.deepEqual(keep.edges.find(e=>e.length<60).lanes,[1,1]);
});

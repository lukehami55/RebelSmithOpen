import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink} from './mesh.js';
import {OPEN,pane,casing} from './openings.js';
import {frontPorch,railing} from './porch.js';
import {edgeWindows} from './residential.js';
import {FADE} from './shell.js';
import {FINISH,WALL} from './style.js';

const F=(s,y,d)=>[s,y,d],colour=[.6,.7,.8];

test('the sill sheds outward, with a shaded undercut within the original trim budget',()=>{
  for (const kind of ['board','sill']) {
    const sink=new Sink();
    pane(sink,F,0,1,1,1.4,OPEN.hung,colour,0);
    casing(sink,F,0,1,1,1.4,{kind,colour});
    assert.equal(sink.counts().all,2);
    assert.ok(sink.counts().near<=(kind==='board'?24:10));
    const b=sink.near('bldgTrim',FADE.trim);
    let sloped=false,shaded=false;
    for (let i=0;i<b.count*3;i+=3) {
      if (b.p[i+1]>1) continue;
      if (b.n[i+1]>32000 && b.n[i+2]>0) sloped=true;
      if (b.n[i+1]<-32000 && b.c[i]<b.c[0]) shaded=true;
    }
    assert.ok(sloped && shaded);
  }
});

test('the lock and lever stay on the opaque door leaf beside the glass',()=>{
  const sink=new Sink(),w=1.55;
  pane(sink,F,0,0,w,2.1,OPEN.sidelite,colour,0);
  assert.ok(sink.counts().near<=62);
  const b=sink.near('bldgTrim',FADE.fine),edge=w/2-.565-.04;
  let count=0;
  for (let i=0;i<b.count;i++) if (b.x[i*2]===FINISH.bare) {
    assert.ok(b.p[i*3]<edge && b.p[i*3]>edge-.23);
    count++;
  }
  assert.ok(count>0);
});

test('an arched porch has a curved soffit above head height and keeps its two piers',()=>{
  const sink=new Sink();
  const porch={rect:[0,0,2.5,1.5],depth:1.5,side:1,roofed:true,arch:true,style:'arch',eave:2.55};
  frontPorch(sink,{p:{design:{porch,solids:[{porch:true,eave:2.55,slope:.4}]},seed:9},
    F,s:1.25,y:0,w:.96,style:{foundation:colour,wall:colour,code:WALL.stucco},grade:()=>-.04,
    g:-.04,place:{floorY:0},face:{line:{ru:1,u:0}}});
  assert.equal(sink.colliders.filter(c=>c.kind==='post').length,2);
  const b=sink.near('bldgTrim',FADE.trim),heights=new Set();
  for (let i=0;i<b.count;i++) {
    const y=b.p[i*3+1];
    assert.ok(y>2);
    if (b.n[i*3+1]<0) heights.add(y);
  }
  assert.equal(heights.size,3);
  assert.ok(b.indices/3<=16);
});

test('guard rails share existing end supports and retain intermediate newels',()=>{
  const sink=new Sink();
  railing(sink,F,0,0,3.6,0,0,{colour,startPost:false,endPost:false});
  const b=sink.near('bldgTrim',FADE.eave);
  const posts=[];
  for (let i=0;i<b.count;i++) if (b.p[i*3+1]<0) posts.push(b.p[i*3]);
  assert.ok(posts.length && posts.every(x=>Math.abs(x-1.8)<.051));
  assert.ok(sink.counts().near<=34);
});

test('stacked openings sample terrain once per column while retaining each floor',()=>{
  const sink=new Sink();
  let samples=0;
  edgeWindows(sink,{F,len:10},{floor:0,floors:4,storey:3,style:{frame:colour},seed:3,
    random:()=>.5,topAt:()=>13,grade:()=>{samples++;return 0;},spacing:3,trim:'board',trimColour:colour});
  assert.equal(samples,3);
  assert.equal(sink.counts().all,24);
});

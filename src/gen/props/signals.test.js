import test from 'node:test';
import assert from 'node:assert/strict';
import {signalSite} from './signals.js';
import {laneOffsets} from '../roads/offsets.js';

const road=(count,shift=0)=>({oneway:true,lanes:[count,0],half:count*1.7+.6,laneWidth:3.25,travelShift:shift});
const stop={x:0,z:-12,dx:0,dz:-1},node={x:0,z:0};
const inbound={edge:road(1),out:false,enters:true,phase:1};
const south=(x,count=1)=>({edge:{...road(count),points:[[x,0],[x,30]],length:30},dir:[0,1],trim:6,out:true,leaves:true});
const headX=site=>site.distances.map(d=>site.pole[0]+d);
const place=(arm,far,clear=()=>true)=>signalSite({node},arm,[{node,arm},{node,arm:far}],stop,clear);

test('the crossing before a slip merge owns the mast, whichever end records the walk',()=>{
  const merge={x:-7,z:30},inner=south(-7),exit=south(-7);
  inner.inner=true;
  Object.assign(inner.edge,{b:merge,travelShift:-1.5});
  const reverse={edge:inner.edge,inner:true,out:false,leaves:false};
  exit.edge.points=[[-7,30],[-7,60]];
  const slip={edge:{link:true},control:'yield'};
  const legs=[{node,arm:inbound},{node,arm:inner},{node:merge,arm:reverse},{node:merge,arm:slip},{node:merge,arm:exit}];
  for (const end of [inner,reverse]) {
    inner.crosswalk=false;
    Object.assign(end,{crosswalk:true,line:{s:end===inner?10:20,k:0}});
    const site=signalSite({node},inbound,legs,stop,(x,z)=>x<-10 && z>6 && z<9);
    assert.deepEqual(headX(site),[-5.5]);
    assert.ok(site.pole[1]<10 && site.pole[0]<-10);
    assert.equal(inner.control,undefined);
    assert.equal(slip.control,'yield');
  }
});

test('two through heads span the receiving lanes of a skewed departure beside a left bay',()=>{
  const arm={...inbound,edge:{...road(3),turns:{forward:[['left'],['none'],['through']]}}};
  const far=south(4,2);
  far.dir=[.28,.96];far.edge.points=[[4,0],[12.4,28.8]];
  const site=place(arm,far),xs=headX(site),z=site.pole[1];
  assert.equal(xs.length,3);
  assert.ok(xs[0]>xs[1]);
  const offsets=laneOffsets(far.edge).forward;
  xs.slice(1).forEach((x,i)=>assert.ok(Math.abs(-(x-4)*.96+z*.28-offsets[i])<1e-6));
});

test('an outside turn head needs room between the pole and the through head',()=>{
  const arm={...inbound,edge:{...road(2),turns:{forward:[['through'],['right']]}}};
  const far=south(0);
  const site=place(arm,far);
  assert.equal(site.distances.length,2);
  assert.ok(site.distances.every(d=>d>=.6 && d<=site.reach));
  assert.deepEqual(headX(site),[0,-3.4]);
});

test('a skewed landing, a blocked corner and the maximum reach constrain the arm',()=>{
  const far={...south(0),crosswalk:true,line:{s:8,k:.5}};
  const site=place(inbound,far);
  const [x,z]=site.pole;
  assert.ok(Math.abs(z-8+x*.5)>2);
  assert.deepEqual(place(inbound,far,x=>x>0).distances,[]);
  assert.equal(place(inbound,far,()=>false),null);
  const wide=south(0,4);
  wide.edge.half=21;
  const limited=place({...inbound,edge:road(4)},wide);
  assert.ok(limited.distances.length>0 && limited.distances.length<4);
  assert.ok(limited.distances.every(d=>d<=limited.reach && limited.reach<=24));
});

test('on a tee the mast spans the approach across the junction',()=>{
  const site=signalSite({node},inbound,[{node,arm:inbound}],stop,()=>true);
  assert.ok(site.pole[1]>0);
  assert.deepEqual(headX(site),[0]);
});

test('a reverse-mapped exit uses its departing lane and keeps the incoming phase',()=>{
  const far=south(0);
  far.out=false;
  far.edge={...far.edge,oneway:false,lanes:[1,2],half:7,points:far.edge.points.toReversed()};
  const before=structuredClone(inbound);
  const site=place(inbound,far);
  const expected=laneOffsets(far.edge).backward[0];
  assert.ok(Math.abs(headX(site)[0]+expected)<1e-6);
  assert.deepEqual(inbound,before);
});

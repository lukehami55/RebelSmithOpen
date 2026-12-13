import test from 'node:test';
import assert from 'node:assert/strict';
import {imagerySampler} from '../../data/imagery.js';
import {createContext,lotSides} from './context.js';
import {frame,rectPoly} from './poly.js';
import {heightAt,roofPlanes} from './roof.js';
import {roofSample} from './style.js';
import {roofTint} from './roofcolour.js';

test('survey candidates keep their pitch and hip ends in a rotated wing',()=>{
  const rot=.37,F=frame(0,0,rot),rect=[-4,-3,6,3];
  const sample=(spec,u,v)=>heightAt({planes:roofPlanes(rect,0,{slope:.5,...spec},rot)},...F.world(u,v));
  const hip={type:'gable',axis:'u',hip:[true,false]};
  assert.ok(Math.abs(sample(hip,-3,0)-.5)<1e-12);
  assert.ok(Math.abs(sample(hip,5,0)-1.5)<1e-12);
  assert.ok(Math.abs(sample({type:'shed',rise:3},4,-1)-2)<1e-12);
});

test('bulk and point reads agree on roof colour across missing pixels and tree cover',()=>{
  const size=130,rgb=new Uint8ClampedArray(size*size*4),cir=new Uint8ClampedArray(rgb.length);
  for (let i=0;i<rgb.length;i+=4) {
    rgb[i]=92+i%30;rgb[i+1]=110+i%16;rgb[i+2]=185+i%25;
    cir[i]=i%7?104:205;cir[i+1]=117;
  }
  const block={key:'0,0',bounds:[-4,-4,516,516],size,rgb,cir},bulk=imagerySampler([block]);
  const point={color:bulk.color,ndvi:bulk.ndvi};
  const box=[490,30,518,55],ring=rectPoly(box);
  const sample=imagery=>[roofSample({imagery},ring,()=>true,box),roofTint({imagery},ring,box)];
  const expected=sample(point);
  assert.ok(expected[0] && expected[1].cool && expected[1].share>.9);
  assert.deepEqual(sample(bulk),expected);
  // A missing infrared band still permits a colour read, filtering green by eye.
  assert.equal(roofSample({imagery:{color:()=>[60,144,70]}},ring,()=>true,box),null);
  assert.ok(roofSample({imagery:{color:()=>[160,122,84]}},ring,()=>true,box));
});

test('frontage vegetation needs only infrared and parking transects stop once decided',()=>{
  let reads=0,colours=0;
  const imagery={ndvi:x=>{reads++;return x>0?.3:0;},color:()=>{colours++;return [100,100,100];}};
  const ctx=createContext({imagery,vectors:{roads:[],buildings:[],land:[],parking:[],zones:[]}});
  assert.equal(ctx.vegAt(-1,0),false);
  assert.equal(ctx.vegAt(1,0),true);
  assert.equal(reads,2);
  assert.equal(colours,0);
  for (const [pattern,want,perLine] of [['001111',0,2],['111111',.7,5],['101111',.7,6],['111010',0,6]]) {
    let calls=0;
    const from={inParking:()=>false,pavedAt:()=>pattern[calls++%perLine]==='1'};
    assert.deepEqual(lotSides(from,frame(0,0,0),[-5,-5,5,5],[],true),Array(4).fill(want));
    assert.equal(calls,4*7*perLine);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraAt} from './entry.js';
import {inSight,topsOf} from './sight.js';

const box=(w,n,e,s,y1)=>({ring:[[w,n],[e,n],[e,s],[w,s]],box:[w,n,e,s],y1}),south=cameraAt({x:128,y:20,z:128,yaw:0},60,1.6);

test('a block hides only where it fills the cell, over the seam between two as well, and shows where it touches it',()=>{
  assert.equal(topsOf(0,0,[]),null);
  const t=topsOf(0,0,[box(-40,0,20,16,12),box(20,0,38,16,20),{ring:[[100,60],[140,100],[100,140],[60,100]],box:[60,60,140,140],y1:30}]),at=(k,x,z)=>t[k][Math.floor(z/4)*64+Math.floor(x/4)];
  assert.equal(at('hide',2,2),12);
  assert.equal(at('hide',18,2),12);
  assert.equal(at('hide',30,2),20);
  assert.equal(at('hide',37,2),-Infinity,'it ends in this cell');
  assert.equal(at('show',37,2),20);
  assert.equal(at('hide',100,100),30);
  assert.equal(at('show',64,64),-Infinity);
});

test('open country shows as far as it is large; what lies behind the eye does not',()=>{
  const seen=inSight(south,()=>0,()=>null);
  assert.ok(seen.get('0,1')>seen.get('0,2') && seen.get('0,2')>seen.get('0,3'),[...seen].join(' '));
  assert.ok(!seen.has('0,-1') && !seen.has('0,-2'));
  const all=[...seen.values()].reduce((a,b)=>a+b,0);
  assert.ok(all>.4 && all<.75,'below the skyline, and the trees that may stand on it');
});

test('a row of towers across the street, or a hill, hides what lies behind; a tower behind that looks over it is seen',()=>{
  const wall=topsOf(0,1,[box(0,300,256,320,90)]),row=(tx,tz)=>tz===1?tx===0?wall:topsOf(tx,1,[box(tx*256,300,tx*256+256,320,90)]):null;
  const seen=inSight(south,()=>0,row);
  assert.ok(seen.get('0,1')>.1);
  assert.equal(seen.has('0,3'),false);
  const over=inSight(south,()=>0,(tx,tz)=>tz===4 && tx===0?topsOf(0,4,[box(60,1100,200,1200,700)]):row(tx,tz));
  assert.ok(over.get('0,4')>.005);
  const hill=inSight(south,(x,z)=>60*Math.exp(-(((z-420)/60)**2)),()=>null);
  assert.equal(hill.has('0,4'),false);
  assert.ok(inSight(south,(x,z)=>z<700?NaN:0,()=>null).get('0,4')>0,'ground nobody knows hides nothing');
});

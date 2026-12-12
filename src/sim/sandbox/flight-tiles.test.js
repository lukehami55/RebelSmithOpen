import test from 'node:test';
import assert from 'node:assert/strict';
import {gapTo,TILE} from '../../world/scheduler.js';
import {standOff} from './eye.js';
import {flightWindow,forecastTiles,NEAR,pointAtTime,readyAround} from './flight-tiles.js';

const disc={width:14,warp:3};

test('disc and camera still require exactly the original ground at all altitudes',()=>{
  for (const h of [0,10,80,200,800,4200]) for (const r of [150,300]) for (const angle of [0,.7,2.4,4.8]) {
    const x=804672,z=-120000,dx=Math.sin(angle),dz=Math.cos(angle),{back}=standOff(disc,h);
    const ex=x-dx*back,ez=z-dz*back,R=r+back,expected=new Set(),actual=new Set();
    for (let tz=Math.floor((z-R)/TILE);tz<=Math.floor((z+R)/TILE);tz++) for (let tx=Math.floor((x-R)/TILE);tx<=Math.floor((x+R)/TILE);tx++) {
      if (gapTo(x,z,tx,tz)<=r || gapTo(ex,ez,tx,tz)<=r && ((tx+.5)*TILE-ex)*dx+((tz+.5)*TILE-ez)*dz>-TILE*.75)
        expected.add(`${tx},${tz}`);
    }
    const p=[x,z,h,dx,dz];
    assert.ok(readyAround(p,disc,r,k=>actual.add(k)));
    assert.deepEqual(actual,expected);
    assert.equal(readyAround(p,disc,r,k=>k!==[...expected].at(-1)),false);
    const tiles=new Map();
    forecastTiles(tiles,[0,x,z,h,h,dx,dz],disc,640,true);
    for (const k of expected) assert.equal(tiles.get(k)?.at,0);
  }
});

test('scenery is promoted at first approach and a returning flight keeps its last use',()=>{
  const tiles=new Map();
  const mark=(t,x)=>forecastTiles(tiles,[t,x,0,0,0,1,0],disc,640,true);
  mark(0,0);
  assert.equal(tiles.get('1,0').at,0);
  // The first distant row enters the preview before the readiness disc.
  mark(1,100);
  const far=tiles.get('2,0');
  assert.ok(far.at>4);
  mark(4,300);
  assert.equal(far.at,4);
  mark(20,2200);mark(40,300);
  assert.equal(far.until,40);
  assert.equal(flightWindow(tiles,20,3,7,null,false).find(t=>t.key==='2,0').eta,0);
});

test('long forecasts bound resident requests, advance with time and reserve touchdown',()=>{
  const tiles=new Map(),path=[];
  for (let i=0;i<1000;i++) {
    const point=[i,i*256,0,60,60,1,0];
    path.push(point);
    forecastTiles(tiles,point,disc,640,true);
  }
  for (const t of [0,100,500,950]) {
    const list=flightWindow(tiles,t,3,14,{x:999*256,z:0},false);
    assert.ok(list.length<=100);
    assert.ok(list.some(a=>a.key===`${t},0`));
    assert.ok(list.some(a=>a.key==='999,0'));
    assert.equal(new Set(list.map(a=>a.key)).size,list.length);
    assert.equal(pointAtTime(path,t+.01),path[t+1]);
    if (t>0) assert.ok(!list.some(a=>a.key==='0,0'));
  }
  assert.equal(pointAtTime(path,5000),path.at(-1));
  assert.equal(NEAR,300);
});

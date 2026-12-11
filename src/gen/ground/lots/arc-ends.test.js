import test from 'node:test';
import assert from 'node:assert/strict';
import {extendShade,innerStrip,insetPair,outerPitch,turnBanks} from './arc-ends.js';
import {rowRead} from './row-fit.js';

const base={L:130,ndvi:-.1};
const photo=(light,plant=()=>false)=>({
  blocks:new Map([['0,0',{key:'test'}]]),
  color(x,z,out) {return out.fill(light(x,z));},
  ndvi:(x,z)=>plant(x,z) ? .35 : base.ndvi,
});
const frame=t=>({x:t,z:0,ux:1,uz:0,nx:0,nz:1});
const run=(n,pitch=2.75)=>({score:.06,stalls:Array.from({length:n},(_,k)=>({
  x:k*pitch,z:0,k,pitch,depth:5.4,ux:1,uz:0,fx:0,fz:1,
}))});

test('a shaded extension ends at a visible rear and requires a clear aisle throughout',()=>{
  function fit(car,blocked) {
    const row=run(7);
    const im=photo((x,z)=>car && Math.abs(x-22)<.85 && Math.abs(z)<2.1?215:130,
      (x,z)=>x>18 && z>-.9 || blocked && x>18 && x<20 && z<-3);
    extendShade(row,frame,rowRead(frame,-2,35,im,base));
    return row.stalls;
  }
  const extended=fit(true,false);
  assert.equal(extended.length,9);
  assert.equal(extended.at(-1).x,22);
  assert.ok(extended.at(-1).support && extended.at(-2).shade && !extended.at(-2).support);
  assert.equal(fit(false,false).length,7);
  assert.equal(fit(true,true).length,7);
});

test('a shorter inner side needs both a planted nose and an obstructed approach',()=>{
  const outer=run(9);
  for (const p of outer.stalls) p.z=5.4;
  for (const [leaves,blocked] of [[true,false],[false,true],[true,true]]) {
    const cols=rowRead(frame,-6,32,photo(()=>130,(x,z)=>x>=22 && (z<-3?blocked:leaves)),base);
    const inner=innerStrip(cols,frame,[outer]);
    assert.equal(inner.at(-1).t<22,leaves && blocked);
    assert.equal(inner[0].t,cols[0].t);
  }
});

test('wide outer dividers correct a narrow initial pitch only with periodic evidence',()=>{
  const r=100;
  const arc=t=>({x:r*Math.cos(t/r),z:r*Math.sin(t/r),ux:-Math.sin(t/r),uz:Math.cos(t/r),
    nx:-Math.cos(t/r),nz:-Math.sin(t/r)});
  for (const visible of [true,false]) {
    const row=run(17,2.7);
    for (const p of row.stalls) Object.assign(p,arc(p.x));
    const im=photo((x,z)=>{
      const u=r*Math.atan2(z,x)/2.9;
      return visible && Math.abs(Math.hypot(x,z)-r)<2.3 && Math.abs(u-Math.round(u))<.32?60:130;
    });
    outerPitch(row,arc,rowRead(arc,-2,46,im,base),r,[-Infinity,Infinity]);
    assert.ok(Math.abs(row.stalls[0].pitch-(visible?2.9:2.7))<.04);
  }
});

test('an inset pair needs two car bodies, planted ends, an open aisle and road clearance',()=>{
  const row=run(2);
  row.score=.09;
  for (const p of row.stalls) {p.x+=.9;p.support=true;}
  const road={points:[[-10,-8],[10,-8]]};
  const check=(cars=2,plant=true,blocked=false)=>{
    const im=photo((x,z)=>Math.abs(z)<2 && row.stalls.slice(0,cars).some(p=>Math.abs(x-p.x)<.92)?210:130,
      (x,z)=>plant && (x<-.55 || x>5.1) || blocked && z< -3);
    return insetPair(row,rowRead(frame,-5,9,im,base),road,0,0);
  };
  assert.ok(check()?.inset);
  assert.equal(check(1),undefined);
  assert.equal(check(2,false),undefined);
  assert.equal(check(2,true,true),undefined);
  road.points=[[-10,-4],[10,-4]];
  assert.equal(check(),undefined);
});

test('a radial entrance admits separate offset banks only beside sustained curved rows',()=>{
  const points=[[120,155],[120,100],[145,100]];
  const road={points,cls:'service',box:[120,100,145,155]};
  const rows=[115,127,139].map(z=>{
    const row=run(9);
    for (const p of row.stalls) {p.x+=90;p.z=z;}
    return row;
  });
  const im=photo((x,z)=>{
    const left=x>98 && x<115 && Math.abs(z-90)<2.25;
    const right=x>131 && x<149 && Math.abs(z-93)<2.25;
    return (left || right) && Math.abs(x-2.75*Math.round(x/2.75))<.9?60:130;
  });
  assert.deepEqual(turnBanks({rows:rows.slice(1),base},[road],im),[]);
  assert.deepEqual(turnBanks({rows,base},[road],photo(()=>130)),[]);
  const banks=turnBanks({rows,base},[road],im);
  assert.equal(banks.length,2);
  assert.ok(banks[0].stalls.every(p=>p.x<116 && Math.abs(p.z-90)<1));
  assert.ok(banks[1].stalls.every(p=>p.x>130 && Math.abs(p.z-93)<1));
});

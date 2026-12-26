import test from 'node:test';
import assert from 'node:assert/strict';
import {Soup,buildSolid,closestOnTriangle,floorGrid,gatherGrid,packSolid,rayGrid,sphereSoup,unpackSolid} from './solid.js';
import {createFlight,R} from './flight.js';
import {rng} from '../../core/rng.js';

function boxMesh(x0,y0,z0,x1,y1,z1,material='bldgWall') {
  const p=[],ix=[],q=(...v)=>{const o=p.length/3;for (const c of v) p.push(...c);ix.push(o,o+1,o+2,o,o+2,o+3);};
  q([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]);q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);
  q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);q([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]);
  q([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]);q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);
  return {material,position:new Float32Array(p),index:new Uint16Array(ix)};
}
const BOUNDS=[0,0,256,256];

test('rays find the nearest face in any direction, across cells',()=>{
  const index=buildSolid([boxMesh(100,0,100,120,12,130)],BOUNDS),out={};
  assert.ok(rayGrid(index,10,5,110,1,0,0,500,out));
  assert.ok(Math.abs(out.t-90)<1e-3 && out.nx<-.99);
  assert.ok(rayGrid(index,110,40,115,0,-1,0,100,out) && Math.abs(out.t-28)<1e-3 && out.ny>.99);
  const l=Math.hypot(50,5,60);
  assert.ok(rayGrid(index,60,1,60,50/l,5/l,60/l,300,out));
  assert.ok(!rayGrid(index,10,5,110,-1,0,0,500,out));
  assert.ok(!rayGrid(index,10,5,110,1,0,0,80,out));
});

test('an index sent with its tile is the one the page would make, and only for the packets it was made of',()=>{
  const a=boxMesh(100,0,100,120,12,130),b=boxMesh(-30,0,40,20,9,60),ground=boxMesh(0,-1,0,256,0,256,'ground'),near={...boxMesh(99,0,99,100,3,100,'bldgDetail'),fade:[60,90]},packets=[ground,a,near,b];
  const sent=structuredClone(packSolid(packets,BOUNDS)),here=buildSolid(packets,BOUNDS);
  assert.deepEqual(unpackSolid(sent,packets),here);
  assert.equal(unpackSolid(sent,packets).meshes[0],a);
  assert.deepEqual(unpackSolid(sent,[...packets,{...near}]),here,'close detail that came later is asked for by itself');
  assert.equal(unpackSolid(sent,[...packets,boxMesh(1,0,1,2,2,2)]),null);
  assert.equal(unpackSolid(sent,[ground,a,near]),null);
  assert.equal(unpackSolid(undefined,packets),null);
});

test('a destroyed triangle no longer hits',()=>{
  const m=boxMesh(100,0,100,120,12,130),index=buildSolid([m],BOUNDS),out={};
  m.index.fill(0);
  assert.ok(!rayGrid(index,10,5,110,1,0,0,500,out));
});

test('decks are found from the neighbouring cell past the tile edge',()=>{
  const index=buildSolid([boxMesh(240,6,100,258,6.2,110,'deck')],BOUNDS),out={};
  assert.ok(Math.abs(floorGrid(index,257,105,7,out)-6.2)<1e-3);
  assert.equal(floorGrid(index,257,105,3,out),null);
});

test('closest point and sphere contact agree with brute force',()=>{
  const random=rng(5),soup=new Soup();
  for (let k=0;k<200;k++) {
    const r=()=>random()*4-2,t=Array.from({length:9},r),p=[r(),r(),r()],c=closestOnTriangle(...p,...t,{});
    let best=Infinity;
    for (let i=0;i<=40;i++) for (let j=0;j<=40-i;j++) {
      const u=i/40,v=j/40,w=1-u-v,q=[0,1,2].map(a=>t[a]*w+t[3+a]*u+t[6+a]*v);
      best=Math.min(best,Math.hypot(...q.map((x,a)=>x-p[a])));
    }
    assert.ok(Math.hypot(c.x-p[0],c.y-p[1],c.z-p[2])<=best+1e-6);
    soup.clear();soup.add(...t);
    const out={},hit=sphereSoup(soup,...p,1,out);
    assert.equal(hit,Math.hypot(c.x-p[0],c.y-p[1],c.z-p[2])<1);
  }
});

function worldOf(meshes,ground=()=>0) {
  const index=buildSolid(meshes,[-128,-128,128,128]);
  return {groundAt:(x,z)=>({y:ground(x,z),nx:0,ny:1,nz:0,surface:'ground'}),colliders:()=>[],
    solids:{indexed:()=>true,gather:(...a)=>gatherGrid(index,...a),wires:(a,b,c,d,e,f,o)=>{o.length=0;},crowns:(x,z,r,o)=>{o.length=0;}}};
}

test('the drone never passes a thin plate at any speed or frame rate',()=>{
  const plate=boxMesh(-40,-1,10,40,30,10.02),flight=createFlight(worldOf([plate]));
  for (const fps of [12,30,60,144]) for (const v of [5,20,58,90]) for (const lean of [0,.4,-.8]) {
    flight.place(0,6,0,0);
    Object.assign(flight.state,{vz:v,vx:v*lean,vy:0});
    for (let k=0;k<fps*3;k++) {
      flight.update(1/fps,{moveY:1,boost:true},0);
      if (Math.abs(flight.state.x)>38) break; // round the end
      assert.ok(flight.state.z<10-R*.5,`z ${flight.state.z} at ${v} m/s ${fps} fps`);
    }
  }
});

test('the drone stays inside a closed room',()=>{
  const flight=createFlight(worldOf([boxMesh(-6,-1,-6,6,5,6)])),s=flight.state,random=rng(9);
  flight.place(0,2,0,0);
  for (let k=0;k<4000;k++) {
    if (k%20===0) Object.assign(s,{vx:(random()-.5)*110,vy:(random()-.5)*60,vz:(random()-.5)*110});
    flight.update(1/30,{moveX:random()*2-1,moveY:random()*2-1,rise:random()*2-1,boost:true},random()*6);
    assert.ok(Math.abs(s.x)<5.95 && Math.abs(s.z)<5.95 && s.y>0 && s.y<4.95,`${s.x} ${s.y} ${s.z} at ${k}`);
  }
});

test('under every surface the drone comes back up',()=>{
  const flight=createFlight(worldOf([],()=>5));
  flight.place(0,-20,0,0);
  flight.update(1/60,{},0);
  assert.ok(flight.state.y>5);
});

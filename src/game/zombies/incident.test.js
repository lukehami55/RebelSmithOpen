import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {incident} from '../../render/incident.js';
import {discOverlap} from '../physics/shapes.js';
import {SPECS} from '../vehicles/specs.js';
import {createEvacuation,evacuationBays} from './evacuation.js';
import {createOperation,validOperation} from './operation.js';
import {locateCheckpoints,validPosts,postCover} from './checkpoints.js';
import {drape} from './street-art.js';
import {createOutposts} from './outposts.js';
import {createSession} from './session.js';

const start={x:0,y:0,z:0,yaw:0,pitch:0};
const sites=[40,92,150].map(z=>({...start,z}));
const flat={groundAt:()=>({y:0,nx:0,ny:1,nz:0,surface:'road'}),colliders:()=>[]};
const bays=evacuationBays(flat,start,sites);
const posts=locateCheckpoints(flat,start,sites,bays);

test('a reliable layout precedes compact objective updates on every attempt',()=>{
  const frames=[];
  const h={host:true,send(m,skippable){
    const packet=JSON.parse(JSON.stringify(m));
    if(m.type==='frame') frames.push({layout:!!packet.state.operation?.posts,skippable});
    g.receive(packet);
  }};
  const g={host:false,send:m=>h.receive(structuredClone(m))};
  const terrain={sites:()=>sites,bays:()=>bays,posts:()=>posts};
  const host=createSession(h,terrain,()=>{}),guest=createSession(g,terrain,()=>{});
  host.ready();guest.ready();
  for(let i=0;i<2;i++) {
    for(let j=0;j<5;j++) {
      guest.update(.05,start);host.update(.05,start);
      assert.deepEqual(guest.state.operation,JSON.parse(JSON.stringify(host.state.operation)));
      assert.deepEqual(frames.at(-1),{layout:j===0,skippable:j!==0});
    }
    host.state.over=true;host.retry();
  }
});

test('host builds six roadside checkpoints without obstructing the route or vehicles',()=>{
  assert.equal(posts.length,6);
  assert.deepEqual(locateCheckpoints(flat,start,sites,bays),posts);
  assert.ok(validOperation(JSON.parse(JSON.stringify(createOperation(sites,bays,posts)))));
  for(const p of posts) {
    assert.ok(bays.every(b=>Math.hypot(p.x-b.x,p.z-b.z)>6));
    const cover=postCover(p);
    assert.ok(discOverlap(cover,p.x,p.z,.25,{}));
    for(let z=0;z<150;z++) assert.ok(!discOverlap(cover,0,z,1.5,{}));
  }
  for (const bad of [{stage:3},{side:0},{yaw:Infinity},{pitch:.6},{roll:null},{x:NaN}]) {
    assert.equal(validOperation(createOperation(sites,bays,[{...posts[0],...bad}])),false);
  }
  assert.equal(validPosts([...posts,posts[0]]),false);
});

test('checkpoint placement rejects unfinished terrain, cliffs, water and blocked approaches',()=>{
  for(const extra of [{provisional:true},{surface:'water'},{surface:'ice'},{ny:.85}]) {
    const world={...flat,groundAt:()=>({...flat.groundAt(),...extra})};
    assert.deepEqual(locateCheckpoints(world,start,sites,bays),[]);
  }
  const walls={...flat,colliders:(x,z)=>[{type:'cylinder',x,z,r:3,y0:0,y1:4}]};
  assert.deepEqual(locateCheckpoints(walls,start,sites,bays),[]);
});

test('street markings follow a slope and stop at discontinuities and water',()=>{
  const paint=f=>drape({groundAt:(x,z)=>({...flat.groundAt(),...f(x,z)})},start,0,0,0,3,3,0);
  const g=paint(x=>({y:.1*x})),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++) assert.ok(Math.abs(pos.getY(i)-.1*pos.getX(i)-.019)<1e-5);
  g.dispose();
  assert.equal(paint(x=>({y:x<0?0:.4})),null);
  assert.equal(paint(x=>x>1?{surface:'water'}:{}),null);
});

test('retry releases atlases, fire, colliders and aircraft lighting and permits a fresh run',t=>{
  const original=globalThis.document;
  t.after(()=>{if(original) globalThis.document=original;else delete globalThis.document;});
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k] ?? (()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const world={...flat},scene=new T.Scene();
  const fleet={
    add:p=>({...p,spec:SPECS[p.type],lights:{},wear:new Float32Array(4)}),
    remove(){},
  };
  const lights=createEvacuation(scene,fleet),set=createOutposts(scene,world,lights);
  for(let n=0;n<2;n++){
    const op={...createOperation(sites,bays,posts),relay:12,depot:true,called:true,flight:16};
    set.update(.05,op);
    lights.update(.05,start,{hp:100},op);
    const beam=scene.getObjectByName('Airlift search beam');
    assert.ok(beam.visible && beam.position.y>7 && beam.position.y<10);
    assert.equal(world.outposts.length,2+posts.length+3);
    const fire=scene.getObjectByName('Engine fire').material.uniforms;
    const textures=[fire.noiseMap.value,...['Evacuation signage','Evacuation trail'].map(name=>scene.getObjectByName(name).material.map)];
    let released=0;
    for(const texture of textures) texture.addEventListener('dispose',()=>released++);
    assert.equal(incident.uIncident.value,1);
    assert.ok(incident.uFlare.value.w>0);
    const energy=incident.uBlaze.value.w;
    lights.update(.05,start,{hp:100},op);
    assert.notEqual(incident.uBlaze.value.w,energy);
    set.clear();
    assert.equal(released,textures.length);
    assert.equal(beam.visible,false);
    assert.equal(incident.uIncident.value,0);
    assert.equal(incident.uBlaze.value.w,0);
    assert.equal(incident.uFlare.value.w,0);
    assert.equal(world.outposts,undefined);
  }
  lights.dispose();
  assert.equal(scene.children.length,0);
});

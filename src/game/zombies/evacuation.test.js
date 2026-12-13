import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {blendClip,clipRow} from '../character/crowd.js';
import {cinderHood,cinderMantle} from '../character/cinder.js';
import {breathingMask,tornCollar,workHelmet,salvageRig} from '../character/infected.js';
import {SPECS} from '../vehicles/specs.js';
import {discOverlap,segmentHit} from '../physics/shapes.js';
import {infectedStride,zombieTerrain} from './terrain.js';
import {evacuationBays,validBays,createEvacuation} from './evacuation.js';
import {createOutposts} from './outposts.js';
import {createOperation} from './operation.js';

const start={x:0,y:0,z:0,yaw:0,pitch:0};
const sites=[40,92,150].map(z=>({...start,z}));
const flat={groundAt:()=>({y:0,nx:0,ny:1,nz:0}),colliders:()=>[]};

test('the sling deploys on final approach, holds its street height and clears on retry',t=>{
  const original=globalThis.document;
  t.after(()=>{if(original) globalThis.document=original;else delete globalThis.document;});
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},
  })})};
  const scene=new T.Scene(),world={...flat},outposts=createOutposts(scene,world,{install(){},clear(){}});
  const op=createOperation(sites.map(p=>({...p,y:205,yaw:.85})));
  Object.assign(op,{relay:12,depot:true,called:true,flight:7});
  outposts.update(.05,op);
  const hoist=scene.getObjectByName('Rescue hoist'),sling=scene.getObjectByName('Rescue sling');
  assert.ok(!hoist.visible);
  op.flight=16;
  for(let n=0;n<70;n++) {
    outposts.update(.05,op);
    assert.ok(hoist.visible);
    const hook=sling.getWorldPosition(new T.Vector3());
    assert.ok(hook.y>206.38 && hook.y<206.46);
    assert.ok(Math.hypot(hook.x,hook.z-150)<3);
  }
  outposts.clear();
  assert.equal(world.outposts,undefined);
  assert.equal(scene.children.length,0);
});

test('evacuation leaves the route open, respects obstacles and uses validated host coordinates',()=>{
  const bays=evacuationBays(flat,start,sites);
  assert.ok(validBays(bays));
  assert.ok(bays.every(p=>p && Math.abs(p.x)>4.7));
  assert.equal(validBays([{...bays[0],pitch:Infinity},null,null]),false);
  assert.equal(validBays([null]),false);
  for(const groundAt of [()=>null,()=>({y:0,surface:'water'}),()=>({y:0,provisional:true})]) {
    assert.deepEqual(evacuationBays({...flat,groundAt},start,sites),[null,null,null]);
  }
  const walls=[{type:'cylinder',x:4.9,z:32,r:2,y0:0,y1:3}];
  const [alternate]=evacuationBays({...flat,colliders:()=>walls},start,sites);
  assert.ok(alternate.x<0);
});

test('wrecks match cover and light positions, release fleet entries and remove all scene lights',()=>{
  const scene=new T.Scene(),cars=new Set(),colliders=[];
  const fleet={
    add(p) {
      const c={...p,spec:SPECS[p.type],lights:{},wear:new Float32Array(4)};
      cars.add(c);
      return c;
    },
    remove:c=>cars.delete(c),
  };
  const kit=createEvacuation(scene,fleet);
  kit.install(evacuationBays(flat,start,sites),colliders);
  assert.equal(cars.size,3);
  assert.equal(kit.lamps.length,2);
  const car=[...cars][0];
  assert.ok(discOverlap(colliders[0],car.x,car.z,.32,{}));
  assert.ok(segmentHit(colliders[0],car.x-5,1,car.z,car.x+5,1,car.z,1,{})>0);
  for(const q of colliders) for(let z=0;z<150;z++) assert.ok(!discOverlap(q,0,z,1.5,{}));
  kit.update(.1,start,{hp:100},{sites,called:true,flight:16});
  const beams=scene.children.filter(c=>c.isSpotLight);
  assert.equal(beams.length,2);
  assert.ok(beams.every(s=>s.intensity>0 && s.target.position.toArray().every(Number.isFinite)));
  kit.clear();assert.equal(cars.size,0);assert.equal(kit.lamps.length,0);
  kit.dispose();assert.equal(scene.children.length,0);
});

test('pursuit steers around the long side of a stopped vehicle without clipping',()=>{
  const wall={type:'prism',ring:[[-3,3],[3,3],[3,5],[-3,5]],y0:0,y1:2};
  const terrain=zombieTerrain({...flat,colliders:()=>[wall]});
  for(const id of [1,2,3,4,5]) {
    const e={...start,id,phase:0,speed:2},target={...start,z:9};
    for(let n=0;n<230 && Math.hypot(e.x,9-e.z)>1.4;n++) {
      e.yaw=Math.atan2(-e.x,9-e.z);
      terrain.move(e,[e],.05,target);
      assert.equal(discOverlap(wall,e.x,e.z,.3,{}),false);
    }
    assert.ok(e.z>7,'reached survivor with rig '+id);
    assert.ok(infectedStride(e)<infectedStride({...e,speed:4}));
  }
});

test('a stagger blends into the fall and every accessory has finite vertex colors',()=>{
  const body={anim:[0,0,0,17]};
  blendClip(body,'shamble',.2,.016);
  const row=clipRow('shamble',.2)[0];
  blendClip(body,'stagger',0,.016);
  assert.equal(body.transition[0],row);
  assert.ok(body.transition[1]>.5);
  blendClip(body,'fall',0,.016);
  assert.equal(body.transition[0],row);
  blendClip(body,'fall',1,.3);
  assert.equal(body.transition[1],0);assert.equal(body.anim[3],17);
  for(const make of [breathingMask,tornCollar,workHelmet,salvageRig,cinderHood,cinderMantle]) for(const piece of make()) {
    const {position,color}=piece.attributes;
    assert.equal(color.count,position.count);
    assert.ok(position.array.every(Number.isFinite) && color.array.every(Number.isFinite));
    piece.dispose();
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Casters} from './casters.js';
import {createSun} from './sun.js';
import {Moving,createShelf,lays,moves,stands,texelsOf} from './moving.js';

test('texels put aside never lie over one another, and what has no room is told so',()=>{
  const shelf=createShelf(100,50),put=[];
  let seed=5,no=0;const rnd=k=>1+(seed=seed*16807%2147483647)%k;
  for (let round=0;round<2;round++) {
    shelf.begin();put.length=0;
    for (let i=0;i<60;i++) {
      const w=rnd(30),h=rnd(14),at=shelf.place(w,h,[0,0]);
      if (!at) {no++;continue;}
      const [x,y]=at;
      assert.ok(x>=0 && y>=0 && x+w<=100 && y+h<=50);
      for (const [a,b,c,d] of put) assert.ok(x>=a+c || a>=x+w || y>=b+d || b>=y+h);
      put.push([x,y,w,h]);
    }
  }
  assert.ok(put.length>8 && no>0);
  assert.equal(shelf.place(101,1,[0,0]),null);
});

test('a sphere\'s texels hold every point of it, and none outside the map',()=>{
  const sun=createSun(new T.Scene(),new T.Vector3(.5,.6,.3).normalize(),'high'),c=sun.cascades[1],{shadow}=c.light;
  sun.update(new T.Vector3(500,3,-200),new T.Vector3(0,0,-1));
  shadow.camera.updateProjectionMatrix();shadow.updateMatrices(c.light);
  const box=texelsOf(shadow.matrix.elements,c.size,c.half,510,2,-190,2.2,[0,0,0,0]);
  assert.ok(box);
  for (let i=0;i<200;i++) {
    const p=new T.Vector3(Math.sin(i*1.7),Math.cos(i*2.3),Math.sin(i*.9+1)).setLength(2.2).add(new T.Vector3(510,2,-190)).applyMatrix4(shadow.matrix);
    const u=p.x*c.size,v=p.y*c.size;
    assert.ok(u>box[0]+1 && u<box[0]+box[2]-1 && v>box[1]+1 && v<box[1]+box[3]-1);
  }
  assert.ok(box[2]<4.4/c.texel+8);
  assert.equal(texelsOf(shadow.matrix.elements,c.size,c.half,5000,2,-190,2.2,[0,0,0,0]),null);
  sun.dispose();
});

/** A town of one house, a walker beside the player and a car down the street; the maps are lists of who is in them, and where. */
function stage(quality='high') {
  const scene=new T.Scene(),sun=createSun(scene,new T.Vector3(.5,.6,.3).normalize(),quality),casters=new Casters(),camera=new T.PerspectiveCamera();
  const mesh=name=>{const o=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());o.name=name;o.castShadow=true;scene.add(o);return o;};
  const house=mesh('house'),walker=mesh('walker'),car=mesh('car'),undo=[moves(walker,push=>push(walker.position.x,1,walker.position.z,2.2)),moves(car,push=>push(car.position.x,1,car.position.z,3),{wide:true})];
  const lights=sun.cascades.map(c=>c.light),held=lights.map(()=>new Map());
  const renderer={clear() {held[now].clear();},getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,setRenderTarget() {}};
  let now=0;
  const moving=new Moving(renderer,null);
  // The card's part as a list: what is put aside is who was there.
  let kept=[];
  moving.side=2048;
  moving.aside={copy(target,rows,n,back) {if (!n) return;const m=held[target.k];if (back) held[target.k]=new Map(kept[target.k]);else {kept=kept.slice();kept[target.k]=[...m];}}};
  const drawn=[0,0,0];
  const render=(some,walked)=>{
    for (const l of some) {
      const {shadow}=l;
      if (!shadow.autoUpdate && !shadow.needsUpdate) continue;
      now=lights.indexOf(l);drawn[now]++;
      shadow.map ??={k:now,dispose() {}};shadow.camera.updateProjectionMatrix();
      shadow.updateMatrices(l);renderer.clear();
      const walk=o=>{if (o.visible===false) return;if (o.isMesh && o.castShadow && o.layers.test(camera.layers)) held[now].set(o.name,o.position.x);o.children.forEach(walk);};
      walk(walked);
      shadow.needsUpdate=false;
    }
  };
  const forward=new T.Vector3(0,0,-1);
  return {scene,sun,house,walker,car,held,drawn,moving,undo,frame(x) {
    scene.updateMatrixWorld();
    sun.update(new T.Vector3(x,1,0),forward);
    casters.of(scene,camera,null);
    if (lays.on) moving.draw(render,lights,casters,scene);else render(lights,casters.every());
    casters.done();
  },end() {undo.forEach(f=>f());sun.dispose();}};
}

test('what moves is where it is in every map it is drawn into, in every frame, and what stands is not drawn again for it',()=>{
  for (const on of [false,true]) {
    lays.on=on;
    const s=stage(),seen=[0,0,0];
    let late=0;
    for (let i=0;i<8;i++) s.frame(0);
    s.drawn.fill(0);
    for (let i=0;i<120;i++) {
      const x=i*.025; // a walk of three metres: no outer box steps for most of it
      s.walker.position.x=x;s.car.position.x=60+i*.25;s.house.name='house';
      s.frame(x);
      if (s.held[1].get('walker')!==x || s.held[1].get('car')!==s.car.position.x) late++;
      for (let k=0;k<3;k++) {assert.equal(s.held[k].get('house'),0);seen[k]+=s.held[k].has('walker')?1:0;}
      assert.equal(s.held[0].get('walker'),x);
    }
    if (on) {
      assert.equal(late,0);
      assert.equal(seen[2],0,'a person is not drawn into the widest map');
      assert.ok(Math.abs(s.held[2].get('car')-s.car.position.x)<=.5+1e-9,'the widest map follows every third frame');
    } else assert.ok(late>100,`as before: ${late} of 120 frames late`);
    s.end();
  }
  lays.on=false;
});

test('one that stops moving, is hidden, or goes leaves nothing behind',()=>{
  lays.on=true;
  const s=stage();
  for (let i=0;i<6;i++) s.frame(0);
  assert.ok(s.held[1].has('walker'));
  s.walker.visible=false;s.frame(0);
  assert.ok(!s.held[1].has('walker'));
  s.walker.visible=true;s.frame(0);
  assert.ok(s.held[1].has('walker'));
  s.scene.remove(s.walker);s.frame(0);
  assert.ok(!s.held[1].has('walker') && s.held[1].has('car') && s.held[1].has('house'));
  assert.ok(!stands(s.walker,s.scene) && stands(s.car,s.scene));
  s.end();lays.on=false;
});

test('a felled crown beside the player leaves the middle map too, but not with every frame of its fall',()=>{
  for (const [quality,want] of [['high',true],['balanced',true],['low',true]]) {
    const sun=createSun(new T.Scene(),new T.Vector3(.5,.6,.3).normalize(),quality),mid=sun.cascades[1],at=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,-1);
    for (let i=0;i<30;i++) {sun.update(at,forward);mid.light.shadow.needsUpdate=false;}
    let n=0,last=-1;
    for (let i=0;i<60;i++) {
      sun.update(at,forward,i<30 && [2,4,-3,3]);
      if (mid.light.shadow.needsUpdate) {n++;last=i;mid.light.shadow.needsUpdate=false;}
    }
    assert.equal(n>0,want);
    if (want) assert.ok(n<=5 && last>=29 && last<=42,`${n} times, the last in frame ${last}`);
    sun.dispose();
  }
});

test('a street full of cars, buses and people finds room; what finds none is left out whole, and nothing is saved for it',()=>{
  lays.on=true;
  const s=stage(),mob=n=>{const o=new T.Mesh();o.name='mob';o.castShadow=true;s.scene.add(o);return [o,moves(o,push=>{for (let i=0;i<n;i++) push((i%25-12)*6,1,-(i/25|0)*10,i%9?3.1:6.6);},{wide:true})];};
  const [jam,off]=mob(300);
  for (let i=0;i<4;i++) s.frame(0);
  assert.equal(s.moving.stats.full,0);
  assert.ok(s.held[1].has('mob') && s.held[2].has('mob') && s.held[1].has('walker'));
  off();jam.removeFromParent();
  const [,too]=mob(900);
  s.frame(0);
  assert.ok(s.moving.stats.full>0 && !s.held[1].has('mob') && s.held[1].has('walker'));
  too();s.end();lays.on=false;
});

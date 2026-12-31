import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Casters,tell} from './casters.js';
import {createSun} from './sun.js';
import {Watch,around} from './watch.js';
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
  const house=tell(mesh('house')),walker=mesh('walker'),car=mesh('car'),undo=[moves(walker,push=>push(walker.position.x,1,walker.position.z,2.2)),moves(car,push=>push(car.position.x,1,car.position.z,3),{wide:true})];
  house.geometry=new T.BoxGeometry(8,6,8);
  const lights=sun.cascades.map(c=>c.light),held=lights.map(()=>new Map());
  const shadowMap={autoUpdate:true,needsUpdate:false},renderer={shadowMap,clear() {held[now].clear();},getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,setRenderTarget() {}};
  let now=0;
  const moving=new Moving(renderer,null);
  // The card's part as a list: what is put aside is who was there.
  let kept=[];
  moving.side=2048;
  moving.aside={copy(target,rows,n,back) {if (!n) return;const m=held[target.k];if (back) held[target.k]=new Map(kept[target.k]);else {kept=kept.slice();kept[target.k]=[...m];}}};
  const drawn=[0,0,0],vans=[];
  const render=(some,walked)=>{
    if (!shadowMap.autoUpdate && !shadowMap.needsUpdate) return; // as three does
    for (const l of some) {
      const {shadow}=l;
      if (!shadow.autoUpdate && !shadow.needsUpdate) continue;
      now=lights.indexOf(l);drawn[now]++;
      shadow.map ??={k:now,dispose() {}};shadow.camera.updateProjectionMatrix();
      shadow.updateMatrices(l);renderer.clear();
      const walk=o=>{if (o.visible===false) return;if (o.isMesh && o.castShadow && o.layers.test(camera.layers)) held[now].set(o.name,o.position.x);if (o.name==='van') vans[now]=o.position.z||o.position.x;o.children.forEach(walk);};
      walk(walked);
      shadow.needsUpdate=false;
    }
  };
  const forward=new T.Vector3(0,0,-1);
  return {scene,camera,sun,house,walker,car,held,drawn,moving,undo,mesh,lights,at:(k,name)=>name==='van' && held[k].has(name)?vans[k]:held[k].get(name),frame(x,mirror=false) {
    scene.updateMatrixWorld();
    sun.update(new T.Vector3(x,1,0),forward);
    if (mirror) {
      shadowMap.autoUpdate=false;casters.of(scene,camera,null);
      if (lays.on) moving.draw(render,lights,casters,scene);else render(lights,casters.every());
      casters.done();shadowMap.autoUpdate=true;
    }
    casters.of(scene,camera,null);
    if (lays.on) moving.draw(render,lights,casters,scene);else render(lights,casters.every());
    casters.done();
  },end() {undo.forEach(f=>f());sun.dispose();}};
}

test('what moves is where it is in every map it is drawn into, in every frame, and what stands is not drawn again for it',()=>{
  // A van far down the street, driving on; one that goes across it; and that one with nobody looking.
  for (const [on,across,seen2] of [[false,false,true],[true,false,true],[true,true,true],[true,true,false]]) {
    lays.on=on;
    const s=stage(),seen=[0,0,0],van=s.mesh('van'),gone=moves(van,push=>push(van.position.x,1,van.position.z,3),{wide:true});
    let late=0,far=0;
    s.camera.rotation.y=seen2?-Math.PI/2:0;s.camera.updateMatrixWorld();
    for (let i=0;i<8;i++) s.frame(0);
    s.drawn.fill(0);
    for (let i=0;i<120;i++) {
      const x=i*.025; // a walk of three metres: no outer box steps for most of it
      s.walker.position.x=x;s.car.position.x=60+i*.25;van.position.set(260+(across?0:i*.25),0,across?i*.25:0);s.house.name='house';
      s.frame(x);
      if (s.at(2,'van')!==(across?van.position.z:van.position.x)) far++;
      if (s.held[1].get('walker')!==x || s.held[1].get('car')!==s.car.position.x) late++;
      for (let k=0;k<3;k++) {assert.equal(s.held[k].get('house'),0);seen[k]+=s.held[k].has('walker')?1:0;}
      assert.equal(s.held[0].get('walker'),x);
    }
    if (on) {
      assert.equal(late,0);
      assert.equal(seen[2],0,'a person is not drawn into the widest map');
      assert.ok(!s.held[2].has('car'),'nor a car whose shadow the middle map alone answers for');
      assert.ok(Math.abs(s.at(2,'van')-(across?van.position.z:van.position.x))<=.51,'one far away is no more than two frames behind');
      if (across && seen2) assert.ok(far<62,'and one that goes across the look by a dot of the picture a frame no more than one: '+far);
      else assert.ok(s.drawn[2]<=46,'the widest map is not laid over for one that drives along the look or is out of it: '+s.drawn[2]);
    } else assert.ok(late>100,`as before: ${late} of 120 frames late`);
    gone();s.end();
  }
  lays.on=false;
});

test('all that moves is asked where it is once a frame for each outer map',()=>{
  lays.on=true;
  const s=stage();let asked=[0,0,0];
  const van=s.mesh('van'),gone=moves(van,(push,k)=>{asked[k]++;push(van.position.x,1,van.position.z,3);},{wide:true});
  s.camera.rotation.y=-Math.PI/2;s.camera.updateMatrixWorld();
  for (let i=0;i<30;i++) {van.position.set(260,0,i*2);s.frame(0);if (i===8) asked=[0,0,0];}
  assert.deepEqual(asked,[0,21,21]);
  assert.equal(s.at(2,'van'),58);
  gone();s.end();lays.on=false;
});

test('the water\'s mirror, drawn before the picture, takes no order for a shadow map away',()=>{
  // As before anything was laid over; with a shelf; and with a clean copy of the whole middle map, as on Apple's cards.
  for (const [on,whole] of [[false],[true],[true,true]]) {
    lays.on=on;
    const [plain,wet]=[false,true].map(mirror=>{
      const s=stage(),told=[];
      if (whole) {
        const own=s.moving.shelfOf.bind(s.moving);
        s.moving.shelfOf=(k,shadow)=>{if (k!==1) return own(k,shadow);s.moving.maps[1].whole=shadow.mapSize.x;return s.moving.aside;};
      }
      for (let i=0;i<8;i++) s.frame(0);
      for (let i=0;i<200;i++) {
        const x=i*.6; // a drive of a hundred and twenty metres
        s.walker.position.x=x;s.car.position.x=x+6;s.house.position.x=i*.01;
        s.frame(x,mirror);
        told.push([[...s.drawn],s.lights.map(l=>[...l.shadow.matrix.elements]),s.held.map(h=>[...h].sort())]);
      }
      s.end();
      return told;
    });
    assert.deepEqual(wet,plain);
    assert.ok(plain.at(-1)[0][1]>12);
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
  const s=stage(),mob=(n,by=1)=>{const o=new T.Mesh();o.name='mob';o.castShadow=true;s.scene.add(o);return [o,moves(o,push=>{for (let i=0;i<n;i++) push((i%25-12)*6*by,1,-(i/25|0)*10*by,i%9?3.1:6.6);},{wide:true})];};
  const [jam,off]=mob(300);
  for (let i=0;i<4;i++) s.frame(0);
  assert.equal(s.moving.stats.full,0);
  assert.ok(s.held[1].has('mob') && s.held[1].has('walker'));
  off();jam.removeFromParent();
  // Too many for a rectangle each, but over one another: the squares under them are put aside.
  const [crowd,out]=mob(900,.4);
  s.frame(0);
  assert.ok(s.moving.stats.full===0 && s.moving.stats.merged>0 && s.held[1].has('mob') && s.held[1].has('walker'));
  assert.ok(s.moving.maps[1].n<=512);
  out();crowd.removeFromParent();
  const all=new T.Mesh();all.name='mob';all.castShadow=true;s.scene.add(all);
  const too=moves(all,push=>{for (let i=0;i<900;i++) push((i%30-15)*12,1,((i/30|0)-15)*12,9);},{wide:true});
  s.frame(0);
  assert.ok(s.moving.stats.full>0 && !s.held[1].has('mob') && s.held[1].has('walker'));
  too();s.end();lays.on=false;
});

test('the squares put aside hold every texel under the movers and never lie over one another on the shelf',()=>{
  const m=new Moving({getRenderTarget:()=>null},null);m.side=1024;
  const map={rows:new Float32Array(512*6),n:0,shelf:createShelf(1024,768),whole:0},list=[];
  let seed=9;const rnd=k=>(seed=seed*16807%2147483647)%k;
  for (let i=0;i<700;i++) {const x=600+rnd(500),y=300+rnd(400);list.push({x,y,w:Math.min(2048-x,8+rnd(60)),h:8+rnd(60)});}
  assert.ok(m.squares(map,list,2048,0));
  const R=[...Array(map.n)].map((_,i)=>[...map.rows.slice(i*6,i*6+6)]),meet=(a,b,o)=>a[o]<b[o]+b[2] && b[o]<a[o]+a[2] && a[o+1]<b[o+1]+b[3] && b[o+1]<a[o+1]+a[3];
  for (const w of list) for (const [x,y] of [[w.x,w.y],[w.x+w.w-1,w.y+w.h-1],[w.x,w.y+w.h-1]]) assert.ok(R.some(r=>x>=r[0] && x<r[0]+r[2] && y>=r[1] && y<r[1]+r[3]));
  for (let i=0;i<R.length;i++) for (let j=0;j<i;j++) assert.ok(!meet(R[i],R[j],0) && !(R[i][4]<R[j][4]+R[j][2] && R[j][4]<R[i][4]+R[i][2] && R[i][5]<R[j][5]+R[j][3] && R[j][5]<R[i][5]+R[i][3]));
});

test('a thing nobody announced is where it is in every outer map from its first frame on, and leaves nothing when it goes',()=>{
  lays.on=true;
  const s=stage();
  for (let i=0;i<20;i++) s.frame(0);
  const ball=s.mesh('ball');ball.geometry=new T.SphereGeometry(.5,6,4);
  s.drawn.fill(0);
  for (let i=0;i<60;i++) {
    ball.position.x=i*.4;s.frame(0);
    assert.equal(s.held[1].get('ball'),ball.position.x);
    assert.equal(s.held[1].get('house'),0);
  }
  assert.equal(s.drawn[1],60,'laid over the middle map once a frame, which is not drawn again for it');
  ball.visible=false;s.frame(0);
  assert.ok(!s.held[1].has('ball'));
  s.end();lays.on=false;
});

test('what has come to rest goes into the resting maps, and they are drawn without it as soon as it stirs or is gone',()=>{
  lays.on=true;
  const s=stage(),{watch}=s.moving,rock=s.mesh('rock');rock.geometry=new T.BoxGeometry();rock.position.x=5;
  for (let i=0;i<400;i++) s.frame(0);
  assert.ok(!watch.movers.has(rock) && s.held[1].get('rock')===5 && s.held[2].get('rock')===5);
  const redraws=watch.stats.redraws;
  rock.position.x=6;s.frame(0);
  assert.equal(s.held[1].get('rock'),6);
  assert.ok(watch.movers.has(rock) && watch.stats.redraws>redraws);
  const once=watch.stats.redraws;
  for (let i=0;i<40;i++) {rock.position.x+=.1;s.frame(0);assert.equal(s.held[1].get('rock'),rock.position.x);}
  assert.equal(watch.stats.redraws,once,'once, not with every step');
  for (let i=0;i<400;i++) s.frame(0);
  assert.ok(!watch.movers.has(rock));
  s.scene.remove(rock);s.frame(0);
  assert.ok(!s.held[1].has('rock') && !s.held[2].has('rock') && s.held[1].has('house'));
  s.end();lays.on=false;
});

test('copies, corners, bones and shaders: each way of moving is seen, and a thing as large as a street stands',()=>{
  const w=new Watch(),pool=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3),cloth=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial()),street=new T.Mesh(new T.BoxGeometry(300,1,300),new T.MeshBasicMaterial()),wreck=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),all=[pool,cloth,street,wreck];
  let falls=false;wreck.astir=push=>{if (falls) push(0,0,0,9);return falls;};
  for (const o of all) o.updateMatrixWorld();
  const rest=()=>{for (let i=0;i<300;i++) {const bits=w.look(all);for (const m of [1,2]) if (bits&m || i%40===0) w.settle(m);}assert.equal(w.movers.size,0);};
  rest();assert.ok(w.known.get(street).broad);
  pool.setMatrixAt(1,new T.Matrix4().makeTranslation(3,0,0));pool.instanceMatrix.needsUpdate=true;
  assert.equal(w.look(all),3);assert.deepEqual([...w.movers],[pool]);
  rest();cloth.geometry.attributes.position.needsUpdate=true;w.look(all);assert.deepEqual([...w.movers],[cloth]);
  rest();falls=true;w.look(all);assert.deepEqual([...w.movers],[wreck]);
  falls=false;rest();street.position.x=1;street.updateMatrixWorld();
  assert.equal(w.look(all),3);assert.equal(w.movers.size,0);
  const got=[];pool.position.y=2;pool.updateMatrixWorld();pool.setMatrixAt(2,new T.Matrix4().makeScale(0,0,0));around(pool,(...b)=>got.push(b));
  assert.equal(got.length,2);assert.ok(got[1][0]===3 && got[1][1]===2 && Math.abs(got[1][3]-Math.sqrt(3)/2)<1e-6);
});

test('a thing for which there is no room is not lost: it stands with the town and the maps are drawn again as it changes',()=>{
  lays.on=true;
  const s=stage(),swarm=new T.InstancedMesh(new T.SphereGeometry(9,6,4),new T.MeshBasicMaterial(),900),m=new T.Matrix4();
  swarm.name='swarm';swarm.castShadow=true;s.scene.add(swarm);
  for (let i=0;i<900;i++) swarm.setMatrixAt(i,m.makeTranslation((i%30-15)*12,1,((i/30|0)-15)*12));
  for (let i=0;i<40;i++) s.frame(0);
  assert.ok(s.held[1].has('swarm') && s.held[1].has('walker'));
  const n=s.drawn[1];
  for (let i=0;i<48;i++) {swarm.instanceMatrix.needsUpdate=true;swarm.position.x=i;s.frame(0);}
  assert.ok(s.held[1].get('swarm')>=36,'as it was at most twelve frames ago');
  assert.ok(s.drawn[1]-n<=48+4+4,`no oftener than every twelfth frame, and once more when it is tried again: ${s.drawn[1]-n}`);
  // It is tried again now and then, and is missing in no frame while there is no room.
  for (let i=0;i<300;i++) {swarm.instanceMatrix.needsUpdate=true;s.frame(0);assert.ok(s.held[1].has('swarm') && s.held[2].has('swarm') && s.held[1].has('house') && s.held[1].has('walker'),`frame ${i}`);}
  // Once there is, it is laid over again and never late.
  swarm.count=6;
  for (let i=0;i<500;i++) {swarm.instanceMatrix.needsUpdate=true;swarm.position.x=i*.01;s.frame(0);}
  for (let i=0;i<30;i++) {swarm.position.x=i;s.frame(0);assert.equal(s.held[1].get('swarm'),i);}
  s.end();lays.on=false;
});

test('a skinned giant is bounded bone by bone: however he turns, his corners lie in the balls, and they are far less than one round all of him',()=>{
  const n=9,g=new T.CylinderGeometry(1,1,40,10,40),count=g.attributes.position.count,index=[],weight=[],bones=[];
  for (let i=0;i<n;i++) {const b=new T.Bone();b.position.y=i?5:-20;bones[i-1]?.add(b);bones.push(b);}
  for (let i=0;i<count;i++) {const at=(g.attributes.position.getY(i)+20)/5,k=Math.min(n-2,Math.floor(at));index.push(k,k+1,0,0);weight.push(1-(at-k),at-k,0,0);}
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
  const giant=new T.SkinnedMesh(g,new T.MeshBasicMaterial()),group=new T.Group();giant.add(bones[0]);giant.bind(new T.Skeleton(bones));group.add(giant);
  group.scale.setScalar(2);group.position.set(100,7,-30);
  const v=new T.Vector3();
  for (const bend of [0,.3,.7]) {
    bones.forEach((b,i)=>b.rotation.set(bend*Math.sin(i),0,bend*Math.cos(i*2)));group.updateMatrixWorld(true);
    const balls=[];around(giant,(x,y,z,r)=>balls.push([x,y,z,r]));
    for (let i=0;i<count;i++) {giant.getVertexPosition(i,v).applyMatrix4(giant.matrixWorld);assert.ok(balls.some(b=>Math.hypot(v.x-b[0],v.y-b[1],v.z-b[2])<=b[3]),`corner ${i} at bend ${bend}`);}
    assert.ok(balls.every(b=>b[3]<16),'a limb each');
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {HANG,HANGS,OVERLAP,WINDOW,createSun} from './sun.js';
import {figure} from './cascades.js';

test('coincident outer steps keep the wide map and its transform together for at most one frame',()=>{
  const sun=createSun(new T.Scene(),new T.Vector3(0,1,0)),forward=new T.Vector3(0,0,-1);
  const frame=(x,dirty=false)=>{
    for (const c of sun.cascades) c.light.shadow.needsUpdate=false;
    sun.update(new T.Vector3(x,0,0),forward,dirty);
    return sun.cascades.map(c=>Number(c.light.shadow.needsUpdate)).join('');
  };
  assert.equal(frame(3),'111');
  frame(3);frame(3);
  const far=sun.cascades[2],held=far.light.position.clone();
  assert.equal(frame(6),'110');
  assert.ok(held.equals(far.light.position));
  assert.equal(frame(6),'101');
  assert.ok(!held.equals(far.light.position));
  assert.equal(frame(6),'100');
  assert.equal(frame(0,true),'111');
  assert.equal(frame(90),'111');
  sun.set(new T.Vector3(1,1,0).normalize(),new T.Color(),3);
  assert.equal(frame(90),'111');
  sun.dispose();
});

test('the depth to which the finest map answers goes with the viewer, not in jumps',()=>{
  const sun=createSun(new T.Scene(),new T.Vector3(.95,.3,.1).normalize(),'high'),at=new T.Vector3(),forward=new T.Vector3(1,0,0);
  let last=null,middle=0;
  for (let x=0;x<200;x+=.5) {
    for (const c of sun.cascades) c.light.shadow.needsUpdate=false;
    sun.update(at.set(x,0,0),forward);
    const [c,m]=sun.cascades;
    if (last!==null) assert.ok(Math.abs(c.w-last)<1.1,'at '+x);
    if (m.light.shadow.needsUpdate) middle++;
    last=c.w;
  }
  assert.ok(middle<25,'the middle map still rests: '+middle);
  sun.dispose();
});

test('the middle blend follows the eye across cached map steps and still admits dirty casters',()=>{
  for (const quality of ['low','balanced','high']) {
    const sun=createSun(new T.Scene(),new T.Vector3(0,1,0),quality);
    const [,mid,far]=sun.cascades,forward=new T.Vector3(0,0,-1);
    let draws=0;
    for (let x=-60;x<=60;x++) {
      mid.light.shadow.needsUpdate=false;
      const centre=new T.Vector3(x,0,x*.25);
      sun.update(centre,forward);
      draws+=Number(mid.light.shadow.needsUpdate);
      const u=mid.light.shadow.radius-1,v=far.light.shadow.radius-1;
      assert.ok(Math.max(Math.abs(u),Math.abs(v))<=1/32+1e-9);
      // (Straight above, the map's x runs against the world's.)
      assert.ok(Math.abs(mid.x+u*mid.half+centre.x+sun.ahead.x*mid.half*.25)<1e-8);
      assert.ok(Math.abs(mid.y+v*mid.half-(centre.z+sun.ahead.z*mid.half*.25))<1e-8);
    }
    assert.ok(draws<35);
    mid.light.shadow.needsUpdate=false;
    sun.update(new T.Vector3(60,0,15),forward,[60,0,-80,2]);
    assert.ok(mid.light.shadow.needsUpdate);
    sun.dispose();
  }
});

test('the maps lie ahead on the way one goes, and turning about where one stands moves none of them',()=>{
  const sun=createSun(new T.Scene(),new T.Vector3(.4,.8,.3).normalize(),'balanced'),at=new T.Vector3(),look=new T.Vector3(),where=()=>sun.cascades.map(c=>[c.x,c.y,c.w].join()).join(' ');
  for (let z=0;z>=-40;z--) sun.update(at.set(0,0,z),look.set(0,0,-1));
  assert.ok(sun.ahead.distanceTo(new T.Vector3(0,0,-1))<1e-6);
  for (let k=0;k<4;k++) sun.update(at,look);
  const was=where();
  for (let a=0;a<6.3;a+=.1) {sun.update(at,look.set(Math.sin(a),0,-Math.cos(a)));assert.equal(where(),was);}
  // Round a corner they come after in some metres of way, a little a step.
  for (let x=1,b=sun.ahead.clone();x<=60;x++) {sun.update(at.set(x,0,-40),look);assert.ok(sun.ahead.distanceTo(b)<.05);b.copy(sun.ahead);}
  assert.ok(sun.ahead.x>.9);
  // After a jump: where he looks.
  sun.update(at.set(500,0,0),look.set(0,0,1));
  assert.deepEqual(sun.ahead.toArray(),[0,0,1]);
  sun.dispose();
});

test('maps rest under a light too faint to cast, only where asked, and are drawn again as it rises',()=>{
  const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,-1),drawn=(sun,x)=>{for (const c of sun.cascades) c.light.shadow.needsUpdate=false;sun.update(new T.Vector3(x,0,0),forward,true);return sun.cascades.map(c=>Number(c.light.shadow.needsUpdate)).join('');};
  for (const rests of [false,true]) {
    const sun=createSun(new T.Scene(),up,'balanced',undefined,undefined,{rests});
    for (const c of sun.cascades) c.light.shadow.map={dispose() {}};
    sun.set(up,new T.Color(),.001);
    assert.equal(drawn(sun,90),rests?'000':'111');
    sun.set(up,new T.Color(),1);
    assert.equal(drawn(sun,91),'111');
    sun.dispose();
  }
});

test('a caster just HANG above is claimed by one of the two maps, whatever their biases and texels',()=>{
  for (const quality of ['high','balanced','low']) {
  const sun=createSun(new T.Scene(),new T.Vector3(0,1,0),quality),[fine,wide]=sun.cascades,deep=c=>c.light.shadow.camera.far-c.light.shadow.camera.near;
  const out=c=>c.light.shadow.normalBias-c.light.shadow.bias*deep(c)+c.texel;
  assert.ok(Math.abs(HANGS[0]*deep(fine)-HANG)<1e-9 && Math.abs(HANGS[1]*deep(wide)-(HANG-OVERLAP))<1e-9);
  assert.ok(OVERLAP>out(fine)+out(wide),`${quality} ${out(fine)+out(wide)}`);
  sun.dispose();
  }
});

test('all of the player lies in the window the finest map answers for, and no leaf above him',()=>{
  for (const quality of ['high','balanced']) for (const up of [12,30,48,65]) {
    const e=up*Math.PI/180,sun=createSun(new T.Scene(),new T.Vector3(Math.cos(e)*.6,Math.sin(e),Math.cos(e)*.8),quality),[c,b,a]=sun.cascades,{shadow}=c.light;
    Object.assign(figure,{on:true,x:40,y:7,z:-12});
    sun.update(new T.Vector3(43,9,-9),new T.Vector3(0,0,-1));
    shadow.camera.updateProjectionMatrix();shadow.updateMatrices(c.light);
    const at=(x,y,z)=>{const q=new T.Vector3(40+x,7+y,-12+z).applyMatrix4(shadow.matrix),u=(q.x-shadow.radius)*WINDOW[0],v=(q.y-b.light.shadow.intensity)*WINDOW[1];return {inside:u*u+v*v<1,below:q.z>a.light.shadow.intensity};};
    // Head, hair, soles, elbows and a hand thrown up, leaning into a sprint.
    for (const p of [[0,1.7,0],[.2,1.8,.2],[0,.1,0],[.5,1.2,0],[-.5,1.2,0],[.2,1.75,-.2]]) assert.deepEqual(at(...p),{inside:true,below:true},`${up} ${p}`);
    const t=2.6;assert.equal(at(sun.direction.x*t,1.7+sun.direction.y*t,sun.direction.z*t).below,false);
    figure.on=false;
    sun.update(new T.Vector3(43,9,-9),new T.Vector3(0,0,-1));
    assert.equal(at(0,1.7,0).inside,false);
    sun.dispose();
  }
});

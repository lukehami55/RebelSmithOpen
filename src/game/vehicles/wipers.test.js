import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWipers} from './wipers.js';
import {M,Shell} from './shell.js';
import {colouredMesh} from './cabin.js';

/** A bowed, raked pane: its foot furthest forward in the middle. */
function pane() {
  const g=new THREE.PlaneGeometry(1,1,24,24),p=g.attributes.position;
  for (let i=0;i<p.count;i++) {
    const s=p.getX(i)*2,t=p.getY(i)+.5,x=s*(.72-.12*t);
    p.setXYZ(i,x,.35+.36*t-.1*s*s,1.55-.8*t-.22*s*s);
  }
  return g;
}
const shell=()=>new Shell();

test('the blades sweep the glass, lie on it all the way, and come to rest where they began',()=>{
  const wipers=createWipers(pane(),M),S=shell();
  assert.equal(wipers.arms.length,2);
  for (const a of wipers.arms) assert.ok(a.sweep>.9 && a.sweep<2.2,`sweep ${a.sweep}`);
  wipers.draw(S,0);wipers.bind(S);
  S.box(0,0,0,1,1,1,M.gloss); // what else is in the batch
  const geometry=colouredMesh(S,new THREE.MeshBasicMaterial()).geometry,pos=geometry.attributes.position,rest=pos.array.slice(),n=S.count-24;
  wipers.update(1/60,0,geometry);
  assert.equal(pos.version,0,'dry: nothing is touched');
  let far=0,jump=0,last=rest.slice();
  for (let i=0;i<400;i++) {
    wipers.update(1/60,.9,geometry);
    for (let j=0;j<n*3;j++) {far=Math.max(far,Math.abs(pos.array[j]-rest[j]));jump=Math.max(jump,Math.abs(pos.array[j]-last[j]));}
    last.set(pos.array);
  }
  assert.ok(far>.3 && far<1.1,`they move ${far} m`);
  assert.ok(jump<.09,`and never leap (${jump} m a frame)`);
  assert.deepEqual([...pos.array.slice(n*3)],[...rest.slice(n*3)],'nothing else moves');
  for (let i=0;i<900;i++) wipers.update(1/60,0,geometry);
  for (let j=0;j<n*3;j++) assert.ok(Math.abs(pos.array[j]-rest[j])<1e-5);
  const version=pos.version;
  for (let i=0;i<60;i++) wipers.update(1/60,0,geometry);
  assert.equal(pos.version,version);
  assert.deepEqual([wipers.state.on,wipers.state.wet>0 && wipers.state.wet<1],[0,true],'the arc stays clear while the rest dries');
  for (let i=0;i<1800;i++) wipers.update(1/60,0,geometry);
  assert.equal(wipers.state.wet,0);
});

test('light rain leaves them at rest between strokes',()=>{
  const wipers=createWipers(pane(),M),S=wipers.draw(shell(),0);wipers.bind(S);
  const geometry=colouredMesh(S,new THREE.MeshBasicMaterial()).geometry;
  const moved=fall=>{for (let i=0;i<60;i++) wipers.update(1/60,fall,geometry);const v=geometry.attributes.position.version;for (let i=0;i<1200;i++) wipers.update(1/60,fall,geometry);return geometry.attributes.position.version-v;};
  assert.ok(moved(.15)<moved(1)*.5);
});

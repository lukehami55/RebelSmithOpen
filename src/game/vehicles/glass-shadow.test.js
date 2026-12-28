import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {asPane,castingBody,oneCaster,stops} from './glass-shadow.js';
import {buildBody,SPECS} from './bodies.js';
import {parkedShell} from './parked-shell.js';
import {readForged} from './forged.js';

const file=readFileSync(new URL('../../../public/assets/game/cars-r13.bin',import.meta.url));
readForged(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
const bodyOf=(type,tier)=>{
  if (tier==='parked') return parkedShell(type,SPECS[type]);
  const a=buildBody(type,tier).arrays(),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(a.position,3));g.setAttribute('aSkin',new THREE.BufferAttribute(a.uv,2));g.setAttribute('aSurf',new THREE.BufferAttribute(a.surf,3));g.setIndex(new THREE.BufferAttribute(a.index,1));
  return g;
};
/** How much light gets by a pane that covers the map, at (u,v) in texels, as steadyShadow (render/chunks.js) reads it. */
function through(pane,u,v) {
  const at=(x,y)=>stops(pane,x,y)?0:1,tap=(a,b)=>{const x=a-.5,y=b-.5,i=Math.floor(x),j=Math.floor(y),s=x-i,t=y-j;return (at(i,j)*(1-s)+at(i+1,j)*s)*(1-t)+(at(i,j+1)*(1-s)+at(i+1,j+1)*s)*t;};
  return (tap(u-.95,v-.95)+tap(u+.95,v-.95)+tap(u-.95,v+.95)+tap(u+.95,v+.95)+2*tap(u,v))/6;
}
test('the filter takes a pane for an even grey, wherever the car stands in the map',()=>{
  for (let i=0;i<400;i++) assert.ok(Math.abs(through(1,50+i*.137,50+i*.0731)-2/3)<.04);
  assert.equal(through(0,50.3,50.7),0);
});
/** What a ray of the sun meets, as three draws it: the far sides only. */
function meets(g,from,to) {
  const p=g.attributes.position,pane=g.attributes.aPane,ix=g.index.array,ray=new THREE.Ray(new THREE.Vector3(...from),new THREE.Vector3(...to).sub(new THREE.Vector3(...from)).normalize()),v=[0,1,2].map(()=>new THREE.Vector3()),hit=new THREE.Vector3(),out=[];
  for (let i=0;i<ix.length;i+=3) {
    v.forEach((q,k)=>q.fromBufferAttribute(p,ix[i+k]));
    if (ray.intersectTriangle(v[2],v[1],v[0],true,hit)) {const w=THREE.Triangle.getBarycoord(hit,...v,new THREE.Vector3());out.push(pane.getX(ix[i])*w.x+pane.getX(ix[i+1])*w.y+pane.getX(ix[i+2])*w.z);}
  }
  let shut=0;
  for (let x=0;x<3;x++) if (out.some(q=>stops(q,x+3,3))) shut++;
  return shut/3;
}
test('light goes through the windows of every car, not through its roof, and hardly through dark glass',()=>{
  for (const [type,tier] of [['sedann','low'],['sedann','far'],['cuvm','low'],['cuvm','far'],['cuvm','parked'],['minivan','low'],['pickupn','far']]) {
    const spec=SPECS[type],g=castingBody(bodyOf(type,tier),spec,-.1),h=spec.tall ?? spec.height,P=g.attributes.position,panes=[...g.attributes.aPane.array].flatMap((q,k)=>q>.5 && q<6 && Math.abs(P.getX(k))>.5?[P.getY(k)]:[]),y=(Math.min(...panes)+Math.max(...panes))/2+.03;
    assert.ok(g.attributes.aPane.array.some(q=>q>0),`${type} ${tier}`);
    const [a,b]=spec.panes.at(-1),z=a*.6+b*.4;
    // Across the front seats, level: in by one door's window and out by the other's.
    assert.ok(meets(g,[9,y,z],[-9,y,z])<=.34,`${type} ${tier} front ${meets(g,[9,y,z],[-9,y,z])}`);
    // Down through the roof and out by a side window.
    assert.equal(meets(g,[0,h+4,z],[0,h-4,z]),1);
    assert.equal(meets(g,[-.1,h+1.2,z],[1.1,y-1.0,z]),1,`${type} ${tier} roof`);
    if (type!=='sedann' && spec.panes.length>1) {const [c,d]=spec.panes.at(-2),q=Math.min(-.7,c*.6+d*.4);assert.equal(meets(g,[9,y,q],[-9,y,q]),1,`${type} ${tier} back`);}
    assert.ok(g.index.count<bodyOf(type,tier).index.count*1.75);
  }
});
test('a body without panes stands whole, and a sheet can be all pane',()=>{
  const g=castingBody(bodyOf('truck','far'),SPECS.truck,-99);
  assert.equal(g.index.count,bodyOf('truck','far').index.count);
  assert.ok(asPane(new THREE.PlaneGeometry()).attributes.aPane.array.every(v=>v===8));
});
test('the parts of a car cast as one body, each where it stands and from the sides it did',()=>{
  const group=new THREE.Group(),part=(side,x,pane)=>{const g=new THREE.PlaneGeometry(1,1);if (pane) asPane(g);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side}));m.position.x=x;m.castShadow=true;group.add(m);return m;};
  const paint=part(THREE.FrontSide,0),glass=part(THREE.DoubleSide,3,true),trim=part(THREE.FrontSide,6);trim.castShadow=false;
  const one=oneCaster(group),{position:p,aPane}=one.geometry.attributes;
  assert.equal(one.parent,group);assert.equal(one.castShadow,true);
  assert.ok(!paint.castShadow && !glass.castShadow,'none casts twice');
  assert.equal(p.count,8);assert.equal(one.geometry.index.count,6+12,'the pane is there from both sides');
  assert.deepEqual([p.getX(0),p.getX(4)],[-.5,2.5]);assert.deepEqual([aPane.getX(0),aPane.getX(4)],[0,8]);
  assert.equal(oneCaster(new THREE.Group()),null);
});

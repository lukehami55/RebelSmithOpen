import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Color,MeshStandardMaterial} from 'three';
import {BREAK,RAW,blowAt,breakup,part,thrownAt} from './breakup.js';

const box=(w,h,d,x=0,y=h/2,z=0)=>({geometry:new BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed(),material:new MeshStandardMaterial({color:new Color(.5,.4,.3)})});
const areaOf=q=>{let a=0;for (let i=0;i<q.p.length;i+=9) {const [ax,ay,az,bx,by,bz,cx,cy,cz]=q.p.subarray(i,i+9),u=[bx-ax,by-ay,bz-az],v=[cx-ax,cy-ay,cz-az];a+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}return a;};
const volume=q=>{let v=0;for (let i=0;i<q.p.length;i+=9) {const [ax,ay,az,bx,by,bz,cx,cy,cz]=q.p.subarray(i,i+9);v+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;}return v;};

test('a wooden box of a shed comes apart in thin panels with a back, a frame and a raw edge',()=>{
  const {pieces}=breakup('shed.test',[box(2.7,2.4,3.3)],'wood');
  assert.ok(pieces.length>20 && pieces.length<130,String(pieces.length));
  assert.ok(pieces.every(q=>q.half[2]<.12),'no piece is a lump');
  assert.ok(pieces.every(q=>q.half[0]*2<3),'none is the length of the thing');
  assert.ok(pieces.some(q=>q.s.includes(RAW)));
  assert.ok(pieces.reduce((s,q)=>s+q.area,0)>2*(2.7*2.4+3.3*2.4)*.9,'nothing of its walls is lost');
});
test('a concrete block breaks in closed lumps that make up the whole of it',()=>{
  const {pieces}=breakup('block.test',[box(3,.8,.5)],'concrete'),all=pieces.reduce((s,q)=>s+volume(q),0);
  assert.ok(pieces.length>=5);
  assert.ok(Math.abs(all-1.2)<.03,'volume '+all);
  assert.ok(pieces.every(q=>volume(q)>0));
});
test('the same kind always breaks the same way',()=>{
  const a=breakup('x',[box(2,1,1)],'wood'),b=breakup('x',[box(2,1,1)],'wood');
  assert.deepEqual(a.pieces.map(q=>q.c0),b.pieces.map(q=>q.c0));
});
test('a cut closes both halves',()=>{
  const g=box(1,1,1,0,.5,0).geometry,p=g.attributes.position,n=g.attributes.normal,list=[];
  for (let k=0;k<p.count;k+=3) list.push([0,1,2].map(i=>[p.getX(k+i),p.getY(k+i),p.getZ(k+i),n.getX(k+i),n.getY(k+i),n.getZ(k+i),1,1,1,0]));
  for (const half of part(list,[1,0,0],.1,[.2,.2,.2])) assert.ok(half.some(t=>t.every(v=>Math.abs(v[0]-.1)<1e-6 && v[9]===RAW)));
});
test('a blow fades with distance, and heavy pieces go slower than light ones',()=>{
  assert.ok(blowAt(225,1.7,0)===225 && blowAt(225,1.7,1)>BREAK.concrete.hold && blowAt(225,1.7,6)<BREAK.steel.hold);
  assert.ok(thrownAt(200,BREAK.wood.kg)>2*thrownAt(200,300));
  assert.equal(areaOf({p:new Float32Array([0,0,0,1,0,0,0,1,0])}),.5);
});

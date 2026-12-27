import test from 'node:test';
import assert from 'node:assert/strict';
import {LAID,laidLines,layOut} from './laid.js';

const sheet=(x0,x1,z0,z1,step=1)=>{
  const position=[],index=[],n=Math.round((x1-x0)/step),m=Math.round((z1-z0)/step);
  for (let j=0;j<=m;j++) for (let i=0;i<=n;i++) position.push(x0+i*step,0,z0+j*step);
  for (let j=0;j<m;j++) for (let i=0;i<n;i++) {const a=j*(n+1)+i;index.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}
  return {material:'sidewalk',position:new Float32Array(position),normal:new Int16Array(position.length),uv:null,index:new Uint16Array(index)};
};
const at=(p,x,z,kind)=>{for (let i=0;i<p.position.length/3;i++) if (p.position[i*3]===x && p.position[i*3+2]===z && (!kind || (p.extra.aLaid.array[i*4+2]&3)===kind)) return [...p.extra.aRun.array.slice(i*2,i*2+2),...p.extra.aLaid.array.slice(i*4,i*4+4)];};

test('every corner of a walk knows how far along and across its line it lies, round a bend and past its end',()=>{
  const line={points:[[0,0],[20,0],[20,20]],half:1,kind:LAID.walk,year:1960};
  const p=layOut(sheet(-3,22,-1,20),[line],null);
  assert.deepEqual(at(p,5,1).slice(0,2),[1,5]);
  assert.deepEqual(at(p,5,-1).slice(0,2),[-1,5]);
  assert.deepEqual(at(p,19,10).slice(0,2),[1,30],'the same side after the turn');
  assert.deepEqual(at(p,-2,0).slice(0,2),[0,-2],'it runs on past its end');
  assert.equal(at(p,5,0)[3],at(p,19,10)[3]);
});

test('where two walks meet, corners are doubled and no triangle belongs to both',()=>{
  const lines=[{points:[[0,0],[20,0]],half:1,kind:LAID.walk,year:1960},{points:[[10,0],[10,12]],half:.6,kind:LAID.front,year:1960}],plain=sheet(0,20,-1,12);
  const p=layOut(plain,lines,null),kinds=p.extra.aLaid.array;
  assert.equal(p.index.length,plain.index.length);
  for (let t=0;t<p.index.length;t+=3) assert.equal(new Set([0,1,2].map(k=>kinds[p.index[t+k]*4+2])).size,1);
  for (let t=0;t<p.index.length;t++) assert.equal(p.position[p.index[t]*3],plain.position[plain.index[t]*3]);
  assert.equal(at(p,10,0,LAID.walk)[1],10,'the street\'s own walk goes through');
});

test('two tiles that share a walk say the same of it on their common edge',()=>{
  const line={points:[[-30,0],[30,4]],half:1,kind:LAID.walk,year:1930},a=layOut(sheet(-8,0,-1,1),[line],null),b=layOut(sheet(0,8,-1,1),[line],null);
  assert.deepEqual(at(a,0,1),at(b,0,1));
});

test('a drive counts from its apron: the house below nought, the street above',()=>{
  const tile={drivePlan:{drives:[{points:[[0,0],[0,20]],house:5,street:4,at:{x:0,z:14,depth:1.5}}]},walkPlan:{lines:[]}},[line]=laidLines(tile);
  assert.equal(line.kerb,12.5);
  const p=layOut({...sheet(-2,2,0,16),material:'driveConcrete'},[line],null);
  assert.equal(at(p,0,2)[1],-10.5);
  assert.equal(at(p,0,14)[1],1.5);
  const far=layOut(sheet(12,16,0,4),[line],null);
  assert.equal(at(far,12,0)[4],0,'a yard beyond is not its drive');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {massRoof,roofUnder} from './roofmasses.js';
import {solid,heightAt} from './roof.js';
import {emptiest} from './blankwalls.js';

const gable=(rect,eave,slope=.5,axis='u')=>solid({rect,eave,slope,axis,type:'gable',hip:[false,false]});
/** Returns of a roof on a grid, the highest of the solids counting. */
const scan=(truth,box,step=.8)=>{
  const out=[];
  for (let u=box[0]+.3;u<box[2];u+=step) for (let v=box[1]+.3;v<box[3];v+=step) {
    const h=Math.max(...truth.filter(s=>u>=s.rect[0] && u<=s.rect[2] && v>=s.rect[1] && v<=s.rect[3]).map(s=>heightAt(s,u,v)));
    if (h>0) out.push([u,v,h]);
  }
  return out;
};
const tops=(list,u,v)=>Math.max(...list.filter(s=>u>=s.rect[0] && u<=s.rect[2] && v>=s.rect[1] && v<=s.rect[3]).map(s=>heightAt(s,u,v)));

test('a tall house with a low strip before it is told from the returns, not from the corners of the outline',()=>{
  const box=[0,0,14,11],truth=[gable([0,2.4,14,11],5.6),solid({rect:[0,0,14,2.4],eave:2.6,slope:.25,axis:'u',type:'shed',rise:1})],one=[gable(box,4)],got=massRoof(one,one,scan(truth,box),[.5,.25]);
  assert.ok(got.length>=2);
  assert.ok(Math.abs(tops(got,7,6.7)-tops(truth,7,6.7))<.4);
  assert.ok(tops(got,7,1.2)<3.6);
});

test('a roof that explains its returns is left alone',()=>{
  const box=[0,0,12,9],one=[gable(box,3)];
  assert.equal(massRoof(one,one,scan(one,box),[.5]),null);
});

test('a home under trees gets the roof most of its returns lie on; a crown alone gives none',()=>{
  const box=[0,0,12,9],truth=[gable(box,5.4)];let k=1;
  const noise=()=>(k=k*16807%2147483647)/2147483647,mixed=scan(truth,box,.7).map(q=>noise()<.2?[q[0],q[1],q[2]+1+noise()*6]:q),leaves=scan(truth,box,.7).map(q=>[q[0],q[1],3+noise()*9]);
  const seen=roofUnder({loose:mixed,eave:3,ridge:14},[box]);
  assert.ok(seen.good && Math.abs(seen.eave-5.4)<.5 && Math.abs(seen.ridge-7.65)<.6);
  assert.equal(roofUnder({loose:leaves,eave:3,ridge:14},[box]),null);
});

test('the emptiest spot of a wall is found beside its openings, and none where they stand close',()=>{
  const face={spans:[{s0:0,s1:12,ground:true,b0:null,b1:null,t0:5.6,t1:5.6}]};
  const at=emptiest(face,[[0,4,0,5.6]]);
  assert.ok(at.s>5.4 && at.r>=1.4);
  assert.equal(emptiest(face,[[1,2,0,5],[3.5,4.5,0,5],[6,7,0,5],[8.5,9.5,0,5],[11,12,0,5]]),null);
});

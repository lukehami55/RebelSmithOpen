import assert from 'node:assert/strict';
import {test} from 'node:test';
import {openMask,kth} from './read-rink.js';
import {components,describe} from './evidence.js';
import {insideShape} from './geometry.js';

let seed=7;
const rnd=()=>((seed=(Math.imul(seed,1103515245)+12345)>>>0))/4294967296;
// The plain forms the fast ones stand in for: they must give the very same answers, bit for bit.
function openPlain(mask,cols,rows,k) {
  const pass=(src,keep)=>{
    const out=new Uint8Array(src.length);
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const o=j*cols+i,w=i>0?src[o-1]:0,e=i<cols-1?src[o+1]:0,n=j>0?src[o-cols]:0,s=j<rows-1?src[o+cols]:0;
      out[o]=(keep?src[o] && w && e && n && s:src[o] || w || e || n || s)?1:0;
    }
    return out;
  };
  let m=mask;
  for (let r=0;r<k;r++) m=pass(m,true);
  for (let r=0;r<k;r++) m=pass(m,false);
  return m.map((v,o)=>v && mask[o]);
}
function componentsPlain(mask,cols,rows,step,{min=4,diagonal=true,origin=[0,0]}={}) {
  const seen=new Uint8Array(mask.length),out=[];
  for (let s=0;s<mask.length;s++) {
    if (!mask[s] || seen[s]) continue;
    const cells=[],stack=[s];seen[s]=1;
    while (stack.length) {
      const o=stack.pop(),i=o%cols,j=(o-i)/cols;
      cells.push(o);
      for (let dj=-1;dj<=1;dj++) for (let di=-1;di<=1;di++) {
        if (!di && !dj || !diagonal && di && dj) continue;
        const a=i+di,b=j+dj,q=b*cols+a;
        if (a>=0 && b>=0 && a<cols && b<rows && mask[q] && !seen[q]) {seen[q]=1;stack.push(q);}
      }
    }
    if (cells.length>=min) out.push(describe(cells,cols,step,origin));
  }
  return out.sort((a,b)=>b.area-a.area);
}

test('opening a mask by words gives what opening it cell by cell gives, across word edges',()=>{
  for (let t=0;t<300;t++) {
    const cols=1+Math.floor(rnd()*(t%2?300:66)),rows=1+Math.floor(rnd()*(t%3?60:5)),k=Math.floor(rnd()*4),p=.3+rnd()*.65;
    const m=new Uint8Array(cols*rows).map(()=>rnd()<p?1:0);
    assert.deepEqual(openMask(m,cols,rows,k),openPlain(m,cols,rows,k),`${cols}x${rows} k${k}`);
  }
});

test('parts of a mask: the same cells in the same order, and those over max left out',()=>{
  for (let t=0;t<200;t++) {
    const cols=2+Math.floor(rnd()*70),rows=2+Math.floor(rnd()*70),p=.35+rnd()*.5,m=new Uint8Array(cols*rows).map(()=>rnd()<p?1:0);
    const min=1+Math.floor(rnd()*20),max=min+Math.floor(rnd()*300),diagonal=rnd()<.5,origin=[-rnd()*40,-rnd()*40];
    const plain=componentsPlain(m,cols,rows,.8,{min,diagonal,origin});
    assert.deepEqual(components(m,cols,rows,.8,{min,diagonal,origin}),plain);
    assert.deepEqual(components(m,cols,rows,.8,{min,max,diagonal,origin}),plain.filter(c=>c.cells.length<=max));
  }
});

test('the k-th smallest is what a sort puts there, ties and all',()=>{
  for (let t=0;t<500;t++) {
    const len=1+Math.floor(rnd()*3000),list=new Float32Array(len).map(()=>rnd()<.3?70+Math.floor(rnd()*10):70+rnd()*180),sorted=Float32Array.from(list).sort();
    for (const k of [0,Math.floor(len*.7),len-1]) assert.equal(kth(Float32Array.from(list),k),sorted[k]);
  }
});

test('inside a shape: holes cut out, no holes or null holes alike',()=>{
  const outer=[[0,0],[10,0],[10,10],[0,10]],hole=[[3,3],[6,3],[6,6],[3,6]];
  assert.equal(insideShape(5,5,{outer}),true);
  assert.equal(insideShape(5,5,{outer,holes:null}),true);
  assert.equal(insideShape(5,5,{outer,holes:[hole]}),false);
  assert.equal(insideShape(8,8,{outer,holes:[hole]}),true);
  assert.equal(insideShape(12,5,{outer,holes:[]}),false);
});

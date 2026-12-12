import test from 'node:test';
import assert from 'node:assert/strict';
import {doubleBand} from './imagery.js';

test('infrared enlargement matches bilinear sampling with clamped edges and one rounding step',()=>{
  for (const [n,offset] of [[1,0],[2,0],[13,0],[31,1],[32,4]]) {
    const data=new Uint8ClampedArray(new ArrayBuffer(n*n*4+offset),offset);
    let seed=17;
    for (let i=0;i<data.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      data[i]=offset?seed>>>24:i*37%256;
    }
    const sample=(x,y,c)=>data[(Math.max(0,Math.min(n-1,y))*n+Math.max(0,Math.min(n-1,x)))*4+c];
    const expected=new Uint8ClampedArray(data.length*4);
    for (let z=0;z<2*n;z++) for (let x=0;x<2*n;x++) {
      const u=x/2-.25,v=z/2-.25,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
      for (let c=0;c<4;c++) {
        const row=y=>sample(i,y,c)*(1-a)+sample(i+1,y,c)*a;
        expected[(z*2*n+x)*4+c]=row(j)*(1-b)+row(j+1)*b;
      }
    }
    assert.deepEqual(doubleBand(data,n),expected);
  }
});

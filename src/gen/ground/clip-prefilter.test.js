// Rings left out by their boxes change nothing: subtract and intersect give the same rings, point for point, with and without.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from './clip.js';

function random(seed) {
  let s=seed;
  return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
}
function blob(next,cx,cy,size) {
  const n=3+Math.floor(next()*12),ring=[];
  for (let i=0;i<n;i++) {const a=i/n*Math.PI*2,r=size*(.4+next()*.6);ring.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}
  return {outer:ring};
}
// Shapes spread over a tile and its halo, as the ground cuts them; some far apart, some overlapping.
const region=(next,n,spread,size)=>clip.polygonRegion(Array.from({length:n},()=>blob(next,(next()-.5)*spread,(next()-.5)*spread,size*(.2+next()))));

test('subtract and intersect are the same with and without the box filter', () => {
  const next=random(7);
  for (let k=0;k<200;k++) {
    const a=region(next,1+Math.floor(next()*6),next()<.5?60:380,next()*40+2),b=region(next,1+Math.floor(next()*20),380,next()*30+1);
    const x=(next()-.5)*300,y=(next()-.5)*300,s=2+next()*60,rect=clip.rectRegion([x,y,x+s,y+s]);
    clip.prefilter(false);
    const want=[clip.subtract(a,b),clip.intersect(a,b),clip.intersect(b,rect),clip.subtract(rect,a,b)];
    clip.prefilter(true);
    const got=[clip.subtract(a,b),clip.intersect(a,b),clip.intersect(b,rect),clip.subtract(rect,a,b)];
    assert.deepEqual(got,want,`case ${k}`);
  }
});

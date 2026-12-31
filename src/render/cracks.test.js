import test from 'node:test';
import assert from 'node:assert/strict';
import {CRACKS,crackLines,layCracks} from './cracks.js';

test('a crack keeps to its lane and ends short of its stretch, so the next strip may begin anywhere',()=>{
  for (let s=0;s<CRACKS.strips;s++) {
    const {main,links,seam}=crackLines(s);
    assert.deepEqual(crackLines(s),{main,links,seam});
    // The joint runs through: it ends where it began, and its threads stay beside it.
    assert.ok(Math.abs(seam[0][0][0]-seam[0].at(-1)[0])<.04 && seam[0][0][1]===0 && Math.abs(seam[0].at(-1)[1]-CRACKS.long)<.04);
    for (const [u] of seam.flat()) assert.ok(Math.abs(u)<CRACKS.reach);
    assert.ok(main.length>1 && links.length>5);
    for (const [,v] of main.flat()) assert.ok(v>.3 && v<CRACKS.long-.3);
    for (const [u] of [...main,...links].flat()) assert.ok(Math.abs(u)<CRACKS.wide/2+.2);
  }
});

test('the picture is mostly sound pavement, with every kind of crack in it',()=>{
  const work=layCracks();
  let step=work.next();
  while (!step.done) step=work.next();
  const px=step.value,n=CRACKS.n,share=k=>{let c=0;for (let i=k;i<px.length;i+=4) if (px[i]>230) c++;return c/(n*n);};
  assert.equal(px.length,n*n*4);
  assert.ok(share(0)>.002 && share(0)<.03 && share(1)>.002 && share(1)<.03 && share(2)>.005 && share(2)<.12);
  // No crack crosses from one strip into the next.
  for (let s=0;s<CRACKS.strips;s++) for (let y=0;y<n;y+=3) assert.ok(px[(y*n+s*n/CRACKS.strips)*4]<200);
});

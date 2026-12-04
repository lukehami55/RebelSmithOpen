import test from 'node:test';
import assert from 'node:assert/strict';
import {pairUp,readAisles,straightRuns} from './aisles.js';
import {accessibleCount} from './plan.js';
import {CHUNK} from './field.js';

// A painted lot along an aisle on z=0 from x=0 to 60: rows each side, lines every `pitch` metres, slanted by `shear`.
function lot({pitch=2.7,shear=0,phase=.4,front=3.6,depth=5.4}={}) {
  const k=CHUNK*2,chunks=new Map();
  return {chunk(cx,cz) {
    const key=cx+','+cz;
    if (chunks.has(key)) return chunks.get(key);
    const hard=new Uint8Array(CHUNK*CHUNK).fill(1),contrast=new Float32Array(k*k);
    for (let j=0;j<k;j++) for (let i=0;i<k;i++) {
      const x=cx*CHUNK+(i+.5)/2,z=cz*CHUNK+(j+.5)/2,v=Math.abs(z);
      if (v<front || v>front+depth || x<0 || x>60) continue;
      const t=x-shear*(v-front),d=((t-phase)/pitch%1+1)%1;
      contrast[j*k+i]=d<.05 || d>.95?2:-.3;
    }
    const c={hard,contrast};chunks.set(key,c);return c;
  }};
}
const aisle=[{id:'a',points:[[0,0],[60,0]]}],inside=()=>true;

test('straight runs break where a line turns', () => {
  assert.equal(straightRuns([[0,0],[30,0],[60,0]]).length,1);
  assert.equal(straightRuns([[0,0],[30,0],[30,30]]).length,2);
});

test('both sides of an aisle are read whole: spacing, phase and where the rows begin', () => {
  const rows=readAisles(lot(),aisle,inside);
  assert.equal(rows.length,2);
  for (const r of rows) {
    assert.ok(Math.abs(r.pitch-2.7)<.06,`pitch ${r.pitch}`);
    assert.equal(r.local,0);
    assert.ok(r.count>=19,`count ${r.count}`);
    // Stall centres sit between the painted lines.
    const s=(r.x-(r.count-1)/2*r.pitch);
    const d=((s-.4-r.pitch/2)/r.pitch%1+1)%1;
    assert.ok(d<.1 || d>.9,`phase ${d}`);
  }
});

test('slanted stalls are read as slanted, both sides leaning the way traffic runs', () => {
  const rows=readAisles(lot({shear:.58,pitch:2.7*Math.hypot(1,.58)}),aisle,inside);
  assert.equal(rows.length,2);
  for (const r of rows) assert.equal(Math.abs(r.local),.58);
  assert.equal(rows[0].local,rows[1].local);
});

test('rows read from two lanes that meet nose to nose share one head line', () => {
  const a={x:0,z:6.4,nx:0,nz:1,ux:1,uz:0,count:10,pitch:2.7,deep:5.5,local:0},b={x:0,z:11,nx:0,nz:-1,ux:1,uz:0,count:10,pitch:2.7,deep:5.5,local:0};
  pairUp([a,b]);
  assert.ok(Math.abs(a.z+a.deep/2-(b.z-b.deep/2))<1e-9);
});

test('accessible stalls follow the ADA table', () => {
  assert.deepEqual([10,30,100,150,300,600,1200].map(accessibleCount),[1,2,4,5,7,12,22]);
});

test('halves of a module end up on one set of lines', () => {
  const a={x:1.1,z:6.4,nx:0,nz:1,ux:1,uz:0,count:10,pitch:2.7,deep:5.5,local:0,score:.3},b={x:0,z:11,nx:0,nz:-1,ux:-1,uz:0,count:9,pitch:2.72,deep:5.5,local:0,score:.1};
  pairUp([a,b]);
  const centres=r=>Array.from({length:r.count},(_,k)=>r.x+r.ux*(k+.5-r.count/2)*r.pitch);
  const A=centres(a);
  for (const x of centres(b)) assert.ok(A.some(y=>Math.abs(x-y)<1e-6) || Math.min(...A.map(y=>Math.abs(x-y)))<1e-6 || ((x-A[0])/2.7%1+1)%1<1e-6 || ((x-A[0])/2.7%1+1)%1>1-1e-6,`${x}`);
});

test('rows nose to nose share a stripe midway between their heads; hatch and the access sign paint', async () => {
  const {paintLot}=await import('./paint.js'),calls=[],paint={polygon:(o,dx,dz,shape)=>calls.push({o,dx,dz,shape})};
  const row=(z,fz,n=3)=>Array.from({length:n},(_,k)=>({x:k*2.7,z,fx:0,fz,ux:1,uz:0,pitch:2.7,depth:5.4}));
  const a=row(0,1),b=row(6.4,-1);
  a[0].kind='hatch';a[1].kind='accessible';
  paintLot(paint,[...a,...b]);
  // Heads at 2.7 and 3.7: the stripe lies along the row at 3.2.
  const stripes=calls.filter(c=>c.dx===1 && c.dz===0 && Math.abs(c.o[1]-3.2)<1e-6);
  assert.equal(stripes.length,3);
  assert.ok(calls.length>20);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshBuilder} from '../../core/packets.js';
import {BAY,TOP,guardForm,guardBay,guardEnd,tube,upright,wBeam} from './guard-rail.js';

const mesh=()=>new MeshBuilder('bridgeSteel',{color:true});
/** Every triangle faces the way its corners' normals say. */
function sound(m) {
  for (let k=0;k<m.i.length;k+=3) {
    const [a,b,c]=[0,1,2].map(j=>m.p.slice(m.i[k+j]*3,m.i[k+j]*3+3)),u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
    if (l<1e-9) continue;
    const at=m.n.slice(m.i[k]*3,m.i[k]*3+3);
    assert.ok((n[0]*at[0]+n[1]*at[1]+n[2]*at[2])/l>.2,`triangle ${k/3} faces away`);
  }
}
test('every face of the piece looks out, whichever side of the road it stands on',()=>{
  for (const [rail,post,every] of [['w','steel',2],['w','timber',2],['w','weak',1],['box','weak',1]]) for (const [b,f] of [[[BAY,0,0],[0,1]],[[BAY,0,0],[0,-1]],[[0,.3,BAY],[1,0]],[[0,.3,-BAY],[1,0]]]) {
    const m=mesh(),l=Math.hypot(b[0],b[2]),run=[b[0]/l,b[2]/l];
    guardBay(m,[0,0,0],b,f,f,{rail,post,every});sound(m);
    for (const facing of [true,false]) {const e=mesh();guardEnd(e,[0,0,0],f,run,{rail,post,every},facing);sound(e);}
  }
});
test('a box shows its outside',()=>{
  const m=mesh();upright(m,[0,0,0],[0,1],{w:1,d:1,y0:0,y1:1,color:[1,1,1]});sound(m);
  for (let k=0;k<m.p.length;k+=3) assert.ok((m.p[k]*m.n[k]+(m.p[k+1]-.5)*m.n[k+1]+m.p[k+2]*m.n[k+2])>0);
});
test('a tube shows its outside either way it runs',()=>{
  for (const b of [2,-2]) for (const f of [[0,1],[0,-1]]) {
    const m=mesh();tube(m,[0,0,0],[b,0,0],f,f,{ta:.5,tb:.5,h:1,d:1});
    for (let k=0;k<m.p.length;k+=3) assert.ok(m.p[k+1]*m.n[k+1]+m.p[k+2]*m.n[k+2]>0);
  }
});
test('the board on the head looks at the driver',()=>{
  for (const run of [[1,0],[-1,0]]) for (const f of [[0,1],[0,-1]]) {
    const m=mesh();guardEnd(m,[0,0,0],f,run,{rail:'w',post:'steel',every:2},true);
    let seen=0;for (let k=0;k<m.p.length;k+=3) if (m.c[k]>.7) {seen++;assert.ok(m.n[k]*run[0]<-.9);}
    assert.ok(seen>=12);
  }
});
test('the beam is a W 312 mm high and 83 mm deep toward the traffic',()=>{
  const m=mesh();wBeam(m,[0,0,0],[BAY,0,0],[0,1],[0,1]);
  const y=m.p.filter((v,k)=>k%3===1),z=m.p.filter((v,k)=>k%3===2);
  assert.ok(Math.abs(Math.max(...y)-TOP)<1e-9 && Math.abs(Math.max(...y)-Math.min(...y)-.312)<1e-9);
  assert.ok(Math.max(...z)>.08 && Math.min(...z)>-.001);
});
test('a road has one form along all its length, box beams only where states set them',()=>{
  const road={name:'State Route 9',rank:6};
  assert.deepEqual(guardForm(27,road),guardForm(27,{...road}));
  for (const state of [27,48,6,12]) for (const name of ['A','B','C','D','E']) assert.equal(guardForm(state,{name,rank:8}).rail,'w');
  assert.equal(guardForm(56,road).rail,'box');assert.equal(guardForm(36,{rank:9,freeway:true}).rail,'box');
  assert.equal(guardForm(9,road).post,'weak');assert.equal(guardForm(undefined,{}).rail,'w');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {blocks} from '../horizon.js';
import {outlined,rooftop,within} from './far-outline.js';

const L=[[0,0],[60,0],[60,20],[20,20],[20,50],[0,50]],box=[0,0,60,50],b={id:'a',outer:L,box,area:60*20+20*30,height:30,minHeight:0,kind:'office'},flat=()=>10;
const normalOf=(P,i)=>{const p=k=>[P[i+k*3],P[i+k*3+1],P[i+k*3+2]],[a,c,d]=[p(0),p(1),p(2)],u=c.map((v,k)=>v-a[k]),w=d.map((v,k)=>v-a[k]);return [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];};

test('a building has its own outline from afar, whichever way round it is drawn, and every wall faces outward',()=>{
  for (const outer of [L,[...L].reverse()]) {
    const [part]=blocks([{...b,outer}],flat,{centerLat:41,centerLon:-88},[],null,2),{position:P,face:F}=part;
    assert.equal(F.length,P.length/3*4);
    let walls=0,roof=0;
    for (let i=0;i<P.length;i+=9) {
      const n=normalOf(P,i),l=Math.hypot(...n),mid=[0,1,2].map(k=>(P[i+k]+P[i+3+k]+P[i+6+k])/3);
      if (F[i/3*4+3]) {
        walls++;
        assert.ok(within([mid[0]-n[0]/l*.5,mid[2]-n[2]/l*.5],L) && !within([mid[0]+n[0]/l*.5,mid[2]+n[2]/l*.5],L),'outward');
        assert.equal(F[i/3*4+3],320); // 30 m and the 2 m of its foot
      } else if (Math.abs(mid[1]-40)<.01) {roof+=l/2;assert.ok(n[1]>0,'the roof looks up');}
    }
    assert.equal(walls,12);assert.ok(Math.abs(roof-b.area)<1);
  }
});
test('a court stays open, a hopeless ring is left to its box',()=>{
  const o=outlined({outer:[[0,0],[50,0],[50,50],[0,50]],holes:[[[15,15],[35,15],[35,35],[15,35]]]});
  assert.equal(o.walls.length,8);
  assert.ok(Math.abs(o.roof.reduce((s,[a,c,d])=>s+Math.abs((c[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(c[1]-a[1]))/2,0)-2100)<1);
  assert.equal(outlined({outer:[[0,0],[40,40],[40,0],[0,40]]}),null);
});
test('what stands on a roof stands on it, clear of its edges and of each other',()=>{
  const o=outlined(b);let most=0;
  for (let seed=1;seed<200;seed++) {
    const list=rooftop(b,o,30,seed*7919);most=Math.max(most,list.length);
    for (const q of list) assert.ok(within([q.x,q.z],o.rings[0]));
    list.forEach((q,i)=>list.slice(0,i).forEach(r=>assert.ok(Math.hypot(q.x-r.x,q.z-r.z)>Math.max(q.u,q.v))));
  }
  assert.ok(most>1);
});
test('without facades the far town is as it was',()=>{
  const [a]=blocks([b],flat,{centerLat:41,centerLon:-88});
  assert.equal(a.face,undefined);assert.equal(a.position.length,90);
  assert.equal(blocks([b],flat,{centerLat:41,centerLon:-88},[],null,1)[0].position.length,90);
});

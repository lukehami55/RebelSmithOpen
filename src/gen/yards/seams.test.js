import test from 'node:test';
import assert from 'node:assert/strict';
import {yardPlan} from './index.js';
import {within} from './seams.js';

const box=(id,x0,z0,x1,z1)=>({id,outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1],area:(x1-x0)*(z1-z0),minHeight:0});
const street=z=>({cls:'residential',points:[[-400,z],[600,z]],box:[-400,z,600,z],width:8});
/** Two rows back to back across the seam at x=128, seen by the tile west of it (0) or east of it (1), each with returns of its own. */
function side(k,{biome='midwest',shift=0,turn=0}={}) {
  const homes=[];
  for (let i=0;i<16;i++) {const x=-46+shift+i*22,j=(i*7%5)*.6-1.2,p=(i*3%5)*.6-1.2;homes.push(box(`n${i}`,x,-30+j,x+12,-18+j),box(`s${i}`,x+4,14+p,x+16,26+p));}
  const bounds=[-128+256*k,-128,128+256*k,128],padded=bounds.map((v,i)=>i<2?v-64:v+64),near=homes.filter(h=>h.box[0]<padded[2] && h.box[2]>padded[0]);
  const w=bounds[0]-48,car=new Uint8Array(352*352);
  for (let i=0;i<car.length;i++) if ((i*7919+k*104729+turn)%97<14) car[i]=3;
  return {key:`${k},0`,bounds,padded,region:{biome,lat:40,lon:-90},imagery:null,rawHeight:()=>5,height:()=>5,lidar:{vehicles:{bounds:[w,-176,w+352,176],step:1,cols:352,rows:352,car},stats:{density:3},sheds:[]},
    vectors:{nearBuildings:near,buildings:near,roads:[street(-48),street(44)],paths:[],rails:[],water:[],pitches:[],parking:[],playgrounds:[],golf:[],pools:[],land:[],landmarks:[]}};
}

test('two tiles side by side say the same of every yard both can see, whatever returns each of them read',()=>{
  let fenced=0,open=0;
  for (const biome of ['midwest','south','plains','florida','texas']) for (let shift=0;shift<22;shift+=5.5) {
    const [a,b]=[0,1].map(k=>{const y=yardPlan(side(k,{biome,shift,turn:shift*31}));return {y,runs:y.fences(),by:new Map(y.houses.map(h=>[h.id,h]))};});
    let shared=0;
    for (const h of a.y.houses) {
      const g=b.by.get(h.id);
      if (!h.mine || !g?.mine) continue;
      shared++;fenced+=h.fenced;open+=!h.fenced;
      assert.equal(h.fenced,g.fenced,h.id);assert.equal(h.closed,g.closed);assert.equal(h.style,g.style);
      if (h.rearLine) for (const e of ['a','b']) assert.ok(Math.hypot(h.rearLine[e][0]-g.rearLine[e][0],h.rearLine[e][1]-g.rearLine[e][1])<1e-6);
    }
    assert.ok(shared>=4,`${shared} homes at the seam`);
    // Every panel that reaches the seam is met there by one from the other side.
    // Runs with a gate stay whole; of those each tile builds the panels whose middle is its own.
    const spans=(t,k)=>t.runs.flatMap(r=>r.spans).filter(s=>(s.a[0]+s.b[0])/2>=128===(k===1)),ends=(t,k)=>spans(t,k).flatMap(s=>[s.a,s.b]).filter(p=>Math.abs(p[0]-128)<.01);
    for (const [t,k] of [[a,0],[b,1]]) for (const r of t.runs) if (!r.gates.length) for (const s of r.spans) assert.ok(k?Math.min(s.a[0],s.b[0])>127.99:Math.max(s.a[0],s.b[0])<128.01);
    const west=ends(a,0),east=ends(b,1);
    assert.equal(west.length,east.length);
    for (const p of west) assert.ok(east.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<.01));
  }
  assert.ok(fenced>10 && open>10,`${fenced} fenced, ${open} open`);
});

test('a run is cut at the very edge of the tile',()=>{
  const b=[0,0,10,10];
  assert.deepEqual(within([[2,2],[8,2]],b),[[2,2],[8,2]]);
  assert.equal(within([[12,2],[18,2]],b),null);
  const [p,q]=within([[-5,5],[15,5]],b);
  assert.ok(Math.abs(p[0])<.001 && Math.abs(q[0]-10)<.001 && p[0]>=0 && q[0]>=10);
});

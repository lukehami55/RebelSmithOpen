import test from 'node:test';
import assert from 'node:assert/strict';
import {mappedBend,concentric} from './radial.js';
import {angledBanks} from './bands.js';
import {paintLot,paintRows} from './paint.js';
import {layGrid,slotOf} from './lay-grid.js';
import {corners,collide} from './stalls.js';

const box=[-140,-140,140,140];
const lot={mapped:true,box,polys:[{box,outer:[[-140,-140],[140,-140],[140,140],[-140,140]]}]};
const arc=r=>({cls:'service',service:'parking_aisle',box,points:Array.from({length:14},(_,i)=>{
  const a=i*.09-.6;return [r*Math.cos(a),r*Math.sin(a)];
})});
const photo=lit=>({
  color(x,z,out=[0,0,0]) {out.fill(lit(x,z)?143:125);return out;},
  ndvi:()=>-.1,
});
const near=(p,q)=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6);
const dist=(x,p)=>Math.abs(x-p*Math.round(x/p));

test('three continuous mapped bends need paint and adjacent lanes at module spacing',()=>{
  const roads=[arc(54),arc(72),arc(90)];
  assert.equal(concentric(lot,[roads[0]]),null);
  assert.equal(concentric(lot,[arc(38),arc(72),arc(104)]),null);
  const family=concentric(lot,roads);
  assert.equal(family.modules.length,2);
  assert.ok(Math.hypot(family.C.x,family.C.z)<1e-5);
  assert.equal(mappedBend({alpha:Math.PI/2},lot,roads,photo(()=>false)),null);
});

test('radial bays share dividers all the way to the spine and paint them once',()=>{
  const im=photo((x,z)=>{
    const r=Math.hypot(x,z),a=Math.atan2(z,x);
    return [63,81].some(s=>Math.abs(r-s)<.26 || Math.abs(r-s)<5.5 && dist(a*s,2.75)<.27);
  });
  const g=mappedBend({alpha:Math.PI/2},lot,[arc(54),arc(72),arc(90)],im);
  assert.ok(g?.rows.length>=4);
  const [first,second]=g.rows;
  const [p,q]=first.stalls;
  const t=second.stalls[0];
  assert.ok(p.fx*q.fx+p.fz*q.fz<.9999);
  assert.ok(Math.abs(p.pitch-2.75)<.25);
  near(p.kitQuad[1],q.kitQuad[0]);near(p.kitQuad[2],q.kitQuad[3]);
  near(p.kitQuad[0],t.kitQuad[0]);near(p.kitQuad[1],t.kitQuad[1]);
  assert.ok(!collide(corners(p,.01),corners(q,.01)));
  const marks=[];
  paintLot({polygon:(...args)=>marks.push(args)},[p,q,t]);
  assert.equal(marks.length,7);
});

test('paint and slot positions use one measured pitch and phase per double',()=>{
  const h={head:1,module:0,v0:0,v1:5.5,read:{phase:.43,pitch:2.85}};
  const grid={c:1,s:0,pitch:2.74,phase:0,depth:5.5,alpha:Math.PI/2,halves:[h]};
  const {rows}=layGrid(grid,lot,{window:[-40,-40,40,40],open:()=>true,green:()=>false,building:()=>false,cut:()=>false,claims:()=>true});
  const p=rows[0].stalls.find(p=>p.k===1),q=slotOf(grid,h,1);
  assert.equal(p.pitch,2.85);
  assert.equal(p.x,q.x);
  const stripes=[];
  paintRows({polygon:o=>stripes.push(o)},[{grid,half:0,k0:1,k1:1,stalls:[p]}]);
  near(stripes[0],[p.x-p.pitch/2,p.z]);near(stripes[1],[p.x+p.pitch/2,p.z]);
});

test('an angled apron needs repeated rows and a common width, not one striped edge',()=>{
  const a=20*Math.PI/180,pitch=2.8/Math.cos(a);
  const painted=rows=>photo((x,z)=>rows.some(([v,dir])=>Math.abs(z-v)<2.45 && dist(x-dir*(z-v)*Math.tan(a),pitch)<.25));
  assert.deepEqual(angledBanks(painted([[7,1]]),0,0,48,0,44),[]);
  const rows=angledBanks(painted([[7,1],[19,-1],[25,-1],[37,1]]),0,0,48,0,44);
  assert.ok(rows.length>=3);
  assert.ok(rows.every(r=>r.stalls.every(p=>p.angled && Math.abs(p.pitch-pitch)<.14)));
});

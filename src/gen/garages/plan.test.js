import test from 'node:test';
import assert from 'node:assert/strict';
import {DEPTH,PITCH,SLAB,SPANDREL,bayStalls,endY,flatStalls,garageTop,groundReach,planFlat,planGarage,rampY} from './plan.js';

const rect=(L,W)=>[[-L/2,-W/2],[L/2,-W/2],[L/2,W/2],[-L/2,W/2]];

test('small or narrow footprints stay closed shells', () => {
  assert.equal(planGarage(rect(30,36)),null);
  assert.equal(planGarage(rect(70,22)),null);
});

test('the drive through the street door clears the core, columns and ticket reader', async()=>{
  const {Sink}=await import('../buildings/mesh.js'),{frame}=await import('../buildings/poly.js');
  const {layoutOf,buildGarage}=await import('./build.js'),{meets}=await import('../../world/clearance.js');
  for (const [l,w] of [[32,12],[42,16],[40,23],[68,30],[64,36],[90,52]]) {
    const f=frame(0,0,.37),ring=rect(l,w).map(q=>f.world(...q));
    const p={b:{levels:3},reg:{ring,frame:f}},tile={vectors:{roads:[]},rawHeight:()=>0},sink=new Sink();
    const {g,f:axis}=layoutOf(p,tile),d=g.entrance,[x,z]=axis.world(d.u+2.2,d.v);
    assert.ok(d.width>=4.7);
    const lane={x,z,ux:axis.c,uz:axis.s,hu:3,hv:d.width/2-.25};
    buildGarage(sink,p,tile,0,3,[.5,.5,.5]);
    for (const c of sink.colliders) if (c.y0<2.1 && c.y1>.1)
      assert.ok(!meets(lane,c),`${l}x${w} blocked by ${c.kind}`);
  }
});

test('laps meet the flat ends: one lap climbs one storey and every deck is reached', () => {
  const g=planGarage(rect(64,36),{levels:4});
  const a=g.u0+g.end,z=g.u1-g.end;
  for (let k=0;k<g.levels;k++) {
    assert.ok(Math.abs(rampY(g,0,k,a)-endY(g,0,k))<1e-9);
    assert.ok(Math.abs(rampY(g,0,k,z)-endY(g,1,k))<1e-9);
    assert.ok(Math.abs(rampY(g,1,k,z)-endY(g,1,k))<1e-9);
    assert.ok(Math.abs(rampY(g,1,k,a)-endY(g,0,k+1))<1e-9);
  }
  // The top flat end is the roof deck.
  assert.ok(Math.abs(endY(g,0,g.levels)-g.levels*g.fh)<1e-9);
});

test('headroom over every deck and a gentle slope where cars park', () => {
  for (const [L,W,n] of [[45,32,2],[64,36,4],[120,40,7]]) {
    const g=planGarage(rect(L,W),{levels:n});
    assert.ok(g,`${L}x${W}`);
    for (let u=g.u0+g.end;u<=g.u1-g.end;u+=1) for (const b of [0,1]) for (let k=0;k+1<g.levels;k++) assert.ok(rampY(g,b,k+1,u)-SLAB-rampY(g,b,k,u)>=2.4);
    assert.ok(g.fh/2/g.run<=.067);
  }
});

test('stalls on the ground deck of the second bay keep clear of the low lap above', () => {
  const g=planGarage(rect(64,36),{levels:3}),reach=groundReach(g);
  for (const s of bayStalls(g,1,-1)) assert.ok(s.u+1.35<=reach && rampY(g,1,0,s.u+1.35)-SLAB>=2.4);
  assert.ok(bayStalls(g,0,1).length>20);
});

test('two tiles lay the same deck along the seam they share, at the same heights', async () => {
  const {floorsOf}=await import('./build.js'),{frame}=await import('../buildings/poly.js'),{planGarage}=await import('./plan.js');
  const f=frame(256,40,.3),ring=[[-35,-20],[35,-20],[35,20],[-35,20]].map(([u,v])=>f.world(u,v)),g=planGarage(ring.map(q=>f.local(...q)),{levels:3});
  const lay={g,f,floor:100,W:(u,v,y)=>{const [x,z]=f.world(u,v);return [x,100+y,z];}},p={b:{},f:{},reg:{ring,frame:f}};
  const seam=(bounds)=>{
    const m=floorsOf(lay,p,{vectors:{roads:[]}},bounds,'b:x').meshes.find(q=>q.material==='apron'),out=new Set();
    for (let k=0;k<m.position.length;k+=3) if (Math.abs(m.position[k]-256)<1e-6) out.add(`${m.position[k+1].toFixed(4)},${m.position[k+2].toFixed(3)}`);
    return out;
  };
  const a=seam([0,-256,256,256]),b=seam([256,-256,512,256]);
  assert.ok(a.size>10);
  for (const q of a) assert.ok(b.has(q),q);
});

test('a whole garage shell builds: edges, columns, cores, the door', async () => {
  const {Sink}=await import('../buildings/mesh.js'),{buildGarage}=await import('./build.js'),{frame}=await import('../buildings/poly.js');
  const f=frame(0,0,.1),ring=[[-50,-20],[50,-20],[50,20],[-50,20]].map(([u,v])=>f.world(u,v)),sink=new Sink();
  sink.own('b:x','concrete');
  assert.equal(buildGarage(sink,{b:{levels:3},f:{},massing:{storeys:3},reg:{ring,frame:f}},{vectors:{roads:[]},rawHeight:()=>100},100,3.1,[.5,.5,.5]),true);
  sink.own('');
  const out=sink.output();
  assert.ok(out.meshes.some(m=>m.material==='bldgTrim' && m.index.length>1800));
  assert.ok(out.colliders.filter(c=>c.kind==='post').length>20 && out.colliders.every(c=>c.id==='b:x'));
});

test('the horizon draws a garage as tall as its decks stand',()=>{
  for (const [levels,height] of [[0,6],[2,0],[0,7.47],[3,0],[0,12.4],[5,15]]) {
    const ring=[[0,0],[90,0],[90,40],[0,40]],g=planGarage(ring,{levels,height});
    assert.ok(Math.abs(g.levels*g.fh+SPANDREL-garageTop({levels,height,area:3600}))<1e-9,`${levels} ${height}`);
  }
});

test('too small for a ramp: level decks with every stall on an aisle and inside the outline', () => {
  assert.equal(planFlat(rect(20,14)),null);
  assert.equal(planFlat(rect(40,10)),null);
  for (const [L,W] of [[30,36],[70,22],[38,14],[45,52]]) {
    const g=planFlat(rect(L,W),{height:12});
    assert.ok(g && g.flat,`${L}x${W}`);
    assert.ok(g.rows.length>=1 && g.levels>=2);
    for (const s of flatStalls(g,1)) {
      assert.ok(s.u-PITCH/2>=g.u0 && s.u+PITCH/2<=g.u1 && s.v-DEPTH/2>=g.v0 && s.v+DEPTH/2<=g.v1);
      assert.ok(!(s.u-PITCH/2<g.core[2] && s.v-DEPTH/2<g.core[3]),'clear of the core');
    }
    // Headroom under each deck.
    assert.ok(g.fh-SLAB>=2.4);
  }
});

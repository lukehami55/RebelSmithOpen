import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createFleet} from './fleet.js';
import {STRIDE} from '../../core/packets.js';

// A garage of three decks (the lower two under another deck) and an open roof, 60 m x 35 m: two bays of two rows each, the rows of
// one bay facing across a 7 m aisle, the bays back to back; cars square to the rows (yaw 0: along +z).
function garage(id=777) {
  const rows=[2.65,14.95,20.25,32.55],cars=[];
  for (let k=0;k<3;k++) for (const v of rows) for (let u=1.35;u<60;u+=2.7) cars.push([u,k*3.1,v,0,id,4,k<2?2:1,0,.5,.5,.5,0]);
  const data=new Float32Array(cars.length*STRIDE);
  cars.forEach((c,i)=>data.set(c,i*STRIDE));
  return {count:cars.length,data};
}
// Covered cars drawn in the low and far bodies from an eye, with the rule and without.
function drawn(eye,look) {
  const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());f.rule.sight=true;
  for (const c of cars) c.hidden=false;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  camera.position.set(...eye);camera.lookAt(...look);camera.updateMatrixWorld();
  // What the low and far bodies show: a list may hold a car a little past its band, which its material dithers away whole (fleet picOf).
  const count=k=>{
    f.rule.covered=k;for (let i=0;i<40;i++) f.update(camera,0,0);
    let n=0;
    for (const t of Object.values(f.tiers)) for (const tier of ['low','far']) {
      const list=t[tier],a=list.mesh.instanceMatrix.array,b=f.bands[tier];
      for (let i=0;i<list.count;i++) {const d=Math.hypot(a[i*16+12]-eye[0],a[i*16+13]-eye[1],a[i*16+14]-eye[2]);if (d>b[0] && d<b[3]) n++;}
    }
    return n;
  };
  return {rule:count(1),none:count(3),covered:cars.filter(c=>c.under).length};
}

test('from high above, the covered cars past the first rows are left out; the rows at the open side stay',()=>{
  // 22 cars a row. Toward the eye: rows 2.65 (at the side) and 20.25 (at the slot between the back-to-back bays) can show through an
  // opening; rows 14.95 and 32.55 lie 12-15 m in, under the deck over them. The roof's 88 are not covered.
  const {rule,none}=drawn([30,180,-240],[30,0,17]);
  assert.equal(none,3*88);
  assert.equal(rule,88+2*44,`rule ${rule}`);
});
test('an eye level with the decks sees into them: every covered car within the low body is drawn',()=>{
  const {rule,none}=drawn([30,4.5,-150],[30,4.5,17]);
  assert.equal(rule,none);
});
test('past the far body start, from no higher than its ceiling, an upper covered deck (a strip over the spandrel) is left out; the ground deck is not',()=>{
  const {rule,none}=drawn([30,4.5,-400],[30,4.5,17]);
  assert.equal(none-rule,88,'the 88 cars of the deck at 3.1 m');
});
test('on the roof deck every car of its garage is drawn',()=>{
  const {rule,none}=drawn([30,8.4,17],[30,8.4,500]);
  assert.equal(rule,none);
});

test('a cell drawn whole (one block a type) gives the same instances, car for car, as drawn one by one',()=>{
  // 40 parked sedans in one 48 m cell, 300 m off: past the mid body, inside the far end (the whole-cell path).
  const rows=[];
  for (let k=0;k<40;k++) rows.push([3+(k%10)*4,0,3+Math.floor(k/10)*8,k*.1,0,4,1,0,.1+k/100,.2,.3,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((c,i)=>data.set(c,i*STRIDE));
  const f=createFleet(new THREE.Scene()),cars=f.addPacket({count:rows.length,data});
  for (const c of cars) c.hidden=false;
  cars[5].hidden=true;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  camera.position.set(24,2,-290);camera.lookAt(24,0,20);camera.updateMatrixWorld();
  f.update(camera,0,0);
  // Some sedans are drawn as coupes (fleet addPacket): every type's far list, every attribute.
  const shown=cars.filter(c=>!c.hidden),got=new Set(),key=(m,p,l,w)=>[m,p,l,w].map(a=>[...a].map(v=>v.toFixed(3)).join()).join('|');
  let n=0;
  for (const t of Object.values(f.tiers)) {
    const list=t.far,mesh=list.mesh,a=mesh.geometry.attributes;
    n+=list.count;
    for (let i=0;i<list.count;i++) got.add(key(mesh.instanceMatrix.array.slice(i*16,i*16+16),a.aPaint.array.slice(i*4,i*4+4),a.aLights.array.slice(i*4,i*4+4),a.aWear.array.slice(i*4,i*4+4)));
  }
  assert.equal(n,shown.length);
  for (const c of shown) assert.ok(got.has(key(c.matrix,[c.paint[0],c.paint[1],c.paint[2],c.who],c.lamps,c.wear)),'car missing');
});

test('under a deck, only the cars the sun can reach through the open side cast shadows',async ()=>{
  const {setCascades}=await import('../../render/cascades.js');
  // One map over everything; the sun low in the east (+x), 45 degrees up.
  const map={light:{shadow:{camera:{}}},half:1e5,x:0,y:0,w:0,behind:1e9};
  setCascades([map,{...map},{...map}],{x:0,y:0,z:1},{x:0,y:1,z:0},{x:Math.SQRT1_2,y:Math.SQRT1_2,z:0});
  try {
    const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());f.rule.sight=true;
    for (const c of cars) c.hidden=false;
    const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
    camera.position.set(30,60,-120);camera.lookAt(30,0,17);camera.updateMatrixWorld();
    const casting=k=>{
      f.rule.shade=k;for (let i=0;i<40;i++) f.update(camera,0,0);
      const at=new Set();
      for (const t of Object.values(f.tiers)) {const m=t.shadow.mesh.instanceMatrix.array;for (let i=0;i<t.shadow.count;i++) at.add(`${m[i*16+12].toFixed(2)},${m[i*16+13].toFixed(2)},${m[i*16+14].toFixed(2)}`);}
      return cars.filter(c=>at.has(`${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}`));
    };
    assert.equal(casting(0).length,cars.length,'every car casts without the rule');
    const with1=new Set(casting(1)),under=cars.filter(c=>c.under);
    for (const c of cars) if (!c.under) assert.ok(with1.has(c),'the roof deck casts');
    // The deck reaches 60.6 m east: a car's sill sees the sun under the deck over it only within ~8 m of that side (ceiling 4.95 m with margins).
    for (const c of under) if (c.x>53) assert.ok(with1.has(c),`sun-side car at ${c.x} casts`);
    for (const c of under) if (c.x<45) assert.ok(!with1.has(c),`deep car at ${c.x} does not`);
    assert.ok(under.filter(c=>!with1.has(c)).length>=8*17,'most covered cars are left out');
  } finally {setCascades([],null,null,null);}
});

test('parked cars stay on the card: a second frame from the same eye, or a step away, writes nothing; a car leaving rewrites only from its block on',()=>{
  const rows=[];
  for (let k=0;k<40;k++) rows.push([3+(k%10)*4,0,3+Math.floor(k/10)*8,k*.1,0,4,1,0,.1+k/100,.2,.3,0]);
  for (let k=0;k<20;k++) rows.push([3+(k%10)*4,0,60+Math.floor(k/10)*8,k*.1,0,4,1,0,.3,.2,.1,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((c,i)=>data.set(c,i*STRIDE));
  const f=createFleet(new THREE.Scene()),cars=f.addPacket({count:rows.length,data});
  for (const c of cars) c.hidden=false;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000),at=z=>{camera.position.set(24,2,z);camera.lookAt(24,0,40);camera.updateMatrixWorld();f.update(camera,0,0);};
  const versions=()=>Object.values(f.tiers).flatMap(t=>['near','mid','low','far'].map(k=>t[k].mesh.instanceMatrix.version));
  at(-60);
  const a=versions();
  at(-60);at(-57);
  assert.deepEqual(versions(),a,'nothing written while the eye stays near where the cells were worked out');
  // Mid bodies drawn: the rows not parked (a block that leaves its place parks its rows until they are filled or closed up).
  const drawn=()=>Object.values(f.tiers).reduce((n,t)=>{const a=t.mid.mesh.instanceMatrix.array;for (let i=0;i<t.mid.count;i++) if (a[i*16+13]>-1e4) n++;return n;},0);
  const far=drawn();
  assert.ok(far>0);
  f.remove(cars[45]);at(-57);
  assert.equal(drawn(),far-1);
});

test('kept decisions for cars under a deck are the ones made frame by frame, at every step of an eye passing the garage',()=>{
  for (const [y,z] of [[60,-260],[4.5,-200],[2,-330]]) {
    const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());f.rule.sight=true;
    for (const c of cars) c.hidden=false;
    const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
    const seen=()=>{const s=new Set();for (const t of Object.values(f.tiers)) for (const k of ['low','far']) {const a=t[k].mesh.instanceMatrix.array;for (let i=0;i<t[k].count;i++) s.add(k+a.slice(i*16+12,i*16+15).join());}return [...s].sort().join('|');};
    for (let x=-20;x<=60;x+=.5) {
      camera.position.set(x,y,z);camera.lookAt(30,0,17);camera.updateMatrixWorld();
      f.rule.keep=false;for (let i=0;i<3;i++) f.update(camera,0,0);
      const every=seen();
      f.rule.keep=true;f.update(camera,0,0);
      assert.equal(seen(),every,`eye at ${x},${y},${z}`);
    }
  }
});

test('as cells come and go, a kept list draws every car once and keeps few gaps',()=>{
  const rows=[];
  for (let c=0;c<12;c++) for (let k=0;k<(c%3+2)*4;k++) rows.push([c*48+5+(k%4)*9,0,5+Math.floor(k/4)*8,0,0,4,1,0,.5,.5,.5,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((c,i)=>data.set(c,i*STRIDE));
  const f=createFleet(new THREE.Scene()),cars=f.addPacket({count:rows.length,data});
  for (const c of cars) c.hidden=false;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  for (let x=-300;x<=900;x+=7) {
    camera.position.set(x,3,-150);camera.lookAt(x+50,0,20);camera.updateMatrixWorld();f.update(camera,0,0);
    for (const t of Object.values(f.tiers)) for (const k of ['mid','low','far']) {
      const a=t[k].mesh.instanceMatrix.array,seen=new Set();let gaps=0;
      for (let i=0;i<t[k].count;i++) {if (a[i*16+13]<-1e4) {gaps++;continue;}const key=`${a[i*16+12]},${a[i*16+14]}`;assert.ok(!seen.has(key),`car twice in ${k} at x ${x}`);seen.add(key);}
      assert.ok(gaps<=Math.max(16,t[k].count/8),`${gaps} gaps of ${t[k].count} in ${k}`);
    }
  }
});

test('a kept picture draws the cars the car-by-car pass draws, body for body, as the eye walks and turns through a lot',()=>{
  // An open lot 240 m deep: every band's start and end, and the contact shadow's reach, fall among its rows.
  const rows=[];
  for (let i=0;i<24;i++) for (let j=0;j<60;j++) rows.push([i*5-60,0,j*4,(i+j)*.3,0,4,1,0,.4,.3,.2,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((c,i)=>data.set(c,i*STRIDE));
  const f=createFleet(new THREE.Scene()),cars=f.addPacket({count:rows.length,data});
  for (const c of cars) c.hidden=false;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  const seen=()=>{
    const s=[];
    for (const [type,t] of Object.entries(f.tiers)) for (const k of ['near','mid','low','far']) {
      const a=t[k].mesh.instanceMatrix.array;
      for (let i=0;i<t[k].count;i++) if (a[i*16+13]>-1e4) s.push(type+k+a.slice(i*16+12,i*16+15).join());
    }
    return s.sort().join('|');
  };
  let n=0;
  for (let step=0;step<160;step++) {
    const z=-40+step*.9,turn=Math.sin(step/9)*1.2;
    camera.position.set(Math.sin(step/23)*20,1.6,z);camera.lookAt(camera.position.x+Math.sin(turn)*10,1.4,z+Math.cos(turn)*10);camera.updateMatrixWorld();
    f.rule.keep=false;for (let i=0;i<2;i++) f.update(camera,0,0);
    const every=seen();
    f.rule.keep=true;f.update(camera,0,0);
    assert.equal(seen(),every,`step ${step}`);
    n+=every.length;
  }
  assert.ok(n>0);
});

test('kept pictures of cells near the eye draw the covered cars the car-by-car pass draws, at every step of an eye passing the garage',()=>{
  for (const [y,z] of [[2,-100],[4.5,-120],[20,-110],[9,140],[45,-95],[35,-85],[60,-85],[50,120]]) {
    const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());f.rule.sight=true;
    for (const c of cars) c.hidden=false;
    const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
    const seen=()=>{const s=[];for (const t of Object.values(f.tiers)) for (const k of ['near','mid','low','far']) {const a=t[k].mesh.instanceMatrix.array;for (let i=0;i<t[k].count;i++) if (a[i*16+13]>-1e4) s.push(k+a.slice(i*16+12,i*16+15).join());}return s.sort().join('|');};
    let n=0;
    for (let x=-40;x<=100;x+=.5) {
      camera.position.set(x,y,z);camera.lookAt(30,0,17);camera.updateMatrixWorld();
      f.rule.keep=false;for (let i=0;i<3;i++) f.update(camera,0,0);
      const every=seen();
      f.rule.keep=true;f.update(camera,0,0);
      assert.equal(seen(),every,`eye at ${x},${y},${z}`);
      n+=every.length;
    }
    assert.ok(n>0);
  }
});

test('a kept sight-test answer is the one asked afresh, at every step of eyes passing the garage at many heights',()=>{
  let kept=0;
  for (const [y,z] of [[2,-150],[4.5,-200],[20,-110],[45,-95],[60,-260],[6.5,-300],[9,140],[30,220]]) {
    const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());f.rule.sight=true;
    for (const c of cars) c.hidden=false;
    const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
    const seen=()=>{const s=[];for (const t of Object.values(f.tiers)) for (const k of ['low','far']) {const a=t[k].mesh.instanceMatrix.array;for (let i=0;i<t[k].count;i++) if (a[i*16+13]>-1e4) s.push(k+a.slice(i*16+12,i*16+15).join());}return s.sort().join('|');};
    f.rule.keep=false;
    for (let x=-60;x<=120;x+=.25) {
      camera.position.set(x,y+Math.sin(x/7)*.6,z);camera.lookAt(30,0,17);camera.updateMatrixWorld();
      f.rule.shutKept=false;for (let i=0;i<3;i++) f.update(camera,0,0);
      const fresh=seen();
      f.rule.shutKept=true;const k0=f.stats.shutKept;f.update(camera,0,0);kept+=f.stats.shutKept-k0;
      assert.equal(seen(),fresh,`eye at ${x},${y},${z}`);
    }
  }
  assert.ok(kept>1000,`answers kept ${kept}`);
});

test('a far cell kept with its covered cars decided each frame draws what the car-by-car pass draws, as those decisions flip',()=>{
  let made=0;
  for (const [y,z] of [[90,-190],[110,-210],[70,-170],[100,200]]) {
    const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());f.rule.sight=true;
    for (const c of cars) c.hidden=false;
    const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
    const seen=()=>{const s=[];for (const t of Object.values(f.tiers)) for (const k of ['low','far']) {const a=t[k].mesh.instanceMatrix.array;for (let i=0;i<t[k].count;i++) if (a[i*16+13]>-1e4) s.push(k+a.slice(i*16+12,i*16+15).join());}return s.sort().join('|');};
    for (let x=-60;x<=120;x+=.5) {
      camera.position.set(x,y,z);camera.lookAt(30,0,17);camera.updateMatrixWorld();
      f.rule.keep=false;for (let i=0;i<3;i++) f.update(camera,0,0);
      const every=seen();
      f.rule.keep=true;const m0=f.stats.liveMade;f.update(camera,0,0);made+=f.stats.liveMade-m0;
      assert.equal(seen(),every,`eye at ${x},${y},${z}`);
    }
  }
  assert.ok(made>20,`live blocks made ${made}`);
});

test('without the sight test every covered car within the low and far bodies is drawn but the strip, and kept pictures still draw what the car-by-car pass draws',()=>{
  let more=0;
  for (const [y,z] of [[2,-150],[45,-95],[90,-190],[4.5,-260],[60,-330],[9,140]]) {
    const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());
    for (const c of cars) c.hidden=false;
    const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
    const seen=()=>{const s=[];for (const t of Object.values(f.tiers)) for (const k of ['low','far']) {const a=t[k].mesh.instanceMatrix.array;for (let i=0;i<t[k].count;i++) if (a[i*16+13]>-1e4) s.push(k+a.slice(i*16+12,i*16+15).join());}return s.sort().join('|');};
    for (let x=-40;x<=100;x+=1) {
      camera.position.set(x,y,z);camera.lookAt(30,0,17);camera.updateMatrixWorld();
      f.rule.keep=false;for (let i=0;i<3;i++) f.update(camera,0,0);
      const every=seen();
      f.rule.keep=true;f.update(camera,0,0);
      assert.equal(seen(),every,`eye at ${x},${y},${z}`);
      // The sight test only ever leaves cars out: without it the same cars are drawn and more.
      f.rule.sight=true;f.rule.keep=false;for (let i=0;i<3;i++) f.update(camera,0,0);
      const tested=seen().split('|').filter(Boolean),all=new Set(every.split('|'));
      for (const k of tested) assert.ok(all.has(k),`${k} drawn with the sight test, not without, from ${x},${y},${z}`);
      if (all.size>tested.length) more++;
      f.rule.sight=false;
    }
  }
  assert.ok(more>50,`views where more is drawn: ${more}`);
});

test('near cells cast as one block: every shadow map gets the same casters within its box and reach as when each car chose its map',async ()=>{
  const {setCascades}=await import('../../render/cascades.js');
  const rows=[];
  for (let i=0;i<24;i++) for (let j=0;j<60;j++) rows.push([i*5-60,0,j*4,(i+j)*.3,0,4,1,0,.4,.3,.2,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((c,i)=>data.set(c,i*STRIDE));
  const f=createFleet(new THREE.Scene()),cars=f.addPacket({count:rows.length,data});
  for (const c of cars) c.hidden=false;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  // A sun straight above: light space is (x, z), depth is y. Three maps about a point that moves with the eye.
  const maps=(x,z)=>[{x,y:z,half:22,w:50,behind:1e4},{x,y:z,half:70,w:50,behind:1e4},{x,y:z,half:220,w:50,behind:1e4}];
  const R=26,inReach=(m,p)=>Math.abs(p[0]-m.x)<=m.half+R && Math.abs(p[2]-m.y)<=m.half+R;
  const casters=(f,k,mp)=>{
    const s=new Set(),lists=[[f=>f.shadow,k===0],...[0,1,2].map(q=>[f=>f.shades[q],k>=1 && k>=q])];
    for (const t of Object.values(f.tiers)) for (const [get,on] of lists) {if (!on) continue;const l=get(t),a=l.mesh.instanceMatrix.array;
      for (let i=0;i<l.count;i++) if (a[i*16+13]>-1e4) {const p=[a[i*16+12],a[i*16+13],a[i*16+14]];if (inReach(mp[k],p)) s.add((l===t.shadow?'low':'far')+p.join());}}
    return [...s].sort().join('|');
  };
  let extra=0,steps=0;
  for (let s=0;s<200;s+=2.5) {
    const ex=-10+Math.sin(s/30)*20,ez=s-20;
    camera.position.set(ex,1.6,ez);camera.lookAt(ex,1.4,ez+10);camera.updateMatrixWorld();
    const mp=maps(ex,ez);setCascades(mp.map(m=>({...m,light:{shadow:{camera:{}}}})),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0));
    f.rule.cellCasts=false;for (let i=0;i<2;i++) f.update(camera,0,0);
    const each=[0,1,2].map(k=>casters(f,k,mp)),allEach=Object.values(f.tiers).reduce((n,t)=>n+t.shadow.count,0);
    f.rule.cellCasts=true;for (let i=0;i<2;i++) f.update(camera,0,0);
    for (let k=0;k<3;k++) assert.equal(casters(f,k,mp),each[k],`map ${k}, eye at ${ex.toFixed(1)},${ez}`);
    let rowsNow=0;for (const t of Object.values(f.tiers)) {const a=t.shadow.mesh.instanceMatrix.array;for (let i=0;i<t.shadow.count;i++) if (a[i*16+13]>-1e4) rowsNow++;}
    if (rowsNow>allEach) extra++;
    steps++;
  }
  setCascades([],null,null,null);
  assert.ok(extra>steps/2,`block casting drew more (out-of-reach) casters on ${extra} of ${steps} steps`);
});

test('a kept list whose blocks leave with none arriving draws them no more',()=>{
  const rows=[];
  for (let i=0;i<10;i++) for (let j=0;j<10;j++) rows.push([i*5,0,j*5+200,0,0,4,1,0,.4,.3,.2,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((c,i)=>data.set(c,i*STRIDE));
  const f=createFleet(new THREE.Scene()),cars=f.addPacket({count:rows.length,data});
  for (const c of cars) c.hidden=false;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  const drawn=()=>{let n=0;for (const t of Object.values(f.tiers)) for (const k of ['near','mid','low','far']) {const a=t[k].mesh.instanceMatrix.array;for (let i=0;i<t[k].count;i++) if (a[i*16+13]>-1e4) n++;}return n;};
  camera.position.set(20,2,0);camera.lookAt(20,0,220);camera.updateMatrixWorld();
  for (let i=0;i<3;i++) f.update(camera,0,0);
  assert.ok(drawn()>0);
  // Step away until every cell is past the far end: each step only lets blocks go.
  for (let z=0;z>=-700;z-=25) {camera.position.set(20,2,z);camera.lookAt(20,0,220);camera.updateMatrixWorld();f.update(camera,0,0);}
  assert.equal(drawn(),0);
});

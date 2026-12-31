import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {STRIDE} from '../../core/packets.js';
import {openJournal} from '../../world/undo.js';
import {VegetationLod} from './lod.js';
import {createSun} from '../../render/sun.js';
import {setCascades} from '../../render/cascades.js';

test('a dense orchard tile keeps one batch with every tree and its sun-facing card, including across negative coordinates',()=>{
  const {lod}=garden(),form=lod.kinds.test.form;
  form.group='tree';
  const imp=lod.prototypes.impostor;
  imp.index={test:0};imp.farMaterial=new T.MeshBasicMaterial();
  imp.atlas={forms:[new T.Vector4(30,9,12,0)]};
  const data=new Float32Array(STRIDE*1024);
  for (let j=0;j<1024;j++) data.set([j%32*8-126,0,(j>>5)*8-126,0,1,1,1,0,1,1,1,0],j*STRIDE);
  lod.addTile('grove',[{kind:'test',data,count:1024}]);
  const {meshes}=lod.tiles.get('grove');
  assert.equal(meshes.length,1);
  const positions=new Set();
  for (const mesh of meshes) {
    assert.ok(mesh.castShadow);
    const g=mesh.geometry,p=g.attributes.iPlace;
    for (let i=0;i<g.instanceCount;i++) {
      positions.add(p.getX(i)+','+p.getZ(i));
      assert.ok(g.boundingSphere.containsPoint(new T.Vector3(p.getX(i)+9,32,p.getZ(i))));
    }
  }
  assert.equal(positions.size,1024);
  lod.removeTile('grove');
  assert.ok(meshes.every(m=>!m.parent));
  lod.dispose();
});

test('near cards occlude terrain while distant cards wait for the opaque scene, independent of shadow settings',()=>{
  const {lod}=garden(),imp=lod.prototypes.impostor;
  imp.farMaterial=new T.MeshBasicMaterial();
  lod.shadows=false;
  lod.farShadow=false;
  const trees=[{layers:new Uint8Array(1),data:new Float32Array([0,0,0,0,1,1,1,0,1,1,1,0]),count:1}];
  const near=lod.impostors('tile',trees,imp.material),far=lod.impostors('patch',trees,imp.farMaterial);
  assert.ok(near.renderOrder<0 && far.renderOrder>0);
  assert.ok(near.receiveShadow && !near.castShadow);
  assert.ok(!far.receiveShadow && !far.castShadow);
  lod.tiles.set('tile',{meshes:[near,far]});
  lod.dispose();
});

test('plants near a point are found by square just as in a walk over all of them, also after tiles went',()=>{
  const {lod}=garden(),form=lod.kinds.test.form;
  form.group='shrub';form.name='boxwood';
  let seed=7;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const tile=(i,j)=>{
    const n=60,data=new Float32Array(STRIDE*n);
    for (let k=0;k<n;k++) data.set([(i+rnd())*80-3,0,(j+rnd())*80-3,0,1,.5+rnd(),1,0,1,1,1,0],k*STRIDE);
    lod.addTile(i+','+j,[{kind:'test',data,count:n}]);
  };
  for (let i=-3;i<3;i++) for (let j=-3;j<3;j++) tile(i,j);
  for (const key of ['0,0','-1,2','-3,-3']) lod.removeTile(key);
  tile(0,0);
  const quick=lod.about.bind(lod);
  for (let k=0;k<300;k++) {
    const x=rnd()*500-250,z=rnd()*500-250,reach=[.45,3,9,40][k%4];
    const squares=[lod.felling.shrubs(x,z,reach),lod.felling.find(x,z,reach,'shrub')];
    lod.about=()=>lod.cells;
    assert.deepEqual(squares,[lod.felling.shrubs(x,z,reach),lod.felling.find(x,z,reach,'shrub')]);
    lod.about=quick;
  }
  assert.ok(lod.felling.shrubs(20,20,40).length>20);
  lod.dispose();
  assert.equal(lod.squares.size,0);
});

test('far trees stand in for a tile that is late, and only there',()=>{
  const {lod}=garden(),imp=lod.prototypes.impostor,camera=new T.PerspectiveCamera(80,1,.1,5000);
  imp.farMaterial=new T.MeshBasicMaterial();
  const uniforms=imp.farMaterial.userData.uniforms={uShown:{value:null},uShownAt:{value:null},uShownSpan:{value:1}};
  Object.assign(lod.prototypes.uniforms,{uHorizon:{value:new T.Vector2(500,640)},uFarLimit:{value:new T.Vector2(2300,2900)}});
  imp.atlas={forms:[new T.Vector4(14,5,13,0)]};
  lod.shadows=false;
  const mesh=lod.impostors('0:0,0',[{layers:new Uint8Array(1),data:new Float32Array([40,0,40,0,1,1,1,0,1,1,1,0]),count:1}],imp.farMaterial);
  lod.tiles.set('0:0,0',{meshes:[mesh]});
  lod.update(camera);
  assert.equal(mesh.visible,false,'near trees stand there');
  lod.setLate(new Set(['0:0,0']));lod.update(camera);
  assert.equal(mesh.visible,true);
  lod.setLate(new Set());lod.update(camera);
  assert.equal(mesh.visible,false);
  const texture=new T.Texture(),corner=new T.Vector2(3,4);
  lod.setShown(texture,corner,16384);
  assert.deepEqual([uniforms.uShown.value,uniforms.uShownAt.value,uniforms.uShownSpan.value],[texture,corner,16384]);
  lod.dispose();
});

function garden() {
  const scene=new T.Scene(),material=new T.MeshBasicMaterial(),geometry=new T.PlaneGeometry();
  const tier={name:'near',geometry,material,prepass:material,range:new T.Vector4(0,0,30,50)};
  const form={name:'test',group:'shrub',height:1,reference:1,tiers:[tier],shadow:{geometry,depth:material}};
  const uniforms={uEye:{value:new T.Vector3()},uTime:{value:0}};
  const lod=new VegetationLod({scene,prototypes:{forms:{test:form},uniforms,impostor:{material,farMaterial:material}}});
  const camera=new T.PerspectiveCamera(80,1,.1,200);
  const data=new Float32Array(3*STRIDE);
  for (let i=0;i<3;i++) data.set([i,0,-10,0,1,1,1,0,1,1,1,0],i*STRIDE);
  lod.addTile('tile',[{kind:'test',count:3,data}]);
  return {lod,camera,p:lod.kinds.test.pools[0],shadow:lod.kinds.test.shadow[0],middle:lod.kinds.test.shadow[1]};
}

test('tiny camera motion keeps rows on the GPU, edits upload only their span',()=>{
  const {lod,camera,p,shadow}=garden();
  lod.update(camera);
  for (const q of [p,shadow]) q.buffer.onUploadCallback();
  const version=p.buffer.version;
  camera.position.x+=.001;
  lod.update(camera,1);
  assert.equal(p.buffer.version,version);
  assert.equal(lod.prototypes.uniforms.uTime.value,1);
  assert.equal(shadow.mesh.geometry.instanceCount,0);
  assert.equal(shadow.mesh.visible,true);
  const rows=lod.cells[0].data;
  rows[STRIDE+5]=0;lod.changed();
  lod.update(camera);
  assert.deepEqual(p.buffer.updateRanges,[{start:STRIDE,count:STRIDE}]);
  p.buffer.onUploadCallback();
  rows[8]=.25;lod.changed();
  lod.update(camera);
  assert.deepEqual(p.buffer.updateRanges,[{start:0,count:STRIDE}]);
  assert.deepEqual(shadow.buffer.updateRanges,[{start:0,count:2*STRIDE}],'unrendered changes survive');
  lod.removeTile('tile');lod.update(camera);
  assert.ok(!p.mesh.visible && !p.first.visible && !shadow.mesh.visible);
  lod.dispose();
});

test('each of the first two shadow maps is sent the bushes that stand in it, and the widest none',()=>{
  const {lod,camera,shadow,middle}=garden(),sun=createSun(lod.scene,new T.Vector3(.3,.9,.2).normalize(),'high'),row=lod.cells[0].data.slice(0,STRIDE);
  // One beside the eye, one eighty metres off, one out of reach. And the maps' cameras: whom do they ask for at all?
  const data=new Float32Array(3*STRIDE);
  [[0,-80],[3,-4],[0,-300]].forEach(([x,z],i)=>{data.set(row,i*STRIDE);data[i*STRIDE]=x;data[i*STRIDE+2]=z;});
  lod.addTile('tile',[{kind:'test',count:3,data}]);
  sun.update(camera.position,new T.Vector3(0,0,-1));
  lod.update(camera);
  const sent=()=>[shadow,middle].map(p=>{p.mesh.onBeforeShadow();return p.mesh.geometry.instanceCount;});
  assert.deepEqual(sent(),[1,2]);
  assert.deepEqual([shadow.data[0],shadow.data[2]],[3,-4]);
  assert.deepEqual([shadow,middle].map(p=>sun.cascades.map(c=>p.mesh.intersectsFrustum(c.light.shadow.getFrustum()))),[[true,false,false],[false,true,false]]);
  assert.ok(shadow.mesh.intersectsFrustum(new T.Frustum()),'a camera is told yes');
  sun.dispose();setCascades([],null,null);lod.dispose();
});

test('while one goes by, a bush stands in the resting shadow map at the same size from step to step',()=>{
  for (const [quality,hour] of [['high',.9],['high',.3],['balanced',.9],['balanced',.3]]) {
    const {lod,camera,middle}=garden(),sun=createSun(lod.scene,new T.Vector3(.4,hour,.2).normalize(),quality),row=lod.cells[0].data.slice(0,STRIDE);
    const data=new Float32Array(240*STRIDE),height=[.8,1.5,3];
    for (let i=0;i<240;i++) {const o=i*STRIDE;data.set(row,o);data[o]=(i%3-1)*20;data[o+2]=-i*2;data[o+4]=data[o+5]=data[o+6]=height[i%3];}
    lod.addTile('tile',[{kind:'test',count:240,data}]);
    let last=null,drawn=-1,steps=0,seen=0;
    for (let z=0;z>-240;z-=.53) {
      camera.position.set(0,2,z);
      sun.update(camera.position,new T.Vector3(0,0,-1));lod.update(camera);
      const c=sun.cascades[1];
      if (c.drawn===drawn) continue;
      drawn=c.drawn;steps++;
      const now=new Map();
      for (let i=0;i<middle.count;i++) {const o=i*STRIDE,d=middle.data;now.set(d[o]+' '+d[o+2],[d[o+5],Math.hypot(d[o],d[o+2]-z)]);}
      if (last) for (const [k,[size,far]] of now) {
        const was=last.get(k)?.[0];
        if (far<100) {seen++;assert.ok(height.some(h=>Math.fround(h)===size) && (was===undefined || was===size),`${quality} ${hour}: ${k} at ${far.toFixed()} m: ${was} > ${size}`);}
        // Further off: what its size changes by is a third of a hand's breadth for each hundred metres of way to it.
        else if (was!==undefined) assert.ok(Math.abs(was-size)*30<far,`${quality} ${hour}: ${k} at ${far.toFixed()} m: ${was} > ${size}`);
      }
      last=now;
    }
    assert.ok(steps>10 && seen>200,steps+' '+seen);
    sun.dispose();setCascades([],null,null);lod.dispose();
  }
});

test('vegetation pool growth keeps shared prototype attributes and moves both passes',()=>{
  const {lod,p}=garden(),g=p.mesh.geometry,base=p.base.attributes.position;
  let released=false;
  g.addEventListener('dispose',()=>{released=true;assert.equal(g.attributes.position,undefined);});
  const row=lod.cells[0].data;
  for (let i=0;i<129;i++) p.push(row,0);
  p.flush(true);
  assert.ok(released);
  assert.equal(p.first.geometry,p.mesh.geometry);
  assert.equal(p.mesh.geometry.attributes.position,base);
  assert.equal(p.mesh.geometry.instanceCount,129);
  assert.equal(p.data[128*STRIDE+5],1);
  lod.dispose();
});

test('in winter a tile draws leaves only of trees that have them and twigs only of those that lost some, and every tree still casts',()=>{
  const {lod,camera}=garden(),imp=lod.prototypes.impostor;
  imp.farMaterial=new T.MeshBasicMaterial();imp.twigMaterial=new T.MeshBasicMaterial();imp.atlas={forms:[new T.Vector4(12,4,12,0)]};
  Object.assign(lod.prototypes.uniforms,{uHorizon:{value:new T.Vector2(500,640)},uFarLimit:{value:new T.Vector2(2300,2900)},uAutumn:{value:1},uLeaf:{value:.5},uBloom:{value:0}});
  // Evergreen, maples early and late in the fall, by turns.
  const codes=[0,1.02,1.5,1.98],data=new Float32Array(STRIDE*40);
  for (let i=0;i<40;i++) data.set([i,0,-20,0,1,1,1,0,1,1,1,codes[i%4]],i*STRIDE);
  const mesh=lod.impostors('t',[{layers:new Uint8Array(40),data,count:40}],imp.material),{twigs}=mesh;
  lod.tiles.set('t',{meshes:[mesh]});
  const rows=g=>{const p=g.attributes.iPlace,t=g.attributes.iTint;return Array.from({length:g.instanceCount},(_,i)=>[p.getX(i),t.getW(i)]);};
  const shown=()=>{mesh.onBeforeRender();const leafy=rows(mesh.geometry),bare=rows(twigs.geometry);mesh.onBeforeShadow();return {leafy,bare,cast:mesh.geometry.instanceCount};};
  const run=leaf=>{lod.prototypes.uniforms.uLeaf.value=leaf;lod.update(camera);const moving=shown();for (let i=0;i<30;i++) lod.update(camera);return [moving,shown()];};
  const [moving,rest]=run(.3);
  assert.deepEqual([moving.leafy.length,moving.bare.length],[40,40],'while the year moves none can be missing');
  assert.equal(rest.cast,40);
  assert.ok(rest.leafy.every(([,c])=>Math.abs(c-1.02)>.01) && rest.bare.every(([,c])=>c>0));
  assert.equal(new Set([...rest.leafy,...rest.bare].map(r=>r[0])).size,40);
  for (const [x,c] of [...rest.leafy,...rest.bare]) assert.ok(Math.abs(codes[x%4]-c)<1e-5,'a row keeps its own season');
  const [,winter]=run(0);
  assert.deepEqual([winter.leafy.length,winter.bare.length],[10,30]);
  assert.equal(run(1)[1].leafy.length,40);
  lod.dispose();
});

test('which individual stands at a place hangs on the place alone, not on what came before, and the atlas holds them all',async()=>{
  const {GROWN,roster}=await import('./kinds.js');
  const list=roster('high'),forms=GROWN.map(name=>({name,group:'tree',models:list.map((o,i)=>o.form===name?i:-1).filter(i=>i>=0)}));
  const asked=forms.flatMap((form,k)=>Array.from({length:40},(_,i)=>[form,i*13.7+k,i*i*3.1-k]));
  const visit=order=>{
    const lod={layers:new Map(),owed:[],prototypes:{impostor:{atlas:{used:7}}}},ask=VegetationLod.prototype.modelFor,seen=new Map();
    for (const [form,x,z] of order) seen.set(`${form.name} ${x} ${z}`,ask.call(lod,form,x,z));
    assert.ok(new Set(lod.layers.values()).size===lod.layers.size && lod.layers.size<=list.length);
    return seen;
  };
  const a=visit(asked),b=visit([...asked].reverse());
  for (const [k,m] of a) assert.equal(b.get(k),m);
  for (const f of forms) assert.ok(new Set(asked.filter(q=>q[0]===f).map(([,x,z])=>a.get(`${f.name} ${x} ${z}`))).size===f.models.length,f.name);
});

test('whatever happens to the plants, the year, the late tiles or the eye, the same is drawn as when every plant is looked at in every frame',t=>{
  const scene=()=>{
    const material=new T.MeshBasicMaterial(),farMaterial=new T.MeshBasicMaterial(),twigMaterial=new T.MeshBasicMaterial(),geometry=new T.PlaneGeometry();
    const tier=(name,range,wood)=>({name,geometry,material,range:new T.Vector4(...range),...(wood?{bark:{geometry,material},twigs:{geometry,material:twigMaterial}}:{})});
    const forms={oak:{name:'oak',group:'tree',height:14,reference:14,tiers:[tier('near',[0,0,30,40],true),tier('mid',[30,40,90,90],true)],shadow:null},
      boxwood:{name:'boxwood',group:'shrub',height:1,reference:1,tiers:[tier('near',[0,0,16,27]),tier('far',[16,27,150,210])],shadow:{geometry,depth:material}}};
    const uniforms={uEye:{value:new T.Vector3()},uTime:{value:0},uAutumn:{value:0},uLeaf:{value:1},uBloom:{value:0},uHorizon:{value:new T.Vector2(250,390)},uFarLimit:{value:new T.Vector2(900,1200)}};
    return new VegetationLod({scene:new T.Scene(),prototypes:{forms,uniforms,textures:new Proxy({},{get:()=>({})}),impostor:{material,farMaterial,twigMaterial,index:{oak:0},atlas:{forms:[new T.Vector4(14,5,14,0)]}}}});
  };
  const lod=scene(),plain=scene(),both=[lod,plain],camera=new T.PerspectiveCamera(70,1.6,.1,3000);
  plain.near=function() {return this.cells.keys();};
  plain.moved=plain.stale=()=>true;
  let seed=11,skipped=0,frames=0;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647,moved=lod.moved;
  lod.moved=function(...a) {const m=moved.apply(this,a);frames++;if (!m) skipped++;return m;};
  const packets=(i,j)=>['oak','boxwood'].map(kind=>{
    const count=50,data=new Float32Array(STRIDE*count);
    for (let k=0;k<count;k++) data.set([(i+rnd())*80,rnd()*3,(j+rnd())*80,0,1,.6+rnd()*.6,1,0,1,1,1,kind==='oak'?1+Math.floor(rnd()*8)+rnd()*.98:0],k*STRIDE);
    return {kind,count,data};
  });
  // [on, the rows sent] of every pool, and which tile meshes are drawn.
  const drawn=l=>[[...l.pools,...l.casters].map(p=>[p.mesh.visible,p.mesh.geometry.instanceCount,p.count,[...p.data.subarray(0,p.count*STRIDE)]]),
    [...l.tiles].map(([key,q])=>[key,q.meshes.map(m=>[m.visible,m.leafy,m.twigs?.visible,m.twigs?.geometry.instanceCount])])];
  const same=what=>{for (const l of both) l.update(camera,frames/60);assert.deepEqual(drawn(lod),drawn(plain),what);};
  const year=(autumn,leaf)=>both.forEach(l=>{l.prototypes.uniforms.uAutumn.value=autumn;l.prototypes.uniforms.uLeaf.value=leaf;});
  const of=(name,v)=>both.forEach(l=>{l.prototypes.uniforms[name].value=v;});
  const where=()=>{const c=lod.cells[Math.floor(rnd()*lod.cells.length)],o=Math.floor(rnd()*c.count)*STRIDE;return [c.data[o],c.data[o+2]];};
  const before=(x,z)=>{camera.position.set(x,2,z+10);camera.rotation.set(0,0,0);};
  const put=(key,list)=>both.forEach(l=>{for (const p of list) l.external().add(key,{...p,data:p.data.slice()});});
  for (let i=-2;i<3;i++) for (let j=-2;j<3;j++) put(i+','+j,packets(i,j));
  camera.position.set(10,2,20);same('the start');same('nothing');
  let journals=null,kept=null;
  t.after(()=>openJournal(false));
  // The journal is one for all: each of the two notes in its own.
  const noted=f=>both.map((l,k)=>{openJournal(true);const log=openJournal(true);const r=f(l);openJournal(false);if (journals) journals[k].push(...log);return r;});
  const acts={
    stands() {},step() {camera.position.x+=rnd()*3-1.5;camera.position.z+=rnd()*3-1.5;},leap() {camera.position.set(rnd()*400-180,1+rnd()*60,rnd()*400-180);},
    creep() {camera.position.x+=20;same('20 m on');camera.position.x+=11.9;same('just within what was picked out');camera.position.x+=1;},
    turn() {camera.rotation.y+=rnd()*2;},zoom() {camera.fov=40+rnd()*50;camera.updateProjectionMatrix();},
    goes() {const key=[...lod.tiles.keys()][Math.floor(rnd()*lod.tiles.size)];if (lod.tiles.size>12) both.forEach(l=>l.external().remove(key));},
    comes() {const i=Math.floor(rnd()*5)-2,j=Math.floor(rnd()*5)-2;put(i+','+j,packets(i,j));},
    fells() {const [x,z]=where(),[a,b]=noted(l=>Boolean(l.fell(x,z,{object:false,stump:false})));assert.equal(a,b);},
    tears() {const [x,z]=where();noted(l=>l.takeShrub(x,z,1));},
    hides() {const [x,z]=where();noted(l=>l.hide(`t:${Math.round(x*20)},${Math.round(z*20)}`));},
    notes() {journals=[[],[]];},
    undoes() {if (journals) for (const log of journals) for (const n of log.reverse()) n.run();journals=null;},
    mends() {if (journals) return;const [x,z]=where();before(x,z);journals=[[],[]];same('before it');noted(l=>l.takeShrub(x,z,.2) ?? l.hide(`t:${Math.round(x*20)},${Math.round(z*20)}`));same('taken');for (const log of journals) for (const n of log.reverse()) n.run();journals=null;},
    forgets() {both.forEach(l=>l.resetFelled());},
    year() {year(rnd(),rnd());},falls() {of('uLeaf',rnd());},
    // An oak that keeps its brown leaves, and nothing but the colour of the year changing.
    colours() {for (const c of lod.cells) for (let o=0;o<c.data.length;o+=STRIDE) if (c.data[o+11]>4.92 && c.data[o+11]<5) before(c.data[o],c.data[o+2]);of('uLeaf',0);of('uAutumn',0);same('green');of('uAutumn',1);},blooms() {of('uLeaf',0);of('uBloom',0);same('in bud');of('uBloom',1);same('in bloom');of('uBloom',0);},summer() {year(0,1);},rests() {for (let i=0;i<24;i++) same('the year at rest');},
    late() {const mesh=l=>l.impostors('0:0,0',[{layers:new Uint8Array(1),data:kept,count:1}],l.prototypes.impostor.farMaterial);kept ??=new Float32Array([40,0,40,0,1,1,1,0,1,1,1,0]);
      if (!lod.tiles.has('0:0,0')) both.forEach(l=>l.tiles.set('0:0,0',{meshes:[mesh(l)]}));const on=rnd()<.5;both.forEach(l=>l.setLate(new Set(on?['0:0,0']:[])));},
    horizon() {const far=200+rnd()*200;both.forEach(l=>l.setHorizon(far-140,far));},
    drew() {both.forEach(l=>{for (const p of l.casters) p.mesh.onBeforeShadow();});},
  };
  const names=Object.keys(acts);
  for (let k=0;k<900;k++) {const name=k<names.length*3?names[k%names.length]:names[Math.floor(rnd()*names.length)];acts[name]();same(name+' '+k);if (rnd()<.4) same('and nothing after '+name);}
  assert.ok(skipped>frames*.3,'the rows were left alone in '+skipped+' of '+frames+' frames');
  both.forEach(l=>l.dispose());
});

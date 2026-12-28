// The sky on trial (?qa&look=sky): this file asks for it before anything is loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document={};globalThis.location={search:'?qa&look=sky'};
const THREE=await import('three'),{createSky}=await import('./sky.js'),{SKIES,skyAt}=await import('./sky-kinds.js'),{FILM}=await import('./camera-look.js'),{env}=await import('./environment.js'),{placeSeason,setSeason}=await import('./season.js');
delete globalThis.document;delete globalThis.location;

test('by day a sky is held at one brightness, and let go toward night and under a storm',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  t.after(()=>{env.weather.cloud=0;});
  placeSeason(40,-90,200);setSeason(.54);
  const sky=await createSky({},new THREE.Scene(),{hour:12.9,lat:40}),u=sky.dome.material.uniforms;
  for (const name in SKIES) {
    const {held}={...SKIES[name],...SKIES[name].trial,...SKIES[name].days?.[0]};
    assert.ok(held>.5 && held<3.5,name);
    sky.choose({name,mirror:1});
    let last=null;
    for (let h=12.9;h<23.9;h+=.05) {
      sky.setHour(h,40);
      if (last!==null) assert.ok(Math.abs(u.held.value-last)<.06,'no step in it as the hour glides');
      last=u.held.value;
    }
    assert.equal(last,0);
    sky.setHour(12.9,40);
    assert.ok(u.held.value>.8 && u.level.value===held/FILM.gain);
    env.weather.cloud=1;sky.setHour(12.9,40);assert.equal(u.held.value,0);env.weather.cloud=0;
  }
  // What it is evened out by is smooth: no cell of the small copy can be seen in it, not where its ends meet either.
  const {image}=u.wide.value,at=(x,y)=>THREE.DataUtils.fromHalfFloat(image.data[y*image.width+(x+image.width)%image.width]);
  for (let y=0;y<image.height;y++) for (let x=0;x<image.width;x++) assert.ok(Math.abs(Math.log(at(x+1,y)/at(x,y)))<.2);
  // The meter's own reading is what the dome is drawn by, whichever picture holds it this frame.
  const reading={value:null};
  sky.follow(reading);
  assert.equal(sky.dome.material.uniforms.reading,reading);
  // A name the shading language keeps for itself builds here and draws no sky at all on a card.
  const kept=/^(active|asm|cast|class|common|enum|extern|external|filter|fixed|goto|half|input|interface|long|namespace|noinline|output|packed|partition|public|resource|sampler|short|sizeof|static|superp|template|this|typedef|union|unsigned|using|volatile)$/;
  for (const name in u) assert.ok(!kept.test(name),name);
});

test('a kind with days of its own shows one of them, each with its own light, and the day decides which',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  const sky=await createSky({},new THREE.Scene(),{hour:12.9,lat:40}),u=sky.dome.material.uniforms;
  for (const name of Object.keys(SKIES).filter(n=>SKIES[n].days)) {
    assert.ok(Math.abs(SKIES[name].days.reduce((n,d)=>n+d.share,0)-1)<1e-9,name);
    const seen=SKIES[name].days.map((_,other)=>{sky.choose({name,mirror:1,other});sky.setHour(12.9,40);return [sky.probe.sh.coefficients[3].x,u.level.value,u.relief.value].join();});
    assert.equal(new Set(seen).size,seen.length,name);assert.equal(sky.name,name);
  }
  const days={};
  for (let i=0;i<2400;i++) {
    const a=[30+i*.02%18,-120+i*.05%50,(i%12)/12],{name,other}=skyAt(...a);
    assert.deepEqual(skyAt(...a),skyAt(...a));
    (days[name] ??=[])[other]=(days[name][other] ?? 0)+1;
  }
  for (const name of Object.keys(SKIES)) for (let k=0;k<(SKIES[name].days?.length ?? 1);k++) assert.ok(days[name]?.[k]>5,`${name} ${k}`);
});

test('a picture that comes after the arrival has gone on is still asked for, and fades in without a change of light',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  t.mock.method(console,'warn',()=>{});
  t.mock.timers.enable({apis:['setTimeout']});
  const rest=async()=>{for (let i=0;i<20;i++) await Promise.resolve();};
  let asked=0,answer;
  t.mock.method(globalThis,'fetch',()=>{asked++;return asked<3?Promise.reject(new Error('the line is dead')):new Promise(done=>{answer=()=>done({ok:true,blob:async()=>0});});});
  globalThis.createImageBitmap=async()=>({width:4,height:4,close(){}});t.after(()=>{delete globalThis.createImageBitmap;});
  const sky=await createSky({},new THREE.Scene(),{base:'/',hour:12.9,lat:40}),u=sky.dome.material.uniforms;
  let up=false;sky.choose({name:'grey',mirror:1,other:1}).then(()=>{up=true;});sky.setHour(12.9,40);
  const small=u.map.value,light=sky.probe.sh.coefficients[0].toArray();
  await rest();assert.equal(asked,1);assert.equal(sky.ready,false);
  t.mock.timers.tick(4000);await rest();assert.equal(asked,2);
  t.mock.timers.tick(8000);await rest();assert.equal(asked,3);
  assert.ok(up && sky.ready,'the arrival waits twelve seconds and no longer');assert.equal(u.map.value,small);
  answer();await rest();
  assert.notEqual(u.map.value,small);assert.equal(u.before.value,small);assert.equal(u.come.value,0);
  assert.deepEqual(sky.probe.sh.coefficients[0].toArray(),light);
  const now=performance.now();t.mock.method(performance,'now',()=>now+2500);sky.dome.onBeforeRender();
  assert.ok(u.come.value>.4 && u.come.value<.6);
  t.mock.method(performance,'now',()=>now+6000);sky.dome.onBeforeRender();
  assert.equal(u.come.value,1);assert.equal(u.before.value,null);
});

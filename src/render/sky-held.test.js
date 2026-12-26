// The sky on trial (?qa&look=sky): this file asks for it before anything is loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document={};globalThis.location={search:'?qa&look=sky'};
const THREE=await import('three'),{createSky}=await import('./sky.js'),{SKIES,skyAt}=await import('./sky-kinds.js'),{env}=await import('./environment.js'),{placeSeason,setSeason}=await import('./season.js');
delete globalThis.document;delete globalThis.location;

test('by day a sky is held at one brightness, and let go toward night and under a storm',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  t.after(()=>{env.weather.cloud=0;});
  placeSeason(40,-90,200);setSeason(.54);
  const sky=await createSky({},new THREE.Scene(),{hour:12.9,lat:40}),u=sky.dome.material.uniforms;
  for (const name in SKIES) {
    assert.ok(SKIES[name].held>.4 && SKIES[name].held<1.5,name);
    sky.choose({name,mirror:1});
    let last=null;
    for (let h=12.9;h<23.9;h+=.05) {
      sky.setHour(h,40);
      if (last!==null) assert.ok(Math.abs(u.held.value-last)<.06,'no step in it as the hour glides');
      last=u.held.value;
    }
    assert.equal(last,0);
    sky.setHour(12.9,40);
    assert.ok(u.held.value>.8 && u.level.value===SKIES[name].held);
    env.weather.cloud=1;sky.setHour(12.9,40);assert.equal(u.held.value,0);env.weather.cloud=0;
  }
  // The meter's own reading is what the dome is drawn by, whichever picture holds it this frame.
  const reading={value:null};
  sky.follow(reading);
  assert.equal(sky.dome.material.uniforms.reading,reading);
});

test('a kind with two pictures shows one or the other, each with its own light, and its day decides which',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  const sky=await createSky({},new THREE.Scene(),{hour:12.9,lat:40}),lit=()=>{sky.setHour(12.9,40);return sky.probe.sh.coefficients[3].x;};
  for (const name of Object.keys(SKIES).filter(n=>SKIES[n].two)) {
    sky.choose({name,mirror:1,other:false});const one=lit();
    sky.choose({name,mirror:1,other:true});const two=lit();
    assert.notEqual(one,two);assert.equal(sky.name,name);
  }
  let other=0;
  for (let i=0;i<400;i++) if (skyAt(30+i*.04,-120+i*.1,(i%12)/12).other) other++;
  assert.ok(other>140 && other<260,`${other}`);
});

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
  assert.equal(SKIES.grey.held,undefined);
  for (const name in SKIES) {
    if (!SKIES[name].held) {sky.choose({name,mirror:1});sky.setHour(12.9,40);assert.equal(u.held.value,0);continue;}
    assert.ok(SKIES[name].held>1 && SKIES[name].held<3.5,name);
    sky.choose({name,mirror:1});
    let last=null;
    for (let h=12.9;h<23.9;h+=.05) {
      sky.setHour(h,40);
      if (last!==null) assert.ok(Math.abs(u.held.value-last)<.06,'no step in it as the hour glides');
      last=u.held.value;
    }
    assert.equal(last,0);
    sky.setHour(12.9,40);
    assert.ok(u.held.value>.8 && u.level.value===SKIES[name].held/FILM.gain);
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

test('a kind with two pictures shows one or the other, each with its own light, and its day decides which',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  const sky=await createSky({},new THREE.Scene(),{hour:12.9,lat:40}),lit=()=>{sky.setHour(12.9,40);return sky.probe.sh.coefficients[3].x;};
  for (const name of Object.keys(SKIES).filter(n=>SKIES[n].two)) {
    sky.choose({name,mirror:1,other:false});const one=lit();
    sky.choose({name,mirror:1,other:true});const two=lit();
    assert.notEqual(one,two);assert.equal(sky.name,name);
  }
  const days=[0,0];
  for (let i=0;i<900;i++) {const {name,other}=skyAt(30+i*.02,-120+i*.05,(i%12)/12);if (SKIES[name].two) days[+other]++;else assert.equal(other,false);}
  assert.ok(days[0]>60 && days[1]>60,`${days}`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {createSky,sunAt} from './sky.js';
import {coverAt,oddsAt,SKIES,skyAt} from './sky-kinds.js';
import {CELLS,PHOTOS,REACH} from './sky-photos.js';
import {env} from './environment.js';
import {placeSeason,setSeason} from './season.js';
import {lampTurn} from './lamp-hours.js';

const NAMES=Object.keys(SKIES),UP=new THREE.Vector3(0,1,0),lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
const card=(sky,n=UP)=>sky.probe.sh.getIrradianceAt(n,new THREE.Vector3()).multiplyScalar(sky.ambient).toArray();
const sunlight=sky=>sky.light.colour.toArray().map(v=>v*sky.light.intensity*Math.max(0,sky.light.direction.y));

test('each sky has its picture, its small copy and no sun left in either',()=>{
  const own=[...new Set(NAMES.map(n=>[n,SKIES[n].of ?? n]).flatMap(([n,own])=>[own,...(SKIES[n].days ?? []).map(d=>d.from ?? own)]))];
  assert.deepEqual(Object.keys(PHOTOS).sort(),[...own].sort());
  assert.ok(NAMES.every(n=>PHOTOS[SKIES[n].of ?? n]));
  for (const name of own) {
    const file=new URL(`../../public/assets/sky/${name}.webp`,import.meta.url),{cells}=PHOTOS[name];
    assert.ok(existsSync(file) && statSync(file).size<400000);
    assert.equal(readFileSync(file).subarray(8,12).toString(),'WEBP');
    assert.equal(cells.length,CELLS[0]*CELLS[1]*3);
    assert.ok(cells.every(v=>v>=0 && v<=REACH));
  }
  assert.match(readFileSync(new URL('../../public/ATTRIBUTION.txt',import.meta.url),'utf8'),/Poly Haven, CC0/);
});

test('light on a grey card follows sun and sky as it does outdoors, and is never magenta',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  t.after(()=>{env.weather.cloud=0;});
  placeSeason(40,-90,200);setSeason(.54);
  const sky=await createSky({},new THREE.Scene(),{hour:12.9,lat:40});
  for (const name of NAMES) {
    for (const mirror of [1,-1]) {
      sky.choose({name,mirror});
      let last=null;
      for (let h=12.9;h<23.9;h+=.05) {
        env.weather.cloud=0;sky.setHour(h,40);
        const shade=card(sky);
        assert.ok(shade.every(v=>Number.isFinite(v) && v>0));
        assert.ok(shade[1]>=Math.min(shade[0],shade[2]),`${name} ${h}: ${shade}`);
        assert.ok(sky.probe.sh.coefficients.every(v=>v.toArray().every(Number.isFinite)));
        // The hour glides: no step in the light a player could see.
        if (last) assert.ok(Math.abs(Math.log(lum(shade)/last))<.09,`${name} ${h}`);
        last=lum(shade);
      }
    }
    sky.setHour(12.9,40);
    const ratio=lum(card(sky))/lum(sunlight(sky)),blue=card(sky)[2]/card(sky)[0];
    if (['grey','white','rained'].includes(name)) assert.ok(ratio>3 && blue<1.25,`${name} ${ratio} ${blue}`);
    else if (['haze','veil'].includes(name)) assert.ok(ratio>.18 && ratio<.6 && blue>1.1 && blue<1.5,`${name} ${ratio} ${blue}`);
    // Under a clean sky at noon all of its blue gives a twelfth to a third of what the sun does.
    else assert.ok(ratio>.08 && ratio<.32 && blue>1.25 && blue<1.8,`${name} ${ratio} ${blue}`);
  }
  // Low sun rakes: at ten degrees it still gives level ground as much as half of what the sky does.
  sky.choose({name:'clear',mirror:1});
  let h=13;while (sunAt(h,40).elevation>10) h+=.02;
  sky.setHour(h,40);
  assert.ok(lum(sunlight(sky))>.5*lum(card(sky)));
  // A storm takes the sun and leaves a grey, dimmer light.
  const strength=sky.light.intensity;
  env.weather.cloud=1;sky.setHour(h,40);
  assert.equal(sky.dome.material.uniforms.cover.value,1);
  assert.ok(sky.light.intensity<=strength*.13);
  assert.ok(card(sky)[2]/card(sky)[0]<1.15);
});

test('a place keeps its sky on a day, and skies come as often as the stations about it have seen them',()=>{
  const count=(lat,lon,phase)=>{const n={};for (let i=0;i<40;i++) for (let j=0;j<40;j++) {const s=skyAt(lat+i*.25,lon+j*.25,phase);n[s.name]=(n[s.name] ?? 0)+1/1600;}return n;};
  assert.deepEqual(skyAt(39.7392,-104.9903,.54),skyAt(39.7391,-104.9905,.54));
  const dull=n=>(n.grey ?? 0)+(n.white ?? 0)+(n.rained ?? 0),east=count(31,-90,.54),west=count(32,-115,.54),winter=count(38,-90,.06);
  for (const n of [east,west,winter]) assert.ok(Object.keys(n).length>=6);
  assert.ok(west.clear>.3 && west.clear>east.clear && east.haze>west.haze && dull(west)<.08 && dull(winter)>.25 && dull(east)<.25);
  for (const [lat,lon] of [[47.6,-122.3],[33.4,-112],[25.8,-80.2],[44.9,-68.7],[49,-95]]) for (const day of [0,80,196,364.9]) {
    const odds=Object.values(oddsAt(lat,lon,day)),shares=coverAt(lat,lon,day);
    for (const list of [odds,shares]) assert.ok(list.every(v=>v>=0) && Math.abs(list.reduce((a,b)=>a+b,0)-1)<1e-9);
    // Over New Year, and from month to month, without a jump.
    coverAt(lat,lon,day+1).forEach((v,i)=>assert.ok(Math.abs(v-shares[i])<.02));
  }
});

test('rain that has gone leaves the street wet, not falling, and none of it under snow',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  t.after(()=>{env.weather.damp=0;setSeason(.54);});
  placeSeason(45,-93,280);setSeason(.54);
  const sky=await createSky({},new THREE.Scene(),{hour:12.9,lat:45});
  sky.choose({name:'rained'});
  assert.ok(env.uWet.value>.8 && env.uRain.value===0);
  sky.choose({name:'fair'});
  assert.equal(env.uWet.value,0);
  sky.choose({name:'rained'});setSeason(.05);
  assert.ok(env.uSnow.value>.6 && env.uWet.value===env.season.thaw);
});

test('lamps along a street each have their own moment, spread over the dusk',()=>{
  const turns=[...Array(200)].map((_,i)=>lampTurn(i*31.7-3000,Math.sin(i)*900));
  assert.ok(turns.every(v=>v>=0 && v<1));
  for (let q=0;q<4;q++) assert.ok(turns.filter(v=>v>=q/4 && v<(q+1)/4).length>25);
});

test('the sky takes up a picture only for the place that asked last',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  t.mock.method(console,'warn',()=>{});
  const waits={},had=[globalThis.fetch,globalThis.createImageBitmap];
  t.after(()=>{[globalThis.fetch,globalThis.createImageBitmap]=had;});
  globalThis.fetch=url=>new Promise((ok,no)=>{waits[url]={ok:()=>ok({ok:true,blob:async()=>url}),no};});
  globalThis.createImageBitmap=async blob=>({width:4,height:1,blob});
  const sky=await createSky({},new THREE.Scene(),{base:'/s/'}),map=()=>sky.dome.material.uniforms.map.value.image?.blob;
  assert.equal(sky.ready,false);
  const first=sky.choose({name:'fair'}),second=sky.choose({name:'clear'});
  waits['/s/clear.webp'].ok();await second;
  assert.ok(sky.ready && map()==='/s/clear.webp');
  waits['/s/fair.webp'].ok();await first;
  assert.equal(map(),'/s/clear.webp');
  // Fetched ahead: the picture is up at the next turn of the page. One that never comes leaves the small copy and holds nothing up for long.
  const ahead=sky.fetch({name:'high'});waits['/s/high.webp'].ok();await ahead;
  await sky.choose({name:'high'});assert.equal(map(),'/s/high.webp');
  t.mock.timers.enable({apis:['setTimeout']});
  const lost=sky.choose({name:'grey'});waits['/s/grey1.webp'].no(new Error('offline'));t.mock.timers.tick(12000);await lost;
  assert.ok(sky.ready && map()===undefined && sky.name==='grey');
});

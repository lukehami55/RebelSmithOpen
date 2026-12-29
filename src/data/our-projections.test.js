import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'vite';
import whole from 'proj4';
import {ourProjections} from '../../tools/our-projections.mjs';
import {albers6350} from './seamless-dem.js';

test('the projections the build keeps give the very numbers of the whole package',async()=>{
  const entry='virtual:entry',{output}=await build({configFile:false,logLevel:'error',publicDir:false,build:{write:false,minify:false,modulePreload:false,rollupOptions:{input:entry,preserveEntrySignatures:'strict',output:{format:'es'}}},
    plugins:[ourProjections(),{name:'entry',resolveId:id=>id===entry?id:null,load:id=>id===entry?`export {default} from 'proj4';`:null}]}).then(r=>[r].flat()[0]);
  const {default:ours}=await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'));
  assert.ok(output[0].code.length<130000,`${output[0].code.length}`);
  const strings=[albers6350,'+proj=aea +lat_0=50 +lon_0=-154 +lat_1=55 +lat_2=65 +datum=NAD83 +units=m +no_defs',
    ...['NAD83','WGS84'].flatMap(d=>[4,10,14,19].map(z=>`+proj=utm +zone=${z} +datum=${d} +units=m +no_defs`))];
  for (const s of strings) {
    const a=ours('EPSG:4326',s),b=whole('EPSG:4326',s);
    for (let lon=-160;lon<-66;lon+=7.3) for (let lat=19.2;lat<70;lat+=5.7) {
      const p=b.forward([lon,lat]);
      assert.deepEqual(a.forward([lon,lat]),p);
      if (p.every(Number.isFinite)) assert.deepEqual(a.inverse([...p]),b.inverse([...p])); // far outside its zone UTM has no answer
    }
  }
  assert.throws(()=>ours('EPSG:4326','+proj=lcc +lat_1=33 +lat_2=45 +lat_0=39 +lon_0=-96 +datum=NAD83'));
});

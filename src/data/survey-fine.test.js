import test from 'node:test';
import assert from 'node:assert/strict';
import {fineIn,readFine,steps} from './survey-fine.js';
import {toGeo} from './geography.js';
import {frameOf} from './frame.js';
import {STOOD_IN} from './elevation-blocks.js';
import {ElevationSource} from './elevation.js';

const lattice=height=>{const side=80,step=2,bounds=[-16,-16],heights=new Float32Array(side*side);for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=height(-16+i*step,-16+j*step);return {bounds,side,step,heights};};
const house={nearBuildings:[{box:[40,40,52,50],minHeight:0}]};

test('only a tile with a step beside a house asks for the 1 m survey',()=>{
  assert.equal(steps(lattice((x,z)=>z>36?2:0),house,[0,0,128,128]),true);
  assert.equal(steps(lattice((x,z)=>.1*z),house,[0,0,128,128]),false,'a plain slope');
  assert.equal(steps(lattice((x,z)=>z>100?2:0),house,[0,0,128,128]),false,'a step far from every house');
  assert.equal(steps(lattice((x,z)=>z>36?2:0),{},[0,0,128,128]),false,'no house at all');
});

test('the survey’s own metres come through where they lie; what it does not cover stays empty',async()=>{
  const {origin,home}=frameOf(41,-90),w=Math.round(home.x),n=Math.round(home.z),bounds=[w,n,w+40,n+40];
  // A geographic file whose columns are a metre or so wide, with a step half way.
  const [lat,lon]=toGeo(w-20,n-20,origin),dx=1.2e-5,dy=-9e-6,cols=60,rows=80,seam=lon+dx*(cols/2);
  const image={getOrigin:()=>[lon,lat],getResolution:()=>[dx,dy],getGeoKeys:()=>({GTModelTypeGeoKey:2,GeographicTypeGeoKey:4269,GTRasterTypeGeoKey:1}),getWidth:()=>cols,getHeight:()=>rows,getGDALNoData:()=>-9999,
    readRasters:async({window:[a,b,c,d]})=>{const out=new Float32Array((c-a)*(d-b));for (let j=b,o=0;j<d;j++) for (let i=a;i<c;i++,o++) out[o]=lon+(i+.5)*dx>seam?12:10;return out;}};
  const survey={filesOf:async()=>['one'],image:async()=>({reference:image})},signal=new AbortController().signal,f=await readFine(survey,'3DEP 1 m',bounds,origin,signal);
  assert.equal(f.side,41);
  let low=0,high=0,none=0;
  for (let j=0;j<f.side;j++) for (let i=0;i<f.side;i++) {
    const h=f.heights[j*f.side+i],[,east]=toGeo(w+i,n+j,origin);
    if (h!==h) none++;else if (east<seam-1.5*dx) {assert.equal(h,10);low++;} else if (east>seam+1.5*dx) {assert.equal(h,12);high++;}
  }
  assert.ok(low>100 && high>100,`${low} ${high}`);
  assert.equal(await readFine(survey,'3DEP 1/3 arc-second',bounds,origin,signal),null);
  assert.ok(none<f.side*f.side);
  // Ground that the mosaic stood in for has those surveys all the same: unread, its banks would stand for walls and nobody would say so.
  assert.ok(await readFine(survey,STOOD_IN,bounds,origin,signal));
  const asked=[];
  await ElevationSource.prototype.filesOf.call({surveyFiles:async box=>{asked.push(box);return [];}},STOOD_IN,[[-90,41,-89.9,41.1]],{signal});
  assert.equal(asked.length,1);
});

test('behind the loading screen nobody waits for the survey, but what has come is used',async()=>{
  const signal=new AbortController().signal,now=()=>true,t0=performance.now();
  await assert.rejects(fineIn(new Promise(()=>{}),signal,{now}),/no answer/);
  assert.ok(performance.now()-t0<300);
  assert.equal(await fineIn(Promise.resolve('steps'),signal,{now}),'steps');
});
test('a late survey: the near tile soon stands without it, the far one waits a while, the one made again longest',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const pass=async ms=>{for (;ms>0;ms-=250) {t.mock.timers.tick(250);for (let i=0;i<8;i++) await null;}},signal=new AbortController().signal,said=[];
  let come;
  const job=new Promise(done=>{come=done;}),ask=(name,how)=>fineIn(job,signal,how).then(v=>said.push(`${name} ${v}`),e=>said.push(`${name}: ${e.message}`));
  ask('near',{});ask('far',{near:()=>false});ask('again',{again:true});
  await pass(2000);assert.deepEqual(said,[]);
  await pass(1000);assert.deepEqual(said,['near: 1 m survey: no answer']);
  await pass(13000);assert.equal(said.length,2);assert.match(said[1],/^far: /);
  come('steps');await pass(500);
  assert.equal(said[2],'again steps');
});

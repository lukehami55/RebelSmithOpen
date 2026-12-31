// A place is the same on every visit: what a tile becomes follows from the place and the data read for it, not from which tile the worker
// made before. Six tiles that share streets, a parking lot and photographs are planned in two orders, each in a worker with empty memories;
// and in one of them a tile is made first without the facts of its roads, as when their file does not come.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';

const TILES=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]];

if (isMainThread) test('six tiles planned in two orders are the same tiles',async()=>{
  const run=order=>new Promise((done,no)=>new Worker(new URL(import.meta.url),{workerData:order,execArgv:[]}).once('message',done).once('error',no));
  const [a,b]=await Promise.all([run([0,1,2,3,4,5]),run([-1,5,2,4,0,3,1])]);
  for (const [x,z] of TILES) {
    const k=`${x},${z}`;
    assert.ok(Object.keys(a[k]).length>3,`${k} has only ${Object.keys(a[k])}`);
    assert.deepEqual(a[k],b[k],k);
  }
  // The guard sees what it is there for: streets by the engine, and stalls read from the photograph of a lot two tiles share.
  assert.ok(a.engine && b.engine);
  assert.ok(a.stalls>40,`${a.stalls} stalls`);
});
else parentPort.postMessage(await plan(workerData.map(i=>[...TILES[Math.abs(i)],i<0])));

async function plan(tiles) {
  globalThis.location??={href:'http://local.test/',origin:'http://local.test'};
  const [{latticeSampler,TILE,HALO,DEM_STEP},{imagerySampler},{createEvidence},{frameOf},{regionAt},{kits},{groundSteps},{streetsMode},{loadEngine}]=await Promise.all(['../data/tile-source.js','../data/imagery.js',
    './feature-evidence.js','../data/frame.js','../core/region.js','./kits.js','../gen/ground/index.js','../gen/streets2/block.js','../gen/streets2/engine.js'].map(f=>import(f)));
  const assets=new URL('../../public/assets/',import.meta.url);
  streetsMode(assets);
  await loadEngine(readFileSync(new URL('streets/osm2streets-251002.wasm',assets)));
  const {origin}=frameOf(41.3,-97.1),SIZE=1024,BLOCK=512;
  // The lot lies across the line between two tiles, the main street along another.
  const lot=[190,150,330,232],drive=[260,84,260,150];
  const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
  const line=(id,points,extra={})=>({id,points,joints:[],box:box(points),cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',...extra});
  const ring=(id,[w,n,e,s],extra)=>({id,outer:[[w,n],[e,n],[e,s],[w,s]],holes:[],box:[w,n,e,s],area:(e-w)*(s-n),...extra});
  const roads=[line('main',[[-400,80],[120,80],[380,84],[1200,84]],{cls:'secondary',name:'Main Street',facts:{lanes:5,tags:{lanes:'5','lanes:both_ways':'1'}}}),line('elm',[[60,-400],[60,900]],{name:'Elm Street'}),
    line('oak',[[420,-400],[420,300],[436,900]],{name:'Oak Street'}),line('mill',[[-400,256],[1200,256]],{cls:'tertiary',name:'Mill Road'}),line('way',[[60,400],[300,404],[436,420]],{name:'Low Way'}),
    line('in',[[260,84],[260,232],[260,256]],{cls:'service'}),line('aisle',[[196,191],[324,191]],{cls:'service',service:'parking_aisle'})];
  const buildings=[ring('shop',[200,100,250,140],{height:6,levels:1,minHeight:0,kind:'retail'})];
  for (let i=0;i<18;i++) for (const z of [100,274,360]) {
    const x=440+i*21;
    buildings.push(ring(`h${x},${z}`,[x,z,x+12,z+9],{height:5,minHeight:0,kind:'house'}));
  }
  // The photograph: asphalt under streets, drives and the lot with its stalls, roofs, and grass that is nowhere quite even.
  const segment=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);};
  const HALF={secondary:6.5,tertiary:5,residential:4.2,service:3.2},grain=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return (s-Math.floor(s)-.5)*14;};
  const colour=(x,z)=>{
    if (buildings.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3])) return [120,96,88,110];
    if (x>lot[0] && x<lot[2] && z>lot[1] && z<lot[3]) {
      const v=z-lot[1],row=v<5.5 || v>18.5 && v<29.5 || v>52.5 && v<63.5 || v>76.5;
      return row && Math.abs((x-lot[0])%2.7-1.35)>1.2?[205,205,205,190]:[92,92,96,80];
    }
    for (const r of roads) if (x>r.box[0]-8 && x<r.box[2]+8 && z>r.box[1]-8 && z<r.box[3]+8) for (let i=1;i<r.points.length;i++) if (segment(x,z,r.points[i-1],r.points[i])<HALF[r.cls]) return [96,96,99,84];
    return [84,112,62,190];
  };
  const block=(bx,bz)=>{
    const rgb=new Uint8ClampedArray(SIZE*SIZE*4),cir=new Uint8ClampedArray(SIZE*SIZE*4);
    for (let j=0,o=0;j<SIZE;j++) for (let i=0;i<SIZE;i++,o+=4) {
      const x=bx*BLOCK+(i+.5)*BLOCK/SIZE,z=bz*BLOCK+(j+.5)*BLOCK/SIZE,[r,g,b,n]=colour(x,z),q=grain(x,z);
      rgb[o]=r+q;rgb[o+1]=g+q;rgb[o+2]=b+q;cir[o]=n+q;cir[o+1]=r+q;cir[o+2]=g+q;rgb[o+3]=cir[o+3]=255;
    }
    return {key:`${bx},${bz}`,bounds:[bx*BLOCK,bz*BLOCK,(bx+1)*BLOCK,(bz+1)*BLOCK],size:SIZE,rgb,cir,masked:false,source:'naip',survey:'test'};
  };
  const blocks=new Map();
  const far=(x,z)=>300+.01*x+1.5*Math.sin(z/90)+Math.sin(x/70),lists='streams woods land zones pitches pools playgrounds grounds farmland wetland sand golf crossings stops signals treeRows landmarks trees rails paths water places addresses guards bridges'.split(' ');
  const out={engine:false,stalls:0};
  for (const [tx,tz,short] of tiles) {
    const bounds=[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE],padded=bounds.map((v,i)=>i<2?v-HALO:v+HALO),side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
    for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=far(padded[0]+i*DEM_STEP,padded[1]+j*DEM_STEP);
    const over=([w,n,e,s],b=padded)=>w<b[2] && e>b[0] && n<b[3] && s>b[1],images=[];
    for (let z=Math.floor(padded[1]/BLOCK);z<=Math.floor(padded[3]/BLOCK);z++) for (let x=Math.floor(padded[0]/BLOCK);x<=Math.floor(padded[2]/BLOCK);x++) {
      const k=`${x},${z}`;
      if (!blocks.has(k)) blocks.set(k,block(x,z));
      images.push(blocks.get(k));
    }
    const near=structuredClone(buildings.filter(b=>over(b.box))),imagery=imagerySampler(images),dem={bounds:padded,side,step:DEM_STEP,heights,source:'test'},lots=[ring('lot',lot)].filter(l=>over(l.box));
    const tile={key:`${tx},${tz}`,tx,tz,bounds,padded,origin,seed:7*tx+tz,region:regionAt(41.3,-97.1,300),dem,rawHeight:latticeSampler(dem),far,imagery,imageBlocks:images,
      evidence:createEvidence({imagery,coarse:new Map(),shapes:new Map(),around:null,height:far}),decisions:{},degraded:short?['road facts']:[],exposure:null,still:new Map(),lidar:null,housing:null,cropBoundaries:[],buildingPlan:null,
      vectors:{...Object.fromEntries(lists.map(k=>[k,[]])),roads:structuredClone(roads).map(r=>short?{...r,facts:undefined}:r),parking:structuredClone(lots),nearBuildings:near,buildings:near.filter(b=>over([(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2,(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2],bounds)),built:near.map(b=>({box:b.box,area:b.area,outer:b.outer}))}};
    for (const kit of kits) if (kit.plan) kit.plan(tile);
    const steps=groundSteps(tile);
    let step;
    do step=steps.next();while (!step.done);
    if (short) continue;
    const packed={};
    for (const m of step.value.meshes) if (m) {
      const h=packed[m.material]??=createHash('sha1');
      for (const v of [m.position,m.index]) h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));
    }
    out[tile.key]=Object.fromEntries(Object.entries(packed).map(([k,h])=>[k,h.digest('hex').slice(0,12)]));
    out.engine||=tile.streetPlan2?.lanes.size>0;
    out.stalls+=tile.parking?.stalls?.length ?? 0;
  }
  return out;
}

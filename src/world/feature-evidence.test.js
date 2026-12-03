import test from 'node:test';
import assert from 'node:assert/strict';
import {coarseBlocks,createEvidence,decide,evidenceOf,hueOf,stepFor} from './feature-evidence.js';
import {createTone} from './evidence-tone.js';
import {createGroundTone} from './evidence-ground.js';
import {bandMissing} from '../data/imagery.js';
import {floats,readFloating} from '../gen/water/bodies.js';
import {lushness} from '../gen/ground/cover.js';

const box=(id,w,n,e,s)=>({id,kind:'pitch',outer:[[w,n],[e,n],[e,s],[w,s]],holes:[],box:[w,n,e,s]});
// A blue court in green grass, known only inside a window (as a tile knows it).
const photo=([w,n,e,s])=>({color(x,z,out=[0,0,0]) {
  if (x<w || z<n || x>e || z>s) return null;
  const court=x>20 && x<140 && z>30 && z<90;
  out[0]=court?60:90;out[1]=court?90:120;out[2]=court?160:60;
  return out;
},ndvi:(x,z)=>x<w || z<n || x>e || z>s?null:x>20 && x<140 && z>30 && z<90?-.1:.4,nir:()=>120});
function coarse(list) {
  const out=new Map();
  for (const [bx,bz] of list) {
    const rgb=new Uint8ClampedArray(256*256*4);
    for (let j=0;j<256;j++) for (let i=0;i<256;i++) {
      const o=(j*256+i)*4,x=bx*1024+i*4,dry=x>700;
      rgb.set(dry?[150,132,96,255]:[92,122,66,255],o);
      if ((i+j*7)%9===0) rgb.set([140,139,138,255],o);
    }
    out.set(`${bx},${bz}`,{key:`${bx},${bz}`,bounds:[bx*1024,bz*1024,(bx+1)*1024,(bz+1)*1024],size:256,rgb});
  }
  return out;
}

test('a feature reads the same from two windows that both hold it',()=>{
  const f=box('court',20,30,140,90),a=createEvidence({imagery:photo([-300,-300,500,500]),coarse:new Map(),shapes:new Map()}),b=createEvidence({imagery:photo([0,0,400,200]),coarse:new Map(),shapes:new Map()});
  assert.deepEqual(a.polygon(f),b.polygon(f));
  assert.equal(a.polygon(f).source,'fine');
  assert.ok(a.polygon(f,{inset:2}).hues.blue>.95);
});
test('a window that holds too little of a feature says nothing about it',()=>{
  const b=createEvidence({imagery:photo([0,0,60,200]),coarse:new Map(),shapes:new Map()});
  assert.equal(b.polygon(box('court',20,30,140,90)),null);
});
test('long features are read from the coarse mosaic, whichever blocks else are held',()=>{
  const f=box('lake',100,100,900,700),a=createEvidence({imagery:photo([-300,-300,500,500]),coarse:coarse([[0,0]]),shapes:new Map()}),b=createEvidence({imagery:photo([600,0,1500,900]),coarse:coarse([[0,0],[1,0],[0,-1]]),shapes:new Map()});
  assert.equal(a.polygon(f).source,'coarse');
  assert.deepEqual(a.polygon(f),b.polygon(f));
});
test('a huge feature asks for a bounded, fixed set of blocks',()=>{
  assert.equal(coarseBlocks([-9000,-9000,9000,9000]).length,9);
  assert.deepEqual(coarseBlocks([-9000,-9000,9000,9000]),coarseBlocks([-9000,-9000,9000,9000]));
});
test('pieces of one feature cut by map tiles are read as one',()=>{
  const whole={id:'p',parts:[box('p',0,0,60,60),box('p',60,0,120,60)],box:[0,0,120,60],whole:true};
  const ev=createEvidence({imagery:photo([-300,-300,500,500]),coarse:new Map(),shapes:new Map([['p',whole]])});
  assert.deepEqual(ev.polygon(box('p',0,0,60,60)).box,ev.polygon(box('p',60,0,120,60)).box);
});
test('tone is continuous and the same from two sets of blocks',()=>{
  const a=createTone(coarse([[0,0],[1,0],[0,1],[1,1],[-1,0],[-1,1],[0,-1],[1,-1],[-1,-1]])),b=createTone(coarse([[0,0],[1,0],[0,1],[1,1],[0,-1],[1,-1],[2,0],[2,1],[2,-1]]));
  assert.deepEqual(a(600,400),b(600,400));
  let last=a(500,400).turf,most=0;
  for (let x=501;x<900;x++) {const t=a(x,400).turf;most=Math.max(most,Math.abs(t-last));last=t;}
  assert.ok(most<.004,`steps of ${most}`);
  assert.ok(a(400,400).turf-a(1000,400).turf>.1);
});
test('ground figures drift and never jump',()=>{
  const g=createGroundTone(photo([-2000,-2000,2000,2000]));
  let last=g(-200,60).paved,most=0;
  for (let x=-199;x<360;x++) {const p=g(x,60).paved;most=Math.max(most,Math.abs(p-last));last=p;}
  assert.ok(most<.08,`steps of ${most}`);
});
test('stub tiles know nothing and break nothing',()=>{
  assert.equal(evidenceOf({imagery:null,rawHeight:()=>3}).polygon(box('a',0,0,10,10)),null);
  const t={};decide(t,'age','r1',.12345678);
  assert.deepEqual(t.decisions,{'age|r1':.1235});
  assert.equal(stepFor(40),.75);
  assert.equal(hueOf(60,90,160),'blue');
});
test('a missing band is noticed; dark water and forest are not',()=>{
  const fill=(a,share)=>{const d=new Uint8ClampedArray(4000*4);for (let i=0;i<4000;i++) d.set(i<4000*share?a:[90,110,80,255],i*4);return d;};
  assert.equal(bandMissing(fill([0,120,110,255],.05)),true);
  assert.equal(bandMissing(fill([0,42,58,255],.6)),false);
  assert.equal(bandMissing(fill([12,60,20,255],.6)),false);
});
const lake=paint=>{const out=[];for (let z=0;z<200;z+=4) for (let x=0;x<300;x+=4) {const [r,g,b]=paint(x,z);out.push({x:x+2,z:z+2,r,g,b,l:r*.3+g*.59+b*.11,v:null});}return out;};
test('mats along a bank are algae; a flight line, a glint and green water are not',()=>{
  const water=[40,56,58],mat=[112,140,52],edge=(x,z)=>Math.min(x,z,300-x,200-z);
  assert.ok(readFloating(lake((x,z)=>edge(x,z)<34 && z<150?mat:water),4).amount>0);
  assert.equal(readFloating(lake(x=>x>150?mat:water),4).amount,0);
  assert.equal(readFloating(lake((x,z)=>Math.hypot(x-150,z-100)<30?[180,182,180]:water),4).amount,0);
  assert.equal(readFloating(lake(()=>[96,120,60]),4).amount,0);
  assert.equal(readFloating(lake((x,z)=>edge(x,z)<3?mat:water),4).amount,0);
  assert.equal(floats(112,140,52,.02,50),false);
});
test('open ground in green country is green, dormant country is straw, and deserts are bare',()=>{
  assert.ok(lushness(.03,false)>.65);
  assert.ok(lushness(-.1,false)<.4);
  assert.ok(lushness(-.05,true)<.15);
});

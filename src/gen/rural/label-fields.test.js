import test from 'node:test';
import assert from 'node:assert/strict';
import {readFields,groundOf} from './read-field.js';
import {area,boxRing,inside} from './layout.js';
import {planField} from './plan-field.js';
import {canopyPoints} from '../horizon.js';
import {buildSite} from '../vegetation/site.js';

const bounds=[-256,0,256,256];
const image={
  color(x,z,out=[0,0,0]) {
    out[0]=48;out[1]=96+9*Math.cos(z*1.7);out[2]=56;
    return out;
  },
  ndvi:()=>.48,
};
const farm=(box=bounds)=>({bounds:box,vectors:{},imagery:image,cdl:{code:()=>5}});

test('consistent crop labels supply missing rows across a tile boundary',()=>{
  const rows=box=>{
    const t=farm(box),{out}=readFields(t);
    assert.equal(out.length,1);
    const [o]=out;
    assert.equal(o.crop,'soybean');
    assert.equal(o.yaw,Math.PI/2);
    return planField(o,t).pieces.map(p=>[p.kind,p.x,p.z,p.sz].join(','));
  };
  const parts=[...rows([-256,0,0,256]),...rows([0,0,256,256])];
  assert.equal(parts.length,new Set(parts).size);
  assert.ok(parts.length>2400 && parts.length<3000);
  assert.deepEqual(parts.sort(),rows(bounds).sort());
});

test('the photo fallback needs broad agreement and invents no crop variety',()=>{
  const t=farm();t.cdl=null;
  const [f]=readFields(t).out;
  assert.equal(f.crop,'farmland');
  assert.equal(f.across,0);
  assert.equal(planField(f,t).pieces.length,0);
  const flat={...image,color:()=>[48,96,56]};
  assert.equal(readFields({...t,imagery:flat}).out.length,0);
  assert.equal(readFields({...t,imagery:{...image,ndvi:()=>.08}}).out.length,0);
  assert.equal(readFields({...t,vectors:{golf:[{}]}}).out.length,0);
});

test('orchard labels and isolated votes do not extend annual fields into clearings',()=>{
  for (const code of [()=>75,()=>69,(x,z)=>Math.abs(x)<10 && z<15?1:121]) {
    assert.equal(readFields({...farm(),cdl:{code}}).out.length,0);
  }
});

test('an orchard without measured spacing keeps observed crowns where survey labels disagree',()=>{
  const t=farm(),orchard={...area(boxRing([-300,-64,300,300])),id:9,kind:'orchard'};
  t.vectors.farmland=[orchard];
  t.cdl.of=()=>({crop:'orchard',share:.78});
  t.imagery=null;
  assert.equal(readFields(t).out.length,0);
  assert.equal(buildSite(t).cropAt(40,60),false);
  assert.equal(buildSite({...t,ruralFarmland:[orchard]}).cropAt(40,60),true);
});

test('near and distant crops both leave the wood, surveyed trees and windbreaks open',()=>{
  const t=farm(),wood=area(boxRing([-100,20,-50,220]));
  t.vectors={woods:[wood],trees:[[53,90,{radius:4}]],treeRows:[[[-400,128],[400,128]]]};
  const fields=readFields(t);
  assert.ok(fields.out.every(f=>!inside(f.shape,-80,110)));
  const pieces=fields.out.flatMap(f=>planField(f,t).pieces);
  assert.ok(pieces.length>1500);
  assert.ok(pieces.every(p=>Math.abs(p.z-128)>1.9 && Math.hypot(p.x-53,p.z-90)>2.9));
  const survey={...t,imagery:null,horizon:true};
  const ruralCrops=groundOf(readFields(survey)),none=()=>0;
  assert.ok(ruralCrops.some(f=>f.crop==='soybean' && inside(f.shape,20,60)));
  const isWood=(x,z)=>inside(wood,x,z);
  const trees=canopyPoints({...t,ruralCrops},bounds,none,none,none,isWood,none);
  assert.ok(trees.length>20 && trees.every(p=>isWood(p.x,p.z)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {Model} from '../recreation/model.js';
import {assembleRural} from './assemble.js';
import {orchardTracks} from './headlands.js';
import {rowSpectrum} from './row-spectrum.js';
import {fieldFinish,CLASS} from '../ground/cover.js';
import {fieldModels} from './models-field.js';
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

test('isolated votes do not extend planted fields into clearings',()=>{
  for (const value of [75,69,1]) {
    assert.equal(readFields({...farm(),cdl:{code:(x,z)=>Math.abs(x)<10 && z<15?value:121}}).out.length,0);
  }
});

test('a mapped orchard with agreeing survey labels uses nominal spacing without photos',()=>{
  const t=farm(),orchard={...area(boxRing([-300,-64,300,300])),id:9,kind:'orchard'};
  t.vectors.farmland=[orchard];
  t.cdl.of=()=>({crop:'orchard',share:.78});
  t.imagery=null;
  assert.ok(planField(readFields(t).out[0],t).pieces.length>100);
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

test('CDL woody blocks use rotated image rows, clear headlands and agree across tiles',()=>{
  const yaw=Math.PI/6;
  const imagery={color(x,z) {
    const l=115+34*Math.cos((x*Math.cos(yaw)-z*Math.sin(yaw))*Math.PI/2);
    return [l,l+10,l];
  }};
  for (const [code,name] of [[68,'apple'],[69,'grape'],[72,'citrus'],[75,'almond'],[76,'walnut'],[204,'pistachio'],[212,'citrus']]) {
    const rows=box=>{
      const t={...farm(box),imagery,cdl:{code:(x,z)=>x>=-192 && x<192 && z>=16 && z<240?code:0}};
      const list=readFields(t).out;
      assert.equal(list.length,1);
      const [o]=list;
      assert.equal(o.block.name,name);
      assert.ok(Math.abs(o.yaw-yaw)<.01);
      const pieces=planField(o,t).pieces;
      assert.ok(pieces.every(p=>p.z>=19.4 && p.z<=236.6 && Math.abs(p.x)<188.6));
      assert.ok(pieces.length>120);
      return pieces.map(p=>[p.kind,p.x.toFixed(5),p.z.toFixed(5),p.sz.toFixed(5)].join(','));
    };
    const parts=[...rows([-256,0,0,256]),...rows([0,0,256,256])].sort();
    assert.equal(parts.length,new Set(parts).size);
    assert.deepEqual(parts,rows(bounds).sort());
  }
});

test('single bays and four-row trellises keep the same triangle budget per row',()=>{
  for (const [name,limit] of [['vine',36],['vineDouble',66]]) {
    for (const rows of [1,4]) {
      const model=new Model();
      fieldModels[name+(rows===1?'':'Block')](model);
      const mesh=model.build();
      assert.equal((mesh.index?.count ?? mesh.attributes.position.count)/3,limit*rows);
    }
  }
});

test('orchard and trellis pieces leave parcel holes, roadways and cross alleys open',()=>{
  for (const code of [69,75]) {
    const plot={...area(boxRing([-96,-32,96,240]),[boxRing([16,30,42,70])]),id:1,kind:'farm',cls:code===69?'vineyard':'orchard',csb:true,code};
    const t={bounds,vectors:{roads:[{points:[[-60,-10],[-60,240]],width:6}]},cropBoundaries:[plot]};
    const [o]=readFields(t).out;
    const rows=planField(o,t).pieces;
    assert.ok(rows.length>200);
    assert.ok(rows.every(p=>Math.abs(p.x+60)>=3 && Math.abs(p.z-90)>=2.49 && (p.x<16 || p.x>42 || p.z<30 || p.z>70)));
    assert.ok(rows.some(p=>code===69?p.trellisRows===4:p.kind==='veg:ornamental'));
  }
});

test('perennial spectra recover narrow and broad spacings and read the exposed alley',()=>{
  const centres=[[-32,-22],[0,0],[32,22]];
  for (const [spacing,angle,wet] of [[2.4,.3,true],[5.5,Math.PI/2,false]]) {
    const alley=(x,z)=>Math.cos((x*Math.cos(angle)-z*Math.sin(angle))*Math.PI*2/spacing)>.35;
    const photo={color:(x,z)=>alley(x,z)?[145,146,100]:[51,90,39],ndvi:(x,z)=>alley(x,z) && !wet?.04:.4};
    const block=rowSpectrum(photo,centres,'vineyard');
    assert.ok(Math.abs(block.across-spacing)<.25);
    assert.ok(Math.abs(block.yaw-angle)<.04);
    assert.ok(block.cover>=.5 && block.cover<=.7);
    assert.equal(fieldFinish({crop:'vineyard',block},{arid:wet}).cls,wet?CLASS.lawn:CLASS.soil);
  }
  assert.equal(rowSpectrum({color:()=>[84,86,65]},centres,'orchard'),null);
});

test('mapped direction and spacing outrank periodic alley evidence',()=>{
  const t=farm();
  t.vectors.farmland=[{...area(boxRing([10,10,210,210])),id:12,kind:'vineyard',raw:{row_spacing:'3.2',direction:'140'}}];
  const [o]=readFields(t).out;
  assert.equal(o.across,3.2);
  assert.equal(Math.round(o.yaw*180/Math.PI),40);
});

test('a vineyard wider than the shared imagery uses identical measured blocks on both sides of a seam',()=>{
  const rows=box=>{
    const t=farm(box);
    t.vectors.farmland=[{...area(boxRing([-1500,-1200,1500,1200])),id:7,kind:'vineyard'}];
    const list=readFields(t).out;
    for (const o of list) {
      assert.equal(o.block.alley,'grass');
      assert.ok(Math.abs(o.across-2*Math.PI/1.7)<.15);
    }
    return list.flatMap(o=>planField(o,t).pieces.map(p=>[p.kind,p.x.toFixed(5),p.z.toFixed(5),p.sz.toFixed(5),p.variant].join(',')));
  };
  const halves=[...rows([-256,0,0,256]),...rows([0,0,256,256])];
  assert.ok(halves.length>100);
  assert.deepEqual(halves.sort(),rows(bounds).sort());
});

test('an orchard access lane needs a continuous pale strip with greener banks',()=>{
  const plot={box:[0,0,32,32],shape:area(boxRing([-5,-5,40,40])),yaw:0};
  const surface=(x,z)=>z>=10 && z<14;
  const photo={color:(x,z)=>surface(x,z)?[151,135,103]:[51,92,41],ndvi:(x,z)=>surface(x,z)?.08:.4};
  const tracks=orchardTracks(plot,photo);
  assert.equal(tracks.length,1);
  assert.deepEqual(tracks[0].box,[0,9.5,32,13.5]);
  assert.equal(orchardTracks(plot,{...photo,ndvi:()=>.08}).length,0);
  assert.equal(orchardTracks(plot,{...photo,ndvi:()=>.46}).length,0);
});

test('a roadway costs only its row of a trellis bundle',()=>{
  const tile={bounds,height:()=>0,space:{standing:()=>false},surfaceAt:x=>x< -3?'road':'ground'};
  const bay={x:0,z:70,sx:1,yaw:0,foot:[10.35,11.76],open:true};
  const pieces=[{...bay,kind:'veg:vineyard',sz:1},{...bay,kind:'rural.vineBlock',trellisRows:4,sz:12}];
  const {instances,colliders}=assembleRural(tile,[{id:11,kind:'vineyard',pieces,paint:[],fences:[],flats:[]}]);
  assert.deepEqual(instances.map(p=>[p.kind,p.count]),[['veg:vineyardEnd',3],['rural.vine',3]]);
  assert.equal(colliders.filter(p=>p.kind==='trellis').length,3);
});

test('an isolated berry label only yields to continuing measured orchard rows',()=>{
  const rows=(label,turn=false,photo=true,box=bounds)=>{
    const t=farm(box);
    t.cdl.code=(x,z)=>x>=0 && x<16 && z>=64 && z<80?label:68;
    t.imagery=photo?{color(x,z){
      const across=turn && Math.abs(x-8)<14 && Math.abs(z-72)<14?x:z;
      const y=100+45*Math.cos(across*Math.PI/2.8);
      return [y,y+15,y];
    }}:null;
    return readFields(t).out.flatMap(o=>planField(o,t).pieces).filter(p=>p.x>=0 && p.x<16 && p.z>=64 && p.z<80)
      .map(p=>[p.x,p.z,p.sx]);
  };
  const whole=rows(242);
  assert.ok(whole.length>0);
  assert.deepEqual(rows(242,false,true,[0,0,256,256]),whole);
  assert.equal(rows(242,true).length,0);
  assert.equal(rows(242,false,false).length,0);
  assert.deepEqual(rows(55),whole);
  for (const label of [0,1,121,69,176]) assert.equal(rows(label).length,0);
});

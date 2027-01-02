import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrid,fillPolygon} from '../raster.js';
import {detectPavement} from '../pavement.js';
import {SCALE} from '../clip.js';
import {figures,readEvidence} from '../evidence.js';
import {collide,corners,StallSet} from './stalls.js';
import {strokes} from './lettering.js';
import {simplify,snapWidth,fitStrip} from '../drives/strip.js';
import {nameKey,readDrive} from '../drives/hints.js';
import {seenByAll} from '../drives/plan.js';
import {driveField} from '../drives/trace.js';

// A picture: lawn everywhere, asphalt in boxes, white lines every `pitch` metres in rows.
function picture({pads=[],rows=[],strips=[]}) {
  const inBox=(x,z,[a,b,c,d])=>x>=a && x<c && z>=b && z<d;
  const paved=(x,z)=>pads.some(p=>inBox(x,z,p)) || strips.some(s=>inBox(x,z,s));
  const lit=(x,z)=>rows.some(r=>{
    const c=Math.cos(r.angle ?? 0),s=Math.sin(r.angle ?? 0),u=(x-r.x)*c+(z-r.z)*s,v=-(x-r.x)*s+(z-r.z)*c;
    if (u<0 || u>r.length || v<0 || v>r.depth) return false;
    const k=((u+v*(r.slant ?? 0))/r.pitch)%1;
    return Math.min(k,1-k)*r.pitch<.3;
  });
  const color=(x,z,out=[0,0,0])=>{
    const g=lit(x,z)?205:paved(x,z)?112:null;
    if (g===null) {out[0]=86;out[1]=112;out[2]=70;} else {out[0]=g;out[1]=g;out[2]=g-2;}
    return out;
  };
  return {color,ndvi:(x,z)=>paved(x,z)?-.05:.35,nir:()=>100};
}
const tileAt=(tx,tz,imagery,extra={})=>{
  const bounds=[tx*256,tz*256,tx*256+256,tz*256+256],padded=bounds.map((v,i)=>i<2?v-64:v+64);
  return {bounds,padded,imagery,vectors:{roads:[],nearBuildings:[],water:[],parking:[],zones:[],places:[],addresses:[],...extra}};
};
function read(tile,seed) {
  // The seed strip is a mapped drive: a row read from the picture alone must be one a car can get to (reach.js).
  const z=(seed[1]+seed[3])/2;
  tile.vectors.roads.push({cls:'service',service:'driveway',points:[[seed[0],z],[seed[2],z]],box:[seed[0],z,seed[2],z],width:seed[3]-seed[1]});
  const blocked=createGrid(tile.padded,1,Uint8Array),seeds=createGrid(tile.padded,1,Uint8Array);
  fillPolygon(seeds,[[[seed[0],seed[1]],[seed[2],seed[1]],[seed[2],seed[3]],[seed[0],seed[3]]]],1);
  const region=detectPavement(tile,blocked,seeds);
  return {region,stalls:tile.lotRead.stalls};
}

test('painted rows are read where they are, each stall on its lines, and both tiles at a seam agree',()=>{
  const imagery=picture({pads:[[200,100,330,180]],rows:[{x:215,z:112,length:100,depth:11,pitch:2.75},{x:215,z:150,length:100,depth:5.5,pitch:2.75}]});
  const a=read(tileAt(0,0,imagery),[200,136,330,142]),b=read(tileAt(1,0,imagery),[200,136,330,142]);
  const inRow=(list,z0,z1)=>list.filter(p=>p.z>z0 && p.z<z1 && p.x>216 && p.x<250);
  assert.ok(inRow(a.stalls,111,124).length>=20,`double row ${inRow(a.stalls,111,124).length}`);
  assert.ok(inRow(a.stalls,149,157).length>=9,`single row ${inRow(a.stalls,149,157).length}`);
  for (const p of inRow(a.stalls,111,157)) {
    const off=((p.x-215)/2.75)%1;
    assert.ok(Math.abs(off-.5)<.2,`stall middle ${off.toFixed(2)}`);
    assert.ok(Math.abs(Math.abs(p.fz)-1)<.03,`square ${p.fx} ${p.fz}`);
  }
  // Noses meet in a double row.
  const north=a.stalls.filter(p=>p.z>111 && p.z<117),south=a.stalls.filter(p=>p.z>=118 && p.z<124);
  assert.ok(north.every(p=>p.fz>0) && south.every(p=>p.fz<0));
  const key=p=>`${p.x.toFixed(2)},${p.z.toFixed(2)},${p.fz.toFixed(2)}`,near=list=>new Set(list.filter(p=>Math.abs(p.x-256)<12).map(key));
  const A=near(a.stalls),B=near(b.stalls);
  assert.ok(A.size>8);
  assert.deepEqual([...A].sort(),[...B].sort());
});

test('where the infrared is a guess grey ground is no lot; rows of stalls that are seen on it are',()=>{
  const area=region=>region.reduce((sum,q)=>sum+Math.abs((q.outer ?? q).reduce((a,p,i,r)=>{const n=r[(i+1)%r.length],[x,z,u,v]=p.X===undefined?[...p,...n]:[p.X/SCALE,p.Y/SCALE,n.X/SCALE,n.Y/SCALE];return a+x*v-u*z;},0)/2),0);
  const of=(rows,source)=>{const imagery=picture({pads:[[60,60,200,150]],rows});imagery.blocks=new Map(['0,0','-1,0','0,-1','-1,-1'].map(key=>[key,{key,source}]));const {region,stalls}=read(tileAt(0,0,imagery),[60,100,200,106]);return {m2:area(region),stalls:stalls.length};};
  const rows=[{x:75,z:112,length:100,depth:11,pitch:2.75}];
  assert.ok(of([],'naip').m2>8000,'with infrared the grey ground is a lot');
  for (const source of ['naip without infrared','basemap']) {
    assert.ok(of([],source).m2<200,`${source}: ${of([],source).m2}`);
    const seen=of(rows,source);
    assert.ok(seen.stalls>30 && seen.m2>1200 && seen.m2<4000,`${source}: ${JSON.stringify(seen)}`);
  }
});

test('slanted rows keep their slant',()=>{
  const imagery=picture({pads:[[40,40,200,120]],rows:[{x:60,z:70,length:100,depth:5.5,pitch:3.6,slant:Math.tan(35*Math.PI/180)}]});
  const {stalls}=read(tileAt(0,0,imagery),[40,95,200,102]);
  assert.ok(stalls.length>12,`stalls ${stalls.length}`);
  for (const p of stalls) {
    assert.ok(Math.abs(p.uz)<.12,`row runs east ${p.uz}`);
    const lean=Math.abs(p.fx/p.fz);
    assert.ok(lean>.45 && lean<1,`lean ${lean}`);
  }
});

test('figures belong to the picture: pavement reads near nothing and lawn near one whatever the stretch',()=>{
  for (const shift of [0,-.35]) {
    const grey=[],light=[],all=[],lum=[];
    for (let i=0;i<400;i++) {const road=i<160,v=(road?.02:.42)+shift+(i%7)*.004;all.push(v);lum.push(road?120:95);if (road) {grey.push(v);light.push(120);}}
    const f=figures(grey,light,all,lum);
    assert.ok(Math.abs(f.paved-(.03+shift))<.03 && f.green-f.paved>.3);
  }
});

test('stalls never overlap and strays are dropped',()=>{
  const set=new StallSet(),stall=(x,z,score=1)=>({x,z,fx:0,fz:1,ux:1,uz:0,pitch:2.75,depth:5.5,score,angled:false});
  for (let i=0;i<6;i++) set.offer(stall(i*2.75,0));
  set.offer(stall(4,0,.5));
  set.offer(stall(60,0));
  const list=set.settle(3);
  assert.equal(list.length,6);
  for (const a of list) for (const b of list) if (a!==b) assert.ok(!collide(corners(a,.1),corners(b,.1)));
});

test('a drive is traced to the street it is paved to, with its width',()=>{
  const imagery=picture({pads:[[0,120,256,129]],strips:[[100,129,105.5,150]]});
  const road={id:'r',cls:'residential',service:'',name:'Oak Lane',points:[[-60,124.5],[300,124.5]],box:[-60,124.5,300,124.5]};
  const house={id:'h',outer:[[92,150],[108,150],[108,162],[92,162]],holes:[],box:[92,150,108,162],area:192,minHeight:0};
  const tile=tileAt(0,0,imagery,{roads:[road],nearBuildings:[house]});
  const hint=readDrive(tile,driveField(tile),house.outer,nameKey('OAK LN'));
  assert.ok(hint.strong);
  assert.equal(hint.road.name,'Oak Lane');
  assert.ok(Math.abs(hint.points[0][0]-102.7)<1,`middle ${hint.points[0][0]}`);
  assert.ok(Math.abs(hint.street-5.5)<1.1,`width ${hint.street}`);
  assert.ok(readEvidence(tile).paved(102.5,140)>.8);
});

test('names meet across spellings; strips crossing a seam are laid only if both tiles see them',()=>{
  assert.equal(nameKey('N Oak Ln'),nameKey('Oak Lane North'));
  assert.notEqual(nameKey('Oak Lane'),nameKey('Oak Court'));
  assert.ok(seenByAll([[10,10],[40,60]]));
  assert.ok(seenByAll([[240,100],[290,100]]));
  assert.ok(!seenByAll([[240,100],[330,100]]));
});

test('lines, widths and letters',()=>{
  assert.equal(simplify([[0,0],[1,.1],[2,-.1],[3,0],[3,4]],.5).length,3);
  assert.equal(snapWidth(5.1),5.2);
  const read=(x)=>Math.abs(x-10)<1.6?1:0,fit=fitStrip([[9,0],[9,14]],read);
  assert.ok(Math.abs(fit.points[0][0]-10)<.4 && Math.abs(fit.street-3.2)<.9);
  assert.ok(strokes('DRIVE THRU').list.length>20);
});

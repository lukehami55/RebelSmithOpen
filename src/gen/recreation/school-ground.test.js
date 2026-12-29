import test from 'node:test';
import assert from 'node:assert/strict';
import {endZones,schoolGround} from './school-ground.js';
import {planField} from './plan-field.js';
import {makeFrame,boxesOverlap} from './geometry.js';

// Grass all round but for a bare strip along one side: where the seats are.
const photo=(f,bare)=>({ndvi:(x,z)=>{const [u,v]=f.local(x,z);return bare(u,v)?.02:.5;},color:(x,z,c=[0,0,0])=>{const [u]=f.local(x,z),q=Math.abs(u)>45.7?[150,60,60]:[70,110,60];q.forEach((w,k)=>{c[k]=w;});return c;}});
const obsOf=(f,o={})=>({id:'p',frame:f,sport:'football',turf:true,wear:{a:0,b:0,mid:0},lit:false,origin:{},...o});

test('a school ground: the large stand with its press box on the built side, all facing the field, masts and one board',()=>{
  for (const [ux,uz] of [[1,0],[0,1],[.6,.8]]) for (const side of [-1,1]) {
    const f=makeFrame(10,20,ux,uz,54.865,24.385),track={x:10,z:20,ux,uz,straight:42.2,inner:36.5,outer:46.3,lanes:8};
    const tile={imagery:photo(f,(u,v)=>v*side>47 && v*side<57 && Math.abs(u)<34),vectors:{},origin:{}},obs=obsOf(f),field=planField(obs,{inTrack:true}),r=schoolGround(field,tile,{obs,track});
    assert.ok(!field.pieces.some(p=>/bleacher|lightPole/.test(p.kind)));
    const banks=r.pieces.filter(p=>/^grandstand\.rows/.test(p.kind)),of=s=>banks.filter(p=>f.local(p.x,p.z)[1]*s>0),run=l=>l.reduce((t,p)=>t+p.box[0]*2,0);
    assert.ok(run(of(side))>48 && run(of(side))<76,`home ${run(of(side))}`);
    assert.ok(of(side).every(p=>p.kind==='grandstand.rows10'));
    assert.ok(run(of(-side))<run(of(side))*.6);
    const press=r.pieces.filter(p=>p.kind==='sport.pressBox'),masts=r.pieces.filter(p=>p.kind==='sport.lightPole'),board=r.pieces.filter(p=>p.kind==='sport.gridBoard');
    assert.deepEqual([press.length,masts.length,board.length],[1,4,1]);
    assert.ok(f.local(press[0].x,press[0].z)[1]*side>54);
    for (const p of [...banks,...press,...masts,...board]) assert.ok((f.x-p.x)*Math.sin(p.yaw)+(f.z-p.z)*Math.cos(p.yaw)>0,`${p.kind} looks away`);
    const box=p=>({x:p.x,z:p.z,ux:Math.cos(p.yaw),uz:-Math.sin(p.yaw),hu:p.box[0],hv:p.box[1]});
    for (const m of masts) assert.ok(banks.every(b=>!boxesOverlap(box(m),box(b),0)),'a mast in the seats');
  }
});

test('a field with grass on both sides and no lamps keeps a bench or two; what stands there already is left alone',()=>{
  const f=makeFrame(0,0,1,0,54.865,24.385),tile={imagery:photo(f,()=>false),vectors:{},origin:{}},obs=obsOf(f,{turf:false}),field=planField(obs);
  assert.equal(schoolGround(field,tile,{obs}),null);
  assert.ok(field.pieces.some(p=>p.kind==='sport.bleacher'));
  // A stand the photo has already given gets the press box and no second stand beside it.
  const held={...tile,streetPlan:{stands:[{x:0,z:40,ux:1,uz:0,width:60,depth:7.6,rows:10}]}},lit=obsOf(f,{turf:false,lit:true}),r=schoolGround(planField(lit),held,{obs:lit});
  assert.ok(!r.pieces.some(p=>/^grandstand/.test(p.kind) && p.z>0));
  assert.equal(r.pieces.filter(p=>p.kind==='sport.pressBox' && p.z>0).length,1);
});

test('end zones are painted where they differ in hue, not where yard lines only brighten the middle',()=>{
  const f={hu:54.9,hv:24.4,at:(u,v)=>[u,v]},look=(ends,middle)=>endZones({imagery:{color(x,z,c) {(Math.abs(x)>45?ends:middle).forEach((v,i)=>{c[i]=v;});return true;}}},f);
  assert.equal(look([47,95,65],[71,113,80]),null);
  assert.ok(look([172,160,128],[129,150,124]));
  assert.ok(look([120,40,45],[71,113,80]));
  assert.ok(look([228,230,226],[96,133,100]));
});

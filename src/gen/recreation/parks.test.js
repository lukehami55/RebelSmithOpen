import test from 'node:test';
import assert from 'node:assert/strict';
import {planPromenade} from './promenade.js';
import {assemble} from './assemble.js';
import {areaOf,boundsOf,circleRing,insideShape,lineDistance,makeFrame,meet} from './geometry.js';
import {playOutline} from './play-pad.js';
import {readPlayground} from './read-playground.js';
import {planPlayground} from './plan-playground.js';
import {planDiamond} from './plan-diamond.js';
import {fitDiamondFixtures} from './fixtures.js';

const area=(kind,outer)=>({kind,id:kind,outer,holes:[],box:boundsOf(outer)});
const line=(points,o={})=>({points,box:boundsOf(points),...o});
const rect=(...args)=>makeFrame(0,0,1,0).rect(...args);
const tile=(extra={},bounds=[-128,-128,128,128])=>({bounds,region:{},height:()=>1,
  vectors:{water:[],parking:[],nearBuildings:[],pitches:[],paths:[],roads:[],landmarks:[],...extra}});
const image=(read,ndvi)=>({ndvi,color(x,z,c=[]) {const rgb=read(x,z);for (let i=0;i<3;i++) c[i]=rgb[i];return c;}});

test('a named beach walk needs a park, never invents a ride and leaves stairs clear',()=>{
  const walk=line([[-65,0],[65,0]],{name:'North Boardwalk',id:'walk',surface:'wood'});
  const stairs=line([[0,0],[0,25]],{cls:'steps'}),park=area('theme_park',rect(-80,-50,80,12));
  const beach=area('beach',rect(-80,5,80,80)),v={paths:[walk,stairs],sand:[beach]};
  assert.deepEqual(planPromenade(tile(v)),[]);
  const recipes=planPromenade(tile({...v,zones:[park]}));
  assert.deepEqual(recipes.map(r=>r.part),['walk']);
  assert.ok(recipes[0].regions.some(g=>g.finish==='woodDeck' && insideShape(20,0,g)));
  assert.ok(recipes[0].pieces.length>4);
  for (const p of recipes[0].pieces) {
    assert.ok(p.z>5);
    assert.ok(lineDistance(p.x,p.z,stairs.points)>2);
  }
  assert.deepEqual(planPromenade(tile({...v,zones:[park],decks:[walk]})),[]);
  assert.deepEqual(planPromenade(tile({...v,zones:[park],paths:[{...walk,bridge:true}]})),[]);
});

test('surveyed track batches once, including across a tile edge, with no supports on paths',()=>{
  const track=line([[-65,0],[-34,9],[6,0],[42,-11],[77,2]],{type:'line',cls:'roller_coaster',raw:{roller_coaster:'track'},id:'coaster'});
  const path=line([[-5,-30],[-5,30]]),v={paths:[path],sites:[track]};
  assert.deepEqual(planPromenade(tile({sites:[{...track,raw:{roller_coaster:'station'}}]})),[]);
  const generate=b=>{const t=tile(v,b);return assemble(planPromenade(t),t);};
  const all=generate(),a=generate([-128,-128,0,128]),b=generate([0,-128,128,128]);
  assert.equal(all.meshes.length,1);
  assert.equal(all.meshes[0].index.length,a.meshes[0].index.length+b.meshes[0].index.length);
  assert.ok(all.meshes[0].index.length/3<1600);
  assert.ok(all.meshes[0].position.every(Number.isFinite));
  assert.ok(all.colliders.length>0 && all.colliders.every(p=>lineDistance(p.x,p.z,path.points)>1.6));
});

test('a track crosses the settled hall roof even when the source height is low',()=>{
  const track=line([[-25,0],[25,0]],{type:'line',cls:'roller_coaster',raw:{roller_coaster:'track'},id:'ride'});
  const hall=area('commercial',rect(-7,-6,7,6));
  const t=tile({sites:[track],nearBuildings:[hall]});
  t.buildingPlan={byId:new Map([[hall.id,{reg:{cx:0,cz:0,angle:0},f:{seed:1},massing:{height:4},exposedDecks:[{y:18,slope:0}]}]])};
  const bars=[];
  planPromenade(t)[0].build({build:{bar:(a,b,r)=>{if (r===.115) bars.push(a,b);}},own:()=>true,collide:()=>{},tile:t});
  const over=bars.filter(([x])=>Math.abs(x)<7);
  assert.ok(over.length>0 && over.every(([,y])=>y>20));
});

test('a broad hall reserves the same crossing height with and without roof returns',()=>{
  const track=line([[-31,0],[31,0]],{type:'line',cls:'roller_coaster',raw:{roller_coaster:'track'},id:'ride'});
  const hall=area('commercial',rect(-17,-11,17,11));
  function over(height) {
    const t=tile({sites:[track],nearBuildings:[hall]});
    t.buildingPlan={byId:new Map([[hall.id,{massing:{height}}]])};
    const bars=[];
    planPromenade(t)[0].build({build:{bar:(a,b,r)=>{if (r===.115) bars.push(a,b);}},own:()=>true,collide:()=>{},tile:t});
    return bars.filter(([x])=>Math.abs(x)<10);
  }
  const surveyed=over(11.6);
  assert.ok(surveyed.length>0);
  assert.deepEqual(over(4.7),surveyed);
});

test('light fill follows the observed rim, with a flush approach reserved before equipment',()=>{
  const p=area('playground',circleRing(0,0,11,8).map(([x,z])=>[x*1.9,z]));
  const bare=(x,z)=>Math.hypot(x/20,z/11)<1;
  const t=tile({paths:[line([[0,28],[0,12]],{cls:'footway'})]});
  t.imagery=image((x,z)=>bare(x,z)?[192,184,164]:[80,115,62],(x,z)=>bare(x,z)?0:.35);
  const o=readPlayground(t,p),r=planPlayground(o);
  assert.equal(o.shape.outer.length,32);
  assert.equal(o.finish,'woodchips-bleached');
  assert.equal(o.access.length,1);
  assert.ok(r.regions.some(q=>q.finish==='concrete' && insideShape(0,10,q)));
  assert.ok(r.regions.some(q=>q.finish==='concrete' && insideShape(0,11.8,q)));
  assert.ok(r.placed.length>0 && r.placed.every(q=>lineDistance(q.x,q.z,o.access[0].points)>1));
  for (const [i,q] of r.regions.entries()) for (const s of r.regions.slice(i+1)) assert.ok(meet(q,s).reduce((sum,g)=>sum+areaOf(g),0)<.1);
  assert.strictEqual(playOutline(p,null),p.outer);
  assert.strictEqual(playOutline(p,image(()=>[170,163,151],()=>0)),p.outer);
  const box=area('playground',rect(-12,-6,12,6));
  assert.strictEqual(playOutline(box,t.imagery),box.outer);
});

test('an off-centre dugout roof moves the fence opening on the same side',()=>{
  const obs={home:[0,0],bx:Math.SQRT1_2,bz:Math.SQRT1_2,base:21.34,arc:21.3,foul:2,grass:false,sure:true};
  const pitch=area('pitch',rect(-10,-10,65,65)),t=tile();
  const roof=(x,z)=>Math.abs(x-17)<3.5 && Math.abs(z+7.4)<1.5;
  t.imagery=image((x,z)=>roof(x,z)?[64,111,164]:[90,135,90],(x,z)=>roof(x,z)?0:.4);
  const r=fitDiamondFixtures(planDiamond(obs,pitch,t),t);
  const dug=r.pieces.filter(q=>q.kind==='sport.dugout');
  assert.equal(dug.length,1);
  assert.ok(Math.abs(dug[0].x-17)<.5 && Math.abs(dug[0].z+7.4)<.5);
  assert.ok(r.pieces.some(q=>q.kind==='sport.teamBench'));
  assert.ok(r.paint.some(q=>q.worn));
  for (const {spans} of r.fences) for (const {a,b} of spans) assert.ok(lineDistance(17,-6.2,[a,b])>=3);
});

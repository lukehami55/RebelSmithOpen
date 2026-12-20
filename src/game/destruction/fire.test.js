import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createFire} from './fire.js';
import {rng} from '../../core/rng.js';

/** A yard with everything that burns: two houses, a fence between them, trees, a bench, shrubs and dry grass. */
export function yard(make,options={},seed=7) {
  const log=[],say=(name,o)=>log.push(name+JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toFixed(6):typeof v==='symbol' || typeof v==='function'?undefined:k==='b' || k==='c' || k==='tree'?undefined:v));
  const square=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
  const houses=[[0,0],[17,0]].map(([x,z],i)=>({id:'h'+i,type:'prism',kind:'building',ring:square(x,z,5),y0:0,y1:6})),books=new Map(houses.map(c=>[c,{id:c.id,ring:c.ring,base:0,roof:6,height:6,area:100,material:'wood',burning:0,gone:false}]));
  const trees=[[8,6],[9,-5],[-8,4],[24,7]].map(([x,z])=>({type:'cylinder',kind:'tree',x,z,r:.25,y0:0,y1:9}));
  const fence=[0,4,8].map(z=>({type:'prism',kind:'fence',material:'wood',ring:[[8.4,z],[8.5,z],[8.5,z+4],[8.4,z+4]],y0:0,y1:1.8}));
  const all=[...houses,...trees,...fence],bench={key:'bench',type:'inst',x:6.5,y0:0,z:8,h:.9,w:1.6,d:.6,hu:.8,hv:.3,ux:1,uz:0,r:.9,rule:{matter:'wood'}},shrubs=[{x:5.8,y:0,z:3,radius:.7,height:1},{x:11,y:0,z:3,radius:.6,height:.9}];
  const near=(c,x,z,r)=>c.ring?c.ring.some(p=>Math.hypot(p[0]-x,p[1]-z)<r+8):Math.hypot(c.x-x,c.z-z)<r+c.r;
  const world={colliders:(x,z,r)=>all.filter(c=>!c.gone && near(c,x,z,r)),groundAt:()=>({y:0,nx:0,ny:1,nz:0,surface:'grass'}),waterAt:()=>null};
  const effects={eye:{x:0,y:2,z:20},particles:{wind:{x:1.5,z:.8},fire:o=>say('spark',o)},blaze:(k,o)=>say('blaze',o),column:(k,o)=>say('column',o),leaves:(...a)=>say('leaves',a),decals:{add:(...a)=>say('decal',a)}};
  const hooks={nodes:(x,z,r)=>Math.hypot(bench.x-x,bench.z-z)<r+1?[bench]:[],buildingOf:c=>books.get(c),wallNormal:(b,x,z)=>{const cx=(b.ring[0][0]+b.ring[1][0])/2,cz=(b.ring[1][1]+b.ring[2][1])/2,l=Math.hypot(x-cx,z-cz) || 1;return [(x-cx)/l,(z-cz)/l];},
    shrubs:(x,z,r)=>shrubs.filter(s=>Math.hypot(s.x-x,s.z-z)<r),vehicles:()=>[],alight:()=>[],jets:[],burnTree:c=>({x:c.x,y:0,z:c.z,dx:1,dz:0,angle:0,height:9,radius:2.4,burn:{value:{x:0,y:0}}}),treeDone:()=>say('tree'),alive:()=>true,
    tintNode:(n,k)=>say('tint',k),sooted() {},burntNode:()=>say('bench'),burntPanel:()=>say('panel'),charPanel:()=>say('char'),takeShrub:()=>say('shrub'),char:(b,...a)=>say('black',a),fireInBuilding:(f,u)=>say('inside',u)};
  return {fire:make({world,effects,events:{emit:(t,e)=>say(t,e)},hooks,random:rng(seed),...options}),log,hooks};
}
/** Everything a fire set by the bench and the houses does in `seconds`, as one fingerprint. */
export function fingerprint(make,options,seconds=240) {
  const {fire,log}=yard(make,options);
  fire.ignite(6.5,.4,8,{force:true});fire.ignite(5.4,.6,1,{heat:2.5,reach:3});
  for (let i=0;i<seconds*30;i++) {
    fire.update(1/30);
    if (i===30*60) fire.bed({x:13,y:.1,z:2,fuel:40});
    if (i%30===0) log.push(fire.fires.map(f=>`${f.type}${f.k.toFixed(5)}`).join());
  }
  return {lines:log.length,kinds:new Set(log.map(l=>l.match(/^[a-z]*/)[0])).size,hash:createHash('sha1').update(log.join('\n')).digest('hex')};
}

// Taken from fire.js as it was before it knew of water thrown, fires held or homes left out (f985dd8).
const BEFORE={lines:16205,kinds:13,hash:'af06347b0ca9bcce0fa45fda2ff325285000e5ed'};
test('without the options a fire burns step for step as it did before there were any',()=>{
  assert.deepEqual(fingerprint(createFire),BEFORE);
});
test('water knocks a fire out, and nothing there lights again for a while',()=>{
  const {fire}=yard(createFire);
  const f=fire.ignite(6.5,.4,8,{force:true});
  for (let i=0;i<150;i++) fire.update(1/30);
  assert.ok(f.k>.2);
  assert.equal(fire.douse(6.5,.5,11.4,4,.5).out,0,'a near miss helps but is not enough');
  assert.ok(f.out>0 && f.out<1);
  assert.equal(fire.douse(6.5,.5,8,4,1).out,1);
  fire.update(1/30);
  assert.ok(f.ended && fire.damp(6.5,.5,8)>.9);
  assert.equal(fire.light({id:'x',type:'bench',x:6.5,y:.5,z:8,size:1,fuel:9}),null);
  for (let i=0;i<46*30;i++) fire.update(1/30);
  assert.equal(fire.damp(6.5,.5,8),0);
});
test('a held fire stands as strong as its keeper says until it is let go, and water leaves that to them',()=>{
  const {fire,log}=yard(createFire,{homes:false}),f=fire.hold({x:0,y:3,z:5.2});
  f.want=.8;fire.update(.1);
  assert.equal(f.k,.8);
  assert.ok(log.some(l=>l.startsWith('blaze')));
  assert.deepEqual(fire.douse(0,3,5,4,1),{out:0,hit:0});
  assert.ok(!fire.candidates(0,5,6).some(q=>q.type==='building'),'houses are the keeper’s');
  fire.release(f);
  assert.equal(fire.fires.length,0);
});

import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planDockApproach} from './dock-approach.js';
import {landmarkMesh} from './landmark-mesh.js';
import {appendLinearDeck,deckCrossSections,deckThickness} from './dock-kit.js';
import {MeshBuffer} from './mesh.js';
import {Color} from '../vendor/three.module.js';
import {discoverLandmarks} from './landmarks.js';
import {computeWorldOrigin,toGeo} from './geography.js';

const terrain={bounds:[0,0,20,8],side:6,missing:0,
  heights:Array.from({length:6},()=>[11.1,10.8,10.3,10,10,10]).flat()};
const water={box:[8,0,20,8],outer:[[8,0],[20,0],[20,8],[8,8]],holes:[]};
const dock={id:'mapped-dock',kind:'pier',type:2,profile:'deck',source:'Overture',
  points:[[4,4],[17,4]],box:[4,4,17,4],width:2};
const level=10.1;

test('a mapped dock meets the bank, then stays level above its host water',()=>{
  const approach=planDockApproach(dock,[{p:water,level}],terrain,dock.width);
  assert.ok(approach);
  assert.equal(approach.height(4,4),10.845);
  assert.equal(approach.height(17,4),10.48);
  assert.equal(approach.height(13,3),approach.height(13,5));
  assert.ok((approach.height(4,4)-approach.height(8,4))/4<.12);

  const reverse=planDockApproach({...dock,points:dock.points.toReversed()},[{p:water,level}],terrain,dock.width);
  assert.equal(reverse.hinge,1-approach.hinge);
  assert.equal(reverse.height(4,4),approach.height(4,4));

  const {mesh,rendered}=landmarkMesh({water:[water],landmarks:[dock]},terrain,undefined,new Map([[water,{level}]]));
  assert.equal(rendered[0].terrainFittedEntrance,true);
  const position=mesh.geometry.getAttribute('position');
  const hingeX=4+approach.hinge*13;
  assert.ok(Array.from({length:position.count},(_,i)=>i).some(i=>
    Math.abs(position.getX(i)-hingeX)<1e-5 && Math.abs(position.getY(i)-10.48)<1e-5));
});

test('the generic deck stays in use for ambiguous shore crossings or unavailable survey data',()=>{
  const island={...water,holes:[[[9,2],[10,2],[10,6],[9,6]]]};
  assert.equal(planDockApproach(dock,[{p:island,level}],terrain,dock.width),null);
  assert.equal(planDockApproach(dock,[{p:water,level}],{...terrain,missing:1},dock.width),null);
  const bridge={...dock,kind:'footbridge'};
  assert.equal(planDockApproach(bridge,[{p:water,level}],terrain,bridge.width),null);
  const {rendered}=landmarkMesh({water:[island],landmarks:[dock]},terrain,undefined,new Map([[island,{level}]]));
  assert.equal(rendered.length,1);
  assert.equal(rendered[0].terrainFittedEntrance,undefined);
});

test('overlapping water observations leave one bank and use the same deck level as the water mesh',()=>{
  const ocean={...water,id:'coast',kind:'ocean'};
  const stream={...water,id:'stream',kind:'stream',box:[10,0,20,8],
    outer:[[10,0],[20,0],[20,8],[10,8]]};
  const plan=new Map([[stream,{level:level+.65}],[ocean,{level}]]);
  const {rendered,mesh}=landmarkMesh({water:[stream,ocean],landmarks:[dock]},terrain,undefined,plan);
  assert.ok(rendered[0].terrainFittedEntrance);
  const position=mesh.geometry.getAttribute('position');
  let top=-Infinity;
  for (let i=0;i<position.count;i++) if (position.getX(i)>15) top=Math.max(top,position.getY(i));
  assert.ok(Math.abs(top-10.48)<1e-5);
});

test('a bent dock shares a mitered port and its grade is continuous at the bank and hinge',()=>{
  const bent={...dock,points:[[4,4],[10,4],[16,6]]};
  const sections=deckCrossSections(bent.points,bent.width);
  assert.equal(sections.length,3);
  assert.equal(sections[1].distance,6);
  assert.ok(sections[1].left[0]<10 && sections[1].right[0]>10);
  const approach=planDockApproach(bent,[{p:water,level}],terrain,bent.width);
  assert.ok(approach);
  assert.equal(approach.levelAt(0),10.845);
  assert.equal(approach.levelAt(approach.hingeDistance),10.48);
  assert.equal(approach.levelAt(sections.at(-1).distance),10.48);
  const supports=[];
  const buffer=new MeshBuffer();
  const details=appendLinearDeck(buffer,bent,terrain,{width:bent.width,topAt:approach.height,approach,
    tint:new Color('#9a7156'),waterAt:(x,z)=>x>=8?level:undefined,addSupport:(...support)=>supports.push(support)});
  assert.ok(details.piles>=4);
  assert.ok(details.timber);
  const port=[...sections[1].left];
  const fits=buffer.positions.filter((_,i)=>i%3===0).reduce((count,x,i)=>{
    const [,y,z]=buffer.positions.slice(i*3,i*3+3);
    return count+Number(Math.abs(x-port[0])+Math.abs(z-port[1])<1e-7 && Math.abs(y-10.48)<1e-7);
  },0);
  assert.ok(fits>=2);
  for (const [kind,x,,top,bottom] of supports) {
    if (kind!=='pile' || x<8) continue;
    assert.ok(bottom<level-.48);
    const deckHeight=approach.height(x,4);
    assert.ok(Math.abs(top-deckHeight+deckThickness(dock)-.035)<.05);
  }
});

test('a mapped floating deck uses floats in water and solid finishes stay plank-free',()=>{
  const origin=computeWorldOrigin(45,-93);
  const [floating]=discoverLandmarks([{infrastructure:[{type:2,tags:{id:'mapped',class:'pier',
    source_tags:'{"floating":"yes","surface":"concrete"}'},geom:[[[10,4],[17,4]].map(([x,z])=>toGeo(x,z,origin))]}]}],
    [],terrain.bounds,origin).features;
  assert.equal(floating.floating,true);
  const mesh=new MeshBuffer(),supports=[];
  const details=appendLinearDeck(mesh,floating,terrain,{width:2,topAt:()=>10.48,tint:new Color('#aaa9a1'),
    waterAt:()=>level,addSupport:(...support)=>supports.push(support)});
  assert.equal(details.piles,0);
  assert.ok(details.floats>=2 && !details.timber);
  assert.ok(supports.every(([kind,,,top,bottom])=>kind==='float' && top>level && bottom<level));
});

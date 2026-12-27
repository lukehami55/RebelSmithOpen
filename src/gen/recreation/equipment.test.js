import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../../core/rng.js';
import {regionAt} from '../../core/region.js';
import {boxesOverlap,boxInside,depthInside,makeFrame} from './geometry.js';
import {planPlayground} from './plan-playground.js';
import {triangles} from './model.js';
import {playPieces} from './pieces-play.js';
import {sportPieces} from './pieces-sport.js';
import {sitePieces} from './pieces-site.js';
import {createYardPrototypes} from '../yards/pieces.js';

test('activity panels use one insert per playground, at a deck edge',()=>{
  const seen=new Set();
  for (let i=0;i<24;i++) {
    const f=makeFrame(i,-2*i,Math.cos(i),Math.sin(i),15,10);
    const pad={frame:f,shape:{outer:f.rect(-15,-10,15,10),holes:[]},area:600,
      finish:'woodchips',zones:[],hues:{},blobs:[],mapped:[],region:regionAt(45,-93)};
    const {pieces}=planPlayground(pad),types=new Set();
    for (const p of pieces) if (['play.panelTicTacToe','play.beadPanel'].includes(p.kind)) {
      types.add(p.kind);seen.add(p.kind);
      assert.ok(pieces.some(d=>d.kind==='play.deck' && d.dy===p.dy && d.id===p.id &&
        Math.abs(Math.hypot(p.x-d.x,p.z-d.z)-.6)<1e-6));
    }
    assert.ok(types.size<=1);
  }
  assert.equal(seen.size,2);
});

test('prototype detail stays within the previous geometry budgets',()=>{
  const make=g=>g;
  for (const [prefix,models,limits] of [
    ['play',playPieces(make),{posts:520,deck:468,rail:300,panel:902,beadPanel:948,panelTicTacToe:948,slideStraight:1060,
      measuredTower:5900,measuredTwin:11000,slideDouble:1876,slideWave:1088,slideSpiral:2374,slideTube:2284,swingToddler:1820}],
    ['sport',sportPieces(make,make),{hoop:798,scoreboard:1068}],
    ['site',sitePieces(make),{lounger:272,umbrella:240}],
    ['yard',createYardPrototypes({make,makeNet:make}),{shed:360,roundPool:560,playset:616,driveHoop:434,acUnit:640}],
  ]) {
    for (const [name,limit] of Object.entries(limits)) {
      const kind=prefix+'.'+name,g=models[kind];
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite),kind);
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count),kind);
      assert.ok(triangles(g)>0 && triangles(g)<=limit,kind);
      if (name==='measuredTower' || name==='measuredTwin') {
        g.computeBoundingBox();
        const {min,max}=g.boundingBox,positions=g.attributes.position;
        assert.ok(Math.abs(max.y-3.22)<.02 && Math.abs(max.x-3.1)<.05 && min.x< -2.42);
        // Both the landing and lip of each slide face the measured +x axis.
        for (const z of name==='measuredTwin'?[-1.85,1.85]:[0]) {
          let start=false,lip=false;
          for (let i=0;i<positions.count;i++) {
            if (Math.abs(positions.getZ(i)-z)>.32 || g.attributes.uv.getX(i)!==3) continue;
            const x=positions.getX(i),y=positions.getY(i);
            if (Math.abs(x-.8)<.01 && Math.abs(y-1.25)<.01) start=true;
            if (Math.abs(x-3.1)<.01 && Math.abs(y-.25)<.01) lip=true;
          }
          assert.ok(start && lip,name+' slide at '+z);
        }
      }
    }
  }
});

test('fast clearance agrees with corner projection for rotated use zones',()=>{
  const random=rng(971);
  function box() {
    const a=random()*Math.PI,f=makeFrame(random()*8,random()*8,Math.cos(a),Math.sin(a),random()*3,random()*3);
    return {...f,corners:f.rect(-f.hu,-f.hv,f.hu,f.hv)};
  }
  for (let i=0;i<500;i++) {
    const a=box(),b=box(),gap=random()*.7;
    const overlap=[a,b].every(f=>[0,1].every(axis=>{
      const q=(f===a?b:a).corners.map(p=>f.local(...p)[axis]),r=(axis?f.hv:f.hu)+gap;
      return Math.min(...q)<r && Math.max(...q)>-r;
    }));
    assert.equal(boxesOverlap(a,b,gap),overlap);
  }
});

test('the margin check preserves setbacks at outer boundaries and holes',()=>{
  const field=makeFrame(0,0,1,0),pad={outer:field.rect(-8,-5,8,5),holes:[field.rect(2,-2,3,1)]},random=rng(48);
  for (let k=0;k<500;k++) {
    const a=random()*Math.PI,b=makeFrame(random()*16-8,random()*10-5,Math.cos(a),Math.sin(a),random()*2,random()*3);
    const margin=k%2?0:.35;
    const fits=[-1,0,1].every(i=>[-1,0,1].every(j=>depthInside(...b.at(i*b.hu,j*b.hv),pad)>=margin));
    assert.equal(boxInside(b,pad,margin),fits);
  }
});

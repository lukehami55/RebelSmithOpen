import test from 'node:test';
import assert from 'node:assert/strict';
import {cornerLean,crossingCandidate,crossingOf,tangentAt,wayAcross} from './crossings.js';
import {crosswalk} from './paint.js';
import {readCrossing} from './read-crossing.js';
import {stopLine,CROSSWALK,BAR_GAP} from '../roads/control.js';

// A junction at the origin: the arm runs east; its neighbours leave at the given angles (degrees clockwise from east, +z south).
function junction(angles,half=5) {
  const node={x:0,z:0,edges:[]};
  const edge=(deg,h)=>{const a=deg*Math.PI/180,e={points:[[0,0],[80*Math.cos(a),80*Math.sin(a)]],length:80,half:h,cls:'secondary',a:node,b:{x:0,z:0,edges:[]},box:[-80,-80,80,80]};node.edges.push({edge:e,out:true});return e;};
  const mine=edge(0,half);
  for (const d of angles) edge(d,half);
  return {node,arm:{edge:mine,out:true,end:'a',dir:[1,0],trim:12,crosswalk:true}};
}

test('a crosswalk is square to its street unless planned otherwise; it leans only along one straight cross street',()=>{
  const {arm}=junction([90,180,270]);
  const c=crossingOf(arm);
  assert.equal(c.k,0);
  assert.ok(Math.abs(c.s-14.5)<1e-9,'trim + 2.5, as before');
  assert.equal(cornerLean(arm),0);
  // The cross street at 60 and 240 degrees runs straight through: lean along it (tan 30).
  const skew=junction([60,240,180]).arm;
  assert.ok(Math.abs(Math.abs(cornerLean(skew))-Math.tan(Math.PI/6))<.02);
  // Five ways: the neighbours on each side are different streets, so no lean.
  assert.equal(cornerLean(junction([45,200,300,180]).arm),0);
});

test('a planned crossing lays its line; a mapped crossing way places it and ends it',()=>{
  const {arm}=junction([90,180,270]);
  arm.line={s:20,k:.3};
  const c=crossingOf(arm);
  assert.equal(c.s,20);assert.equal(c.k,.3);
  const way={points:[[17,-9],[17.5,0],[18,9]]},hit=wayAcross({...arm,line:null},[way],40);
  assert.ok(Math.abs(hit.s-17.5)<.1 && hit.way===way);
  assert.equal(crossingCandidate({...arm,line:null,ways:[way]}).from,'way');
});

test('the stop line stands 4 ft behind the crosswalk everywhere across it, and traffic stops behind the line',()=>{
  const {arm}=junction([60,240,180]);
  arm.line={s:16,k:.5};
  stopLine(arm,[]);
  const c=crossingOf(arm);
  for (const r of [-5,0,5]) {
    const far=c.s-1.375+CROSSWALK+c.k*r,bar=arm.bar+arm.k*r;
    assert.ok(bar>=far+BAR_GAP-1e-9,`bar behind crosswalk at ${r}`);
    assert.ok(arm.stop>=bar+.5,`a car waits behind the bar at ${r}`);
  }
});

test('a crosswalk is painted on the pavement only, in whole pieces',()=>{
  const verts=[];
  const paint={polygon(o,dx,dz,shape) {for (const [f,r] of shape) verts.push([o[0]+dx*f-dz*r,o[1]+dz*f+dx*r]);},off:(x,z)=>z>3.2};
  crosswalk(paint,{x:0,z:0,dx:1,dz:0},6,{style:'continental'},{k:.4,left:6,right:6});
  assert.ok(verts.length>0);
  assert.ok(verts.every(([,z])=>z<=3.2+1e-9),'nothing past the kerb');
  // Lines: the two transverse lines lean with the crosswalk.
  const lines=[];
  crosswalk({polygon(o,dx,dz,shape) {lines.push(shape);}},{x:0,z:0,dx:1,dz:0},6,{style:'lines'},{k:.5});
  assert.ok(lines.length>0 && lines.every(s=>s.every(([f,r])=>Math.abs(f-.5*r)<.2 || Math.abs(f-.5*r-2.75)<.2)));
});

test('paired zebra bars, contrast paving and surveyed paint colour survive missing imagery',()=>{
  const paint=(markings,colour)=>{
    const p={x:0,z:0,dx:1,dz:0},out=[];
    const obs=readCrossing(null,p,6,{'crossing:markings':markings,'crossing:markings:colour':colour});
    crosswalk({polygon(o,dx,dz,shape,rgb){out.push({shape,rgb});}},p,6,obs);
    return out;
  };
  const bars=paint('zebra:paired','yellow');
  assert.ok(bars.length>=4 && bars.length%2===0);
  const r=bars.map(b=>b.shape.reduce((v,q)=>v+q[1]/4,0));
  assert.ok(r[1]-r[0]<r[2]-r[1]);
  assert.deepEqual(bars[0].rgb,[.87,.62,.11]);
  const blocks=paint('surface');
  assert.ok(blocks.length && blocks.every(b=>b.rgb[0]<.6));
});

test('a street\'s direction is read over a few metres, not one segment',()=>{
  const pts=[[0,0],[10,0],[10.4,.3],[20,0.3]],[dx,dz]=tangentAt(pts,20.4,10.2);
  assert.ok(Math.abs(dz)<.1 && dx>.99);
});

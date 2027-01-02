import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlows} from './blows.js';

/** What a blow throws out: {balls, smokes, plates}, each where it starts and how it flies. */
function blow(hit,k,struck) {
  const balls=[],smokes=[],plates=[],none=()=>{};
  const effects={particles:{ball:p=>balls.push(p),smoke:p=>smokes.push(p),fire:none,lump:none,load:0},glow:{flash:none,blast:none},debris:{piece:(kind,p)=>plates.push(p)}};
  createBlows({effects,creature:{wounds:()=>[]}}).burst(hit,k,100,struck);
  return {balls,smokes,plates};
}
/** How far past the middle of f, seen from the eye, a thing at p goes by; Infinity where it is behind it. */
function beside(eye,f,p) {
  const a=[f.x-eye.x,f.y-eye.y,f.z-eye.z],b=[p.x-eye.x,p.y-eye.y,p.z-eye.z],l=Math.hypot(...a),t=a.reduce((n,v,i)=>n+v*b[i],0)/l;
  return t>l+f.r?Infinity:Math.hypot(...b.map((v,i)=>v-a[i]/l*t));
}
const ends=p=>{const on=(1-Math.exp(-p.drag*p.life))/p.drag;return {x:p.x+p.vx*on,y:p.y+p.vy*on,z:p.z+p.vz*on};};

test('the last blow is seen whole and leaves the head free, wherever it was struck and from wherever it is looked at',()=>{
  // The head hangs out before the chest.
  const head={x:3,y:26,z:24,r:6},chest={x:0,y:22,z:8,r:7};
  for (const eye of [{x:14,y:24,z:92},{x:60,y:52,z:80},{x:-50,y:50,z:78}]) for (const at of [head,chest]) {
    const l=Math.hypot(at.x-eye.x,at.y-eye.y,at.z-eye.z),d={dx:(at.x-eye.x)/l,dy:(at.y-eye.y)/l,dz:(at.z-eye.z)/l},hit={x:at.x-d.dx*at.r,y:at.y-d.dy*at.r,z:at.z-d.dz*at.r,...d};
    const {balls,smokes,plates}=blow(hit,1.4,{of:.62,eye,face:[head],chest});
    assert.ok(balls.length>=20 && smokes.length>=36 && plates.length>=20,`${balls.length} ${smokes.length} ${plates.length}`);
    for (const p of smokes) {
      assert.ok(beside(eye,head,p)>head.r*.8,'it does not begin before the head');
      // No deeper than what was struck: behind the neck nothing of it would be seen.
      assert.ok(Math.hypot(p.x-eye.x,p.y-eye.y,p.z-eye.z)<l-at.r+4,'nor behind it');
    }
    for (const p of balls) assert.ok(beside(eye,head,ends(p))>head.r*.8,'and no fire ends up before it');
  }
});
test('a blow that is not the last goes up where it was struck',()=>{
  const {smokes}=blow({x:1,y:30,z:20,dx:0,dy:0,dz:-1},1,{of:1,eye:{x:0,y:30,z:90},face:[{x:1,y:30,z:16,r:5}]});
  assert.ok(smokes.length>10 && smokes.every(p=>p.x===1 && p.y===30 && p.z===22));
});

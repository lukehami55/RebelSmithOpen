import test from 'node:test';
import assert from 'node:assert/strict';
import {accessibleBank} from './edges.js';
import {backFittedRows} from './backing.js';
import {areaOf,rectRegion} from '../clip.js';

function scene(angle,side=1) {
  const ux=Math.cos(angle),uz=Math.sin(angle);
  const xy=(s,q)=>[s*ux-side*q*uz,s*uz+side*q*ux];
  const drive=[xy(0,0),xy(10,0),xy(10,-15)];
  const symbols=[-1.5,3.5,6.75,11.75];
  const stripes=[.125,1.875,5.125,8.375,10.125];
  const image={color(x,z){
    const s=x*ux+z*uz,q=side*(z*ux-x*uz);
    const distance=Math.min(...symbols.map(v=>Math.hypot(v-s,q-5.5)));
    const line=q>4 && q<10 && stripes.some(v=>Math.abs(s-v)<.11);
    return Array(3).fill(distance<.5?205-90*distance:line?149:112);
  }};
  return {image,drive,symbols,stripes};
}

test('paired accessible bays share two narrow hatches and preserve the symbol stations',()=>{
  for (const [angle,side] of [[0,1],[1.3,-1],[-2.1,1]]) {
    const {drive,image,symbols}=scene(angle,side);
    const {stalls}=accessibleBank(drive,image);
    assert.deepEqual(stalls.map(p=>p.pitch),[3.25,1.75,3.25,3.25,1.75,3.25]);
    for (const p of stalls.filter(p=>p.kind==='accessible')) {
      assert.ok(Math.abs(p.x*p.ux+p.z*p.uz-symbols.shift())<1e-6);
      assert.ok(Math.abs(p.x*p.fx+p.z*p.fz+p.symbolOffset-5.5)<1e-6);
    }
    assert.equal(symbols.length,0);
  }
});

test('a broken bank, missing dividers, unknown photo and straight road do not imply accessible bays',()=>{
  const {drive,image,symbols,stripes}=scene(.4);
  assert.equal(accessibleBank(drive,{color:()=>null}),undefined);
  assert.equal(accessibleBank([drive[0],drive[1],drive[1].map(x=>2*x)],image),undefined);
  const last=symbols.pop();
  assert.equal(accessibleBank(drive,image),undefined);
  symbols.push(last);stripes.length=0;
  assert.equal(accessibleBank(drive,image),undefined);
});

test('verified accessible paint replaces inferred dirt only inside its footprint',()=>{
  const {drive,image}=scene(0);
  const row={...accessibleBank(drive,image),aisle:'drive'};
  for (const confirmed of [true,false]) {
    const hardGround={dirt:rectRegion([-8,5,18,10]),asphalt:[]};
    backFittedRows({hardGround,ground:[]},{plan:{rows:[{...row,pairedAccess:confirmed}]}});
    const paved=areaOf(hardGround.asphalt);
    assert.ok(confirmed?paved>85 && paved<90:paved===0);
    assert.ok(Math.abs(paved+areaOf(hardGround.dirt)-130)<.01);
  }
});

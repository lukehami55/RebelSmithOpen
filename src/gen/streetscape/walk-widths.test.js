import test from 'node:test';
import assert from 'node:assert/strict';
import {bandAt,darkness,layWidths,WIDTHS} from './walk-widths.js';

// Lawn with a walk of a given width along x at z=0, blurred over a metre and a bit as survey pictures are.
const picture=(width,blur=.6)=>({color(x,z,out) {
  let k=0;for (let i=-2;i<=2;i++) k+=Math.abs(z+i*blur/2)<width/2+.25?.2:0;
  [96,122,74].forEach((g,c)=>{out[c]=g+(178-g)*k;});return out;
},ndvi:()=>.2,nir:()=>200});
const college=()=>({kind:'college',id:'a'}),line=[[0,0],[200,0]];

test('the picture chooses a laid size for a campus walk, and 2.4 m stands where it says nothing',()=>{
  for (const w of [1.8,2.4,3,3.6,4.8]) assert.ok(layWidths(line,college,picture(w),.8).every(p=>Math.abs(p.half*2-w)<.61),`${w}`);
  assert.deepEqual(layWidths(line,college,null,.8).map(p=>p.half),[1.2]);
  assert.deepEqual(layWidths(line,()=>null,picture(4.8),.8).map(p=>p.half),[.8]);
  assert.ok(layWidths(line,college,picture(4.8),.8).every(p=>WIDTHS.includes(p.half*2)));
});

test('a stretch is decided from what lies along it, and the pieces join up',()=>{
  const wide=picture(4.8),slim=picture(2.4),im={color:(x,z,out)=>(x<100?slim:wide).color(x,z,out),ndvi:()=>.2,nir:()=>200},parts=layWidths(line,college,im,.8);
  assert.ok(parts.length>=2 && parts[0].half<parts.at(-1).half);
  for (let i=1;i<parts.length;i++) assert.deepEqual(parts[i].points[0],parts[i-1].points.at(-1));
  // A tile that does not hold the far end of the walk sees no picture there: the near end is laid the same.
  const cut={...im,color:(x,z,out)=>x<140?im.color(x,z,out):null};
  assert.equal(layWidths(line,college,cut,.8)[0].half,parts[0].half);
});

test('no band is read where one side is paved too',()=>{
  const px={colour(x,z) {this.r=this.g=this.b=z<1?178:90;return true;}};
  assert.equal(bandAt(darkness(px),{x:0,z:0,dx:1,dz:0}),null);
});

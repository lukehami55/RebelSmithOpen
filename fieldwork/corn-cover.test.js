import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compileCornMask,cropTag} from './crop-data.js';
import {cornAt,cornRows,createCornCover} from './corn-cover.js';
import {surfaceHeight} from './geography.js';

const bounds=[0,0,80,80], terrain={bounds,side:2,heights:[30,31,30.2,31.2]};
const box=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]});
const farm={...box(...bounds),kind:'farmland'};
const summer=()=>[96,137,73];

test('corn placement separates mapped and classified crops from a representative stand',()=>{
  assert.equal(cropTag({class:'agriculture'}, {crop:'sweet_corn'}),'corn');
  assert.equal(compileCornMask({farmland:[farm]},bounds),null);
  const mapped=compileCornMask({farmland:[{...farm,kind:'corn'}]},bounds);
  assert.equal(mapped.mapped,100);
  const pixels=new Uint8Array(100).fill(1);
  pixels[0]=5;
  const classified=compileCornMask({},bounds,pixels);
  assert.equal(classified.classified,99);
  assert.equal(cornAt(classified,4,4),false);
  const example=compileCornMask({farmland:[farm]},bounds,null,summer);
  assert.equal(example.representative,100);
  assert.equal(example.classified,0);
  assert.equal(compileCornMask({farmland:[{...farm,otherCrop:true}]},bounds,pixels,summer),null);
});

test('corn roots share row spacing across tiles and leave mapped water and road corridors clear',()=>{
  const road={width:6,box:[0,36,80,36],stations:[[0,36],[80,36]]};
  const mask=compileCornMask({farmland:[farm],roads:[road],water:[box(16,48,48,72)]},bounds,null,summer);
  const [a,b]=[[0,0,40,80],[40,0,80,80]].map(part=>cornRows(part,mask,terrain));
  const key=({x,z})=>`${x},${z}`;
  assert.deepEqual([...a,...b].map(key).sort(),cornRows(bounds,mask,terrain).map(key).sort());
  assert.ok(a.length>100 && b.length>100);
  for (const {x,y,z} of [...a,...b]) {
    assert.ok(Math.abs(z-36)>4.3 && (x<16 || x>=48 || z<48 || z>=72));
    assert.equal(y,surfaceHeight(terrain,x,z)+.03);
  }
});

test('corn shows a field canopy at drone height and releases detailed stalks when climbing',()=>{
  const corn=compileCornMask({farmland:[{...farm,kind:'corn'}]},bounds);
  const tile={id:'field',bounds,terrain,corn,complete:true};
  const cover=createCornCover();
  const update=(height,now)=>cover.update(30,30,height,now,[tile],()=>[tile],20);
  update(56,0);
  assert.deepEqual(cover.info(),{chunks:1,stalks:0});
  update(1.72,110);
  assert.ok(cover.info().stalks>100);
  update(56,220);
  assert.deepEqual(cover.info(),{chunks:1,stalks:0});
  cover.reset();
  assert.equal(cover.group.children.length,0);
});

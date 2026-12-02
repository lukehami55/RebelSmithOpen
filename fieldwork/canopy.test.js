import {test} from 'node:test';
import assert from 'node:assert/strict';
import {interpretVegetation,isClearTurf} from './canopy.js';
import {pixelSampler} from './refinement.js';

const bounds=[-40,-40,40,40];
const left=[-16,-1],right=[15,1];
function image(trees=[]) {
  const width=160,height=160,data=new Uint8ClampedArray(width*height*4);
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const sx=(x+.5)*.5-40,sz=(y+.5)*.5-40;
    let rgb=[137,158,83];
    if (trees.some(([tx,tz])=>Math.hypot(tx-sx,tz-sz)<7)) {
      const light=Math.round(Math.sin(sx*.94+sz*.68)*17+Math.sin(sz*2.1)*5);
      rgb=[54+light,81+light,50+light];
    }
    data.set([...rgb,255],(y*width+x)*4);
  }
  return {bounds, frame:{data,width,height}};
}

function polygon([left,top,right,bottom]) {
  return {box:[left,top,right,bottom],outer:[[left,top],[right,top],[right,bottom],[left,bottom]],holes:[]};
}
const near=(points,[x,z])=>points.some(([tx,tz])=>Math.hypot(tx-x,tz-z)<6);
const inferCanopies=(vectors,bounds,crop)=>interpretVegetation(vectors,bounds,crop.bounds,pixelSampler(crop)).canopies;

test('NAIP canopy reconstruction places crown meshes on textured dark foliage',()=>{
  const records=inferCanopies({},bounds,image([left,right]));
  assert.ok(near(records,left) && near(records,right));
  assert.ok(records.every(([x,z,r,h,confidence]) =>
    Number.isFinite(x) && Number.isFinite(z) && r>=2.6 && r<=6.3 && h>=7 && h<=19 && confidence>=.64));
});

test('resolved crown axes and relative leaf tones are returned as compact records',()=>{
  const heading=Math.PI/5;
  const geometry=(x,z)=>Math.hypot((x*Math.cos(heading)+z*Math.sin(heading))/7,
    (-x*Math.sin(heading)+z*Math.cos(heading))/4.5)<1;
  const sample=(x,z)=>{
    if (!geometry(x,z)) return [138,159,85];
    const light=Math.sin(x*1.64+z*.82)*16+Math.sin(z*2.3)*8;
    return [68+light,92+light,48+light];
  };
  const {canopies}=interpretVegetation({},bounds,bounds,sample);
  const crown=canopies.find(p=>p.length===9);
  assert.ok(crown);
  const [x,z,,height,,tone,major,minor,angle]=crown;
  assert.ok(Math.hypot(x,z)<=2 && height>=7 && height<=19);
  assert.ok(major>minor*1.16 && major<9 && minor>=2.45);
  assert.ok(Math.abs(angle-heading)<.32);
  assert.ok(tone>0);
});

test('Uniform turf remains clear, including inside mapped woodland',()=>{
  assert.deepEqual(inferCanopies({woods:[polygon(bounds)]},bounds,image()),[]);
});

test('The turf mask never clears a textured crown or a crop edge with insufficient samples',()=>{
  const crop=image([left]);
  const {clearTurf}=interpretVegetation({},bounds,crop.bounds,pixelSampler(crop));
  assert.ok(clearTurf.mask instanceof Uint8Array);
  assert.ok(isClearTurf(clearTurf,...right));
  assert.ok(!isClearTurf(clearTurf,...left));
  assert.ok(!isClearTurf(clearTurf,-39,0));
  assert.ok(!isClearTurf(clearTurf,45,0));
});

test('Broad mowing stripes qualify as turf when they supply no crown evidence',()=>{
  const {clearTurf,canopies}=interpretVegetation({},bounds,bounds,x=>{
    const stripe=Math.floor(x/4)%2===0 ? 8 : -8;
    return [137+stripe,158+stripe,83+stripe];
  });
  assert.ok(isClearTurf(clearTurf,4,4));
  assert.equal(canopies.length,0);
});

test('Footprints, courts, water, pavement and mapped tree points take precedence',()=>{
  const photo=image([left,right]);
  const covered=polygon([4,-15,26,15]);
  for (const kind of ['buildings','water','parking','courts']) {
    const records=inferCanopies({[kind]:[covered]},bounds,photo);
    assert.ok(near(records,left));
    assert.ok(!near(records,right),kind);
  }

  const roads=[{width:16,paved:true,stations:[[right[0],-20],[right[0],20]]}];
  const roadSafe=inferCanopies({roads},bounds,photo);
  assert.ok(near(roadSafe,left));
  assert.ok(!near(roadSafe,right));

  const mapped=inferCanopies({trees:[[...right]]},bounds,photo);
  assert.ok(near(mapped,left));
  assert.ok(mapped.every(([x,z])=>Math.hypot(x-right[0],z-right[1])>=3.1));
});

test('Adjacent chunks own disjoint crowns across a shared edge',()=>{
  const photo=image([[-2,0],[8,0]]);
  const west=inferCanopies({},[-40,-40,0,40],photo);
  const east=inferCanopies({},[0,-40,40,40],photo);
  assert.ok(west.length && east.length);
  assert.ok(west.every(([x])=>x<0));
  assert.ok(east.every(([x])=>x>=0));
  for (const [x,z] of west) {
    assert.ok(east.every(([tx,tz])=>Math.hypot(x-tx,z-tz)>=5));
  }
});

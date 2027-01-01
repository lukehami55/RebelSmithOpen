import test from 'node:test';
import assert from 'node:assert/strict';
import {FEATURES,boxSum,pictureFields,sayless} from './hard-read.js';
import {createGroundTone} from '../../world/evidence-ground.js';
import {imagerySampler,pseudoInfrared} from '../../data/imagery.js';
import {believable,beyondVerge} from './hard-shape.js';
import {MAKES,dryTurf,makeScores,paveScore} from './hard-model.js';
import {readHardGround} from './hard.js';
import {hillsides,dropLots} from './hillside.js';
import * as clip from './clip.js';
import {rectRegion} from './clip.js';

const of=values=>Float32Array.from(FEATURES,k=>values[k] ?? 0);
// Ground beside a warehouse in a town, as the pictures show it.
const yard={veg:.02,vegWide:.05,warm:.05,warmWide:.05,chroma:.06,light:.02,lightWide:0,rough:.04,roughWide:.07,fresh:-.01,near:.4,work:1,hall:.5,town:.25,pave:140};

test('pale lifeless ground in a works yard is paved; turf, straw, woods and a desert garden are not',()=>{
  assert.ok(paveScore(of(yard))>.7);
  assert.ok(paveScore(of({...yard,veg:.9,vegWide:.8,fresh:.06}))<.05);
  assert.ok(paveScore(of({...yard,work:0,hall:0,near:.1,town:.05,warm:.24,warmWide:.24,chroma:.24,veg:.3,vegWide:.35}))<.55);
  assert.ok(paveScore(of({...yard,work:0,hall:0,wood:1,rough:.3,roughWide:.32,shade:.3,town:0}))<.05);
  assert.ok(paveScore(of({...yard,work:0,hall:0,arid:1,house:.5,warm:.14,warmWide:.14,chroma:.16,town:.3}))<.6);
});

test('a thin lawn in the sun is not paved where the picture\'s grey is green itself; shade, true grey and a guess of infrared stay as they were',()=>{
  const lawn={...yard,veg:.1,ndvi:.16,greyNdvi:.13},was=paveScore(of(yard));
  assert.ok(was>.7);
  assert.equal(paveScore(of(lawn)),0);
  const grey=paveScore(of({...lawn,ndvi:0,greyNdvi:0}));
  assert.ok(grey>.6);
  assert.equal(paveScore(of({...lawn,ndvi:.06})),grey,'pavement itself');
  assert.equal(paveScore(of({...lawn,greyNdvi:.02})),grey,'a sound grey');
  const dim=values=>paveScore(of({...values,light:-.3}));
  assert.equal(dim(lawn),dim({...lawn,ndvi:0,greyNdvi:0}),'shade');
  assert.equal(paveScore(of({...lawn,blind:1})),paveScore(of({...lawn,blind:1,ndvi:0,greyNdvi:0})),'infrared guessed from colour');
});

test('a washed-out picture, its grey far darker than the whole of it, gives no green grey to judge lawns by',()=>{
  const grid={cols:4,rows:4,step:1,bounds:[0,0,4,4]},at=(pave,photo)=>pictureFields((x,z,f)=>Object.assign(f,{paved:.2,turf:.4,pave,photo,cast:0,fresh:.02}),grid);
  const sound=at(110,120),washed=at(100,160);
  assert.ok(sound.grey.every((v,i)=>v===sound.paved[i]) && Math.abs(sound.grey[5]-.2)<1e-6);
  assert.ok(washed.grey.every(v=>v===0));
  for (const k of ['paved','span','pave','cast','fresh']) assert.equal(washed[k][5],at(100,90)[k][5],k);
});

test('nothing is paved far from everything built',()=>{
  assert.equal(paveScore(of({...yard,near:Math.exp(-100/12)})),0);
});

test('makes follow tone',()=>{
  const best=f=>{const s=makeScores(of(f));return MAKES[s.indexOf(Math.max(...s))];};
  assert.equal(best({...yard,pave:110}),'asphalt');
  assert.equal(best({...yard,pave:185,warm:.06}),'concrete');
  assert.equal(best({...yard,warm:.28,chroma:.28}),'dirt');
});

test('a box sum is the sum of its window',()=>{
  const src=Float32Array.from({length:30},(_,i)=>i%7),out=boxSum(src,6,5,1);
  let s=0;
  for (let r=1;r<=3;r++) for (let c=2;c<=4;c++) s+=src[r*6+c];
  assert.equal(out[2*6+3],s);
});

// A grey yard 60 m across between a hall and a street, in green country, that crosses the line x=256.
const picture={blocks:new Map(),color(x,z,out=[0,0,0]) {const y=x>214 && x<300 && z>90 && z<150,[r,g,b]=y?[138,136,132]:[84,112,62];out[0]=r;out[1]=g;out[2]=b;return out;},
  ndvi:(x,z)=>x>214 && x<300 && z>90 && z<150?-.03:.38,nir:()=>120};
function tile(tx) {
  const bounds=[tx*256,0,tx*256+256,256],padded=bounds.map((v,i)=>i<2?v-64:v+64),hall={outer:[[220,60],[290,60],[290,88],[220,88]],holes:[],box:[220,60,290,88],area:1960};
  return {t:{bounds,padded,imagery:picture,region:{arid:false},vectors:{zones:[{kind:'industrial',subtype:'developed',outer:[[150,0],[400,0],[400,200],[150,200]],holes:[],box:[150,0,400,200]}],nearBuildings:[hall],built:[hall],water:[],farmland:[],woods:[],land:[],sand:[],wetland:[],golf:[],pitches:[],playgrounds:[]}},hall};
}
test('where a sealed street of homes ends or turns, what is paved round it is that street\'s and not gravel',()=>{
  const {t}=tile(0),road=rectRegion([0,150,512,158]),stony=turns=>{const h=readHardGround(t,{taken:[road],paved:[road],streets:[road],turns});return clip.intersect(clip.union(h.gravel ?? [],h.dirt ?? []),rectRegion([241,136,259,146])).length;};
  t.imagery={...picture,color(x,z,out=[0,0,0]) {picture.color(x,z,out);if (out[0]===138) {out[0]=165;out[1]=157;out[2]=146;}return out;}};
  assert.ok(stony([]));
  assert.equal(stony([{x:250,z:150,make:'asphalt'}]),0);
  assert.ok(stony([{x:250,z:125,make:'asphalt'}]),'only what joins the street');
});
test('a bare crop survey and its verge do not become a gravel yard beside a road',()=>{
  const {t}=tile(0),road=rectRegion([0,150,512,158]);
  t.vectors.zones=[];t.vectors.nearBuildings=[];t.vectors.built=[];
  const read=()=>readHardGround(t,{taken:[road],paved:[road]});
  assert.ok(read()?.all.length);
  t.cropBoundaries=[{box:[175,60,320,141],outer:[[175,60],[320,60],[320,141],[175,141]]}];
  assert.equal(read(),null);
  t.ruralFarmland=t.cropBoundaries;t.cropBoundaries=[];
  assert.equal(read(),null);
  // The survey did not answer in time: the land cover that comes with the map says the same.
  t.ruralFarmland=[];assert.ok(read()?.all.length);
  t.vectors.cropland=t.cropBoundaries.concat({box:[0,0,512,200],outer:[[0,0],[512,0],[512,200],[0,200]]});
  assert.equal(read(),null);
});
test('a yard nobody mapped is found, and the tiles it crosses agree on it',()=>{
  const read=tx=>{const {t,hall}=tile(tx);return readHardGround(t,{taken:[rectRegion([0,150,512,158]),rectRegion([220,60,290,88])],paved:[rectRegion([0,150,512,158])],built:[rectRegion(hall.box)]});};
  const a=read(0),b=read(1);
  assert.ok(a && b);
  let seen=0;
  for (let z=20;z<240;z+=4) for (let x=236;x<276;x+=4) {
    const cell=(q,o)=>q.make.data[Math.floor((z-o[1])/2)*q.make.cols+Math.floor((x-o[0])/2)]>0;
    const p=cell(a,[-64,-64]),q=cell(b,[192,-64]);
    assert.equal(p,q,`${x},${z}`);
    if (p) seen++;
    if (z<50 || z>170) assert.equal(p,false);
  }
  assert.ok(seen>80,`${seen}`);
});

test('dormant turf is no gravel: as green for its red as the turf of the picture; gravel is neutral, soil redder, deserts their own',()=>{
  // Seen at a hospital lawn in Pennsylvania, a yard in Illinois, a feedlot in Idaho.
  const lawn={...yard,veg:.45,vegWide:.5,warm:.22,warmWide:.22,chroma:.23,fresh:-.06,lawn:-.03,near:.56,work:0,hall:.11};
  assert.ok(dryTurf(of(lawn))>.95 && paveScore(of(lawn))<.15);
  assert.ok(dryTurf(of({...yard,warm:.08,fresh:0,lawn:.03}))<.01);
  assert.ok(dryTurf(of({...lawn,warm:.3,fresh:-.15,lawn:-.02}))<.05);
  assert.ok(paveScore(of({...lawn,arid:1}))>paveScore(of(lawn))*2);
});

test('small patches stand by what is paved; long ones and mapped ones are left alone',()=>{
  const C=60,R=60,set=(x0,z0,x1,z1,o=new Uint8Array(C*R))=>{for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) o[z*C+x]=1;return o;};
  const run=(kept,away,sure=()=>false,score=.65)=>{believable(kept,sure,Float32Array.from({length:C*R},(_,o)=>away(o%C)),new Float32Array(C*R).fill(score),C,R);return kept.includes(1);};
  assert.equal(run(set(20,20,26,26),()=>30),false);
  assert.equal(run(set(20,20,26,26),x=>(x-19)*2),true);
  assert.equal(run(set(10,20,40,26),()=>30),true);
  assert.equal(run(set(20,20,26,26),()=>30,()=>true),true);
  assert.equal(run(set(20,20,30,28),()=>30,()=>false,.9),true);
});

test('a band that only runs beside a street is its verge and walk; a yard that opens on to the street keeps its frontage',()=>{
  // One row is a metre: the kerb lies at z=10. Cells between it and the far side of a verge are read as pavement in both.
  const C=60,R=40,street=Float32Array.from({length:C*R},(_,o)=>Math.max(0,Math.floor(o/C)-10)),reach=mask=>{
    const at=[...mask.keys()].filter(o=>mask[o]);
    return Float32Array.from({length:C*R},(_,o)=>Math.min(...at.map(a=>Math.hypot(a%C-o%C,Math.floor(a/C)-Math.floor(o/C)))));
  };
  const sum=mask=>boxSum(Float32Array.from(mask),C,R,8),strip=new Uint8Array(C*R),yard=new Uint8Array(C*R);
  for (let z=11;z<=17;z++) for (let x=0;x<C;x++) strip[z*C+x]=yard[z*C+x]=1;
  for (let z=18;z<=34;z++) for (let x=0;x<20;x++) yard[z*C+x]=1;
  beyondVerge(strip,()=>false,street,reach,sum);
  assert.equal(strip.includes(1),false);
  beyondVerge(yard,()=>false,street,reach,sum);
  assert.equal(yard[12*C+10],1,'the mouth of the yard stays');
  assert.equal(yard[30*C+10],1);
  assert.equal(yard[14*C+50],0,'the verge past it goes');
  const mapped=new Uint8Array(C*R).fill(1);
  beyondVerge(mapped,()=>true,street,reach,sum);
  assert.equal(mapped.includes(0),false,'mapped pavement is sure');
  const corner=new Uint8Array(C*R);
  for (let z=11;z<=18;z++) for (let x=0;x<14;x++) corner[z*C+x]=1;
  beyondVerge(corner,()=>false,street,reach,sum);
  assert.ok(!corner.slice(0,18*C).includes(1),'a scrap past the verge is no yard, and does not keep the strip before it');
});

test('a grey hillside is no yard, however grey; a bank within a yard changes nothing, and a lot mapped up a cliff goes',()=>{
  const {t}=tile(0),read=()=>readHardGround(t,{taken:[rectRegion([0,150,512,158])],paved:[rectRegion([0,150,512,158])]});
  t.rawHeight=x=>x*.05;
  assert.ok(read()?.all.length);
  t.rawHeight=x=>x*.6;
  assert.equal(read(),null);
  // A loading bank: a metre and a half in three metres.
  assert.equal(hillsides(x=>Math.max(0,Math.min(1.5,(x-120)/2)),[0,0,256,256]),null);
  const rect=(w,n,e,s)=>({outer:[[w,n],[e,n],[e,s],[w,s]],holes:[],box:[w,n,e,s]}),cliff=x=>x<100?0:(x-100)*.7;
  const low=rect(20,20,110,60),up=rect(110,20,180,60),v=dropLots({parking:[low,up],parkingFar:[low,up]},cliff);
  assert.deepEqual([v.parking,v.parkingFar],[[low],[low]]);
});

// Lawn with grey strips, in 512 m blocks of 256 pixels, with or without infrared.
const block=(bx,{guess=false}={})=>{
  const size=256,rgb=new Uint8ClampedArray(size*size*4),cir=new Uint8ClampedArray(size*size*4);
  for (let i=0;i<size*size;i++) {
    const grey=i%size%32<8,shade=(i*7919%23)-11,[r,g,b,n]=(grey?[130,130,130,122]:[84,112,62,190]).map(v=>v+shade),o=i*4;
    rgb.set([r,g,b,255],o);cir.set([n,r,g,255],o);
  }
  return {key:`${bx},0`,bounds:[bx*512,0,bx*512+512,512],size,rgb,cir:guess?pseudoInfrared(rgb):cir,masked:false,source:guess?'naip without infrared':'naip'};
};
test('beside a block with infrared the lawn of one without it is measured by its own green',()=>{
  const both=createGroundTone(imagerySampler([block(0),block(1,{guess:true})])),alone=createGroundTone(imagerySampler([block(1,{guess:true})])),whole=createGroundTone(imagerySampler([block(0)]));
  assert.ok(Math.abs(both(560,250).turf-alone(560,250).turf)<.01);
  assert.ok(Math.abs(both(460,250).turf-whole(460,250).turf)<.01);
});
test('a hazy picture without infrared says nothing of open ground; a clear one, and one with infrared, does',()=>{
  const flat=b=>{for (let i=0;i<b.rgb.length;i++) if (i%4<3) b.rgb[i]=100+(b.rgb[i]-100)*.2;return b;};
  assert.equal(sayless(flat(block(0,{guess:true}))),true);
  assert.equal(sayless(flat(block(0))),false);
  const clear=block(0,{guess:true});
  for (let i=0;i<clear.rgb.length;i+=40) clear.rgb[i+1]=i%80?210:30;
  assert.equal(sayless(clear),false);
});
test('without infrared what is strongly coloured is no pavement',()=>{
  assert.equal(paveScore(of({...yard,chroma:.35,fresh:-.17,blind:1})),0);
  assert.ok(paveScore(of({...yard,blind:1}))>.6);
});

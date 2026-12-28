import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from './clip.js';
import {footPaving,reach,walkMake} from './foot-paving.js';

const rect=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]}),region=(...a)=>clip.polygonRegion([rect(...a)]),area=r=>Math.abs(clip.areaOf(r ?? []));
const PALE=[176,173,165],DARK=[104,105,108],BRICK=[158,112,94],TURF=[84,120,66];
// A street along the north, a mall 40 m wide south of it between lawns, and a lot at its far end.
function site(colourOf,{padded=[-64,-64,320,320],vectors={},lines=[]}={}) {
  const street=region(-64,-20,320,-4),mall=region(60,0,100,200),walk=region(78,0,82,200),lot=region(60,200,140,240);
  const inside=(x,z)=>x>60 && x<100 && z>0 && z<200,color=(x,z,out)=>{const c=z>-20 && z<-4 || x>60 && x<140 && z>200 && z<240?DARK:inside(x,z)?colourOf(x,z):TURF;for (let i=0;i<3;i++) out[i]=c[i];return out;};
  const paved=(x,z)=>z>-20 && z<-4 || inside(x,z) || x>60 && x<140 && z>200 && z<240;
  const tile={padded,imagery:{color,ndvi:(x,z)=>paved(x,z)?-.1:.3,nir:()=>150},groundTone:(x,z,f)=>{f.pave=140;f.cast=0;f.paved=-.1;f.turf=.3;return f;},walkPlan:{lines},
    vectors:{zones:[{...rect(-64,-64,320,320),subtype:'education',kind:'university'}],land:[],paths:[],paved:[],nearBuildings:[],...vectors}};
  const open=clip.subtract(mall,walk);
  return {tile,given:{hard:{asphalt:open,concrete:[],gravel:[],dirt:[],all:open},walk,cars:[lot],streets:[street]}};
}

test('a pale mall is one floor with its walk; where cars come out of the lot it stays theirs',()=>{
  const {tile,given}=site(()=>PALE),out=footPaving(tile,given);
  assert.ok(area(out.walk)>6200,String(area(out.walk)));
  assert.equal(out.laid.length,0);
  assert.ok(area(clip.intersect(out.walk,region(62,30,98,150)))>4300);
  assert.ok(area(clip.intersect(out.walk,region(62,190,76,199)))<30);
  // The paving is dealt out once.
  assert.ok(area(clip.intersect(out.walk,given.hard.all))<.01);
  for (const r of [...given.cars,...given.streets]) assert.ok(area(clip.intersect(out.walk,r))<.01);
});

test('ground as dark as the street stays asphalt, and so does paving outside any grounds for people',()=>{
  const a=site(()=>DARK),b=site(()=>PALE,{vectors:{zones:[]}});
  assert.ok(area(footPaving(a.tile,a.given).walk)<900);
  assert.ok(area(footPaving(b.tile,b.given).walk)<900);
});

test('red paving is brick, a plaza mapped as laid stones is pavers where it is grey',()=>{
  const a=site(()=>BRICK),out=footPaving(a.tile,a.given);
  assert.equal(out.laid[0].finish,'brick');
  assert.ok(area(out.laid[0].region)>5000);
  const b=site(()=>PALE,{vectors:{paved:[{...rect(60,0,100,120),kind:'plaza',surface:'paving_stones',id:'p'}]}}),grey=footPaving(b.tile,b.given).laid;
  assert.deepEqual(grey.map(l=>l.finish),['pavers-grey']);
});

test('brick runs into the rounded corner where two brick walks meet',()=>{
  const lines=[[[150,100],[250,100]],[[200,60],[200,140]]].map((points,i)=>({kind:'walk',half:1.5,whole:points,points,path:{id:i,cls:'footway',surface:'bricks',points,box:[150,60,250,140]}})),{tile,given}=site(()=>PALE,{lines});
  const walk=clip.union(given.walk,clip.fillet(clip.union(...lines.map(l=>clip.corridor(l.points,l.half))),2.6)),out=footPaving(tile,{...given,walk}),here=region(190,90,210,110);
  assert.ok(area(clip.subtract(clip.intersect(out.walk,here),...out.laid.map(l=>l.region)))<.02);
});

test('two tiles lay the same floor across their seam',()=>{
  const look=(x,z)=>z<90?BRICK:PALE,a=site(look,{padded:[-184,-64,136,320]}),b=site(look,{padded:[24,-64,344,320]}),seam=region(72,2,88,198),l=footPaving(a.tile,a.given),r=footPaving(b.tile,b.given);
  const differ=(p,q)=>area(clip.subtract(clip.intersect(p,seam),q))+area(clip.subtract(clip.intersect(q,seam),p));
  assert.ok(differ(l.walk,r.walk)<1);
  assert.ok(differ(l.laid[0].region,r.laid[0].region)<1);
});

test('the make of a walk: by its tag, by colour alone only when there is no doubt',()=>{
  assert.equal(walkMake('paving_stones',null,true),'brick');
  assert.equal(walkMake('paving_stones',null,false),'pavers');
  assert.equal(walkMake('concrete',{red:.2,warm:.4}),null);
  assert.equal(walkMake('',{red:.06,warm:.2}),null);
  assert.equal(walkMake('',{red:.1,warm:.22}),'brick');
  const line=Uint8Array.from({length:30},(_,i)=>i>9 && i<20 && i!==15?1:0),from=new Uint8Array(30);from[20]=0;from[10+9]=0;
  from[9]=1;
  assert.deepEqual([...reach(line,from,10,3,3)].slice(10,20),[0,0,0,0,0,0,0,0,0,0]);
});

test('bare earth beside a walk keeps the edge they share: neither lies over the other',()=>{
  // A walk whose sides waver by less than a centimetre, which the outline is cleaned of, with dirt cut to it.
  const {tile,given}=site(()=>PALE),side=(x,dz)=>Array.from({length:41},(_,i)=>[x+i*.1+(i%2)*.008,i*5+dz]),walk=clip.polygonRegion([{outer:[...side(78,0),...side(82,0).reverse()]}]);
  const dirt=clip.subtract(region(82,40,100,160),walk),open=clip.subtract(region(60,0,100,200),walk,dirt),hard={asphalt:open,concrete:[],gravel:[],dirt,all:clip.union(open,dirt)};
  const out=footPaving(tile,{...given,walk,hard});
  assert.ok(area(out.walk)>1000);
  assert.ok(area(clip.intersect(out.walk,dirt))<.002,`${area(clip.intersect(out.walk,dirt))} m2 twice`);
});

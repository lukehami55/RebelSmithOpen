import test from 'node:test';
import assert from 'node:assert/strict';
import {extent} from '../../data/geography.js';
import {planWalks} from './walks.js';
import {stripJoints,pavedStations} from './kerb-strip.js';

// One street along x with its kerb 5 m out, a walk 9 m out and a building whose wall begins `back` metres behind the walk's far edge.
function strip(kind,{density=3,back=5,curbed=true,rural=false}={}) {
  const points=[[-40,0],[40,0]],node=()=>({edges:[]});
  const edge={id:'e',cls:'secondary',points,box:extent(points),length:80,half:5,curbed,rural,density,a:node(),b:node()};
  const line=[[-40,9],[40,9]],z=10+back,outer=[[-40,z],[40,z],[40,z+14],[-40,z+14]];
  const plan=planWalks({vectors:{paths:[{id:'w',cls:'footway',sidewalk:true,points:line,box:extent(line)}],built:[{id:'b',outer,box:extent(outer)}]},
    padded:[-60,-60,60,60],buildingPlan:{byId:new Map([['b',{kind}]])}},{edges:[edge]});
  return plan.pavedVerges.length?'paved':plan.verges.length?'turf':'none';
}

test('before a row of shops the strip to the kerb is paved in a small town too, and where the walk lies well out from the doors',()=>{
  assert.equal(strip('mainstreet'),'paved');
  assert.equal(strip('mainstreet',{density:0,back:1}),'paved');
  assert.equal(strip('mainstreet',{back:12}),'turf');
});
test('other buildings pave it only close behind the walk of a dense street, homes never',()=>{
  assert.equal(strip('office'),'turf');
  assert.equal(strip('office',{density:12}),'turf');
  assert.equal(strip('office',{density:12,back:1}),'paved');
  assert.equal(strip('house',{density:12,back:1}),'turf');
});
test('a road without kerbs keeps its grass before shops as well',()=>{
  assert.equal(strip('mainstreet',{curbed:false}),'turf');
  assert.equal(strip('mainstreet',{rural:true}),'turf');
});

// A picture in which asphalt is .0 and lawn .3 in infrared; `green(x,z)` says which.
const picture=green=>({color:(x,z,c=[])=>{const g=green(x,z);c[0]=g?88:120;c[1]=g?112:120;c[2]=g?70:118;return c;},ndvi:(x,z)=>green(x,z)?.3:0});
function along(kinds,green,edge={}) {
  const points=[[-60,0],[60,0]],node=()=>({edges:[]}),line=[[-60,9],[60,9]];
  const e={id:'e',cls:'secondary',points,box:extent(points),length:120,half:5,curbed:true,rural:false,density:3,a:node(),b:node(),...edge};
  const built=kinds.map(([kind,x,back,w=14],i)=>{const z=10+back,outer=[[x-w/2,z],[x+w/2,z],[x+w/2,z+14],[x-w/2,z+14]];return {id:`b${i}`,outer,box:extent(outer),kind};});
  return planWalks({vectors:{paths:[{id:'w',cls:'footway',sidewalk:true,points:line,box:extent(line)}],built},padded:[-90,-90,90,90],
    imagery:green && picture(green),buildingPlan:{byId:new Map(built.map(b=>[b.id,{kind:b.kind}]))}},{edges:[e]});
}
const lengthOf=list=>list.reduce((n,p)=>n+Math.max(...p.map(q=>q[0]))-Math.min(...p.map(q=>q[0])),0);
const lawnBehind=(x,z)=>z>40 || z<-20,lawn=(x,z)=>Math.abs(z)>6;
test('beside shops and other businesses the photograph says whether the strip is paved',()=>{
  for (const kind of ['mainstreet','pad','office']) {
    const grey=along([[kind,0,12]],lawnBehind),green=along([[kind,0,12]],lawn);
    assert.ok(lengthOf(grey.pavedVerges)>50,`${kind} ${lengthOf(grey.pavedVerges)}`);
    assert.equal(green.pavedVerges.length,0,kind);
    assert.ok(lengthOf(green.verges)>110);
  }
  assert.equal(along([['pad',0,12]],null).pavedVerges.length,0,'no photograph, no answer');
});
test('before homes it stays turf, however grey, and so it does without kerbs',()=>{
  assert.equal(along([['house',0,5]],lawnBehind).pavedVerges.length,0);
  assert.equal(along([['house',0,5],['pad',0,24]],lawnBehind).pavedVerges.length,0,'a shop behind a home');
  assert.equal(along([['pad',0,12]],lawnBehind,{curbed:false}).pavedVerges.length,0);
  assert.equal(along([['pad',0,12]],lawnBehind,{rural:true}).pavedVerges.length,0);
});
test('paving and turf meet without a hole, and a crown or a car makes no bed',()=>{
  const half=along([['mainstreet',0,12]],(x,z)=>lawnBehind(x,z) || x>4 && z>5),whole=along([['mainstreet',0,12]],(x,z)=>lawnBehind(x,z) || x>2 && x<7 && z>5);
  assert.ok(half.pavedVerges.length===1 && half.verges.length>=1);
  const end=Math.max(...half.pavedVerges[0].map(q=>q[0]));
  assert.ok(half.verges.some(p=>Math.abs(Math.min(...p.map(q=>q[0]))-end)<1e-6));
  assert.ok(Math.abs(end-4)<4,`ends at ${end}`);
  assert.equal(whole.pavedVerges.length,1);
});
test('a few metres of bare strip between two paved pieces are paved as well, a green bed or a longer stretch is not',()=>{
  // Stations 2 m apart: shops, then `gap` of them where nothing says what the strip is, then shops again.
  const between=(gap,green)=>pavedStations(picture(green),Array.from({length:20+gap},(_,i)=>({a:[i*2,0],b:[i*2,4],dense:i<10 || i>=10+gap,asked:false}))).every(Boolean);
  assert.ok(between(4,lawnBehind));
  assert.ok(!between(4,(x,z)=>x>18 && x<30),'a bed');
  assert.ok(!between(9,lawnBehind),'a yard');
  assert.ok(!pavedStations(picture(lawnBehind),Array.from({length:12},(_,i)=>({a:[i*2,0],b:[i*2,4],dense:i<8,asked:false})))[9],'not past the last shop');
});
test('a walk that runs under a building is beside it',()=>{
  assert.ok(along([['office',0,-3]],lawnBehind).pavedVerges.length>0);
});

test('the cuts of a walk go on over the paved strip beside it to the kerb, and nowhere else',()=>{
  // A walk 2 m wide along x; the strip reaches from its edge to the kerb `wide` metres off, on the side of +z.
  const cuts=(wide,drive=()=>false)=>{const out=[];stripJoints({polygon:(o,dx,dz,shape)=>out.push(shape)},{x:0,z:0,dx:1,dz:0},{x:2,z:0,dx:1,dz:0},1,2,(x,z)=>z>=1 && z<1+wide,(x,z)=>drive(z)?false:z<1+wide-.3);return out;};
  const across=list=>list.filter(s=>s[1][0]-s[0][0]<.1),along=list=>list.filter(s=>s[1][0]-s[0][0]>1);
  assert.equal(cuts(0).length,0);
  const far=Math.max(...across(cuts(5)).flat().map(q=>q[1]));
  assert.ok(far>5.7 && far<=6,`reaches the kerb: ${far}`);
  assert.ok(cuts(5).flat().every(q=>q[1]>.9));
  assert.equal(along(cuts(5)).length,2);
  assert.equal(along(cuts(.6)).length,0);
  assert.ok(Math.max(...across(cuts(5,z=>z>3 && z<5)).flat().map(q=>q[1]))<3.6,'a drive ends them');
});

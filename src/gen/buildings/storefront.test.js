import test from 'node:test';
import assert from 'node:assert/strict';
import {shopOpening,letteredAwning,shopSign,storeAnchor} from './storefront.js';
import {Sink} from './mesh.js';
import {stripForm,walkRing,DEPTH} from './stripfront.js';
import {ringEdges} from './flat.js';
import {frame} from './poly.js';
import {joinStreet} from './blockface.js';
import {generateBuildings} from './index.js';
import {planBuildings} from './plan.js';
import {regionAt} from '../../core/region.js';

test('a shop front opens the wall between its piers and keeps the door where its walk leads',()=>{
  for (let k=0;k<60;k++) for (const w of [3.2,4.6,6,9]) for (const s of [1.1,w/2,w-1.1]) {
    const q=shopOpening({s0:10,s1:10+w,s:10+s,width:1.1},{seed:k*977,old:k%2>0});
    if (!q) {assert.ok(w<3.3);continue;}
    assert.equal(q.d,10+s);
    assert.ok(q.in0>10-.01 && q.in1<10+w+.01 && q.in0<=q.d-q.dw/2 && q.in1>=q.d+q.dw/2);
    assert.ok(q.d-q.m0>=q.in0-.01 && q.d+q.m1<=q.in1+.01 && q.depth<1.36);
  }
});

test('a covered walk is walked under: the shell stands back behind its posts, inside the outline',()=>{
  const ring=[[0,0],[50,0],[50,18],[0,18]],p={seed:0,front:1,b:{},f:{year:1975,area:900},reg:{ring,frame:frame(25,9,0)}},edges=ringEdges(ring,p),e=edges.find(q=>q.role==='front');
  assert.notEqual(stripForm(p,e,edges,{floor:0,top:5,grade:()=>0}),'steps');
  // Neither on a slope, nor where the ends run askew.
  assert.equal(stripForm(p,e,edges,{floor:0,top:5,grade:s=>s*.04}),'steps');
  const inner=walkRing(ring,e);
  assert.ok(inner.every(([x,z],i)=>Math.abs(x-ring[i][0])<1e-6 && Math.abs(Math.abs(z-ring[i][1])-(i===e.i || i===(e.i+1)%4?DEPTH:0))<1e-6 && z>=-1e-6 && z<=18+1e-6));
});

test('a low shop beside a street of shops joins it; one with pumps, a drive-through or a lawn does not',()=>{
  const side=(o={})=>[0,1,2,3].map(i=>({nx:i===0?1:i===2?-1:0,nz:i===1?1:i===3?-1:0,len:12,width:12,party:0,green:.1,lot:false,street:i===1?{d:6,weight:1,score:1}:null,...i===1?o:{}}));
  const shop=(x,kind,o={},f={},rest={})=>{const r={kind,front:kind==='mainstreet'?1:undefined,b:{},f:{x,z:0,area:300,height:5,levels:0,kind:'',lot:{parking:0},...f},...rest};r.face={sides:side(o),chain:[r]};return r;};
  const row=[0,12,24,36].map(x=>shop(x,'mainstreet')),near=shop(-18,'pad'),far=shop(200,'pad'),lawn=shop(-18,'pad',{green:.8}),pumps=shop(-18,'pad',{},{},{biz:{fuel:true}}),tall=shop(-18,'office',{},{levels:9});
  joinStreet([...row,near,far,lawn,pumps,tall]);
  assert.deepEqual([near,far,lawn,pumps,tall].map(r=>r.kind),['mainstreet','pad','pad','pad','office']);
  assert.equal(near.front,1);
});

test('a corner block on two through streets is built whole, with shops and doors on both',()=>{
  const box=(id,x,z,w,d)=>({id,outer:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],holes:[],box:[x,z,x+w,z+d],area:w*d,part:false,height:5.4,minHeight:0,levels:1,kind:'retail'});
  const road=(id,a,b)=>({id,cls:'secondary',service:'',points:[a,b],box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],bridge:false,level:0}),zero={};
  for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
  // Four attached shops along z=0; the last reaches back 38 m along the cross street.
  const buildings=[box('a',-36,-22,9,22),box('b',-27,-24,9,24),box('c',-18,-22,9,22),box('d',-9,-38,9,38)],shop=(name,x,z)=>({id:name,name,brand:'',category:'clothing_store',kinds:['clothing_store'],confidence:.95,x,z});
  const tile={key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(41,-88),surfaceAt:(x,z)=>buildings.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3])?'building':'sidewalk',imagery:null,lidar:null,rawHeight:()=>100,height:()=>100,
    vectors:{...zero,buildings,nearBuildings:buildings,addresses:[],roads:[road('r',[-160,9],[160,9]),road('s',[9,-160],[9,160])],places:[shop('Ada Shoes',-31,-3),shop('Blue Hats',-22,-3),shop('Coats',-13,-3),shop('Dresses',-4,-3),shop('Elm Books',-1.5,-30)]}};
  const o=generateBuildings(tile);
  assert.deepEqual(o.meta.errors,[]);
  const d=planBuildings(tile).byId.get('d'),glass=o.meshes.filter(m=>m.material==='bldgOpening').flatMap(m=>Array.from({length:m.position.length/3},(_,i)=>[m.position[i*3],m.position[i*3+2]]));
  assert.equal(d.kind,'mainstreet');assert.ok(d.busy.length);
  assert.ok(glass.filter(([x,z])=>Math.abs(x)<1.5 && z<-12 && z>-37).length>=16,'the side street has shop windows');
});

test('a name on an awning lies on the cloth, whatever the awning is shaped like',()=>{
  for (const shape of [0,1,2]) {
    const sink=new Sink(),tris=m=>{const p=m.p,x=m.i.slice(0,m.indices);return Array.from({length:x.length/3},(_,k)=>[0,1,2].map(i=>[p[x[k*3+i]*3],p[x[k*3+i]*3+1],p[x[k*3+i]*3+2]]));};
    assert.ok(letteredAwning(sink,(s,y,o=0)=>[s,y,o],0,5,2.6,3.6,1.2,[.1,.2,.1],[.9,.9,.9],{text:'Ada Shoes'},{shape})>0);
    const cloth=tris(sink.buf('bldgTrim')),ink=tris(sink.buf('bldgSign','all',false)).flatMap(t=>[...t,...t.map((q,i)=>q.map((v,k)=>(v+t[(i+1)%3][k])/2))]);
    for (const [s,y,o] of ink) for (const [a,b,c] of cloth) { // straight out from the wall through the letter's corners and middles
      const d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if (Math.abs(d)<1e-7) continue;
      const u=((s-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d,v=((b[0]-a[0])*(y-a[1])-(s-a[0])*(b[1]-a[1]))/d;
      if (u>=0 && v>=0 && u+v<=1) assert.ok(o>a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),`shape ${shape}: a letter under the cloth`);
    }
  }
});

test('a recorded wide discount anchor carries a large wall name above the glass',()=>{
  const t={brand:'dollartree',text:'Discount',place:{category:'discount_store'}};
  const sink=new Sink(),F=(s,y,o=0)=>[s,y,o];
  const sign=shopSign(sink,F,{s0:0,s1:24,head:3,y1:7.4,y0:0,t,seed:6,trim:[.5,.5,.5],wall:[.6,.6,.6]});
  assert.equal(sign.cover,'');
  assert.equal(sink.signs.length,1);
  const {kind,c}=sink.signs[0];
  assert.equal(kind,'wall');
  assert.ok(c[0][1]>3 && c[2][1]<7.4 && c[2][1]-c[0][1]>2.5);
  assert.ok(c[0][0]>0 && c[1][0]<24);
  assert.ok(!storeAnchor(t,6));
  assert.ok(!storeAnchor({...t,trade:true},24));
  assert.ok(!storeAnchor({text:'Bites',place:{category:'cafe'}},24));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mownOf} from './mown.js';
import {readCover,CLASS} from './cover.js';

const box=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]});
const house={...box(100,100,112,110),area:120,minHeight:0},road={cls:'residential',points:[[0,40],[400,40]],box:[0,40,400,40]};
const land={woods:[],farmland:[],wetland:[],sand:[],zones:[],land:[],roads:[road],nearBuildings:[house]};

test('lawn ends where the mower stops: round a house, further where people live close by, and one pass beside the road',()=>{
  const at=mownOf(land,[0,0,256,256]);
  assert.ok(at(106,90)>0 && at(130,105)>0);
  assert.ok(at(106,150)<0 && at(200,150)<0);
  assert.ok(at(220,46)>0 && at(220,54)<0);
  const lived=mownOf({...land,zones:[{...box(0,60,256,256),subtype:'residential'}]},[0,0,256,256]);
  assert.ok(lived(106,144)>0 && lived(200,200)<0);
  assert.ok(mownOf({...land,land:[{...box(150,150,250,250),kind:'cemetery'}]},[0,0,256,256])(200,200)>0);
  assert.equal(mownOf({woods:[]},[0,0,1,1]),null);
  const dry=mownOf(land,[0,0,256,256],true);
  assert.ok(dry(106,94)>0 && dry(130,105)<0 && at(130,105)>0);
});

test('in town the verge is mown to the fence, beside open country one pass wide',()=>{
  const at=mownOf({...land,zones:[{...box(0,0,200,90),subtype:'residential'}]},[0,0,400,256]);
  assert.ok(at(40,51)>0 && at.town(40,51)===1);
  assert.ok(at(330,51)<0 && at(330,45)>0 && at.town(330,51)===0);
});

test('two tiles agree on what is mown across their seam',()=>{
  const a=mownOf(land,[-24,-24,152,152]),b=mownOf(land,[104,104,280,280]);
  for (let x=106;x<150;x+=3.7) for (let z=106;z<150;z+=2.9) assert.ok(Math.abs(a(x,z)-b(x,z))<1e-3);
});

test('green ground nobody mows is tall grass, the same green round the house is lawn',()=>{
  // Strips of pavement in the picture tell the reader what bare ground looks like here.
  const strip=x=>(x%64+64)%64<16,imagery={color(x,z,out) {const c=strip(x)?[110,112,114]:[99,135,83];for (let i=0;i<3;i++) out[i]=c[i];return out;},ndvi:x=>strip(x)?-.35:.35,nir:x=>strip(x)?60:210};
  const tile={vectors:land,imagery,region:{arid:false},evidence:{tone:(x,z,out)=>{out.turf=.1;}}};
  const {grid}=readCover(tile,[0,0,256,256],1,{taken:()=>false}),at=(x,z)=>grid.data[z*grid.cols+x];
  assert.equal(at(106,90),CLASS.lawn);
  assert.equal(at(230,200),CLASS.rough);
});

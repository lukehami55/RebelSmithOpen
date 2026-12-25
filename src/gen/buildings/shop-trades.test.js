import test from 'node:test';
import assert from 'node:assert/strict';
import {tradesOf,glassWords,fillShops} from './shop-trades.js';
import {stripFar} from './stripfront.js';
import {ringEdges} from './flat.js';
import {Sink} from './mesh.js';
import {siteLines} from '../brands/site-sign.js';
import {BRANDS} from '../brands/catalogue.js';
import {generateBuildings} from './index.js';
import {planBuildings} from './plan.js';
import {regionAt} from '../../core/region.js';

const names=(id,o)=>tradesOf(id,[7,7,7,9,12],o).map(t=>t?.text ?? '');

test('an unnamed shop carries its trade: the same every time, none twice in a row, by age and region, and no brand',()=>{
  const seen=new Set(),old=new Set(),west=new Set();
  let empty=0,all=0;
  for (let k=0;k<400;k++) {
    const a=names(`w${k}`,{year:2005,biome:'midwest'});
    assert.deepEqual(a,names(`w${k}`,{year:2005,biome:'midwest'}));
    const said=a.filter(Boolean);
    assert.equal(new Set(said).size,said.length);
    all+=a.length;empty+=a.length-said.length;said.forEach(t=>seen.add(t));
    names(`w${k}`,{year:1920,biome:'midwest',main:true}).forEach(t=>old.add(t));
    names(`w${k}`,{year:2005,biome:'texas'}).forEach(t=>west.add(t));
  }
  assert.ok(empty/all>.02 && empty/all<.12,`${empty} of ${all} stand empty`);
  assert.ok(seen.size>35);
  assert.ok(old.has('ANTIQUES') && !seen.has('ANTIQUES') && !old.has('TANNING'));
  assert.ok(west.has('TAQUERIA') && !seen.has('TAQUERIA'));
  for (const t of [...seen,...old,...west]) if (t) assert.ok(!BRANDS.some(r=>r.match?.test(t.toLowerCase())),`${t} is a chain's name`);
  assert.deepEqual(glassWords({place:{category:'dry_cleaning'}}),['SAME DAY','ALTERATIONS']);
});

test('a business the records put in the building takes an open unit before any trade does',()=>{
  const e={i:0,b:[0,0],rx:1,rz:0,nx:0,nz:-1,len:28},bays=[0,7,14,21].map(s=>({s0:s,s1:s+7})),t={text:'Ada Shoes',x:16,z:14,place:{confidence:.8}};
  const held=fillShops({id:'a',kind:'strip',f:{year:1990,region:{biome:'midwest'}},biz:{tenants:[t]}},e,bays,new Map());
  assert.equal(held.get(2),t);
  assert.ok([...held.values()].filter(q=>q?.trade).length>=2);
  assert.equal(fillShops({id:'a',kind:'school',f:{}},e,bays,new Map()).size,0);
});

test('a strip across a tile seam says the same on its wall and on its road sign from both tiles, though they guess its age apart',()=>{
  const box=(id,x,z,w,d)=>({id,outer:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],holes:[],box:[x,z,x+w,z+d],area:w*d,part:false,height:5.4,minHeight:0,levels:1,kind:'retail'});
  const zero={};
  for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','places']) zero[k]=[];
  const buildings=[box('strip',98,-60,56,18)],roads=[{id:'r',cls:'secondary',service:'',points:[[-160,9],[420,9]],box:[-160,9,420,9],bridge:false,level:0}];
  const tile=x=>({key:`${x},0`,tx:x,tz:0,bounds:[x*256-128,-128,x*256+128,128],padded:[x*256-192,-192,x*256+192,192],origin:{},seed:x+1,region:regionAt(41,-88),surfaceAt:(a,b)=>buildings.some(q=>a>q.box[0] && a<q.box[2] && b>q.box[1] && b<q.box[3])?'building':'parking',imagery:null,lidar:null,housing:{at:()=>({year:x?1938:1996,low:.5})},
    height:()=>0,rawHeight:()=>0,vectors:{...zero,buildings,nearBuildings:buildings,addresses:[],roads}});
  const lines=[0,1].map(x=>siteLines(planBuildings(tile(x)).byId.get('strip')).map(l=>l.text));
  assert.deepEqual(lines[0],lines[1]);
  assert.ok(lines[0].length>=4,lines[0].join());
  const out=[0,1].map(x=>generateBuildings(tile(x)));
  assert.deepEqual(out.flatMap(o=>o.meta.errors),[]);
  const wall=new Set(out.flatMap(o=>o.meta.signs).map(s=>s.text));
  assert.ok(lines[0].filter(t=>t!=='SHOPPING CENTER').every(t=>wall.has(t)),`${lines[0]} | ${[...wall]}`);
});

test('from afar a strip keeps the steps, the skirt and the raised fascias of its near front',()=>{
  const wall=(code,c)=>c,far=form=>{
    const sink=new Sink(),b=sink.buf('bldgFar','far',false),e=ringEdges([[0,0],[60,0],[60,14],[0,14]]).find(q=>q.nz>.9);
    const p={kind:'strip',id:'x',seed:77,f:{year:0,region:{biome:'midwest'}},finish:{},district:{group:'midwest'}},pal={code:0,wall:[.5,.5,.5],upper:[.6,.6,.6],coping:[.3,.3,.3]};
    stripFar(b,p,{...e,role:'front'},[{...e,role:'front'}],{floor:0,top:5.4,form,pal,wall,roof:wall});
    return sink.output().meshes[0].bounds;
  };
  for (const form of ['steps','skirt','walk']) {const q=far(form);assert.ok(q[4]>5.6 && q[4]<7,`${form} rises over the wall: ${q[4]}`);assert.ok(q[5]>14.2,`${form} stands out`);}
});

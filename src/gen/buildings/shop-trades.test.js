import test from 'node:test';
import assert from 'node:assert/strict';
import {glassWords,fillShops} from './shop-trades.js';
import {stripFar} from './stripfront.js';
import {ringEdges} from './flat.js';
import {Sink} from './mesh.js';
import {siteLines} from '../brands/site-sign.js';
import {generateBuildings} from './index.js';
import {planBuildings} from './plan.js';
import {regionAt} from '../../core/region.js';

test('a business the records put in the building takes an open unit, and an opening nobody is recorded in stays without a name',()=>{
  const e={i:0,b:[0,0],rx:1,rz:0,nx:0,nz:-1,len:28},bays=[0,7,14,21].map(s=>({s0:s,s1:s+7})),t={text:'Ada Shoes',x:16,z:14,place:{confidence:.8}};
  const held=fillShops({id:'a',kind:'strip',f:{year:1990,region:{biome:'midwest'}},biz:{tenants:[t]}},e,bays,new Map());
  assert.equal(held.get(2),t);
  assert.deepEqual([...held.values()],[t]);
  assert.deepEqual(glassWords({place:{category:'dry_cleaning'}}),['SAME DAY','ALTERATIONS']);
  assert.equal(fillShops({id:'a',kind:'school',f:{}},e,bays,new Map()).size,0);
});

test('a strip across a tile seam says the same on its wall and on its road sign from both tiles, though they guess its age apart, and names only who is recorded',()=>{
  const box=(id,x,z,w,d)=>({id,outer:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],holes:[],box:[x,z,x+w,z+d],area:w*d,part:false,height:5.4,minHeight:0,levels:1,kind:'retail'});
  const zero={};
  for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','places']) zero[k]=[];
  const buildings=[box('strip',98,-60,56,18)],roads=[{id:'r',cls:'secondary',service:'',points:[[-160,9],[420,9]],box:[-160,9,420,9],bridge:false,level:0}];
  const places=[['Ada Shoes',104],['Baird Books',118],['Cole Bakery',146]].map(([name,x])=>({id:name,name,brand:'',category:'store',kinds:['store'],confidence:.95,x,z:-44}));
  const tile=x=>({key:`${x},0`,tx:x,tz:0,bounds:[x*256-128,-128,x*256+128,128],padded:[x*256-192,-192,x*256+192,192],origin:{},seed:x+1,region:regionAt(41,-88),surfaceAt:(a,b)=>buildings.some(q=>a>q.box[0] && a<q.box[2] && b>q.box[1] && b<q.box[3])?'building':'parking',imagery:null,lidar:null,housing:{at:()=>({year:x?1938:1996,low:.5})},
    height:()=>0,rawHeight:()=>0,vectors:{...zero,buildings,nearBuildings:buildings,addresses:[],places,roads}});
  const lines=[0,1].map(x=>siteLines(planBuildings(tile(x)).byId.get('strip')).map(l=>l.text));
  assert.deepEqual(lines[0],lines[1]);
  assert.deepEqual([...lines[0]].sort(),places.map(p=>p.name));
  const out=[0,1].map(x=>generateBuildings(tile(x)));
  assert.deepEqual(out.flatMap(o=>o.meta.errors),[]);
  const wall=new Set(out.flatMap(o=>o.meta.signs).map(s=>s.text));
  assert.deepEqual([...wall].sort(),places.map(p=>p.name));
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

import test from 'node:test';
import assert from 'node:assert/strict';
import {goesRound,openToCorner,cutTo} from './corner-shop.js';
import {shopOpening} from './storefront.js';
import {generateBuildings,generateFarBuildings} from './index.js';
import {planBuildings} from './plan.js';
import {regionAt} from '../../core/region.js';

const zero={};
for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
const road=(id,cls,a,b)=>({id,cls,service:'',points:[a,b],box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],bridge:false,level:0});
/** Four attached shops along z=0; the last, id, stands on the corner of a cross street (east, x=0) and reaches back `deep` m. */
function town(id,{height=8.4,levels=2,deep=30,cls='residential',ground='sidewalk',name='',shops=0}={}) {
  const box=(id,x,w,d,o={})=>({id,outer:[[x,-d],[x+w,-d],[x+w,0],[x,0]],holes:[],box:[x,-d,x+w,0],area:w*d,part:false,height,minHeight:0,levels,kind:'retail',...o});
  const buildings=[box('a',-36,9,22),box('b',-27,9,24),box('c',-18,9,22),box(id,-9,9,deep,{name})],built=(x,z)=>buildings.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3]);
  const shop=(name,x)=>({id:name,name,brand:'',category:'clothing_store',kinds:['clothing_store'],confidence:.95,x,z:-3});
  return {key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(41,-88),surfaceAt:(x,z)=>built(x,z)?'building':x>0 && z<0?ground:'sidewalk',imagery:null,lidar:null,rawHeight:()=>100,height:()=>100,
    vectors:{...zero,buildings,nearBuildings:buildings,addresses:[],roads:[road('r','secondary',[-160,9],[160,9]),road('s',cls,[9,-160],[9,160])],places:[shop('Ada Shoes',-31),shop('Blue Hats',-22),shop('Coats',-13),...['Dora Toys','Elm Gifts','Fine Yarn'].slice(0,shops).map((n,k)=>({...shop(n,-2),z:-4-k*9}))]}};
}
/** Doors, windows and shop glass on the wall x=0 at the ground: [z0,z1,y0,y1,style]. */
const east=o=>o.meshes.filter(m=>m.material==='bldgOpening').flatMap(m=>{
  const p=m.position,out=[];
  for (let i=0;i+11<p.length;i+=12) {const v=[0,1,2,3].map(k=>[p[i+k*3],p[i+k*3+1],p[i+k*3+2]]);if (v.every(q=>Math.abs(q[0])<.1) && Math.min(...v.map(q=>q[1]))<102.2) out.push([Math.min(...v.map(q=>q[2])),Math.max(...v.map(q=>q[2])),Math.min(...v.map(q=>q[1])),Math.max(...v.map(q=>q[1]))]);}
  return out;
});
const IDS=Array.from({length:24},(_,i)=>`corner-${i*37}`);

test('a shop on a corner has glass on its second street too, and nothing there lies over anything else',()=>{
  const kinds=new Set();
  for (const [i,id] of IDS.entries()) {
    const o=town(id,{cls:['residential','tertiary','secondary'][i%3],levels:1+i%3,height:4.6+3.4*(i%3),shops:i%2*3}),g=generateBuildings(o),d=planBuildings(o).byId.get(id);
    assert.deepEqual(g.meta.errors,[]);
    assert.deepEqual(generateFarBuildings(o).meta.errors,[]);
    assert.equal(d.kind,'mainstreet');
    assert.ok(d.corner.length===1,'the corner is found');
    const open=east(g);
    // The first bay from the corner is glazed; the rest of the wall is never left bare for more than a dozen metres.
    assert.ok(open.filter(q=>q[1]>-6).reduce((s,q)=>s+q[1]-q[0],0)>1.6,`${id}: a blank corner`);
    const at=open.flatMap(q=>[q[0],q[1]]).concat(0,-30).sort((a,b)=>a-b);
    assert.ok(Math.max(...at.slice(1).map((z,k)=>z-at[k]))<12,`${id}: a blank wall`);
    for (let a=0;a<open.length;a++) for (let b=0;b<a;b++) {
      const [p,q]=[open[a],open[b]],w=Math.min(p[1],q[1])-Math.max(p[0],q[0]),h=Math.min(p[3],q[3])-Math.max(p[2],q[2]);
      assert.ok(w<.03 || h<.03,`${id}: ${p.map(v=>v.toFixed(2))} over ${q.map(v=>v.toFixed(2))}`);
    }
    kinds.add(d.busy.length?'row':'turn');
  }
  assert.deepEqual([...kinds].sort(),['row','turn']);
});

test('behind a lawn, and for a bank, the second street has windows and no display',()=>{
  for (const id of IDS.slice(0,8)) for (const o of [{ground:'ground'},{name:'First Savings Bank'}]) {
    const t=town(id,o),g=generateBuildings(t),d=planBuildings(t).byId.get(id);
    if (d.busy.length || d.trade) continue;
    const open=east(g);
    assert.ok(open.length>2,`${id}: a blank wall`);
    assert.ok(open.every(q=>q[1]-q[0]<2.1),`${id}: shop glass`);
  }
});

test('shops go on round a corner on a through street where the block is low or wide, not down a narrow old lot',()=>{
  const p=(storeys,seed=5)=>({massing:{storeys},seed,b:{},biz:null}),s=(weight,o={})=>({len:12,party:0,lot:false,width:30,street:{weight},...o});
  assert.ok(goesRound(p(1),s(1.15),{width:9}) && goesRound(p(3),s(1.1),{width:30}));
  assert.ok(!goesRound(p(2),s(1.15),{width:9}) && !goesRound(p(2),s(.92),{width:30}));
  assert.ok(goesRound({...p(2),biz:{tenants:[{},{},{}]}},s(1.15),{width:9}));
  assert.ok(!goesRound(p(1),s(1.15,{lot:true}),{width:9}) && !goesRound({...p(1),b:{name:'First National Bank'}},s(1.15),{width:9}));
});

test('the corner takes its share of the opening and leaves the rest of the wall standing',()=>{
  const q=shopOpening({s0:10,s1:17,s:13,width:1.1},{seed:3,old:true});
  for (const end of [0,1]) for (const kind of ['cut','glass','pier']) {
    const o=openToCorner(q,10,17,{kind,end}),[a,b]=cutTo(o,10,17,{kind,end});
    assert.ok(o.in0>=10 && o.in1<=17 && o.in1-o.in0>4 && a<=o.in0 && b>=o.in1);
    assert.equal(Boolean(o.plain),kind==='cut');
    assert.equal(end?b===17:a===10,kind==='cut');
  }
});

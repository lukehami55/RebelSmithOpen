import test from 'node:test';
import assert from 'node:assert/strict';
import {bankOpenings} from './bank-front.js';
import {soleBank} from './street-wall.js';
import {generateBuildings} from './index.js';
import {planBuildings} from './plan.js';
import {regionAt} from '../../core/region.js';

const zero={addresses:[]};
for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
const place=(name,category,x)=>({id:name,name,brand:'',category,kinds:[category],confidence:.95,x,z:-3});
/** Three attached shops along z=0 with the one in question, 12 m wide, between the others. */
function row(id,category,{height=12,levels=3}={}) {
  const box=(id,x,w,o={})=>({id,outer:[[x,-26],[x+w,-26],[x+w,0],[x,0]],holes:[],box:[x,-26,x+w,0],area:w*26,part:false,height:8,minHeight:0,levels:2,kind:'retail',...o});
  const buildings=[box('a',-16,10),box(id,-6,12,{height,levels}),box('b',6,10)],built=(x,z)=>buildings.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3]);
  const r={id:'r',cls:'secondary',service:'',points:[[-160,9],[160,9]],box:[-160,9,160,9],bridge:false,level:0};
  return {key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(41,-88),surfaceAt:(x,z)=>built(x,z)?'building':'sidewalk',imagery:null,lidar:null,rawHeight:()=>100,height:()=>100,
    vectors:{...zero,buildings,nearBuildings:buildings,roads:[r],places:[place('Ada Shoes','clothing_store',-11),place('Farmers Trust',category,0),place('Blue Hats','clothing_store',11)]}};
}
/** Glass of the street floor between the party walls: [x0,x1,height], doors last. */
const glass=g=>g.meshes.filter(m=>m.material==='bldgOpening').flatMap(m=>{
  const p=m.position,out=[];
  for (let i=0;i+11<p.length;i+=12) {
    const x=[0,3,6,9].map(k=>p[i+k]),y=[1,4,7,10].map(k=>p[i+k]),z=[2,5,8,11].map(k=>p[i+k]);
    if (Math.min(...z)>-1.6 && Math.min(...x)>-6 && Math.max(...x)<6 && Math.min(...y)<102 && Math.max(...x)-Math.min(...x)>.3) out.push([Math.min(...x),Math.max(...x),Math.max(...y)-Math.min(...y)]);
  }
  return out;
});

test('half of the width of a bank is glass, in openings of one size with piers between them',()=>{
  for (let w=5;w<34;w+=.5) for (const d of [null,w/2,1.6]) {
    const {windows,door}=bankOpenings(0,w,d),all=[...windows,...door?[door]:[]].sort((a,b)=>a.s-b.s),sum=all.reduce((n,q)=>n+q.w,0);
    assert.ok(all[0].s-all[0].w/2>=0 && all.at(-1).s+all.at(-1).w/2<=w,`${w} ${d}`);
    for (let i=1;i<all.length;i++) assert.ok(all[i].s-all[i].w/2-all[i-1].s-all[i-1].w/2>.35,`no pier at ${w} ${d}`);
    assert.ok(sum/w>.3 && sum/w<.65,`${w} ${d} ${(sum/w).toFixed(2)}`);
  }
});

test('a bank in a row of shops has a wall with openings and one entrance at any height, its neighbours and a shop in its place do not',()=>{
  let bank=0,shop=0,n=0;
  for (let i=0;i<12;i++) for (const o of [{height:12,levels:3},{height:15,levels:4}]) {
    const id=`bank-${i*37}`,t=row(id,'bank',o),p=planBuildings(t).byId.get(id);
    if (p.kind!=='mainstreet' || p.trade) continue;
    assert.ok(soleBank(p));
    const g=generateBuildings(t),G=glass(g),share=G=>G.reduce((n,q)=>n+(q[1]-q[0])*q[2],0)/12/3.35;
    assert.deepEqual(g.meta.errors,[]);
    assert.ok(G.filter(q=>q[2]>2.3 && q[1]-q[0]<1.75).length>1,id);
    assert.ok(g.meta.signs.some(s=>s.text==='Farmers Trust'),`${id}: no name`);
    const c=row(id,'clothing_store',o);assert.ok(!soleBank(planBuildings(c).byId.get(id)));
    bank+=share(G);shop+=share(glass(generateBuildings(c)));n++;
  }
  assert.ok(n>10 && bank/n<.45 && shop/n>bank/n+.12,`${n} ${(bank/n).toFixed(2)} ${(shop/n).toFixed(2)}`);
});

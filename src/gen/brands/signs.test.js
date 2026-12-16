import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOGUE} from './catalogue.js';
import {Face,band,gable,layouts} from './fit.js';
import {generateBuildings} from '../buildings/index.js';
import {regionAt} from '../../core/region.js';
import {signFaults} from '../../../tools/look/sign-rules.js';

const box=(w,d,x=0,z=0)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const B=(id,outer,extra={})=>{
  const xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]),b=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
  return {id,outer,holes:[],box:b,area:(b[2]-b[0])*(b[3]-b[1]),part:false,height:0,minHeight:0,levels:0,kind:'',...extra};
};
export function tileOf(buildings,places,{parking=[],roads=null,slope=0}={}) {
  const zero={};
  for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
  const line={id:'r',cls:'secondary',service:'',points:[[-160,60],[160,60]],box:[-160,60,160,60],bridge:false,level:0},height=x=>100+x*slope;
  const lot=(r)=>{const b=B('lot',r);return {outer:b.outer,holes:[],box:b.box,area:b.area,kind:'parking'};};
  return {key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(45,-93),surfaceAt:()=>'ground',
    vectors:{...zero,buildings,nearBuildings:buildings,places,addresses:[],roads:roads ?? [line],parking:parking.map(lot)},imagery:null,rawHeight:height,height,lidar:null};
}
const place=(name,x,z,o={})=>({id:name,name,brand:name,category:'restaurant',kinds:['food_and_drink','restaurant'],confidence:.95,x,z,...o});
export function shop(r,w,d,height,seed,name=r.text || r.label) {
  const b=B(`s${seed}`,box(w,d),{kind:'retail',height});
  return tileOf([b],[place(name,0,d/2-2,{category:r.categories?.[0] ?? 'restaurant',kinds:[]})],{parking:[box(w+20,26,0,d/2+15)]});
}
const audit=t=>{const o=generateBuildings(t);assert.deepEqual(o.meta.errors,[]);return {signs:o.meta.signs,faults:signFaults(o.meta.signs,o.meshes),o};};

test('a sign is fitted inside its region, clear of what is there',()=>{
  const f=new Face({}),q=f.place("Culver's",[gable(0,2.7,0,1.6,{margin:.1})],{h:.8,panel:'#fff'});
  assert.ok(q && q.k>.25 && q.k<.7);
  const half=y=>2.7*(1-y/1.6);
  assert.ok(q.plate.hw<=half(q.y+q.plate.hi) && q.y-q.plate.lo>=.09);
  const g=new Face({}).block(-.4,.4,0,9),p=g.place('BANK',[band(-6,6,0,2)],{h:.6});
  assert.ok(p && Math.abs(p.s)-p.plate.hw>.4);
  assert.equal(new Face({}).place('A very long name indeed',[band(0,1,0,.4)],{h:.6}),null);
  assert.equal(layouts('Dollar General')[1].lines.length,2);
});

test('the rule sees what is wrong',()=>{
  const F=(x,y,o)=>[x,y,o],quad=(a,b,c,d)=>({material:'bldgWall',position:Float32Array.from([a,b,c,d].flat()),index:Uint16Array.from([0,1,2,0,2,3])});
  const wall=quad(F(5,0,0),F(-5,0,0),F(-5,6,0),F(5,6,0)),at=(s0,s1,y0,y1,o)=>[F(s0,y0,o),F(s1,y0,o),F(s1,y1,o),F(s0,y1,o)];
  const sign=(c,thick=0)=>[{id:'a',kind:'wall',text:'T',c,thick}],rules=(c,m,t)=>[...new Set(signFaults(sign(c,t),m).map(f=>f.rule))].sort();
  assert.deepEqual(rules(at(-1,1,2,3,.06),[wall]),[]);
  assert.deepEqual(rules(at(-1,1,5.5,6.5,.06),[wall]),['sign-unbacked']);
  // A rake board in front of it, and one through its plate.
  assert.ok(rules(at(-1,1,2,3,.06),[wall,quad(F(1,1.8,.4),F(-1,3,.4),F(-1,3.2,.4),F(1,2,.4))]).includes('sign-hidden'));
  assert.ok(rules(at(-1,1,2,3,.3),[wall,quad(F(0,1,0),F(0,1,.6),F(0,4,.6),F(0,4,0))],.24).includes('sign-crossed'));
  assert.ok(signFaults([...sign(at(-1,1,2,3,.06)),{id:'b',kind:'wall',text:'U',c:at(.5,2,2.5,3.5,.06),thick:0}],[wall]).some(f=>f.rule==='sign-on-sign'));
});

test('no chain or fallback sign crosses, covers or floats off what carries it',()=>{
  let n=0;
  const bad=[],lost=[];
  for (const [i,r] of CATALOGUE.entries()) for (const [w,d,h] of r.hotel?[[46,16,12],[60,17,22]]:r.fit?.[0]>=1500?[[90,60,9],[70,44,0],[120,90,11]]:[[16,12,0],[24,18,5.5],[21,15,4.2],[34,22,7.5],[42,18,0]]) for (let seed=0;seed<(process.env.SHOW?3:1);seed++) {
    const A=w*d;

    if (!r.hotel && (A<r.fit[0]*.6 || A>r.fit[1]*1.5)) continue;
    const t=shop(r,w,d,h,seed);
    if (r.hotel) {t.vectors.buildings[0].kind='hotel';t.vectors.places[0].category='hotel';t.vectors.places[0].kinds=['lodging'];}
    const {signs,faults}=audit(t);
    n++;
    if (!signs.some(s=>s.kind!=='site')) lost.push(`${r.id} ${w}x${d}x${h}`);
    for (const f of faults) bad.push(`${r.id} ${w}x${d}x${h}#${seed}: ${f.rule} ${f.note}`);
  }
  if (process.env.SHOW) {console.log(n,'built',bad.length,'faults',lost.length,'without');console.log([...new Set(bad)].slice(0,60).join('\n'));console.log(lost.slice(0,20).join(', '));}
  assert.equal(bad.length,0,bad.slice(0,5).join('\n'));
  assert.ok(lost.length<n*.02,lost.slice(0,9).join(', '));
});

test('nor of ordinary tenants in rows, streets and halls',()=>{
  const names=['Lakeside Family Dental','Joy Nails','Tran & Sons Jewelers','Golden Dragon','H&R Block','Minnesota Orthopedic Associates','Puppy Parlor','Vape','St. Paul Lutheran Church','Northside Community School'];
  const bad=[];
  for (const [kind,w,d,h,category] of [['retail',72,18,5,'store'],['retail',40,17,0,'store'],['retail',110,20,7,'store'],['church',34,18,9,'church_cathedral'],['school',70,40,8,'school'],['warehouse',60,40,8,'manufacturer'],['office',40,24,14,'professional_service'],['civic',44,30,6,'library'],['retail',12,18,0,'store'],['retail',20,15,0,'store']]) for (let seed=0;seed<6;seed++) {
    const b=B(`k${kind}${seed}`,box(w,d),{kind,height:h,name:/church|school|civic/.test(kind)?names[8+seed%2]:''}),n=w>30?Math.floor(w/9):1;
    const places=Array.from({length:n},(_,i)=>({id:'p'+i,name:names[(i+seed)%8],brand:'',category,kinds:[category],confidence:.95,x:-w/2+w*(i+.5)/n,z:d/2-1}));
    const {faults,signs}=audit(tileOf([b],places,{parking:[box(w+10,24,0,d/2+14)],slope:seed%2*.015}));
    if (process.env.SHOW && !seed) console.log(kind,signs.map(s=>s.text).join('|'));
    for (const f of faults) bad.push(`${kind} ${w}x${d}x${h}#${seed}: ${f.rule} ${f.note}`);
  }
  if (process.env.SHOW) {console.log(bad.length);console.log([...new Set(bad)].slice(0,60).join('\n'));}
  assert.equal(bad.length,0,bad.slice(0,5).join('\n'));
});

test('nor of buildings known by their trade',()=>{
  const bad=[],seen=new Set();
  for (const [trade,w,d,levels] of [['car_wash',36,9,0],['car_wash',24,7,0],['car_dealer',50,28,0],['automotive_repair',30,14,0],['automotive_repair',14,12,0],['fire_station',36,22,0],['motel',60,13,2],['motel',40,12,1],['bank',22,16,0],['bank',14,12,0]]) {
    const b=B(`t${trade}${w}`,box(w,d),{kind:trade==='fire_station'?'fire_station':'commercial',levels,name:trade==='fire_station'?'Fire Station 3':''});
    const {faults,o}=audit(tileOf([b],[{id:'pt',name:'Lakeside '+trade.replace('_',' '),brand:'',category:trade,kinds:[trade],confidence:.95,x:0,z:d/2-1}],{parking:[box(w+20,26,0,d/2+14)]}));
    for (const f of faults) bad.push(`${trade} ${w}x${d}: ${f.rule} ${f.note}`);
    if (o.meshes.some(m=>m.material==='bldgSign')) seen.add(trade);
  }
  assert.equal(bad.length,0,bad.slice(0,5).join('\n'));
  assert.equal(seen.size,6,[...seen].join());
});

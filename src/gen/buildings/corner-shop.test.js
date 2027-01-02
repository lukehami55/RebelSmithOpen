import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {goesRound,openToCorner,cutTo} from './corner-shop.js';
import {shopOpening} from './storefront.js';
import {generateBuildings} from './index.js';
import {hydrate,planBuildings} from './plan.js';
import {decksOf} from '../rooftop/decks.js';
import {longCover} from './long-cover.js';
import {mainstreetMass,upperWindow} from './mainstreet.js';
import {frame} from './poly.js';
import {regionAt} from '../../core/region.js';

const zero={};
for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
const road=(id,cls,a,b)=>({id,cls,service:'',points:[a,b],box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],bridge:false,level:0});
/** Four attached shops along z=0; the last, id, stands on the corner of a cross street (east, x=0) and reaches back `deep` m. */
function town(id,{height=8.4,levels=2,deep=30,cls='residential',ground='sidewalk',name='',shops=0,wide=9,walk=()=>'sidewalk'}={}) {
  const box=(id,x,w,d,o={})=>({id,outer:[[x,-d],[x+w,-d],[x+w,0],[x,0]],holes:[],box:[x,-d,x+w,0],area:w*d,part:false,height,minHeight:0,levels,kind:'retail',...o});
  const buildings=[box('a',-27-wide,9,22),box('b',-18-wide,9,24),box('c',-9-wide,9,22),box(id,-wide,wide,deep,{name})],built=(x,z)=>buildings.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3]);
  const shop=(name,x)=>({id:name,name,brand:'',category:'clothing_store',kinds:['clothing_store'],confidence:.95,x,z:-3});
  return {key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(41,-88),surfaceAt:(x,z)=>built(x,z)?'building':x>0 && z<0?ground:walk(x,z),imagery:null,lidar:null,rawHeight:()=>100,height:()=>100,
    vectors:{...zero,buildings,nearBuildings:buildings,addresses:[],roads:[road('r','secondary',[-160,9],[160,9]),road('s',cls,[9,-160],[9,160])],places:[shop('Ada Shoes',-31),shop('Blue Hats',-22),shop('Coats',-13),...['Dora Toys','Elm Gifts','Fine Yarn'].slice(0,shops).map((n,k)=>({...shop(n,-2),z:-4-k*9}))]}};
}
/** Doors, windows and shop glass on the wall x=0 at the ground: [z0,z1,y0,y1,style]. */
const east=(o,back=.1)=>o.meshes.filter(m=>m.material==='bldgOpening').flatMap(m=>{
  const p=m.position,out=[];
  for (let i=0;i+11<p.length;i+=12) {const v=[0,1,2,3].map(k=>[p[i+k*3],p[i+k*3+1],p[i+k*3+2]]);if (v.every(q=>Math.abs(q[0])<back && Math.abs(q[0]-v[0][0])<.05) && Math.min(...v.map(q=>q[1]))<102.2) out.push([Math.min(...v.map(q=>q[2])),Math.max(...v.map(q=>q[2])),Math.min(...v.map(q=>q[1])),Math.max(...v.map(q=>q[1]))]);}
  return out;
});
const IDS=Array.from({length:24},(_,i)=>`corner-${i*37}`);

test('a shop on a corner has glass on its second street too, and nothing there lies over anything else',()=>{
  const kinds=new Set();
  for (const [i,id] of IDS.entries()) {
    const o=town(id,{cls:['residential','tertiary','secondary'][i%3],levels:1+i%3,height:4.6+3.4*(i%3),shops:i%2*3}),g=generateBuildings(o),d=planBuildings(o).byId.get(id);
    assert.deepEqual(g.meta.errors,[]);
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

/** The signs on the walls of a building: [{text, wall ('front' or 'side'), at (m from the corner)}], hanging ones aside. */
const signsOf=(g,id)=>g.meta.signs.filter(s=>s.id===`b:${id}` && s.kind!=='blade').map(({text,c})=>{const [x,z]=[0,2].map(k=>(c[0][k]+c[2][k])/2);return {text,wall:Math.abs(c[0][0]-c[1][0])>Math.abs(c[0][2]-c[1][2])?'front':'side',at:Math.abs(c[0][0]-c[1][0])>Math.abs(c[0][2]-c[1][2])?-x:-z};});

test('a mapped shop beside a corner keeps its bay, its door and its sign, and no name stands twice on a side',()=>{
  let kept=0,turned=0,round=0;
  for (const [i,id] of IDS.entries()) for (const wide of [9,16]) {
    // A shop with its pin on the front, others with theirs at the second street, the first right at the corner; all of it a narrow lot or a wide block.
    const t=town(id,{cls:'secondary',levels:1+i%3,height:4.6+3.4*(i%3),wide}),pin=(name,x,z)=>({id:name,name,brand:'',category:'clothing_store',kinds:['clothing_store'],confidence:.95,x,z});
    const side=[pin('Gold Bank',-1,-4),pin('Hat Hall',-1,-14),pin('Ink Shop',-1,-24)].slice(i%2);
    t.vectors.places=[pin('Fern Cafe',-wide+1.5,-1),...side];
    const g=generateBuildings(t),S=signsOf(g,id),where=`${id} ${wide} ${JSON.stringify(S.map(s=>[s.text,s.wall,+s.at.toFixed(1)]))}`;
    assert.deepEqual(g.meta.errors,[]);
    for (const q of [...side,{name:'Fern Cafe'}]) assert.ok(S.some(s=>s.text===q.name),`${q.name} has no sign: ${where}`);
    for (const q of side) {
      const own=S.find(s=>s.text===q.name && s.wall==='side');
      assert.ok(own && Math.abs(own.at+q.z)<6.5,`${q.name} is not at its place: ${where}`);
      kept++;
    }
    for (const w of ['front','side']) {const names=S.filter(s=>s.wall===w).map(s=>s.text);assert.equal(new Set(names).size,names.length,where);}
    // Every shop on the side has a door of its own there.
    const doors=east(g,2).filter(q=>q[1]-q[0]>.8 && q[1]-q[0]<1.7 && q[3]-q[2]>1.9 && q[2]<100.7);
    for (const q of side) {const at=S.find(s=>s.text===q.name && s.wall==='side').at;if (S.some(s=>s.text===q.name && s.wall==='front')) continue;assert.ok(doors.some(d=>Math.abs((d[0]+d[1])/2+at)<4.4),`${q.name} has no door: ${where} ${JSON.stringify(doors)}`);}
    // The bay at the corner is no invented shop's while a mapped one stands round it.
    if (!(i%2)) {const q=S.filter(s=>s.wall==='front').sort((a,b)=>a.at-b.at)[0];assert.ok(['Fern Cafe','Gold Bank'].includes(q.text),where);if (q.text==='Gold Bank') round++;}
    if (i%2 && S.some(s=>s.text===S.find(q=>q.wall==='front' && q.at<8)?.text && s.wall==='side')) turned++;
  }
  assert.ok(kept>100 && turned>3 && round>8,`${kept} ${turned} ${round}`);
});

test('a low shop under a deep cornice still has room for its name',()=>{
  for (const id of IDS) for (const height of [4,4.3,4.8,5.6]) {
    const t=town(id,{levels:1,height,deep:20,name:''});
    t.vectors.places.push({id:'q',name:'Plum Pantry',brand:'',category:'clothing_store',kinds:['clothing_store'],confidence:.95,x:-4,z:-2});
    assert.ok(signsOf(generateBuildings(t),id).some(s=>s.text==='Plum Pantry'),`${id} ${height}`);
  }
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

test('one canopy along a wide front goes round its corner without a gap, near and far, and stays off a narrow front, a road and a short pavement',()=>{
  const of=(id,o)=>{const t=town(id,{wide:20,levels:2,...o}),p=planBuildings(t).byId.get(id);p.reg.frame??=frame(p.reg.cx,p.reg.cz,p.reg.angle);const m=mainstreetMass(p,t);return {t,p,m,q:longCover(p,m.edges,m,t)};};
  let seen=0;
  const kinds=new Set();
  for (let i=0;i<120;i++) {
    const id=`long-${i*13}`,{t,p,m,q}=of(id);
    if (!q) continue;
    seen++;kinds.add(q.kind);
    assert.deepEqual(q.runs.map(r=>r.e.role).sort(),['front','side'],id);
    // Both outer edges end in the same point over the corner; the inner ones lie on the walls from end to end.
    const [f,s]=['front','side'].map(k=>q.runs.find(r=>r.e.role===k)),ends=r=>[r.e.F(-r.a,q.y,q.d),r.e.F(r.e.len+r.b,q.y,q.d)];
    assert.ok(ends(f).some(a=>ends(s).some(b=>Math.hypot(a[0]-b[0],a[2]-b[2])<.01)),id);
    assert.ok(q.y-q.lip-100>2.15 && q.y+(q.kind==='flat'?q.lip:q.rise)<m.top-.9,id);
    assert.equal(longCover(p,m.edges,m,{...t,surfaceAt:(x,z)=>z>.7?'road':t.surfaceAt(x,z)}),null,'over a road');
    const short=longCover(p,m.edges,m,{...t,surfaceAt:(x,z)=>z>1.7?'road':t.surfaceAt(x,z)});
    assert.ok(short && short.d<1.2,'shallower over a short pavement');
    if (seen<4) {
      const g=generateBuildings(t);
      assert.deepEqual(g.meta.errors,[]);
      assert.ok(g.meshes.some(M=>{for (let j=0;j<M.position.length;j+=3) if (Math.hypot(M.position[j]-q.d,M.position[j+2]-q.d)<.02) return true;return false;}),`${id}: the corner of the canopy`);
    }
  }
  assert.ok(seen>9 && seen<55,`${seen} of 120`);
  assert.equal(kinds.size,2);
  for (let i=0;i<30;i++) assert.equal(of(`long-${i*13}`,{wide:4.5}).q,null);
});

test('a long or high upper wall keeps its panel, where it is and in its colour, whatever the count of floors',()=>{
  let panels=0,fewer=0;
  for (const [i,id] of IDS.entries()) for (const wide of [9,32]) {
    const make=whole=>{
      const t=town(id,{levels:0,height:6.6+i*.9,wide}),plan=planBuildings(t);
      if (whole) for (const p of plan.buildings) p.massing.floors=p.massing.storeys;else if (plan.buildings.some(p=>p.massing.floors<p.massing.storeys)) fewer++;
      return generateBuildings({...t,buildingPlan:plan}).meshes.filter(m=>m.material==='bldgFacade' || m.material==='bldgWall').map(m=>[m.material,[...m.position],[...m.color]]);
    };
    const a=make(true);
    panels+=a.filter(m=>m[0]==='bldgFacade').length;
    assert.deepEqual(make(false),a,`${id} ${wide}`);
  }
  assert.ok(panels>5 && fewer>10,`${panels} panels, ${fewer} with fewer rows`);
});

test('the count of floors reaches the rows of windows and nothing else',()=>{
  let fewer=0;
  for (const [i,id] of IDS.entries()) {
    const make=whole=>{
      const t=town(id,{cls:['residential','tertiary','secondary'][i%3],levels:0,height:6.6+i*.55,shops:i%2*3,wide:i%4?9:16}),plan=planBuildings(t);
      // As if every height had been counted the old way.
      if (whole) for (const p of plan.buildings) p.massing.floors=p.massing.storeys;else fewer+=plan.buildings.filter(p=>p.massing.floors<p.massing.storeys).length;
      assert.ok(plan.buildings.every(p=>p.kind!=='mainstreet' || p.massing.floors<=p.massing.storeys));
      const g=generateBuildings({...t,buildingPlan:plan}),n={};
      assert.deepEqual(g.meta.errors,[]);
      for (const q of g.instances ?? []) n[q.kind]=(n[q.kind] ?? 0)+1;
      return {signs:g.meta.signs,solid:g.colliders,things:n,doors:plan.buildings.map(p=>p.door),
        // The ground floor, glass and doors: openings whose foot is below the head of a shop.
        shops:g.meshes.filter(m=>m.material==='bldgOpening').flatMap(m=>{const p=m.position,out=[];for (let k=0;k+11<p.length;k+=12) if (Math.min(p[k+1],p[k+4],p[k+7],p[k+10])<102.2) out.push([...p.slice(k,k+12)].map(v=>+v.toFixed(3)).join());return out.sort();})};
    };
    const a=make(true),b=make(false);
    for (const k of Object.keys(a)) assert.deepEqual(b[k],a[k],`${id}: ${k}`);
  }
  assert.ok(fewer>10,`${fewer} with fewer rows`);
  // What is chosen for a front (kind, look, colour, corner, sign, height) may not ask for that count: only these two files read it.
  const dir=new URL('./',import.meta.url),readers=readdirSync(dir).filter(f=>f.endsWith('.js') && !f.endsWith('.test.js') && /massing\??\.floors/.test(readFileSync(new URL(f,dir),'utf8')));
  assert.deepEqual(readers.sort(),['mainstreet.js','structure.js']);
});

test('a high upper floor has high windows under arched heads, plain ones as before, and a course of stone in the wall that is left',()=>{
  const of=(look,lintel,fh,o)=>{const q=upperWindow({look,lintel},fh,o);return [+q.h.toFixed(2),q.head];};
  // Floors of common height stay as they were, whatever the head.
  assert.deepEqual(of('bracket','arch',3.5),[1.95,'arch']);assert.deepEqual(of('pier','stone',2.4),[1.65,'stone']);assert.deepEqual(of('bracket','flat',3.5),[1.95,null]);
  assert.deepEqual(of('bracket','arch',4),[2.48,'arch']);assert.deepEqual(of('bracket','arch',6.5),[2.6,'arch']);
  assert.deepEqual(of('bracket','flat',4.4),[2.6,'arch'],'no bare hole under a bracketed cornice');
  for (const look of ['pier','plain','modern','stonefront']) assert.equal(of(look,'arch',5)[0],1.95,look);
  assert.equal(of('pier','stone',5,{broad:true})[0],1.65);assert.equal(of('bracket','arch',3.6,{gallery:true})[0],2.48);assert.equal(of('adobe','flat',5)[0],1.2);
  // Built: the highest glass upstairs of four shops, and the long thin stones across their street walls.
  const upstairs=(id,height)=>{
    const t=town(id,{height,levels:2}),g=generateBuildings(t),H=new Set(),C=new Set();assert.deepEqual(g.meta.errors,[]);
    for (const m of g.meshes) if (m.material==='bldgOpening') for (let k=0,p=m.position;k+11<p.length;k+=12) {
      const y=[1,4,7,10].map(n=>p[k+n]),z=[2,5,8,11].map(n=>p[k+n]),lo=Math.min(...y),h=Math.max(...y)-lo;
      if (lo>104 && Math.min(...z)>-.3 && h>1.5) H.add(+h.toFixed(2));
    }
    for (const m of g.meshes) if (m.material==='bldgTrim') for (let k=0,p=m.position;k+11<p.length;k+=12) {
      const [x,y,z]=[0,1,2].map(a=>[0,3,6,9].map(n=>p[k+n+a])),r=v=>Math.max(...v)-Math.min(...v);
      if (Math.abs(r(y)-.14)<.005 && r(x)>4 && r(z)<.01 && Math.min(...z)>0) C.add(`${Math.round(x[0])} ${Math.min(...y).toFixed(1)}`);
    }
    return [Math.max(0,...H),C.size];
  };
  let more=0,courses=0;
  for (const id of IDS.slice(0,8)) {const [low,a]=upstairs(id,8.2),[high,b]=upstairs(id,11.5);assert.ok(low<2.2 && high<2.75,`${id} ${low} ${high}`);if (high>low+.3) more++;if (b>a) courses++;}
  assert.ok(more>3,`${more} of 8 blocks with higher windows`);assert.ok(courses>5,`${courses} of 8 with more courses`);
});

test('a row shop has the sloped roof the survey saw on walls that end at its eave, and no eaves into the shop next door',()=>{
  const town2=(eave,k)=>{
    const o=town('gable',{height:8.4,levels:2,deep:20}),x0=-9,mid=-4.5,top=100+eave+k*4.5,side=(a,b,s)=>({a:s*k,b:0,c:top-s*k*mid,area:4.5*20*Math.hypot(1,k),pitch:Math.atan(k)*180/Math.PI,polygon:[[a,-20],[b,-20],[b,0],[a,0]]});
    o.lidar={roofs:{gable:{points:900,confidence:.9,ground:100,eave,ridge:eave+k*4.5,p95:eave+k*4.5-.1,flat:false,pitch:Math.atan(k)*180/Math.PI,axis:null,peaks:[],planes:[side(x0,mid,1),side(mid,0,-1)]}},stats:{}};
    o.buildingPlan=planBuildings(o);return o;
  };
  const o=town2(7,.5),p=hydrate(o.buildingPlan.byId.get('gable')),m=mainstreetMass(p,o),g=generateBuildings(o);
  assert.equal(p.kind,'mainstreet');assert.deepEqual(g.meta.errors,[]);
  assert.ok(m.pitch && Math.abs(m.top-107)<.45,String(m.top));
  const roof=g.meshes.filter(q=>q.material==='bldgRoof').flatMap(q=>(q.parts ?? []).filter(w=>w.id==='b:gable').flatMap(w=>{const out=[];for (let i=w.start;i<w.start+w.count;i++) out.push([0,1,2].map(k=>q.position[q.index[i]*3+k]));return out;}));
  assert.ok(Math.abs(Math.max(...roof.map(v=>v[1]))-109.25)<.5,'the ridge');
  assert.ok(Math.min(...roof.map(v=>v[0]))>-9.1,'nothing of it over the neighbour');
  assert.ok(Math.max(...roof.map(v=>v[0]))>.2,'eaves over the side street');
  assert.deepEqual(decksOf(p,o),[],'nothing is set on it as on a level roof');
  const low=town2(2,.35);assert.equal(mainstreetMass(hydrate(low.buildingPlan.byId.get('gable')),low).pitch,null,'no shop front has a wall of 2 m');
});

// Whatever kit puts a building up, the surfaces the roof plant is set on are its real roof, and what the survey saw clearly is built that high.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateBuildings,planBuildings} from '../buildings/index.js';
import {hydrate} from '../buildings/plan.js';
import {tradeStands} from '../buildings/trades.js';
import {classify,massing} from '../buildings/classify.js';
import {readRoof} from '../buildings/read.js';
import {frame,inside,edgeDistance} from '../buildings/poly.js';
import {coverHeight} from '../buildings/covers.js';
import {flatTop} from '../buildings/residential.js';
import {flatMeasured,outbuildingSolids} from '../buildings/massroof.js';
import {ridgeOf} from '../buildings/roof.js';
import {claimedByRanges} from '../ranges/read.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {decksOf,level} from './decks.js';

function lot({kind='',name='',category='',w=40,d=24,levels=0,height=0,slope=0,roof=null,imagery=null}) {
  const t=site(),b={...rectangle(w,d),id:'one',kind,name,height,minHeight:0,levels,part:false};
  t.vectors.buildings=[b];t.vectors.nearBuildings=[b];
  if (category) t.vectors.places=[{id:'pin',name:name || 'Somebody',brand:'',category,kinds:[category],confidence:.99,x:0,z:0}];
  t.vectors.roads=[road([[-80,d/2+25],[80,d/2+25]],{cls:'secondary'})];
  t.height=t.rawHeight=(x,z)=>100+z*slope;
  if (roof) t.lidar={roofs:{one:roof},stats:{}};
  if (imagery) t.imagery=imagery;
  t.buildingPlan=planBuildings(t);
  return t;
}
/** Heights of everything drawn over a spot. */
function over(meshes,x,z) {
  const out=[];
  for (const m of meshes) if (m?.index) for (let i=0;i<m.index.length;i+=3) {
    const [a,b,c]=[0,1,2].map(k=>m.index[i+k]*3),P=m.position,ax=P[a],az=P[a+2],bx=P[b],bz=P[b+2],cx=P[c],cz=P[c+2],D=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
    if (Math.abs(D)<1e-5) continue;
    const s=((x-ax)*(cz-az)-(cx-ax)*(z-az))/D,q=((bx-ax)*(z-az)-(x-ax)*(bz-az))/D;
    if (s>=0 && q>=0 && s+q<=1) out.push(P[a+1]+(P[b+1]-P[a+1])*s+(P[c+1]-P[a+1])*q);
  }
  return out;
}
function onRoof(o) {
  const t=lot(o),g=generateBuildings(t),p=hydrate(t.buildingPlan.byId.get('one')),said=`${JSON.stringify(o)} as ${p.kind}/${p.trade || '-'}`;
  assert.deepEqual(g.meta.errors,[],said);
  if (p.kind==='parking') return p;
  for (const d of decksOf(p,t)) {
    let n=0,off=0;
    for (let i=1;i<9;i++) for (let j=1;j<9;j++) {
      const [x0,z0,x1,z1]=t.vectors.buildings[0].box,x=x0+(x1-x0)*i/9,z=z0+(z1-z0)*j/9;
      if (!inside(x,z,d.outer) || edgeDistance(x,z,d.outer)<1 || d.holes.some(h=>inside(x,z,h) || edgeDistance(x,z,h)<.6)) continue;
      const y=level(d,x,z);
      n++;off+=!over(g.meshes,x,z).some(v=>Math.abs(v-y)<.5);
    }
    assert.ok(off<=n*.25,`${said}: ${off} of ${n} spots of a deck at ${d.y.toFixed(1)} have no roof`);
  }
  return p;
}

test('the decks handed to the roof plant lie on the roof that is drawn, for every kind, level, uphill or downhill',()=>{
  const seen=new Set();
  for (const slope of [0,.16,-.16]) for (const [kind,w,d,levels] of [['university',40,24,3],['school',60,40,1],['hotel',50,20,4],['office',40,24,3],['office',40,30,14],['retail',40,24,1],['commercial',30,20,2],
    ['warehouse',60,40,1],['apartments',40,18,3],['house',14,10,2],['civic',30,20,2],['church',30,15,1],['supermarket',80,60,1]]) seen.add(onRoof({kind,w,d,levels,slope}).kind);
  assert.ok(seen.size>=8,[...seen].join());
});

test('a trade has its deck on its own low roof, and a footprint or height that does not suit it has the roof of the kit that stands there',()=>{
  const trades=new Set();
  for (const category of ['car_dealer','car_wash','auto_repair','bank','motel','self_storage_facility']) for (const [w,d,levels] of [[36,20,1],[16,12,1],[9,30,1],[44,30,6]]) trades.add(onRoof({kind:'retail',category,w,d,levels}).trade || '');
  trades.add(onRoof({kind:'fire_station',name:'Fire Station 4',w:30,d:20,levels:1}).trade);
  assert.ok(trades.size>=6,[...trades].join());
  assert.equal(onRoof({kind:'retail',category:'car_dealer',w:44,d:30,levels:6}).trade || '','','six storeys over a showroom are not a showroom');
  const e=len=>({len,nx:0,nz:1,role:'front',side:2});
  assert.ok(tradeStands({trade:'storage'},[],e(12)) && !tradeStands({trade:'storage'},[],e(10)) && !tradeStands({trade:'bank'},[],null));
});

test('a bell tower is as tall as the map says and has no deck',()=>{
  const t=lot({kind:'university',w:10,d:10,height:92}),p=t.buildingPlan.byId.get('one');
  p.campus={...p.campus,use:'bell'};p.parts=null;
  const g=generateBuildings(t),top=g.meshes.reduce((m,q)=>{for (let i=1;i<(q.position?.length ?? 0);i+=3) m=Math.max(m,q.position[i]);return m;},0);
  assert.ok(Math.abs(top-192)<1.5,String(top));
  assert.deepEqual(decksOf(hydrate(p),t),[]);
});

test('one level deck seen over most of a shop is its height, whatever the floors the map counts',()=>{
  const f={region:{},area:900,near:{}},seen={good:true,flat:true,deck:10.9,eave:10.5,ridge:11.4};
  assert.deepEqual(massing('mainstreet',{...f,area:2400,levels:1,height:10.9,seen},()=>.5),{storeys:1,floors:1,mapped:10.9,height:11.35,seen:true});
  const shop=massing('mainstreet',{...f,area:430,levels:1,height:10.9,seen},()=>.5);
  assert.deepEqual([shop.storeys,shop.height],[3,11.35],'one shop window under seven metres of bare wall is no shop');assert.ok(shop.floors>1);
  assert.equal(massing('mainstreet',{...f,levels:3,height:28.5,seen:{...seen,deck:28.5}},()=>.5).height,28.95);
  assert.equal(massing('mainstreet',{...f,levels:3,height:28.5,seen:{...seen,deck:28.5}},()=>.5).storeys,7);
  assert.ok(Math.abs(massing('mainstreet',{...f,levels:3,height:12.1,seen:{...seen,deck:10.2}},()=>.5).height-10.65)<1e-6,'the deck that was seen, not the height on the map');
  assert.ok(massing('mainstreet',{...f,levels:3,height:28.5,seen:{...seen,deck:0}},()=>.5).height<13,'a deck over a small part says nothing');
  assert.equal(massing('mainstreet',{...f,levels:3,height:20.7,seen:{good:true,flat:false,eave:14.4,ridge:19.5}},()=>.5).height,14.9);
});

test('floors nobody counted go by the deck that was seen, however high the map has the shop',()=>{
  const f={region:{},area:600,near:{}},seen={good:true,flat:true,deck:10.8,eave:10.3,ridge:11.4},of=(o,s={})=>massing('mainstreet',{...f,levels:0,height:14.5,seen:{...seen,...s},...o},()=>.5);
  assert.equal(of({}).storeys,3);assert.ok(Math.abs(of({}).height-11.25)<1e-6,String(of({}).height));
  assert.ok(Math.abs(of({height:7.2},{deck:5.7}).height-6.15)<1e-6);
  assert.ok(Math.abs(of({levels:3,height:8.4},{deck:8.4}).height-8.85)<1e-6,'floors that were counted may be low ones');
  assert.ok(Math.abs(of({cornice:{storeys:2,floors:2,height:9.5},height:9.5},{deck:9.5}).height-9.95)<1e-6,'nor does a row of old fronts change what was seen');
  assert.ok(Math.abs(of({},{flat:false,deck:0,mid:9}).height-9.45)<1e-6,'the middle of a roof that is not level');
  assert.ok(Math.abs(of({},{deck:0,mid:9}).height-9.45)<1e-6,'or that has no one deck over most of it');
  assert.ok(Math.abs(of({levels:2,height:3.5},{deck:3.9}).height-4.35)<1e-6,'two floors do not fit under it');
  assert.equal(of({cornice:{storeys:2,floors:2,height:9.5}},{good:false}).height,9.5);
});

test('a strip of something low beside a flat roof is not its eave',()=>{
  const plane=(x0,x1,y)=>({a:0,b:0,c:y,area:(x1-x0)*8,pitch:0,polygon:[[x0,0],[x1,0],[x1,8],[x0,8]]}),roof=planes=>({points:400,confidence:.8,ground:0,eave:3.1,ridge:15.2,p95:15,flat:true,pitch:0,axis:null,planes});
  const F=frame(0,0,0);
  assert.ok(Math.abs(readRoof(roof([plane(0,2,3.1),plane(2,12,14.9)]),F,96).eave-14.9)<.1);
  assert.ok(Math.abs(readRoof({...roof([{...plane(0,12,14),a:.1}]),eave:14},F,96).eave-14.6)<.15,'a roof with a slight fall is as high as its middle');
  assert.equal(readRoof(roof([plane(0,6,3.1),plane(6,12,14.9)]),F,96).eave,3.1,'half of it low is a roof at two heights');
});

test('a room of golf simulators in a hotel does not turn the hotel into a driving range',()=>{
  const t=lot({kind:'hotel',w:70,d:50,levels:5}),b=t.vectors.buildings[0],venue=(name,category,kind)=>({...t,vectors:{...t.vectors,nearBuildings:[{...b,kind}],built:null,parking:[],golfPlaces:[{id:'g',name,brand:'',category,kinds:[category],x:0,z:0}]}});
  assert.equal(claimedByRanges(venue('Topgolf Swing Suite','hotel','hotel'),'one'),false);
  assert.equal(claimedByRanges(venue('Topgolf','golf_entertainment','hotel'),'one'),false);
  assert.equal(claimedByRanges(venue('Topgolf','golf_entertainment','commercial'),'one'),true);
});

test('a roof on posts stands where the survey saw its deck; without one, over a small part, or over pumps, at its usual height',()=>{
  const p=(o,more={})=>({f:{area:218},b:{area:218},obs:{good:true,ground:100,levels:[{y:7.8,area:210}],...o},...more});
  assert.ok(Math.abs(coverHeight(p({}),100.2)-7.28)<.01);
  assert.equal(coverHeight(p({levels:[{y:7.8,area:90}]}),100.2),3.1);
  assert.ok(Math.abs(coverHeight(p({levels:[]},{f:{area:218,seen:{mid:9.5}}}),100.2)-8.48)<.01,'a sloped or stepped one at the middle of what was seen');
  assert.equal(coverHeight(p({levels:[]},{f:{area:218,seen:{mid:14.5}}}),100.2),3.1,'no table on stilts');
  assert.equal(coverHeight(p({good:false}),100.2),3.1);
  assert.equal(coverHeight(p({levels:[{y:1.9,area:210}]}),100.2),3.1,'a car park is not a roof');
  assert.ok(coverHeight(p({},{fuel:true}),100.2)<=5);
});

test('a flat-roofed home on a slope is as high as the survey saw it, from the ground the survey measured from',()=>{
  const p={lift:.34,obs:{good:true,ground:100,eave:14.9}};
  assert.ok(Math.abs(flatMeasured(p,102)-12.9)<1e-6);
  assert.equal(flatMeasured({...p,obs:{...p.obs,good:false}},102),0);
  assert.equal(flatTop({...p,kind:'house',massing:{storeys:1},obs:{...p.obs,flat:true,eave:3}},102),2.85,'never lower than a storey');
});

test('an upper floor over part of a flat-roofed home is built, and its roof is where things are set',()=>{
  const at=(x0,x1,y)=>({a:0,b:0,c:100+y,area:(x1-x0)*11,pitch:0,polygon:[[x0,-5.5],[x1,-5.5],[x1,5.5],[x0,5.5]]});
  const t=lot({kind:'house',w:16,d:11,levels:1,roof:{points:900,confidence:.9,ground:100,eave:3.4,ridge:6.9,p95:6.8,flat:true,pitch:0,axis:null,peaks:[],planes:[at(-8,0,3.4),at(0,8,6.6)]}});
  const p=hydrate(t.buildingPlan.byId.get('one')),g=generateBuildings(t),decks=decksOf(p,t);
  assert.ok(p.flat && p.kind==='house',`${p.kind} ${p.flat}`);
  assert.equal(decks.length,2);
  for (const [x,y] of [[-4,103.4],[4,106.6]]) assert.ok(over(g.meshes,x,0).some(v=>Math.abs(v-y)<.3),`${x}: ${over(g.meshes,x,0).map(v=>v.toFixed(1))}`);
  assert.ok(Math.abs(decks[1].y-106.6)<.3);
});

test('a garage or shed with a level roof gets no gable, and lies as high as it was seen',()=>{
  const of=(kind,eave,flat=true)=>outbuildingSolids({kind,front:0,lift:.34,f:{area:36,seed:7},district:{pitch:.5,hip:0},reg:{orthogonal:true,local:[[-3,-3],[3,-3],[3,3],[-3,3]]},obs:{good:true,flat,ground:100,pitch:0,eave,ridge:eave+.1,dots:[],planes:[]}},100.04);
  for (const kind of ['shed','garage']) for (const h of [2.8,5.2]) {const [s]=of(kind,h);assert.equal(s.type,'flat');assert.ok(Math.abs(s.eave-(h-.04))<1e-6);}
  assert.notEqual(of('shed',17)[0].type,'flat','no shed is as tall as that');
  assert.notEqual(of('shed',2.8,false)[0].type,'flat');
});

test('walls of two floors are no shed, however small the footprint; a low one stays one',()=>{
  const f=(zone,eave,good=true)=>({area:60,len:12,wid:5,kind:'',zone:{[zone]:true},near:{touching:0,bigger:true,count:3,medianArea:900},lot:{parking:0,aisles:0},road:{cls:'service'},region:{},height:eave+.5,seen:{good,flat:true,eave,ridge:eave}});
  assert.equal(classify(f('education',2.8)),'shed');
  assert.equal(classify(f('education',9)),'school');
  assert.equal(classify(f('industrial',9)),'warehouse');
  assert.equal(classify({...f('education',9),len:20,wid:3}),'shed','a link between two halls is no tall wall');
  assert.equal(classify({...f('education',9),near:{touching:2,halls:2,bigger:true,count:3,medianArea:900}}),'shed','nor is what fills the gap between them');
  assert.equal(classify(f('education',9,false)),'shed','without a good survey nothing is known');
});

test('a garage as high as two floors has windows to the room over the cars; a low one has none up there',()=>{
  for (const [eave,some] of [[2.8,false],[5.8,true],[8.4,true]]) {
    const at={a:0,b:0,c:100+eave,area:63,pitch:0,polygon:[[-4.5,-3.5],[4.5,-3.5],[4.5,3.5],[-4.5,3.5]]},t=lot({kind:'garage',w:9,d:7,roof:{points:900,confidence:.9,ground:100,eave,ridge:eave+.1,p95:eave+.1,flat:true,pitch:0,axis:null,peaks:[],planes:[at]}}),g=generateBuildings(t),p=hydrate(t.buildingPlan.byId.get('one'));
    assert.equal(p.kind,'garage');assert.deepEqual(g.meta.errors,[]);
    assert.ok(over(g.meshes,0,0).some(v=>Math.abs(v-100-eave)<.3),`${eave}: ${over(g.meshes,0,0).map(v=>v.toFixed(1))}`);
    const panes=g.meshes.filter(m=>m?.material==='bldgOpening').flatMap(m=>Array.from({length:m.position.length/3},(_,i)=>m.position[i*3+1]));
    assert.equal(panes.some(y=>y>103.1),some,`${eave}`);
  }
  // Under trees the height may be theirs: the photo has to show the roof.
  const roof=eave=>({points:900,confidence:.9,ground:100,eave,ridge:eave+.1,p95:eave+.1,flat:true,pitch:0,axis:null,peaks:[],planes:[{a:0,b:0,c:100+eave,area:63,pitch:0,polygon:[[-4.5,-3.5],[4.5,-3.5],[4.5,3.5],[-4.5,3.5]]}]});
  for (const [v,high] of [[-.2,true],[.6,false]]) {
    const near=(x,z)=>v>0 && Math.hypot(x,z)<12,t=lot({kind:'garage',w:9,d:7,roof:roof(8.4),imagery:{color:(x,z)=>near(x,z)?[70,100,60]:[120,118,115],ndvi:(x,z)=>near(x,z)?v:-.2,nir:()=>null,blockAt:()=>null}}),g=generateBuildings(t);
    assert.deepEqual(g.meta.errors,[]);assert.equal(Math.max(...over(g.meshes,0,0))>107,high,`${v}`);
  }
});

test('a garage with rooms under a long and a short slope has its low wall low, and one met over a part only gets a pitched roof, not a flat top',()=>{
  const plane=(u0,u1,a,c,z=3.5)=>({a,b:0,c:100+c,area:(u1-u0)*2*z,pitch:Math.atan(Math.abs(a))*180/Math.PI,polygon:[[u0,-z],[u1,-z],[u1,z],[u0,z]]});
  const of=roof=>{const t=lot({kind:'garage',w:8,d:7,roof:{points:900,confidence:.9,ground:100,axis:null,peaks:[],...roof}}),g=generateBuildings(t),p=hydrate(t.buildingPlan.byId.get('one'));assert.deepEqual(g.meta.errors,[]);return {g,p};};
  // The ridge 2 m from one wall: 7.3 m there, 5.3 m at the other.
  const {g,p}=of({eave:5.3,ridge:8.3,p95:8.2,flat:false,pitch:26.6,planes:[plane(-4,-2,.5,9.3),plane(-2,4,-.5,7.3)]});
  const [s]=outbuildingSolids(p,100.1);
  assert.ok(s.lift && Math.abs(s.eave-5.2)<.4,`${s.eave} ${s.lift}`);assert.ok(Math.abs(Math.max(...over(g.meshes,-2,0))-108.3)<.4);
  // In the middle it stays in the middle.
  assert.ok(!outbuildingSolids(of({eave:6.3,ridge:8.3,p95:8.2,flat:false,pitch:26.6,planes:[plane(-4,0,.5,8.3),plane(0,4,-.5,8.3)]}).p,100.1)[0].lift);
  const bare=of({eave:8.4,ridge:8.5,p95:8.5,flat:true,pitch:0,planes:[plane(-2,2,0,8.4,2)]}).p,[q]=outbuildingSolids(bare,100.1);
  assert.equal(q.type,'gable');assert.ok(q.eave<6 && Math.abs(ridgeOf(q)-8.3)<.2,`${q.eave} ${ridgeOf(q)}`);
});

test('a hall with a turret is as high as most of its roof, not as the turret; a glass tower of which only the foot was seen keeps its height',()=>{
  const at=(x0,x1,y,a=0)=>({a,b:0,c:100+y,area:(x1-x0)*16,pitch:Math.atan(Math.abs(a))*180/Math.PI,polygon:[[x0,-8],[x1,-8],[x1,8],[x0,8]]});
  const of=(high,height,up=0)=>{
    const t=lot({kind:'school',w:30,d:16,height,roof:{points:900,confidence:.9,ground:100,eave:5.6,ridge:high,p95:high-.2,flat:false,pitch:5,axis:null,peaks:[],planes:[at(-15,0,6.2+up,.09),at(0,12,6.3+up,-.09),at(12,15,high-.2)]}});
    return {t,p:hydrate(t.buildingPlan.byId.get('one'))};
  };
  const {t,p}=of(11.5,11.5),g=generateBuildings(t);
  assert.deepEqual(g.meta.errors,[]);
  const [d]=decksOf(p,t);
  assert.ok(Math.abs(d.y-105.9)<.8,`${p.kind} ${d.y}`);assert.ok(over(g.meshes,-4,0).some(y=>Math.abs(y-d.y)<.3));
  assert.ok(decksOf(of(38,39).p,t)[0].y>125);
  // Its floors go by the height it is built at, not by a low eave: no blank wall over one row of windows.
  const q=of(12.5,12.5,1.8).p;
  assert.ok(q.f.height>7.5 && q.f.height<9,`${q.f.height}`);assert.equal(q.massing.storeys,2);
});

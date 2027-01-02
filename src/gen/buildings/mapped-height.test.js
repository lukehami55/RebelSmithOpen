import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freeBlock} from './mainstreet-style.js';
import {attachedHeight,keepFront,levelHall,mappedOr,planBuildings,surveyed} from './plan.js';
import {rectangle,site} from '../../catalogue/existing/sample-site.js';
import {massing} from './classify.js';

test('a weak ridge across a party wall cannot turn a mapped shop into a tower',()=>{
  const f={levels:4,wid:7,near:{touching:2},height:48.6,seen:{good:false,eave:6.5}};
  assert.equal(attachedHeight(f,{}),0);
  assert.equal(attachedHeight(f,{height:19}),19);
  for (const mod of [{near:{touching:0}},{wid:28},{levels:0},{seen:{good:true,eave:6.5}},
    {seen:{good:false,eave:38}}]) assert.equal(attachedHeight({...f,...mod},{}),48.6);
});

test('returns that read a storey short never lower a mapped height; a map far off is overruled',()=>{
  assert.equal(mappedOr({height:10},7.8,7.8),10);
  assert.equal(mappedOr({height:10},12.5,12.5),12.5);
  assert.equal(mappedOr({height:30},6,6),6);
  assert.equal(mappedOr({levels:2},6.4,6.4),6.4);
  // A roof read as pitched under a low eave: the ridge agrees with the map, the map stands.
  assert.equal(mappedOr({height:23},18.4,11.1),23);
  // The highest returns a storey under the map's height: the map is high (one-storey bank mapped at 8.2 m, roof read at 5.8 m).
  assert.equal(mappedOr({height:8.2},5.8,5.8),5.8);
  assert.equal(mappedOr({height:8.2},7.4,6.1),8.2);
});

test('a well-read roof overrules a map that says more, but not a map that is newer than the flight',()=>{
  const flat={flat:true,eave:12,ridge:12.8,levels:[{y:12.2,area:900}]};
  // Level within a storey: the deck. A low part beside a tall one: no higher than the highest returns.
  assert.equal(surveyed({height:16.7,area:1000},flat,16.7),12.7);
  assert.equal(surveyed({height:22,area:1000},{flat:true,eave:5,ridge:19,levels:[{y:5,area:400}]},22),19);
  assert.equal(surveyed({height:11,area:1000},{flat:true,eave:5,ridge:19,levels:[{y:5,area:400}]},11),11);
  assert.equal(surveyed({height:14,area:1000},{flat:false,eave:8,ridge:12.5,levels:null},14),12.5);
  // The height is not the map's, or the map has none.
  assert.equal(surveyed({height:9,area:1000},flat,12.7),12.7);
  assert.equal(surveyed({area:1000},flat,12.7),12.7);
  // Raised since: a later year, or floors that bear out a height more than twice what was seen. One figure alone may be a slip.
  assert.equal(surveyed({height:16.7,area:1000},flat,12.7,true),16.7);
  assert.equal(surveyed({height:30,levels:8,area:1000},flat,12.7),30);
  assert.equal(surveyed({height:30,area:1000},flat,12.7),12.7);
  assert.equal(surveyed({height:30,levels:2,area:1000},flat,12.7),12.7);
});

test('a hall in one block under a level roof stands as high as it was seen, with floors counted for that height',()=>{
  const ring=[[0,0],[40,0],[40,16],[0,16]],frame={local:(x,z)=>[x,z]};
  // The first `low` columns of twenty lie four metres under the rest.
  const hall=({height=21,levels,seen=14,low=0,year,use='class',...more}={})=>{
    const y=[];for (let j=0;j<8;j++) for (let i=0;i<20;i++) y.push(100+seen-(i<low?4:0));
    const r={b:{height,levels,outer:ring,area:640},f:{height,levels:0,year},obs:{good:true,flat:true,tree:0,ground:100,ridge:seen,eave:seen,cells:{x0:0,z0:0,step:2,cols:20,rows:8,y},...more},reg:{frame},campus:{use,age:'mid',n:6,fh:3.35,h:height}};
    levelHall(r,{lidar:{year:2015}});
    return r;
  };
  const r=hall();
  assert.ok(Math.abs(r.f.height-14.55)<.01 && r.campus.n===3 && r.campus.h===r.f.height,`${r.f.height} ${r.campus.n}`);
  assert.ok(Math.abs(hall({height:11}).f.height-14.55)<.01,'nor does it stand under its roof');
  // Rows of windows are laid out anew, none under 2.7 m, and floors somebody counted are kept where they fit.
  for (const seen of [6,9,12,16,20]) {const {campus:c}=hall({seen});assert.ok((c.h-.9)/c.n>2.7 && (c.h-.9)/c.n<6.3,`${seen}: ${c.n}`);}
  assert.ok(Math.abs(hall({flat:false}).f.height-14.55)<.01,'nor where a few slopes stand on it');
  assert.equal(hall({levels:4}).campus.n,4);
  // As it was: a parapet's difference, a roof of two heights, trees over it, built since the flight, or with floors that bear out more than twice what was seen.
  for (const o of [{height:15.2},{low:8},{tree:.4},{year:2018},{height:30,levels:8}]) {const r=hall(o);assert.equal(r.f.height,o.height ?? 21,JSON.stringify(o));assert.equal(r.campus.n,6);}
});

test('a shop of one tall floor stands as high as it was measured',()=>{
  const f={area:300,height:6.1,levels:0,region:{},near:{},seen:{good:true,flat:true,eave:5.6,ridge:6}};
  assert.equal(massing('mainstreet',f,()=>0).height,6.1);
  assert.equal(massing('mainstreet',{...f,seen:{...f.seen,good:false}},()=>0).height,4.7);
  assert.equal(massing('mainstreet',{...f,height:7.2},()=>0).storeys,2);
  assert.equal(massing('mainstreet',{...f,seen:{...f.seen,flat:false}},()=>0).height,4.7,'under a pitched roof that is the ridge, not the front');
});

test('the count changes the floors drawn, never the height',()=>{
  const f={area:300,levels:0,region:{},near:{},seen:{good:true,flat:true,eave:5.6,ridge:6}},of=(height,o={})=>{const {floors,height:h}=massing('mainstreet',{...f,height,...o},()=>0);return [floors,h];};
  // Over 10.7 m one row of plain windows over the shop would leave more bare wall than 19 of 20 old fronts have (floors.js): a second row. Of old fronts
  // measured on photographs 13 of 14 have one row from 9.9 to 10.7 m, and 6 of 11 from there to 11.8 m: there the count does not tell, the wall does.
  assert.deepEqual([6.1,7.2,10.6,10.8,14.5,20].map(h=>of(h)),[[1,6.1],[1,7.2],[2,10.6],[3,10.8],[3,14.5],[4,20]]);
  assert.deepEqual(of(7.2,{levels:2}),[2,7.2],'floors on the map stand');
});

test('a shop has the rows of windows of the wall that is built, with a level deck seen and without one',()=>{
  const f={area:300,levels:0,region:{},near:{}},of=(height,seen,levels=0)=>{const m=massing('mainstreet',{...f,height,levels,seen},()=>0);return [m.storeys,m.floors,+m.height.toFixed(2)];},flat=(deck,eave=deck-.5)=>({good:true,flat:true,deck,eave,ridge:deck});
  // The deck tells height and rows, a little off the map's height; the wall stands .45 over the figure the rows go by.
  assert.deepEqual(of(10.6,flat(10.6)),[3,2,11.05]);assert.deepEqual(of(11.7,flat(10.6)),[3,2,11.05]);
  // Over 10.7 m one row leaves too much bare wall, whichever way the height was read.
  assert.deepEqual(of(10.8,flat(10.8)),[3,3,11.25]);assert.deepEqual(of(11.9,flat(10.8)),[3,3,11.25]);
  assert.deepEqual([of(10.6,flat(0,10.1)),of(10.8,flat(0,10.3))],[[3,2,10.6],[3,3,10.8]],'without one deck');
  // Floors on the map stand where the deck can hold them, and go where it cannot.
  assert.deepEqual(of(10.6,flat(10.6),3),[3,3,11.05]);assert.deepEqual(of(16,flat(16),2),[4,3,16.45]);
  // A height no shop of so few floors has is not built: the rows go by the wall that is.
  assert.deepEqual(of(40,{good:false,flat:true,eave:30,ridge:40}),[5,4,19.9]);
  // Under a slope the wall ends at the eave and the storeys stand.
  assert.deepEqual(of(7,{good:true,flat:false,eave:4.8,ridge:7},1),[1,1,5.3]);
});

test('the front of a shop of the main street hides its roof: it keeps the map up to a storey over what the survey saw',()=>{
  const of=(mapHeight,height,ridge,kind='mainstreet',brand='')=>{const r={kind,mapHeight,f:{height},obs:{ridge},biz:{anchor:{brand}}};keepFront(r);return r.f.height;};
  assert.equal(of(6.7,5.8,5.8),6.7);
  assert.equal(of(8.4,5.5,9.1),8.4);
  assert.equal(of(16.2,5.2,11.4),5.2,'a storey and more');
  assert.equal(of(6.7,5.8,5.8,'retail'),5.8);
  assert.equal(of(4.8,4,4,'pad','papajohns'),4.8,'a chain has its sign up there');
  assert.equal(of(undefined,5.8,5.8),5.8);
});

test('a block no neighbour touches is of one brick all round, one in a row keeps its party brick',()=>{
  const of=(contacts,look='pier')=>{const p={contacts,finish:{pal:{code:1,wall:'party'},main:{fronts:[{look,code:2,colour:'front'}],side:{code:1,colour:'party'}}}};freeBlock(p);return p.finish;};
  assert.deepEqual([of({}).main.side.colour,of({0:[]}).pal.wall,of(undefined).main.free],['front','front',true]);
  assert.equal(of({1:[[0,8]]}).main.side.colour,'party');
  assert.equal(of({},'stucco').main.side.colour,'party');
});

test('halls, schools, club houses and offices keep the map\'s height where the survey saw less; a warehouse takes the survey\'s',()=>{
  const built=(kind,name='')=>{
    const t=site(),b={...rectangle(40,20),kind,height:12,levels:0,minHeight:0,year_built:1965,start_date:'1965',name};
    t.vectors.buildings=t.vectors.nearBuildings=[b];
    t.lidar={year:2020,roofs:{sample:{shape:'flat',flat:true,ground:0,eave:9.3,ridge:9.8,p95:9.8,pitch:0,confidence:.95,treeCover:0,points:3000,planes:[{pitch:0,a:0,b:0,c:9.4,area:700,polygon:[[-20,-10],[20,-10],[20,10],[-20,10]]}]}}};
    const p=planBuildings(t).buildings[0];return [p.kind,p.f.height];
  };
  for (const [kind,name] of [['university','Baker Hall'],['school','Oak School'],['office',''],['public','']]) {const [k,h]=built(kind,name);assert.equal(h,12,`${kind} (${k}) ${h}`);}
  const [k,h]=built('warehouse');assert.ok(h<10.2,`${k} ${h}`);
});

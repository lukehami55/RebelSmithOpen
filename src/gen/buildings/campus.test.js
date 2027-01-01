import {partFinish} from './parts-style.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {campusAge,campusStoreys,campusUse,mirrored,openSides,storey,streetDoor,towerOver,unseenHeight,unseenRoof,useOfName,vaultOf,walkDoors,walkEnd,walkSide} from './campus.js';
import {bindTowers} from '../../data/building-footprints.js';
import {oneMass} from './masses.js';
import {area,frame,inside} from './poly.js';
import {readParts} from './parts-read.js';
import {exposedWalls,raise,settleParts} from './parts-walls.js';
import {campusSides,pitchOver} from './parts.js';
import {Sink} from './mesh.js';
import {heightAt,ridgeOf,solid,within} from './roof.js';
import {heightOf} from '../../data/building-footprints.js';
import {FREE,archEnd,campusFront,campusLook,campusRows,campusWall,middleBay,portalAt,stockOf} from './campus-kit.js';
import {WALL} from './style.js';
import {WALLS} from './palette.js';
import {kindNear,kindSaid,wallOdds} from './wall-stock.js';
import {regionAt} from '../../core/region.js';
import {planBuildings,townToday} from './plan.js';

const f=(o={})=>({area:1500,len:50,wid:20,fill:.95,height:0,levels:3,zone:{campus:true},...o});

test('the words of a name say what a building is for',()=>{
  const say={hall:['Maple Residence Hall','Southeast Suites'],library:['Parks Library'],lab:['Black Engineering','Plant Science Building','Physics Hall'],
    union:['Memorial Union','University Student Center','North Dining Hall'],arts:['Oscar Larson Performing Arts Center','Weeks Auditorium'],rec:['State Gymnasium','Wellness Center'],
    plant:['Power Plant','North Chilled Water Plant','Heating Plant'],glass:['Agronomy Greenhouse'],main:['Old Main','Administration Building','City Hall'],class:['Wagner Hall','College of Design'],bell:['Campanile']};
  for (const [use,names] of Object.entries(say)) for (const n of names) assert.equal(useOfName(n),use,n);
});

test('buildings that other kits know are left to them',()=>{
  const none=[['Roosevelt High School','school'],['Lincoln Elementary School',''],['St. Paul Chapel',''],['East Parking Deck','parking'],['Dykhouse Stadium',''],['Delta Dental Clinic','office'],
    ['The House','house'],['Mercy Hospital','hospital'],['Hampton Inn','hotel'],['Campus Garage','']];
  for (const [name,kind] of none) assert.equal(campusUse(f(),{name,kind}),null,name);
  // The same names off a campus: an office is an office, a school a school.
  for (const [name,kind] of [['Baldwin Building','office'],['Opus Center','office'],['Central High School','school'],['','school'],['Science Museum Shops','retail'],['Clinic Building','medical']])
    assert.equal(campusUse(f({zone:{campus:false}}),{name,kind}),null,name || kind);
  assert.equal(campusUse(f({zone:{campus:false}}),{name:'Olmsted County Courthouse',kind:'courthouse'}).use,'main');
});

test('Greek letters name a house with a porch, on a campus or off it',()=>{
  for (const name of ['Delta Tau Delta','Alpha Omega House','Sigma Nu Fraternity House']) for (const campus of [true,false]) assert.ok(campusUse(f({area:480,zone:{campus}}),{name,kind:'house'})?.greek,name);
  assert.equal(campusUse(f({area:480}),{name:'Sigma Chi',kind:'retail'}),null);
});

test('a tag alone tells a hall of residence, and a bare outline on a campus holds classes',()=>{
  assert.equal(campusUse(f(),{name:'Abbott Hall',kind:'dormitory'}).use,'hall');
  assert.equal(campusUse(f(),{name:'',kind:'university'}).use,'class');
  assert.equal(campusUse(f({area:200}),{name:'',kind:'university'}),null);
});

test('years are read from what each time built',()=>{
  assert.equal(campusAge(f({year:1908}),{name:'x'},'class').age,'old');
  assert.equal(campusAge(f({levels:9,len:60,wid:15}),{name:'Young Hall'},'hall').age,'mid');
  assert.equal(campusAge(f({wid:18}),{name:'Solberg Hall'},'class',{obs:{good:true,flat:false,pitch:34}}).age,'old');
  assert.equal(campusAge(f({area:7000,wid:60,levels:4}),{name:'Science and Innovation Center'},'lab').age,'new');
});

test('a hall on an axis is old, the same corners without a mirror are not',()=>{
  const axis=[[-30,-8],[-6,-8],[-6,-12],[6,-12],[6,-8],[30,-8],[30,8],[-30,8]],odd=[[-30,-8],[-20,-8],[-20,-15],[4,-15],[4,-8],[30,-8],[30,8],[-30,8]],b={name:'Baker Hall'},q=f({area:1000,levels:3,len:60,wid:20});
  assert.ok(mirrored(axis)>.95 && mirrored(odd)<.7);
  assert.equal(campusAge(q,b,'class',{local:axis}).age,'old');
  assert.notEqual(campusAge(q,b,'class',{local:odd}).age,'old');
});

test('storeys are ones people could stand in',()=>{
  assert.equal(campusStoreys('class','mid',13,3).n,3);
  assert.equal(campusStoreys('hall','mid',0,8).n,8);
  assert.equal(campusStoreys('class','mid',12.9,9).n,3);
  assert.equal(campusStoreys('rec','new',12,1).n,1);
  // A count on the map wins, over a low wing's roof and with a floor in the attic too.
  assert.equal(campusStoreys('lab','new',5.5,5,19.7).n,1);assert.ok(Math.abs(campusStoreys('lab','new',5.5,5,19.7).fh-3.76)<.01);assert.ok(campusStoreys('lab','new',15,5,21.7).fh>4);assert.equal(campusStoreys('hall','old',11.8,5).n,4);assert.ok(Math.abs(campusStoreys('class','mid',25.9,5).fh-5)<.01);
});

test('no storey is under 2.7 metres, whatever the map counts',()=>{
  for (const use of ['hall','class','lab','library','rec']) for (const age of ['old','mid','new']) for (let h=3.7;h<40;h+=.7) for (const said of [0,1,2,3,5,9,14]) for (const top of [0,h*2.4]) {
    const q=campusStoreys(use,age,h,said,top);
    assert.ok(q.n===1 || (q.h-.9)/q.n>2.69,`${use} ${age} ${h.toFixed(1)} m, ${said} floors: ${q.n}`);
    const R=campusRows({age,floors:q.n,fh:q.fh ?? 3.05,tall:q.tall},h);
    assert.ok(R.n===1 || R.fh>2.69,`${use} ${age} ${h.toFixed(1)} m, ${said} floors: rows of ${R.fh}`);
  }
});

const looks=[];
for (const use of ['hall','class','library','lab','union','main','arts','museum','rec','plant']) for (const age of ['old','mid','new']) for (const scheme of [.1,.5,.9]) for (const style of [1,2,4,11,12,13])
  looks.push({use,age,scheme,floors:use==='hall' && age==='mid'?8:3,fh:4,win:{style,bay:3.6},wall:{code:WALL.brick,colour:[.4,.2,.15]},stone:[.6,.58,.5],metal:[.5,.5,.5],glass:[.2,.3,.3],seed:Math.round(scheme*200),corner:null});

test('the pieces of a wall cover it once: no hole, nothing twice, whatever its use, age and size',()=>{
  for (const look of looks) for (const len of [1.4,6,17,38,90]) for (const [y0,y1,ground] of [[0,13,true],[0,4.6,true],[4.6,13,false],[13,18.2,false]]) for (const main of [true,false]) {
    const w=campusWall(look,{len,y0,y1,body:13,role:main?'front':'side',ground,crown:true,main,door:main && ground?len/2:null,long:90,glassAt:main?0:null});
    let sum=0;
    for (const q of w.fields.filter(q=>q.o===0)) {
      assert.ok(q.a>=-1e-6 && q.b<=len+1e-6 && q.lo>=y0-1e-6 && q.hi<=y1+1e-6,`${look.use} ${look.age} ${len}`);
      sum+=(q.b-q.a)*(q.hi-q.lo);
    }
    assert.ok(Math.abs(sum-len*(y1-y0))<.12*Math.max(1,len*.1),`${look.use} ${look.age} s${look.scheme} style${look.win.style} ${len}x${y0}-${y1} main${main}: ${sum.toFixed(2)} of ${(len*(y1-y0)).toFixed(2)}`);
    for (const q of w.fields) assert.ok(q.a<q.b && q.lo<q.hi && [q.a,q.b,q.lo,q.hi,...q.colour].every(Number.isFinite));
  }
});

test('floors line up over masses of different heights',()=>{
  const look=looks.find(l=>l.use==='class' && l.age==='mid'),R=campusRows(look,13);
  for (const y1 of [9,13,21]) for (const q of campusWall(look,{len:28,y0:0,y1,body:13,role:'front',ground:true,crown:true,main:false,door:null,long:60,glassAt:null}).fields)
    if (q.style!=null && q.o===0) assert.ok(Math.abs(q.lo/R.fh-Math.round(q.lo/R.fh))<1e-6);
});

test('one side of a mass has one set of storeys, and none over the eave of an arched or gabled end',()=>{
  const F=frame(0,0,0),box=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],part=(id,outer,o)=>({id,outer,holes:[],box:[outer[0][0],outer[0][1],outer[2][0],outer[2][1]],area:Math.abs(area(outer)),height:0,minHeight:0,levels:0,minLevel:0,roofHeight:0,roofDirection:null,kind:'',facadeColor:'',roofColor:'',facadeMaterial:'',roofMaterial:'',name:'',part:true,...o});
  // A hand's breadth: a stretch over a lower roof starts at that roof.
  let split=0,ends=0;
  for (const roofShape of ['round','gabled','flat']) for (const height of [9,13.5,19]) for (const wing of [3.2,5,7.4]) {
    const parts=[part('hall',box(0,0,44,24),{height,roofShape,roofHeight:roofShape==='flat'?0:4}),part('wing',box(-8,4,8,9),{height:wing}),part('back',box(10,24,14,6),{height:wing})],outer=box(-8,0,52,30);
    const list=settleParts(raise(readParts({...part('b',outer,{part:false}),kind:'university',hasParts:true,parts},F).solids)),walls=exposedWalls(list);
    campusSides(list,walls);
    for (const look of looks.filter((l,i)=>/^(class|hall|library|lab)$/.test(l.use) && i%5===0)) {
      const sides=new Map();
      for (const w of walls) for (const q of w.spans) {
        const s=list[w.solid],y1=Math.min(q.t0,q.t1),y0=Math.max(q.b0,q.b1);
        if (q.plain || s.id!=='hall' || y1-y0<2.4) continue;
        const l=campusWall(look,{len:q.s1-q.s0,y0,y1,body:height,role:'side',ground:q.ground,crown:Math.abs(y1-s.top.eave)<.12,main:false,door:null,long:44,glassAt:null,side:q.side,gabled:Boolean(q.caps)}),k=[w.solid,Math.round(w.edge.nx),Math.round(w.edge.nz)].join();
        ends+=Boolean(q.caps);
        for (const f of l.fields) if (f.style!=null) assert.ok(f.hi<=s.top.eave+.01,`${roofShape} ${height}: window up to ${f.hi} over ${s.top.eave}`);
        if (!sides.has(k)) sides.set(k,[]);
        sides.get(k).push(l.fields.filter(f=>f.style!=null && f.style!==3 && f.hi-f.lo>1.4).map(f=>{const n=Math.max(1,Math.round((f.hi-f.lo)/f.fh));return {lo:f.lo,hi:f.hi,cut:y0>.1 && Math.abs(f.lo-y0-FREE+2.4)<.01,lines:Array.from({length:n+1},(_,i)=>f.lo+(f.hi-f.lo)*i/n)};}));
      }
      for (const all of sides.values()) {
        split+=all.length>1;const fs=all.flat();
        // A row that a lower roof cuts begins above that roof, where the side has no line.
        for (const a of fs) for (const b of fs) for (const y of a.lines) if (y>b.lo+.25 && y<b.hi-.25 && !(a.cut && y===a.lo)) assert.ok(b.lines.some(z=>Math.abs(z-y)<.16),`${look.use} ${look.age} ${roofShape} ${height} ${wing}: ${y} not in ${b.lines}`);
      }
    }
  }
  assert.ok(split>50 && ends>50,`${split} ${ends}`);
});

test('a part under several roofs has windows up to the eave of the roof over each wall, and none over an eave or in a gable',()=>{
  // A gabled hall, a low porch before its front and a wing of middle height at one end.
  const ring=[[0,0],[15,0],[15,-5],[25,-5],[25,0],[40,0],[40,3],[50,3],[50,13],[40,13],[40,16],[0,16]],gable=(rect,eave,axis)=>solid({rect,eave,slope:.5,axis,type:'gable',hip:[false,false],over:[.5,.5,.5,.5]});
  for (const [porch,wing] of [[3.6,8],[3.6,3.6],[8,3.6]]) {
    const solids=[gable([0,0,40,16],13,'u'),gable([15,-5,25,2],porch,'v'),gable([38,3,50,13],wing,'u')],eave=Math.min(porch,wing),y1=Math.max(...solids.map(ridgeOf));
    const list=settleParts(raise([{id:'hall',ring,holes:[],y0:0,y1,shape:'gabled',rh:y1-eave,roofed:true,pitch:{solids,eave,frame:[0,0,0]},wallF:{},roofF:{}}])),walls=exposedWalls(list);
    campusSides(list,walls);
    for (const look of looks.filter((l,i)=>/^(class|hall|library|lab)$/.test(l.use) && i%5===0)) {
      const up={};
      for (const w of walls) for (const q of w.spans) {
        if (q.plain) continue;
        const y0=Math.max(q.b0,q.b1),y1=Math.min(q.t0,q.t1),l=campusWall(look,{len:q.s1-q.s0,y0,y1,body:17,role:'side',ground:q.ground,crown:true,main:false,door:null,long:44,glassAt:null,side:q.side,gabled:Boolean(q.caps),pitched:true});
        for (const f of l.fields) if (f.style!=null) {
          const at=s=>w.edge.at(q.s0+s,-.25),roofs=[f.a+.1,(f.a+f.b)/2,f.b-.1].map(s=>{const [x,z]=at(s);return solids.filter(o=>within(o,x,z,.1)).sort((a,b)=>heightAt(b,x,z)-heightAt(a,x,z))[0];});
          for (const o of roofs) assert.ok(f.hi<=o.eave+.01,`${porch} ${wing}: window up to ${f.hi} under an eave at ${o.eave}`);
          const [x,z]=at((f.a+f.b)/2),k=z>15 && x<40?'back':z<-4?'porch':x<1?'end':x>49?'wing':'';up[k]=Math.max(up[k] ?? 0,f.hi);
        }
      }
      assert.ok(up.back>10.5 && up.end>10.5,`${look.use} ${look.age} ${porch} ${wing}: windows of the hall end at ${up.back} and ${up.end}`);
      assert.ok(up.porch>2 && up.wing>2,`${up.porch} ${up.wing}`);
    }
  }
});

test('a wall that stands free over a lower roof has windows from above that roof up to its own eave',()=>{
  const triangles=(g,name)=>g.meshes.filter(m=>m.material===name).flatMap(m=>{const at=i=>Array.from(m.position.slice(i*3,i*3+3));return Array.from({length:m.index.length/3},(_,k)=>[0,1,2].map(j=>at(m.index[k*3+j])));});
  const size=([a,b,c])=>{const e=b.map((x,i)=>x-a[i]),f=c.map((x,i)=>x-a[i]);return Math.hypot(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0])/2;};
  const gable=(rect,eave,axis)=>solid({rect,eave,slope:.5,axis,type:'gable',hip:[false,false],over:[.5,.5,.5,.5]}),look=looks.find(l=>l.use==='class' && l.age==='new');
  // One part with two roofs: a hall with its eave at 17 and a porch 11 m wide, of one storey, before the middle of its long side.
  const ring=[[0,0],[14,0],[14,-5],[25,-5],[25,0],[40,0],[40,16],[0,16]],solids=[gable([0,0,40,16],17,'u'),gable([14,-5,25,0],3.6,'v')],y1=Math.max(...solids.map(ridgeOf));
  const s=settleParts(raise([{id:'hall',ring,holes:[],y0:0,y1,shape:'gabled',rh:y1-3.6,roofed:true,area:700,pitch:{solids,eave:3.6,frame:[0,0,0]},wallF:{code:WALL.brick,colour:[.5,.3,.2]},roofF:{}}]))[0],sink=new Sink(),F=frame(0,0,0);
  pitchOver(sink,{seed:3,kind:'school',style:{roof:[.4,.4,.4],trim:[.8,.8,.8],roofCode:0},finish:{roof:{code:0,colour:[.4,.4,.4]}},parts:{use:'campus'},campus:{...look,corners:null},f:{seed:3,len:40},reg:{frame:F,cx:0,cz:0,box:[0,-5,40,16],ring,local:ring}},s,0,[s,{...s,pitch:{},area:1e9,ring:[[900,900],[901,900],[901,901]],box:[900,900,901,901]}],17);
  const g=sink.output(),over=t=>t.every(([x,y,z])=>Math.abs(z)<.3 && x>13.9 && x<25.1 && y>3.5),win=triangles(g,'bldgFacade').filter(over),bare=triangles(g,'bldgWall').filter(over),ridge=ridgeOf(solids[1]);
  const sum=l=>l.reduce((n,t)=>n+size(t),0);
  assert.ok(sum(win)>70,`${sum(win)} m2 of windows over the porch`);
  assert.ok(sum(bare)<45,`${sum(bare)} m2 of bare wall over the porch`);
  for (const t of win) for (const [,y] of t) assert.ok(y>ridge && y<=17.01,`a window at ${y}: ridge of the porch ${ridge}, eave 17`);
  assert.ok(Math.abs(sum(win)+sum(bare)-(11*17-11*3.6-11*(ridge-3.6)/2))<3,`no gap and nothing twice: ${sum(win)+sum(bare)}`);
  // A level lower roof: a row whose head lies on the side's own line.
  for (const l of looks.filter((l,i)=>/^(class|hall|library|lab)$/.test(l.use) && i%5===0)) for (const [y0,top] of [[6.2,10.2],[4,8.4],[6.9,15.2]]) {
    const side={y0:0,y1:top,ground:true,len:60},o={len:21,body:top,role:'side',crown:true,main:false,door:null,long:60,glassAt:null,side,pitched:true},free=campusWall(l,{...o,y0,y1:top,ground:false}),whole=campusWall(l,{...o,y0:0,y1:top,ground:true}),heads=w=>Math.max(0,...w.fields.filter(f=>f.style!=null).map(f=>f.hi));
    for (const f of free.fields) if (f.style!=null) assert.ok(f.lo>=y0-.01 && f.hi<=top+.01);
    if (heads(whole)-y0>FREE+.05) assert.ok(Math.abs(heads(free)-heads(whole))<.02,`${l.use} ${l.age} ${y0}: windows up to ${heads(free)}, beside them up to ${heads(whole)}`);
  }
});

test('the stone band of an old hall for the arts lies between rows of tall windows, not across them or the glass about its doors',()=>{
  let bands=0;
  for (const look of looks.filter(l=>l.use==='arts' && l.age==='old')) for (const body of [7,11,16,21]) for (const len of [4,12,30,52]) for (const open of [true,false]) for (const door of [null,len/2]) {
    const l=campusWall(look,{len,y0:0,y1:body,body,role:'front',ground:true,crown:true,main:door!=null,door,long:60,glassAt:null,open});
    for (const t of l.trims) if (t.hi-t.lo>.2 && t.hi-t.lo<.3 && Math.abs(t.o-.09)<.001) {
      bands++;
      for (const f of l.fields) if (f.style!=null && Math.min(t.b,f.b)-Math.max(t.a,f.a)>.1 && t.lo>f.lo+.1 && t.hi<f.hi-.1) {
        const k=((t.lo+t.hi)/2-f.lo)/f.fh;
        assert.ok(Math.abs(k-Math.round(k))*f.fh<.3,`${body} ${len} ${open} ${door}: a band at ${t.lo} across windows ${f.lo}-${f.hi}, a row ${f.fh} high`);
      }
    }
  }
  assert.ok(bands>8,`${bands} bands`);
});

test('a walk that ends at a wall marks the door; one that passes by does not',()=>{
  const ring=[[0,0],[0,20],[40,20],[40,0]].reverse(),signed=ring.reduce((t,p,i)=>{const q=ring[(i+1)%4];return t+p[0]*q[1]-q[0]*p[1];},0),r=signed>0?ring:ring.slice().reverse();
  const way=[r,r.slice().reverse()].map(q=>walkEnd(q,[{points:[[26,45],[26,21]]},{points:[[-5,24],[60,24]]}])).find(Boolean);
  assert.ok(way && Math.abs(way.x-26)<.01 && Math.abs(way.z-20)<.01 && way.nz>.99);
  for (const q of [r,r.slice().reverse()]) assert.equal(walkEnd(q,[{points:[[-5,24],[60,24]]}]),null);
  // It may stop at a walk along the wall, if it heads for the building; other ends get lesser doors.
  const two=[r,r.slice().reverse()].map(q=>walkEnd(q,[{points:[[20,70],[20,28]]},{points:[[-5,28],[60,28]]},{points:[[60,10],[41,10]]}])).find(v=>v?.nz>.9);
  assert.ok(two && Math.abs(two.x-20)<.01 && two.more.length===1 && Math.abs(two.more[0].x-40)<.01,JSON.stringify(two));
});

test('a door shows itself to the walks on every side of a hall, and not into the next wall',()=>{
  const ring=[[0,0],[60,0],[60,24],[0,24]],round=[{points:[[-20,44],[80,44]]},{points:[[-20,-20],[80,-20]]}],frame={localDir:(x,z)=>[x,z]},hall=(way,use='class')=>({front:1,reg:{ring,frame},campus:{use,way}});
  const all=r=>[r.campus.way,...r.campus.way.more];
  // Nothing ends at it: the door goes where it is seen.
  const a=hall();walkDoors(a,round);
  assert.deepEqual(all(a).map(q=>q.nz).sort(),[-1,1]);assert.equal(a.front,all(a)[0].nz>0?1:3);assert.ok(all(a)[1].grand);
  // One mapped door: a second front on the other side, none beside it.
  const b=hall({i:2,s:30,x:30,z:24,nx:0,nz:1,more:[]});walkDoors(b,round);
  assert.equal(all(b).length,2);assert.equal(all(b)[1].nz,-1);assert.ok(all(b)[1].grand);
  // Another hall close to that wall: no door there.
  const c=hall({i:2,s:30,x:30,z:24,nx:0,nz:1,more:[]});walkDoors(c,round,[[[-2,-12],[62,-12],[62,-2],[-2,-2]]]);
  assert.ok(all(c).every(q=>q.nz>-.5));
  // Without walks nothing is known.
  const d=hall();walkDoors(d,[]);assert.equal(d.campus.way,undefined);
});

const survey=(w,d,roof,step=1.5)=>{
  const cols=Math.ceil(w/step),rows=Math.ceil(d/step),y=[];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y.push(100+roof((i+.5)*step,(j+.5)*step));
  const ring=[[0,0],[w,0],[w,d],[0,d]],f=frame(0,0,0),local=ring.map(p=>f.local(...p)),us=local.map(p=>p[0]),vs=local.map(p=>p[1]);
  return {obs:{good:true,ground:100,ridge:12,tree:0,cells:{x0:0,z0:0,step,cols,rows,y}},reg:{ring,local,frame:f,box:[Math.min(...us),Math.min(...vs),Math.max(...us),Math.max(...vs)]},b:{area:w*d}};
};
test('a walk that turns along the wall it came to, and three that meet at a round corner, lead to doors',()=>{
  const ring=[[0,0],[60,0],[60,24],[0,24]],turn=walkEnd(ring,[{points:[[16,70],[16,29],[50,29]]}]);
  assert.ok(turn && Math.abs(turn.x-16)<.01 && turn.nz>.99,JSON.stringify(turn));
  // One that runs round the corner of a hall does not arrive.
  assert.equal(walkEnd(ring,[{points:[[-30,29],[64,29],[64,-30]]}]),null);
  const round=[[0,0],[40,0],[40,20],[37.1,27.1],[30,30],[0,30]],at=[37.5,31],meet=walkEnd(round,[[60,40],[30,60],[70,20]].map(q=>({points:[q,at]})));
  assert.ok(meet && meet.nx>.3 && meet.nz>.3,JSON.stringify(meet));
  // Side walks that join one which passes the hall do not.
  assert.equal(walkEnd(ring,[{points:[[-40,29],[10,29],[45,29],[110,29]]},{points:[[10,29],[-30,60]]},{points:[[10,29],[50,60]]}]),null);
});

test('an arched roof is told from a gable and a flat one, alone and with low wings about it',()=>{
  const arch=(t,h,r)=>h+r*Math.max(0,1-t*t);
  const whole=survey(60,30,(x,z)=>arch((z-15)/15,5,7)),v=vaultOf(whole.obs,whole.reg);
  assert.ok(v && v.rest===null && Math.abs(v.top-12)<.8 && Math.abs(v.eave-5)<1.5);
  const winged=survey(70,50,(x,z)=>x>8 && x<62 && z>10 && z<40?arch((z-25)/15,6,7):4),q=vaultOf(winged.obs,winged.reg);
  assert.ok(q && Math.abs(q.rest-4)<.3 && Math.abs((q.rect[2]-q.rect[0])-54)<5 && Math.abs((q.rect[3]-q.rect[1])-30)<5,JSON.stringify(q));
  // Side wings whose roofs fall a little outward are not the foot of the arch.
  const sloped=survey(70,44,(x,z)=>z<14?3.4+z*.1:z>40?4:x<10?4.2:arch((z-27)/13,5,9),2),u=vaultOf(sloped.obs,sloped.reg);
  assert.ok(u && Math.abs(u.top-14)<1 && Math.abs(u.rect[3]-u.rect[1]-26)<5,JSON.stringify(u));
  const m=oneMass(winged.b,winged.reg,winged.obs,13,q);
  assert.ok(m.solids[0].shape==='round' && m.solids.length>1 && Math.abs(m.solids.reduce((s,p)=>s+p.area,0)-3500)<25);
  const low=survey(40,25,(x,z)=>arch((z-12.5)/12.5,10,1.6)),l=vaultOf({...low.obs,flat:false},low.reg);
  assert.ok(l && Math.abs(l.top-11.6)<.4 && l.rest===null,JSON.stringify(l));
  for (const roof of [(x,z)=>10+1.6*(1-Math.abs(z-15)/15),(x,z)=>5+7*(1-Math.abs(z-15)/15),()=>9,(x,z)=>z>15?12:8]) {const s=survey(60,30,roof);assert.equal(vaultOf(s.obs,s.reg),null);}
});
test('a tower over a pitched roof is found, a chimney-sized or tree-covered one is not made up',()=>{
  const s=survey(50,16,(x,z)=>x>22 && x<28 && z>5 && z<11?24:12-Math.abs(z-8)*.6),t=towerOver(s.obs,s.reg);
  assert.ok(t && Math.abs(t.x-25)<1.6 && t.top===24 && t.w>4 && t.w<8);
  assert.equal(towerOver({...s.obs,tree:.5},s.reg),null);
  // One at a corner, no higher than the ridge; neither a hip, a gable nor a wing across the end is one.
  const hip=(x,z)=>8+Math.min(7,x,24-x,z,14-z)*.65,look=roof=>{const q=survey(24,14,roof);Object.assign(q.obs,{eave:8,ridge:12.5});return towerOver(q.obs,q.reg);},k=look((x,z)=>x<4 && z<4?13:hip(x,z));
  assert.ok(k?.corner && Math.hypot(k.x-1.9,k.z-1.9)<.8 && k.top===13,JSON.stringify(k));
  assert.equal(look(hip),null);
  assert.equal(look((x,z)=>8+Math.min(z,14-z)*.65),null);
  assert.equal(look((x,z)=>Math.max(8+Math.min(z,14-z)*.65,x<9?8+Math.min(x,9-x)*1:0)),null);
});
test('a height a model guessed gives way to counted floors, and is raised where nobody counted',()=>{
  assert.equal(unseenHeight('hall',{height:12.3482,levels:10,area:2200}),0);
  assert.ok(unseenHeight('hall',{height:7.5123,area:1900})>10);
  assert.equal(unseenHeight('class',{height:11,levels:3,area:1900}),11);
  assert.equal(unseenHeight('class',{height:40,levels:4,area:1900}),0);
  assert.equal(unseenHeight('class',{levels:4}),0);
});
test('old narrow halls nobody surveyed mostly have steep roofs, broad, tall and later ones flat',()=>{
  const share=(use,age,wid,n)=>Array.from({length:70},(_,roll)=>unseenRoof(use,age,{wid,roll},n)).filter(Boolean).length/70;
  assert.ok(share('hall','old',15,3)>.6 && share('class','old',18,3)>.4);
  assert.equal(share('hall','mid',15,3)+share('class','old',30,3)+share('hall','old',15,7)+share('union','old',15,2),0);
});
test('ten metres a floor is a height nobody measured',()=>{
  assert.equal(heightOf(40,4),0);assert.equal(heightOf(10,1),10);assert.equal(heightOf(13.2,4),13.2);
});
test('a pale roof stays pale, and only a green one is copper',()=>{
  const p={b:{id:'r1',kind:'university',name:'Hall'},f:{seed:3}},read={solids:[{area:900,wallMat:'',roofMat:'',wall:''}]};
  const colour=seen=>partFinish(p,read,'plain',seen).pitched.colour,green=c=>c[1]>c[0]*1.3;
  for (const seen of [[.7,.7,.68],[.45,.46,.47],[.25,.26,.27],[.1,.1,.1]]) assert.ok(!green(colour(seen)),`${seen} -> ${colour(seen)}`);
  assert.ok(Math.min(...colour([.7,.7,.68]))>.5);
  assert.ok(green(colour([.2,.36,.27])));
});

test('a bell tower is one off the campus too, and a deck named after it is not',()=>{
  const f={area:132,zone:{},levels:0};
  assert.equal(campusUse(f,{kind:'entertainment',name:'Smith Bell Tower'})?.use,'bell');
  assert.equal(campusUse({...f,area:3000},{kind:'parking',name:'Bell Tower Deck'}),null);
  assert.equal(campusUse({...f,area:40},{kind:'',name:'',bell:true})?.use,'bell');
});

test('towers of students by a campus are halls, towers of flats elsewhere are not',()=>{
  const f={area:1000,zone:{},levels:10},b={kind:'apartments',name:'North Towers'};
  assert.equal(campusUse(f,b,true)?.use,'hall');
  assert.equal(campusUse(f,b,false),null);
  assert.equal(campusUse({...f,levels:4},b,true),null);
});

test('a water tower by name leaves the buildings, a bell point names its outline',()=>{
  const at=(x,s,o)=>({outer:[[x,0],[x+s,0],[x+s,s],[x,s]],holes:[],box:[x,0,x+s,s],area:s*s,...o}),W=at(0,12,{id:'w',name:'Old Water Tower',height:51}),L=at(100,12,{id:'l',name:'Water Tower Lofts',height:20}),B=at(200,7,{id:'b',name:'',height:0}),marks=[];
  bindTowers(marks,[{point:[203,3],name:'Carillon',height:40}],[[W,L,B]]);
  assert.deepEqual(marks.map(m=>[m.kind,m.height,m.replacesBuilding]),[['water_tower',51,'w']]);
  assert.ok(W.towerReplacement && !L.towerReplacement && B.bell && B.height===40 && B.name==='Carillon');
});

test('people come from the side the walks are on',()=>{
  const reg={frame:{local:(x,z)=>[x,z],world:(u,v)=>[u,v]},box:[0,0,40,15]},walk=z=>({points:[[-10,z],[50,z]],box:[-10,z,50,z]});
  assert.equal(walkSide(reg,[walk(22)]),1);
  assert.equal(walkSide(reg,[walk(-9),{...walk(-6)},walk(40)]),3);
  assert.equal(walkSide(reg,[walk(22),walk(-7)]),null);
  assert.equal(walkSide(reg,[]),null);
});

test('the fields of a wall cover it once, whatever its age and use',()=>{
  const brick={code:WALL.brick,colour:[.4,.2,.15]};
  for (const age of ['old','mid','new']) for (const use of ['class','hall','main','library','union','lab']) for (const scheme of [.1,.5,.9]) for (const len of [6,18,44,80]) for (const n of [2,4,8]) for (const [glazed,style] of [[true,12],[false,2],[false,12]]) {
    const fh=use==='hall'?3.1:4.1,H=n*fh+1,look={use,age,scheme,seed:3,floors:n,fh,wall:brick,stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],glazed,win:{style,bay:3.2}},w=campusWall(look,{len,y0:0,y1:H,body:H,role:'front',ground:true,crown:true,main:true,door:len/2,long:len,glassAt:null});
    const area=w.fields.filter(f=>f.o===0).reduce((s,f)=>s+(f.b-f.a)*(f.hi-f.lo),0);
    assert.ok(Math.abs(area-len*H)<len*H*.002+.05,`${age} ${use} ${scheme} ${len} ${n}: ${area.toFixed(1)} of ${(len*H).toFixed(1)}`);
    for (const f of w.fields) assert.ok(f.a>=-.01 && f.b<=len+.01 && f.hi>f.lo,'inside');
  }
});

test('a deep roof, a frame and a solid part leave the wall behind them whole, and the doors free',()=>{
  const brick={code:WALL.brick,colour:[.4,.2,.15]};
  for (const modern of ['slab','frame','plain']) for (const use of ['class','rec','arts','union']) for (const len of [6,16,30,58,90]) for (const n of [1,2,3,5]) for (const door of [null,len/2]) for (const glassAt of [null,0,1]) {
    const fh=4.1,H=n*fh+1,look={use,age:'new',scheme:.8,seed:3,floors:n,fh,wall:brick,stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],glazed:false,brim:1.5,modern,mass:null,win:{style:2,bay:3.2}},w=campusWall(look,{len,y0:0,y1:H,body:H,role:'front',ground:true,crown:true,main:true,door,long:len,glassAt}),at=`${modern} ${use} ${len} ${n} ${door} ${glassAt}`;
    assert.ok(Math.abs(w.fields.filter(f=>f.o===0).reduce((s,f)=>s+(f.b-f.a)*(f.hi-f.lo),0)-len*H)<len*H*.002+.05,at);
    assert.ok(w.trims.some(t=>t.a===-1.5 && t.b===len+1.5 && t.o===1.5),at);
    for (const f of w.fields) assert.ok(f.a>=0 && f.b<=len && (!f.o || door===null || f.a>door+1 || f.b<door-1),at);
    if (glassAt!==null && len>8 && n>1) assert.ok(w.trims.filter(t=>t.deep).length>=(modern==='slab'?1:modern==='frame'?3:0),at);
  }
});

test('a museum opens on its street, a hall of classes has a second door there',()=>{
  const reg={ring:[[0,0],[40,0],[40,15],[0,15]]},side=(nx,nz,street)=>({nx,nz,len:20,party:0,street:street?{weight:1,d:18}:null});
  const r=use=>({reg,front:1,campus:{use,way:{i:0,s:20,x:20,z:15,nx:0,nz:1,more:[]}},face:{sides:[side(1,0),side(0,1),side(-1,0),side(0,-1,true)]}}),m=r('museum'),c=r('class');
  streetDoor(m);streetDoor(c);
  assert.equal(m.front,3);assert.equal(m.campus.way.nz,-1);assert.equal(m.campus.way.z,0);assert.equal(m.campus.way.more[0].z,15);
  assert.equal(c.front,1);assert.deepEqual(c.campus.way.more.map(q=>q.z),[0]);
});

test('a small old public hall opens through an arch in a gabled bay',()=>{
  const brick={code:WALL.brick,colour:[.4,.2,.15]},look={use:'museum',age:'old',scheme:.5,seed:3,floors:1,fh:4.6,wall:brick,stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],win:{style:12,bay:3.2}},w=o=>campusWall(look,{len:40,y0:0,y1:5,body:5,role:'front',ground:true,crown:true,pitched:true,main:true,door:20,long:40,glassAt:null,...o});
  assert.ok(w().forward?.arch && w().forward.gable>1);
  assert.ok(!w({door:null}).forward && !w({len:9,door:4.5}).forward);
});
test('a wall on a street has windows all along it and at the ground, and a blank shaft is one narrow bay away from the corners',()=>{
  const brick={code:WALL.brick,colour:[.4,.2,.15]};
  for (const use of ['class','lab','hall','library','union','main','arts','museum','rec','plant']) for (const age of ['old','mid','new']) for (const scheme of [.1,.5,.9]) for (const seed of [0,1,2,3]) for (const len of [13,19,30,50,90]) for (const n of [1,3,10]) for (const main of [true,false]) {
    if (n>4 && (age==='old' || /arts|museum|rec|plant/.test(use))) continue;
    const fh=use==='hall'?3.1:4.1,H=n*fh+1,look={use,age,scheme,seed,floors:n,fh,wall:brick,foot:use==='rec' && seed>1?brick:null,stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],win:{style:12,bay:3.2}};
    const w=campusWall(look,{len,y0:0,y1:H,body:H,role:main?'front':'side',open:true,ground:true,crown:true,main,door:main?len/2:null,long:90,glassAt:null}),say=[use,age,scheme,seed,len,n,main].join();
    const seen=(s,y)=>w.fields.filter(f=>f.a<=s && f.b>s && f.lo<=y && f.hi>y).sort((a,b)=>b.o-a.o)[0]?.style!=null;
    const widest=hit=>{let run=0,most=0;for (let s=.125;s<len;s+=.25) {run=hit(s)?0:run+.25;most=Math.max(most,run);}return most;};
    const ys=Array.from({length:Math.ceil(H*2)},(_,i)=>i/2+.2);
    assert.ok(widest(s=>ys.some(y=>seen(s,y)))<=6,'blank '+say);
    assert.ok(widest(s=>[1.2,2.4].some(y=>seen(s,y)) || w.forward && s>w.forward.a && s<w.forward.b)<=6,'ground '+say);
    for (const r of w.risers ?? []) assert.ok(r.b-r.a<4 && r.b-r.a<len*.11 && r.a>5 && r.b<len-5 && r.code===brick.code,'shaft '+say);
  }
});
test('a street is on the sides it runs along, a service road is none',()=>{
  const reg={box:[-20,-10,20,10],frame:{world:(u,v)=>[u,v]}},road=(cls,...points)=>({road:{cls,points}});
  assert.deepEqual(openSides({reg,roads:[road('residential',[-90,30],[90,30]),road('service',[40,-90],[40,90])]}),[false,true,false,false]);
  assert.deepEqual(openSides({reg,roads:[road('tertiary',[38,0],[38,90]),road('residential',[-90,-70],[90,-70])]}),[true,false,false,false]);
});

const at=(lat,lon,campus='Some University')=>({b:{name:''},f:{seed:1,area:900,region:regionAt(lat,lon),zone:{campus},fix:[0,0]}});
const halls=(lat,lon,told,campus)=>{
  const n=[0,0,0,0];
  for (let i=0;i<200;i++) {const p=at(lat,lon,campus);p.f.seed=i*7919+3;const {wall}=campusLook(p,{use:'class',age:'mid',on:true,n:3,h:13,told});n[wall.code===WALL.stone?2:wall.code!==WALL.brick?3:WALLS.brickTan.includes(wall.colour)?1:0]++;}
  return n.map(v=>v/200);
};
test('a campus is of what is built round about, as the register of old buildings and the map have it',()=>{
  const lead=(lat,lon)=>stockOf(at(lat,lon)).kind;
  // Brick in the Carolinas, stone in the Flint Hills, plaster on the Rio Grande and in southern Florida: the country's own ground and trade.
  assert.equal(lead(35.8,-79.6),0);assert.equal(lead(38.3,-96.8),2);assert.equal(lead(35,-106.8),3);assert.equal(lead(26.2,-80.2),3);
  for (const [lat,lon] of [[35.8,-79.6],[47,-68.5],[49.4,-124.9],[24.5,-81],[31,-85]]) assert.ok(Math.abs(wallOdds(lat,lon).reduce((t,v)=>t+v,0)-1)<.07,`${lat},${lon}`);
});
test('all campuses of a place are of one stock, in shades of their own',()=>{
  const S=Array.from({length:60},(_,i)=>stockOf(at(40.8,-81.5,`Some University ${i}`)));
  assert.equal(new Set(S.map(s=>s.kind)).size,1);assert.ok(new Set(S.map(s=>s.shade)).size>50);
});
test('where one stock leads most halls agree and some do not, where none leads they differ more',()=>{
  const clear=halls(35.8,-79.6),mixed=halls(36,-104);
  assert.ok(clear[0]>.8 && clear[0]<.99,String(clear));assert.ok(Math.max(...mixed)<.8,String(mixed));assert.ok(mixed[2]+mixed[3]>.05,String(mixed));
});
test('a campus of brick stays one: hardly a hall of it, old or new, is of stone or plaster, but the grand one',()=>{
  // Brick leads on the northern plains, but by less than in the Carolinas.
  for (const age of ['old','mid','new']) {
    let odd=0;
    for (let i=0;i<300;i++) {const p={...at(44.3,-96.8),reg:{box:[0,0,30,20],ring:[[0,0],[30,0],[30,20],[0,20]],local:[[0,0],[30,0],[30,20],[0,20]]},front:1};p.f.seed=i*7919+3;if (campusLook(p,{use:'class',age,on:true,n:3,h:13}).wall.code!==WALL.brick) odd++;}
    assert.ok(odd<45,`${age} ${odd}`);
  }
  const plaster=halls(35,-106.8);
  assert.ok(plaster[2]+plaster[3]>.5,String(plaster)); // and one of plaster is not made red
});
test('halls take after the mapped ones next to them, not after the region',()=>{
  const told=[{x:0,z:0,kind:2},{x:30,z:0,kind:2},{x:200,z:0,kind:0}];
  assert.equal(kindNear(told,10,20),2);assert.equal(kindNear(told,230,0),0);assert.equal(kindNear(told,600,0),null);assert.equal(kindNear([],0,0),null);
  assert.ok(halls(35.8,-79.6,2)[2]>.8);
});
test('mapped materials and colours are read as the four kinds',()=>{
  const kind=(facadeMaterial,facadeColor)=>kindSaid({facadeMaterial,facadeColor});
  assert.equal(kind('brick'),0);assert.equal(kind('brick','#d2b48c'),1);assert.equal(kind('brick','#8b3a2a'),0);assert.equal(kind('sandstone'),2);assert.equal(kind('plaster'),3);assert.equal(kind('concrete'),3);
  assert.equal(kind('','#a0342a'),0);assert.equal(kind('','#d2b48c'),1);assert.equal(kind('','#f0f0ea'),3);assert.equal(kind('','#4060a0'),null);assert.equal(kind('glass'),null);assert.equal(kind(),null);
});
test('the end of an arched hall has a coping along the arch, tall lights in a high one and the name in a lower one, all inside it',()=>{
  const look={stone:[.6,.6,.5],glass:[.1,.1,.1],wall:{colour:[.3,.1,.1]}},arch=(W,rise,eave=7)=>{
    const h=s=>eave+rise*(1-(2*s/W-1)**2);
    return Array.from({length:8},(_,i)=>({s0:W*i/8,s1:W*(i+1)/8,t0:h(W*i/8),t1:h(W*(i+1)/8)}));
  };
  for (const [W,rise] of [[14,3.6],[24,5],[30,8],[22,2.4],[36,2],[12,1.6],[8,3]]) {
    const caps=arch(W,rise),e=archEnd(look,caps,7),at=s=>{const c=caps.find(c=>s<=c.s1+1e-6);return c.t0+(c.t1-c.t0)*(s-c.s0)/(c.s1-c.s0);};
    assert.equal(e.coping.length,8);
    for (const f of [...e.fields,...e.trims]) {assert.ok(f.lo>=7 && f.a>=0 && f.b<=W,`${W} ${rise}`);for (const s of [f.a,f.b]) assert.ok(f.hi<at(s)+.02,`${W} ${rise} ${f.hi} ${at(s)}`);}
    if (e.letters) for (const s of [e.letters.s-e.letters.w/2,e.letters.s+e.letters.w/2]) assert.ok(e.letters.y+e.letters.h<at(s)-.5,`${W} ${rise}`);
    assert.equal(e.fields.length>0,rise>3.3 && W>9,`${W} ${rise}`);assert.equal(Boolean(e.letters),rise>=2 && rise<=3.3 && W>9,`${W} ${rise}`);
  }
});
test('pale piers of an arched hall stand at its corners and clear of its door',()=>{
  const look={use:'class',age:'old',win:{style:12,bay:2.15},wall:{code:WALL.brick,colour:[.3,.1,.1]},stone:[.6,.6,.5],metal:[.1,.1,.1],glass:[.1,.1,.1],scheme:.2,fh:4.3,floors:2,seed:1};
  const w={len:32,y0:0,y1:8.4,body:8.4,role:'front',ground:true,crown:true,arched:true,door:16,long:40},{trims,fields}=campusWall(look,w),piers=trims.filter(t=>t.o===.34);
  assert.ok(piers.length>4 && piers[0].a<.1 && piers.at(-1).b>31.9);assert.ok(piers.every(t=>Math.abs((t.a+t.b)/2-16)>2.9));
  assert.ok(Math.abs(fields.filter(f=>!f.o).reduce((t,f)=>t+(f.b-f.a)*(f.hi-f.lo),0)-32*8.4)<.01);
  assert.equal(campusWall(look,{...w,arched:false}).trims.filter(t=>t.o===.34).length,0);
});
test('an arch over low wings is lit too, as one end',()=>{
  const eave=6,h=s=>eave+8*(1-(2*s/24-1)**2),cut=[0,3,6,9,12,15,18,21,24],w={solid:0,edge:{nx:0,nz:1},spans:cut.slice(1).map((b,i)=>({s0:cut[i],s1:b,b0:5,b1:5,t0:h(cut[i]),t1:h(b),ground:false}))};
  campusSides([{shape:'round',top:{kind:'vault',eave}}],[w]);
  const ends=w.spans.filter(q=>q.end);
  assert.equal(ends.length,1);assert.equal(ends[0].end.caps.length,8);assert.equal(ends[0].end.base,6);assert.ok(w.spans.every(q=>q.plain));
});
const today={b:{name:'Harmon Student Center'},front:0,reg:{edges:[],ring:[[0,0],[60,0],[60,30],[0,30]],box:[0,0,60,30],local:[[0,0],[60,0],[60,30],[0,30]]}},todays=(use,seed,o={},c={})=>campusLook({...today,f:{seed:seed*104729,area:4000,region:{lat:42,lon:-93},fix:[0,0],zone:{campus:'u'}},...o},{use,age:'new',on:true,n:3,h:12.4,...c});
test('a low hall of today for all to use has one tall corner of glass, a solid part beside it and quiet windows elsewhere',()=>{
  const CURTAIN=3;
  let slabs=0;
  for (const use of ['union','library','lab','class','rec','arts']) for (let seed=1;seed<40;seed++) {
    const look=todays(use,seed);
    assert.ok(look.modern,use);assert.ok(look.corners.length<3);
    const at=o=>campusWall(look,{len:40,y0:0,y1:12.4,body:12.4,role:'front',ground:true,crown:true,main:true,long:60,door:null,...o});
    const tall=w=>w.fields.filter(f=>f.style===CURTAIN && f.hi-f.lo>8).reduce((n,f)=>n+f.b-f.a,0),tiled=w=>w.fields.filter(f=>!f.o).reduce((n,f)=>n+(f.b-f.a)*(f.hi-f.lo),0);
    const corner=at({glassAt:0}),plain=at({role:'side',main:false}),doors=at({door:20});
    assert.ok(tall(corner)>9 && tall(corner)<17);assert.equal(tall(plain),0);assert.ok(tall(doors)>9 && tall(doors)<20);
    for (const w of [corner,plain,doors]) assert.ok(Math.abs(tiled(w)-40*12.4)<.5,'the wall is whole');
    // The glass about the doors and that of the corner share no ground.
    for (const door of [12,16,20,24,28,46]) for (const glassAt of [0,1]) assert.ok(Math.abs(tiled(at({len:62,door,glassAt}))-62*12.4)<.5,`${use} ${door} ${glassAt}`);
    assert.ok(corner.fields.some(f=>f.o>.3 && f.style==null && f.hi-f.lo>10),'a solid part beside the glass');
    // No solid part where a side door is.
    assert.ok(!at({glassAt:0,ways:[17]}).fields.some(f=>f.o>.3 && f.a<17 && f.b>17));
    if (look.modern==='slab') {slabs++;assert.ok(corner.trims.some(t=>t.deep && t.o>2 && t.a<-2 && t.b<16));}
  }
  assert.ok(slabs>60);
});
test('of the halls of today only those with such a name and a flat roof open up in glass, the tall ones all over',()=>{
  for (const use of ['union','library','lab','class']) for (let seed=1;seed<30;seed++) {
    const tall=todays(use,seed,{},{h:23,n:5});
    assert.ok(tall.glazed && !tall.modern,use);
    // Whole, however short the stretch, wherever its door and its corner of glass are.
    for (const len of [4,9,14,20,33,47,62]) for (const door of [null,len/2,len*.3]) for (const glassAt of [null,0,1]) {
      const w=campusWall(tall,{len,y0:0,y1:23,body:23,role:'front',ground:true,crown:true,main:door!=null,long:60,door,glassAt});
      assert.ok(Math.abs(w.fields.filter(f=>!f.o).reduce((n,f)=>n+(f.b-f.a)*(f.hi-f.lo),0)-len*23)<.5,`${use} ${len} ${door} ${glassAt}`);
    }
    for (const q of [todays(use,seed,{b:{name:'Harmon Hall'}}),todays(use,seed,{b:{}}),todays(use,seed,{b:{name:'Harmon Student Center',roofShape:'gabled'}}),todays(use,seed,{obs:{good:true,flat:false,pitch:24}})]) {
      assert.ok(q.quiet && !q.modern && !q.glazed && !q.corners && !q.brim);
      const w=campusWall(q,{len:40,y0:0,y1:12.4,body:12.4,role:'front',ground:true,crown:true,main:true,long:60,door:20});
      assert.ok(!w.fields.some(f=>f.style===3 && f.hi-f.lo>8.5 && f.b-f.a>1.7),'no tall piece of glass');
    }
  }
  for (const age of ['old','mid']) assert.ok(!todays('union',7,{},{age}).modern && !todays('union',7,{},{age,h:23}).glazed);
});
test('great halls of today have fewer and higher storeys',()=>{
  assert.equal(campusStoreys('class','new',12.4,0).n,3);assert.equal(campusStoreys('class','new',23,0).n,5);assert.equal(campusStoreys('class','mid',23,0).n,5);
  assert.equal(campusStoreys('class','new',30,0).n,6);assert.equal(campusStoreys('class','mid',30,0).n,7);
  for (let h=4;h<40;h++) assert.ok(storey('class','new',h+1)>=storey('class','new',h));
});
test('what the table of halls says of an age goes before the shape, and a mapped year before both',()=>{
  const f={area:900,len:50,wid:18,fill:1,height:0,levels:3,zone:{campus:'u'}},b={name:'Harmon Hall'};
  assert.deepEqual(campusAge(f,b,'class',{told:{age:'new',sure:.7}}),{age:'new',sure:.7});
  assert.deepEqual(campusAge({...f,year:1912},b,'class',{told:{age:'new',sure:.7}}),{age:'old',sure:1});
});
test('under a pitched roof a later year has to be known to outweigh a shape that says old',()=>{
  const f={area:900,len:50,wid:18,fill:1,height:0,levels:3,zone:{campus:'u'}},b={name:'Harmon Hall'},steep={good:true,flat:false,pitch:34},level={good:true,flat:true,pitch:0};
  // Its shape says old: a later year that is only likely does not outweigh it, one that is known does.
  for (const age of ['mid','new']) {
    assert.equal(campusAge(f,b,'class',{obs:steep,told:{age,sure:.8}}).age,'old');
    assert.equal(campusAge(f,{...b,roofShape:'hipped'},'class',{told:{age,sure:.8}}).age,'old');
    assert.deepEqual(campusAge(f,b,'class',{obs:steep,told:{age,sure:.95}}),{age,sure:.95});
    assert.deepEqual(campusAge(f,b,'class',{obs:level,told:{age,sure:.8}}),{age,sure:.8});
  }
  // Its shape does not say old: the table stays right, and an old one of the table stays old.
  const wide={...f,area:7000,wid:60,levels:4},lab={name:'Science and Innovation Center'};
  assert.deepEqual(campusAge(wide,lab,'lab',{obs:steep,told:{age:'mid',sure:.5}}),{age:'mid',sure:.5});
  assert.deepEqual(campusAge(wide,lab,'lab',{obs:steep,told:{age:'old',sure:.5}}),{age:'old',sure:.5});
});
test('glass fills its frame: no blank strip over the last whole floor of it',()=>{
  for (const use of ['union','hall','class','library']) for (const age of ['mid','new']) for (const h of [7.5,9.2,11,12.4,14.7,16]) for (const role of ['front','side','rear']) {
    const look=campusLook({b:{},front:0,reg:{edges:[],ring:[[0,0],[60,0],[60,30],[0,30]],box:[0,0,60,30],local:[[0,0],[60,0],[60,30],[0,30]]},f:{seed:h*77|0,area:4000,region:{lat:42,lon:-93},fix:[0,0],zone:{campus:'u'}}},{use,age,on:true,n:Math.round(h/4),h});
    for (const f of campusWall(look,{len:40,y0:0,y1:h,body:h,role,ground:true,crown:true,main:false,long:60,door:20}).fields) if (f.style===3) {const n=(f.hi-f.lo)/f.fh;assert.ok(Math.abs(n-Math.round(n))<.02,`${use} ${age} ${h} ${role} ${n}`);}
  }
});
const hallOf=seed=>campusLook({b:{},front:1,obs:null,reg:{edges:[],box:[0,0,60,18],local:[[0,0],[60,0],[60,18],[0,18]],ring:[[0,0],[60,0],[60,18],[0,18]]},f:{seed,area:1100,region:{lat:42,lon:-93,biome:'prairie'},fix:[0,0],zone:{campus:'u'}}},{use:'class',age:'old',sure:.9,on:true,n:3,h:11});
test('four in ten old halls have their doors in an arch of stone, the same near and far, and none has columns',()=>{
  const e={len:30,F:(s,y,o=0)=>[s,y,o],at:(s,o=0)=>[s,o]},tile={surfaceAt:()=>'ground',height:()=>0};let n=0;
  for (let i=0;i<300;i++) {const q=hallOf(i*7919+3);n+=portalAt(q,e,15,11,tile,false);assert.equal(campusFront(q,e,{s:15,main:true},11,tile),null);assert.equal(portalAt(q,e,15,11,tile,true),false);assert.equal(portalAt(q,e,15,4,tile,false),false);assert.equal(portalAt({...q,age:'new'},e,15,11,tile,false),false);}
  assert.ok(n>90 && n<160,String(n));
});
test('a deep roof covers the doors at the end of a long wall and stays on it',()=>{
  const e={len:32,F:(s,y,o=0)=>[s,y,o],at:(s,o=0)=>[s,o]},look={use:'union',age:'mid',scheme:.4,deck:true,stone:[.6,.57,.5],metal:[.4,.4,.4]},tile={surfaceAt:()=>'ground',height:()=>0};
  for (const s of [2.5,16,29.5]) {const q=campusFront(look,e,{s,main:true},9,tile),c=s+q.off;assert.ok(c-q.hw>-.01 && c+q.hw<32.01 && Math.abs(s-c)<q.hw,String(s));}
  assert.equal(campusFront(look,e,{s:16},9,tile),null);assert.equal(campusFront(look,e,{s:16,main:true},19,tile),null);
});
test('a new hall on a campus of brick has a body of brick',()=>{
  let brick=0,other=0;
  for (let i=0;i<200;i++) {const w=campusLook({b:{},front:1,reg:{box:[0,0,60,18],local:[[0,0],[60,0],[60,18],[0,18]],ring:[[0,0],[60,0],[60,18],[0,18]]},f:{seed:i*7919+3,area:1100,region:{lat:42,lon:-93},fix:[0,0],zone:{campus:'u'}}},{use:'class',age:'new',on:true,n:3,h:12,told:0});if (!w.glazed) w.wall.code===WALL.brick?brick++:other++;}
  assert.ok(brick>150 && other===0,`${brick} ${other}`);
});
test('glass corners stand on true outer corners: none on a round hall, none inside a wing',()=>{
  const look=local=>campusLook({b:{name:'Student Union'},front:0,reg:{edges:[],ring:local,box:[Math.min(...local.map(p=>p[0])),Math.min(...local.map(p=>p[1])),Math.max(...local.map(p=>p[0])),Math.max(...local.map(p=>p[1]))],local},f:{seed:7,area:2000,region:{lat:42,lon:-93},fix:[0,0],zone:{campus:'u'}}},{use:'union',age:'new',on:true,n:3,h:12,way:{x:60,z:10,nx:1,nz:0}}).corners;
  assert.deepEqual(look(Array.from({length:16},(_,i)=>[30+20*Math.cos(i*Math.PI/8),30+20*Math.sin(i*Math.PI/8)])),[]);
  const L=[[0,0],[60,0],[60,20],[30,20],[30,40],[0,40]];
  for (const ring of [L,[...L].reverse()]) {const [c]=look(ring);assert.ok(c && !(c[0]===30 && c[1]===20),`${c}`);}
});

test('the walls of a plain hall of today are whole, its parts keep clear of one another and of the doors, and no two are alike',()=>{
  const seen=new Map(),count={way:0,tower:0,mass:0,foot:0,strips:0};
  for (let seed=1;seed<140;seed++) for (const [n,h] of [[1,5.2],[2,9.2],[3,13.4],[5,22]]) {
    const look=todays('class',seed,{b:{name:'Harmon Hall'}},{n,h}),K=look.quiet;
    assert.ok(K && K.other && K.foot);
    if (n===3) {const k=JSON.stringify([K.order,K.other,K.foot,K.base,K.way,K.tower,K.style]);seen.set(k,(seen.get(k) ?? 0)+1);count.way+=Boolean(K.way);count.tower+=Boolean(K.tower);count.mass+=K.mass;count.foot+=K.base>0;count.strips+=K.order===2;}
    for (const len of [3,7,14,24,41,66,95]) for (const door of [null,len*.5,len*.2]) for (const o of [{},{role:'side',main:false},{pitched:true},{ways:[len*.8]}]) {
      const w=campusWall(look,{len,y0:0,y1:h,body:h,role:'front',ground:true,crown:true,main:true,long:95,door,...o}),at=[seed,n,len,door,JSON.stringify(o)].join();
      assert.ok(Math.abs(w.fields.filter(f=>!f.o).reduce((t,f)=>t+(f.b-f.a)*(f.hi-f.lo),0)-len*h)<len*h*.002+.05,at);
      for (const f of w.fields) assert.ok(f.a>=-.01 && f.b<=len+.01 && f.hi>f.lo && (f.style==null || f.bay>.5 && f.fh>1),at);
      const R=[...w.risers ?? []].sort((a,b)=>a.a-b.a);
      for (let i=1;i<R.length;i++) assert.ok(R[i].a>R[i-1].b,at);
      if (o.pitched) assert.equal(R.length,0,at);
      // Only the block that holds the doors stands before them; a side door has free wall.
      for (const r of R) {if (door!=null && r.a<door && r.b>door) assert.ok(w.forward,at);if (o.ways) assert.ok(r===w.forward || w.forward?.a===r.a || !(r.a<len*.8 && r.b>len*.8),at);}
    }
  }
  assert.ok(Math.max(...seen.values())<5,'twins');
  for (const [k,lo,hi] of [['way',50,90],['tower',25,65],['mass',50,90],['foot',50,95],['strips',15,50]]) assert.ok(count[k]>lo && count[k]<hi,`${k} ${count[k]}`);
});
test('in a town the walls of today go to large flat buildings for many that the map, the homes round about or the survey call new',()=>{
  const r=(o={},f={},b={})=>({kind:'school',f:{area:4000,near:{},height:8,...f},b:{kind:'school',name:'Oak Hill Middle School',...b},obs:{good:true,flat:true},...o}),homes=year=>({year,spread:9});
  assert.ok(townToday(r({},{year:2004}),homes(1960))?.town);assert.ok(townToday(r(),homes(1998)));assert.ok(townToday(r({obs:null,unseen:true}),homes(1960)));
  for (const q of [r({},{year:1964}),r({kind:'house'}),r({},{area:300}),r({obs:{good:true,flat:false}}),r({},{downtown:true}),r({},{},{roofShape:'gabled'}),r({kind:'civic'},{},{kind:'fire_station',name:''}),r({kind:'office'},{height:40})]) assert.equal(townToday(q,homes(1998)),null);
  assert.equal(townToday(r(),homes(1980)),null);assert.equal(townToday(r(),null),null);
});

test('a hall keeps the slope the survey met, and one never surveyed is roofed like the halls about it',()=>{
  const box=(id,x,z,o={})=>({id,kind:'university',name:'',outer:[[x,z],[x+40,z],[x+40,z+15],[x,z+15]],holes:[],box:[x,z,x+40,z+15],area:600,height:0,levels:3,...o});
  const roof=(o={})=>({points:400,confidence:.8,ground:0,eave:9,ridge:12.5,p95:12,flat:false,pitch:28,axis:0,treeCover:0,planes:[],cells:null,...o}),low={flat:true,pitch:0,ridge:9.4};
  const form=(roofs,more={})=>{
    const list=[box('a',0,0,more),box('b',0,60),box('c',70,0),box('d',70,60)],vectors=Object.fromEntries('paths rails water streams woods land parking pitches pools playgrounds farmland wetland sand golf crossings stops signals treeRows landmarks trees addresses roads places'.split(' ').map(k=>[k,[]]));
    const R=[-300,-300],S=[400,400],zone={kind:'university',subtype:'education',outer:[R,[S[0],R[1]],S,[R[0],S[1]]],holes:[],box:[...R,...S]};
    const t={bounds:[...R,...S],padded:[...R,...S],origin:{lat:42,lon:-93},seed:1,region:regionAt(42,-93),vectors:{...vectors,zones:[zone],buildings:list,nearBuildings:list},height:()=>0,rawHeight:()=>0,surfaceAt:()=>'ground',clearance:()=>12,imagery:null,lidar:{roofs,stats:{}}};
    return planBuildings(t).buildings.find(p=>p.b.id==='a').b.roofShape ?? 'flat';
  };
  const flat={b:roof(low),c:roof(low),d:roof(low)},steep={b:roof(),c:roof(),d:roof()};
  assert.match(form({...flat,a:roof({confidence:.3})}),/gabled|hipped/,'seen poorly, but sloped');
  assert.equal(form({...steep,a:roof({...low,confidence:.3})}),'flat','seen poorly, and flat');
  assert.match(form(steep),/gabled|hipped/,'never seen, among sloped roofs');
  assert.equal(form(flat),'flat','never seen, among flat ones');
  assert.equal(form({...flat,a:roof({confidence:.3})},{roofShape:'flat'}),'flat','the word of the map comes first');
});

test('the main door stands where halls have it: at a walk that many see, in the short piece in the middle of a long side, not in a long blank end',()=>{
  // Sixty metres by twenty, with a bay of eight that steps out two metres in the middle of its north side.
  const ring=[[0,0],[26,0],[26,-2],[34,-2],[34,0],[60,0],[60,20],[0,20]],to=(x,z,X,Z)=>({points:[[X,Z],[x,z]]});
  assert.equal(walkEnd(ring,[]),null,'nothing leads there: off a campus nothing is said');
  assert.equal(walkEnd(ring,[],true).i,2,'by its shape alone');
  assert.ok(Math.abs(walkEnd(ring,[],true).x-30)<.1);
  // Two walks: the one to the end of the building leads to a side door.
  const both=walkEnd(ring,[to(60,10,90,10),to(30,-2,30,-40)],true);
  assert.equal(both.i,2);assert.ok(both.more.some(d=>d.i===5));
  // A walk to the end alone is worth more than the shape.
  assert.equal(walkEnd(ring,[to(60,10,90,10)],true).i,5);
});
// An old hall of 60 by 18 m with its door in the middle of the front, or in a middle part `deep` m before it. high: what the survey saw of that part, over: how much over the hall behind.
const oldHall=(seed,{deep=0,wide=12,high=null,over=0,sure=.9,h=12,use='class',age='old',at=.5,lat=36,lon=-86,pitch=0}={})=>{
  const w=60,d=18,a=30-wide/2,b=30+wide/2,local=deep?[[0,0],[w,0],[w,d],[b,d],[b,d+deep],[a,d+deep],[a,d],[0,d]]:[[0,0],[w,0],[w,d],[0,d]],i=deep?4:2,len=deep?wide:w,ring=local.map(q=>q.slice());
  const cells=high===null?undefined:{x0:0,z0:0,step:1,cols:60,y:Float32Array.from({length:60*24},(_,k)=>{const x=k%60,z=Math.floor(k/60);return z<18?100+high-over:x>=a && x<b && z<18+deep?100+high:NaN;})};
  const c={use,age,sure,on:true,n:3,h,way:{i,s:len*at,x:30,z:d+deep,nx:0,nz:1,more:[]}};
  return campusLook({b:{},front:i,obs:high===null && !pitch?null:{ground:100,pitch,cells},reg:{edges:[],box:[0,0,w,d+deep],local,ring,frame:{local:(x,z)=>[x,z],localDir:(x,z)=>[x,z]}},f:{seed,area:1100,region:{lat,lon},fix:[0,0],zone:{campus:'u'}},campus:c},c);
};
const share=(o,say,n=400)=>{let k=0;for (let i=0;i<n;i++) if (say(oldHall(i*7919+3,o))) k++;return k/n;};
test('round heads: a quarter of the old halls in the Northeast and West, a sixth elsewhere, over the ground floor or the top one, and the wall stays whole',()=>{
  const ne=share({lat:42,lon:-72},q=>q.round),south=share({},q=>q.round);assert.ok(ne>.18 && ne<.32,String(ne));assert.ok(south>.1 && south<.23,String(south));assert.equal(share({age:'mid'},q=>q.round,60),0);
  const seen=new Set();
  for (let i=0;i<300;i++) {const look=oldHall(i*7919+3,{lat:42,lon:-72});if (!look.round) continue;seen.add(look.round);
    const w=campusWall(look,{len:40,y0:0,y1:12,body:12,role:'front',ground:true,crown:true,main:false,open:true,long:60}),A=w.fields.filter(f=>f.arch),W=w.fields.filter(f=>f.style===12);
    assert.ok(A.length,look.round);assert.ok(A.every(f=>f.style===12));assert.ok(A.length<W.length);
    assert.ok(Math.abs(w.fields.filter(f=>!f.o).reduce((n,f)=>n+(f.b-f.a)*(f.hi-f.lo),0)-480)<.5);}
  assert.equal(seen.size,2);
});
test('the middle of a front under a hipped roof can stand forward under a gable that runs back into the roof',()=>{
  const look=oldHall(7919*4+3),wall=middle=>campusWall(look,{len:60,y0:0,y1:12,body:12,role:'front',ground:true,crown:true,pitched:true,main:true,open:true,door:30,middle,long:60});
  const plain=wall(0),low=wall(.3),steep=wall(.7);
  assert.ok(!plain.forward?.gable || plain.forward.arch);assert.ok(low.forward.gable>1 && low.forward.back>steep.forward.back);assert.ok(low.forward.back<=12 && steep.forward.back*.7>=1+steep.forward.gable-.1);assert.equal(low.letters ?? null,null);
  assert.ok(Math.abs(low.fields.filter(f=>!f.o).reduce((n,f)=>n+(f.b-f.a)*(f.hi-f.lo),0)-720)<.5,'one wall, not two');
});
test('the middle of an old hall that steps out as high as the hall has flat piers of stone and a gable, by the survey alone',()=>{
  // Forty metres by sixteen, twelve of them four metres forward to the north.
  const ring=[[0,0],[14,0],[14,-4],[26,-4],[26,0],[40,0],[40,16],[0,16]],cols=20,rows=10,hall=(high,o={})=>{
    const y=Float32Array.from({length:cols*rows},(_,j)=>{const x=(j%cols+.5)*2,z=-4+(Math.floor(j/cols)+.5)*2;return z>0?112:x>14 && x<26?100+high:NaN;});
    const r={reg:{ring,local:ring,box:[0,-4,40,16],frame:{local:(x,z)=>[x,z],localDir:(x,z)=>[x,z]}},obs:{ground:100,pitch:10,cells:{x0:0,z0:-4,step:2,cols,y}},front:0,campus:{age:'old',use:'class',sure:.8,h:12,way:{i:6,s:20,x:20,z:16,nx:0,nz:1,more:[{i:2,s:3,x:17,z:-4,nx:0,nz:-1}]},...o}};
    middleBay(r);return r;
  };
  const r=hall(12);
  assert.deepEqual(r.campus.bay,{i:2,deep:4,wide:12});assert.equal(r.front,3);assert.equal(r.campus.way.s,6);assert.equal(r.campus.way.x,20);assert.deepEqual(r.campus.way.more.map(d=>d.i),[6]);
  for (const q of [hall(5),hall(15),hall(12,{age:'mid'}),hall(12,{use:'arts'}),hall(12,{sure:.3}),hall(12,{way:{i:6,s:20,x:20,z:16,nx:0,nz:1}})]) assert.equal(q.campus.bay,undefined);
  for (const [len,h,pitched] of [[7,12,false],[8,9,false],[12,9,false],[12,13,true],[20,17,false]]) {
    const look=oldHall(7919*4+3),at=bay=>campusWall(look,{len,y0:0,y1:h,body:h,role:'front',ground:true,crown:true,pitched,main:true,open:true,door:len/2,middle:.4,long:60,bay}),on=at(4),off=at(0),say=[len,h,pitched].join(),piers=on.trims.filter(t=>t.hi-t.lo>3);
    assert.ok(piers.length>1 && piers.every(t=>t.a>=-.01 && t.b<=len+.01 && t.hi<h),say);assert.equal(piers.length%2,0,say);
    assert.ok(piers.every(t=>len/2<t.a-.9 || len/2>t.b+.9),`${say}: the door stands between two piers`);
    assert.ok(on.forward.gable>1 && on.forward.back>=4,say);
    const wide=l=>l.fields.filter(f=>!f.o).reduce((n,f)=>n+(f.b-f.a)*(f.hi-f.lo),0);assert.ok(Math.abs(wide(on)-len*h)<.5 && Math.abs(wide(off)-len*h)<.5,say);
  }
});

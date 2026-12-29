import test from 'node:test';
import assert from 'node:assert/strict';
import {area,frame,inside} from './poly.js';
import {readParts,roundOf,weld,shapely} from './parts-read.js';
import {raise,settleParts,exposedWalls,openDeck} from './parts-walls.js';
import {roofOf} from './parts-roof.js';
import {partsOf,wantsParts} from './parts.js';
import {campusSpan,kindWall,shopRow} from './parts-kinds.js';
import {ringEdges} from './flat.js';
import {Sink} from './mesh.js';
import {WALL} from './style.js';
import {settleFootprints} from './giveway.js';
import {joinPieces} from '../../data/building-footprints.js';
import {fitToBuildings,openRuns,wallIndex} from '../roads/indoors.js';

const rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],F=frame(0,0,0);
const boxOf=r=>[Math.min(...r.map(p=>p[0])),Math.min(...r.map(p=>p[1])),Math.max(...r.map(p=>p[0])),Math.max(...r.map(p=>p[1]))];
const part=(id,outer,o={})=>({id,outer,holes:[],box:boxOf(outer),area:Math.abs(area(outer)),height:0,minHeight:0,levels:0,minLevel:0,roofShape:undefined,roofHeight:0,roofDirection:null,kind:'',facadeColor:'',roofColor:'',...o});
const building=(outer,parts,o={})=>({...part('b',outer),kind:'government',hasParts:true,parts,...o});
const round=(x,z,r,n=16)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*r]);
const ready=b=>{const r=readParts(b,F);return {...r,list:settleParts(raise(r.solids))};};

test('pieces of one outline from two map tiles are one outline',()=>{
  const a={id:'x',part:false,outer:rect(0,0,12,10),holes:[]},b={id:'x',part:false,outer:rect(10,0,20,10),holes:[]};
  for (const q of [a,b]) Object.assign(q,{box:boxOf(q.outer),area:Math.abs(area(q.outer))});
  const out=joinPieces([a,{...a},b]);
  assert.equal(out.length,1);
  assert.ok(Math.abs(out[0].area-300)<.5);
});
test('rooms are ignored, the uncovered outline keeps a body, circles are circles',()=>{
  const b=building(rect(0,0,60,40),[part('room',rect(5,5,6,6)),part('hall',rect(0,0,40,40),{height:20}),part('drum',round(20,20,8),{height:34}),part('dome',round(20.3,20.2,6),{height:44,roofShape:'dome'})]);
  const {solids}=readParts(b,F);
  assert.ok(!solids.some(s=>s.id==='room'));
  const body=solids.find(s=>s.rest);
  assert.ok(body && Math.abs(body.area-800)<40,`${body?.area}`);
  const drum=solids.find(s=>s.id==='drum'),dome=solids.find(s=>s.id==='dome');
  assert.ok(drum.round && dome.round);
  assert.ok(Math.hypot(drum.round.x-dome.round.x,drum.round.z-dome.round.z)<1e-6,'concentric');
  assert.ok(Math.abs(dome.rh-6)<.3);
  assert.equal(roundOf(rect(0,0,5,5)),null);
});
test('welding keeps shared walls shared and squares the grid steps',()=>{
  const a=[[0,0],[10,.4],[10,20.1],[0,19.8]],b=[[10,.4],[22,0],[22,20],[10,20.1]],[x,y]=weld([a,b],F);
  const right=x.filter(p=>p[0]>5).map(p=>p[0]),left=y.filter(p=>p[0]<15).map(p=>p[0]);
  for (const u of [...right,...left]) assert.ok(Math.abs(u-right[0])<1e-6);
});
test('hidden walls are dropped and what shows is the whole height',()=>{
  const {list}=ready(building(rect(0,0,40,40),[part('low',rect(0,0,40,40),{height:10}),part('high',rect(10,10,20,20),{height:30})]));
  const walls=exposedWalls(list),high=list.findIndex(s=>s.id==='high');
  for (const w of walls.filter(w=>w.solid===high)) for (const q of w.spans) {assert.ok(Math.abs(q.b0-10)<.01);assert.ok(Math.abs(q.t0-30)<.01);}
  assert.equal(walls.filter(w=>w.solid===high).length,4);
  const deck=openDeck(list,list.findIndex(s=>s.id==='low')),open=deck.reduce((t,q)=>t+Math.abs(area(q.outer))-q.holes.reduce((u,h)=>u+Math.abs(area(h)),0),0);
  assert.ok(Math.abs(open-1200)<6);
});
test('abutting parts hide their shared wall up to the lower roof',()=>{
  const {list}=ready(building(rect(0,0,40,20),[part('a',rect(0,0,20,20),{height:12}),part('b',rect(20,0,20,20),{height:8})]));
  const a=list.findIndex(s=>s.id==='a'),b=list.findIndex(s=>s.id==='b'),walls=exposedWalls(list);
  const shared=walls.filter(w=>w.solid===a && w.edge.nx>.9).flatMap(w=>w.spans);
  assert.equal(shared.length,1);
  assert.ok(Math.abs(shared[0].b0-8)<.01 && Math.abs(shared[0].t0-12)<.01);
  assert.equal(walls.filter(w=>w.solid===b && w.edge.nx<-.9).length,0);
});
test('a raised part with nothing beneath stands on posts; on a roof it stands on the roof; a lantern meets its dome',()=>{
  const {list}=ready(building(rect(0,0,40,20),[part('hall',rect(0,0,20,20),{height:12}),part('porch',rect(24,0,16,20),{height:8,minHeight:6}),part('top',rect(4,4,8,8),{height:18,minHeight:12}),
    part('dome',round(10,10,5),{height:30,roofShape:'dome'}),part('lantern',round(10,10,1.5,8),{height:36,minHeight:30})],{outer:rect(0,0,20,20)}));
  const at=id=>list.find(s=>s.id===id);
  assert.equal(at('porch').posts,true);
  assert.ok(!at('top').posts && Math.abs(at('top').foot-12)<.2);
  assert.ok(at('lantern').foot<30 && at('lantern').foot>27);
});
test('roof shapes: ridge, slope direction, apex',()=>{
  const base={ring:rect(0,0,20,10),holes:[],round:null,across:false,dir:null,y0:0,y1:12,rh:4,span:10,length:20,box:[0,0,20,10],area:200};
  const g=roofOf({...base,shape:'gabled'});
  assert.ok(Math.abs(g.at(10,5)-12)<.01 && Math.abs(g.at(10,.01)-8)<.05 && Math.abs(g.at(0,5)-12)<.01);
  const s=roofOf({...base,shape:'skillion',dir:270});
  assert.ok(s.at(1,5)<s.at(19,5),'falls west');
  const h=roofOf({...base,shape:'hipped'});
  assert.ok(Math.abs(h.at(10,5)-12)<.01 && h.at(.1,5)<8.3);
  const p=roofOf({...base,shape:'pyramidal'});
  assert.ok(Math.abs(p.at(10,5)-12)<.01);
  for (const shape of ['gabled','hipped','halfhip','gambrel','mansard','round','pyramidal','skillion']) {
    const r=roofOf({...base,shape});
    let sum=0;
    for (const q of r.pieces()) {sum+=Math.abs(area(q.poly));for (const [x,z] of q.poly) {const y=q.at(x,z);assert.ok(y>7.4 && y<12.6,`${shape} ${y}`);}}
    assert.ok(Math.abs(sum-200)<1,`${shape} covers ${sum}`);
  }
  const d=roofOf({...base,ring:round(0,0,5,24),round:{x:0,z:0,r:5},shape:'dome',rh:5});
  assert.ok(Math.abs(d.at(0,0)-12)<.01 && Math.abs(d.at(5,0)-7)<.01);
});
test('plain repeats of the outline and homes keep their own kits',()=>{
  const one=building(rect(0,0,30,20),[part('p',rect(0,0,30,20),{levels:5})],{kind:'apartments'});
  assert.equal(wantsParts(partsOf(one,F,null),one,'apartment'),false);
  const home=building(rect(0,0,14,10),[part('p',rect(0,0,8,10),{height:8,roofShape:'gabled'}),part('q',rect(8,0,6,10),{height:4})],{kind:'house'});
  assert.equal(wantsParts(partsOf(home,F,null),home,'house'),false);
  const capitol=building(rect(0,0,80,40),[part('p',rect(0,0,80,40),{height:20}),part('d',round(40,20,10),{height:50,roofShape:'dome'})]);
  assert.ok(shapely(readParts(capitol,F),capitol).crown && wantsParts(partsOf(capitol,F,null),capitol,'civic'));
});
test('a passage opens the ground floor; an outline over a street gives way',()=>{
  const line=(points,o)=>({points,box:boxOf(points),cls:'service',service:'alley',level:0,...o});
  const block={...part('k',rect(0,0,40,20),{height:18}),minHeight:0},edge={...part('e',rect(60,0,20,20),{height:8}),minHeight:0};
  const tile={vectors:{roads:[line([[20,-10],[20,30]],{passage:true}),line([[78,-40],[78,60]],{cls:'residential',service:''})],buildings:[block,edge],nearBuildings:[block,edge]}};
  settleFootprints(tile);
  assert.equal(block.grounds.length,2);
  const read=readParts(block,F);
  assert.ok(read.solids.every(s=>s.y0>=4.5 || !(s.box[0]<19 && s.box[2]>21)),'nothing solid in the way');
  assert.ok(read.solids.some(s=>s.y0>=4.5 && s.y1>17));
  assert.ok(Math.max(...edge.outer.map(p=>p[0]))<75);
});
test('a drive moves off a wall and carries no lane inside a building',()=>{
  const ring=rect(-20,0,40,30),wall=wallIndex([ring]);
  assert.ok(Math.abs(wall(0,-2).d-2)<1e-6 && wall(0,5).d<0);
  const node=(key,x,z)=>({key,x,z,edges:[]}),make=(id,points)=>{
    const a=node(id+'a',...points[0]),b=node(id+'b',...points.at(-1)),e={id,a,b,cls:'service',service:'alley',half:2.4,lanes:[1,1],laneWidth:3.2,level:0,points,box:boxOf(points)};
    e.length=points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
    a.edges.push({edge:e,out:true});b.edges.push({edge:e,out:false});
    return e;
  };
  const along=make('p',[[-60,-.8],[60,-.8]]),into=make('q',[[0,-40],[0,20]]);
  const network={edges:[along,into],nodes:new Map([along,into].flatMap(e=>[[e.a.key,e.a],[e.b.key,e.b]]))};
  fitToBuildings(network,{padded:[-100,-100,100,100],buildingPlan:{buildings:[{kind:'retail',b:{minHeight:0},reg:{ring}}]},vectors:{}});
  const mid=along.points.filter(p=>Math.abs(p[0])<15);
  for (const p of mid) assert.ok(p[1]<-1.7,`${p}`);
  const open=openRuns(into,0,into.length);
  assert.equal(open.length,1);
  assert.ok(open[0][1]<40 && open[0][1]>36);
});

test('the street front of a centre cut into masses is a row of shops; one hall, a brand and a back wall are not',()=>{
  const strip={kind:'strip',lots:[0,.6,0,0],biz:{tenants:[]}},e={side:1},hall={kind:'bigbox',lots:[],biz:{tenants:[{text:'A'}]}};
  assert.ok(shopRow(strip,e,'front',12,5));
  assert.ok(shopRow(strip,e,'side',40,5) && !shopRow(strip,{side:2},'side',40,5),'a long side only on its own parking');
  assert.ok(!shopRow(strip,e,'rear',40,5) && !shopRow(strip,e,'front',12,2.5));
  assert.ok(!shopRow({...strip,brand:'aldi'},e,'front',30,5) && !shopRow({...strip,wharf:'working'},e,'front',30,5));
  assert.ok(!shopRow(hall,e,'front',60,8) && shopRow({...hall,biz:{tenants:[1,2,3]}},e,'front',60,8));
});

test('a row of shops in a centre cut into masses has a door and glass in every shop, and its own foot',()=>{
  const pal={wall:[.5,.4,.3],upper:[.7,.7,.7],accent:[.2,.2,.2],coping:[.6,.6,.6],code:WALL.brick,frame:[.1,.1,.1]},ring=[[0,0],[40,0],[40,20],[0,20]];
  const p={id:'c',kind:'strip',seed:5,front:1,f:{area:800},b:{},reg:{frame:F,ring},biz:{tenants:[]},finish:{pal},random:()=>.5},e=ringEdges(ring,p).find(q=>q.role==='front');
  const panes=shops=>{
    const sink=new Sink(),feet=[];
    kindWall(sink,{e,s0:0,s1:e.len,y0:0,y1:5,ground:true,floor:0,seed:5,grade:()=>0},{p,s:{y1:5},use:'mall',skin:{code:WALL.brick,colour:pal.wall,trim:pal.upper},role:'front',sub:e,main:true,body:5,shops:shops && e,fronts:[e],open:5,under:(a,b)=>feet.push([a,b])});
    return {glass:sink.buf('bldgOpening','all',false).indices/6,feet};
  };
  const row=panes(true),hall=panes(false);
  assert.ok(row.feet.length>=4 && row.feet[0][0]===0 && Math.abs(row.feet.at(-1)[1]-e.len)<1e-6);
  assert.ok(row.glass>=row.feet.length*2 && row.glass>hall.glass*2,`${row.glass} panes in ${row.feet.length} shops, ${hall.glass} in one hall`);
});

test('an outline drawn a few degrees off square still gets wings with level eaves; one with a real slant does not',()=>{
  const L=[[0,0],[24,.9],[23.7,9],[10,8.6],[9.8,20],[0,19.6]],base={ring:L,holes:[],y0:0,y1:10,rh:3.5,dir:null,across:false,round:null};
  const r=roofOf({...base,shape:'gabled'});
  assert.equal(r.kind,'wings');
  // Along the long sides the wall stops at the eave; only gable ends climb.
  for (const [x,z] of [[15,.56],[16,8.77],[.02,10]]) assert.ok(r.at(x,z)-r.eave<.75,`${x} ${z}: ${r.at(x,z)-r.eave}`);
  assert.ok(Math.max(...[[6,4.5],[12,4.7],[5,14]].map(q=>r.at(...q)))-r.eave>2.8);
  assert.notEqual(roofOf({...base,ring:[[0,0],[24,0],[24,9],[14,9],[9,20],[0,20]],shape:'gabled'}).kind,'wings');
});

test('a drive through a house: full walls beside it, nothing over it below the head, every loose corner on a post, one mapped roof',()=>{
  const drive=rect(-10,6,12,5);
  const read=o=>readParts({...building(rect(0,0,24,14),[],{kind:'residential',height:8.4,levels:3,roofShape:'gabled',...o}),hasParts:false,passages:[{outer:drive,holes:[],area:60}],ways:[[[-10,8.5],[2,8.5]]]},F).solids;
  const list=read({}),over=list.filter(s=>s.over),walls=list.filter(s=>s.y0===0 && s.area>1),posts=list.filter(s=>s.y0===0 && s.area<1),roof=list.filter(s=>s.rh);
  assert.ok(over.length && over.every(s=>s.y0>=3.4),'clear of a van');
  assert.equal(roof.length,1);
  assert.equal(roof[0].shape,'gabled');
  const eave=roof[0].y0+.02;
  for (const s of [...walls,...over]) assert.ok(Math.abs(s.y1-eave)<.05,'walls and the piece over the drive end at one cornice');
  // No upper floor stands out over a lower one with nothing below it.
  const held=(x,z)=>[...walls,...posts].some(s=>s.ring.some(([a,c])=>Math.hypot(a-x,c-z)<1.7) || inside(x,z,s.ring));
  for (const s of over) for (const [x,z] of s.ring) assert.ok(held(x,z) || Math.abs(z-8.5)<1.5,`${x} ${z}`);
  for (const s of posts) for (const [,z] of s.ring) assert.ok(Math.abs(z-8.5)>1.1,'no post in the way of the wheels');
  // What lies over the drive is a floor of the house like the others, with its windows.
  const look={use:'hall',age:'old',win:{style:12,bay:2.35},wall:{code:WALL.stone,colour:[.5,.4,.3]},stone:[.6,.6,.5],metal:[.2,.2,.2],glass:[.1,.1,.1],scheme:.2,seed:1,floors:2,fh:2.77,chapter:{shutter:null}},p={campus:look,f:{len:24},reg:{ring:rect(0,0,24,14),frame:F}};
  const [e]=ringEdges(rect(0,0,24,14),p);
  assert.ok(over.every(s=>s.roofed));
  const span=campusSpan(p,{e,s0:0,s1:9,y0:3.4,y1:6.45,floor:0,ground:false,crown:true,q:{roofed:true,side:{y0:3.4,y1:6.45,ground:false,len:9}}},{role:'side',body:6.45,main:false});
  assert.ok(span.fields.some(q=>q.style===12 && q.lo>=3.4 && q.hi<=6.45 && q.hi-q.lo>2.2),'windows over the drive');
  // A single storey keeps its beam over the drive.
  assert.ok(read({height:4.4,levels:1,roofShape:'flat'}).filter(s=>s.over).every(s=>s.y0>=3.4));
});

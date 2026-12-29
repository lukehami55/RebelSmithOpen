import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink} from '../buildings/mesh.js';
import {along,curveOf} from './curve.js';
import {courtOf,venueClaims,venuesOf} from './find.js';
import {inside} from '../buildings/poly.js';
import {readVenue} from './read.js';
import {buildVenues} from './build.js';
import {createWalker} from '../../game/walker.js';
import {planRecreation} from '../recreation/plan.js';
import {finishOf} from '../recreation/palette.js';
import {insideShape,makeFrame} from '../recreation/geometry.js';

const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],box=r=>[Math.min(...r.map(q=>q[0])),Math.min(...r.map(q=>q[1])),Math.max(...r.map(q=>q[0])),Math.max(...r.map(q=>q[1]))];
const size=r=>Math.abs(r.reduce((s,[x,z],i)=>{const [a,b]=r[(i+1)%r.length];return s+x*b-a*z;},0)/2);
const FIELD=rect(75,100,185,150);
const stand=(id,outer,o={})=>({id,outer,holes:[],box:box(outer),area:size(outer),kind:'grandstand',name:'',height:0,stand:true,plain:false,...o});
const world=(stands,o={})=>({bounds:[0,0,256,256],vectors:{stands,grounds:[],places:[],pitches:[{id:'p',sport:'american_football',outer:FIELD,box:box(FIELD)}],...o},height:()=>100,imagery:null});
/** A survey: seats rise from 1.5 m at .5 m a metre behind the long sides, `y(x,z)` else. */
const survey=(tile,y)=>{
  const v=venuesOf(tile)[0],[x0,z0,x1,z1]=v.box,step=1.5,cols=Math.ceil((x1-x0)/step),rows=Math.ceil((z1-z0)/step),top=new Float32Array(cols*rows);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) top[j*cols+i]=100+y(x0+(i+.5)*step,z0+(j+.5)*step);
  return {x0,z0,step,cols,rows,top,low:top};
};

test('sections go round the field without crossing, and any place finds its section',()=>{
  const c=curveOf(FIELD);
  assert.ok(c.n>20);
  for (let k=0;k<c.n;k++) {
    const a=along(c,k,40),b=along(c,k+1,40),near=along(c,k,0),next=along(c,k+1,0);
    assert.ok((b[0]-a[0])*(next[0]-near[0])+(b[1]-a[1])*(next[1]-near[1])>0);
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    assert.equal(c.locate(...m).k,k);
  }
});
test('stands one by one, a U and a bowl all find the field; an old outline on the pitch is gone; a house beside it stays',()=>{
  const north=stand('n',rect(80,70,180,94)),tile=world([north,stand('old',rect(100,110,140,140),{stand:false,kind:'',plain:true}),stand('home',rect(60,160,72,170),{stand:false,kind:'house'})]);
  const [v]=venuesOf(tile);
  assert.deepEqual(v.stands.map(b=>b.id),['n']);
  assert.deepEqual([...venueClaims(tile)].sort(),['n','old']);
  assert.ok(v.own);
  const bowl=stand('b',rect(40,60,220,190),{stand:false,kind:'',plain:true});
  assert.deepEqual(venuesOf(world([bowl]))[0].stands.map(b=>b.id),['b']);
  assert.equal(venuesOf(world([stand('far',rect(80,10,180,30))])).length,0);
});
test('every tile that sees a stand gives it to the same venue, and one tile alone builds it',()=>{
  const a=world([stand('n',rect(80,70,180,94))]),b={...a,vectors:{...a.vectors},bounds:[256,0,512,256]};
  assert.deepEqual([...venueClaims(a)],[...venueClaims(b)]);
  assert.equal(venuesOf(a)[0].own,true);assert.equal(venuesOf(b)[0].own,false);
  assert.equal(buildVenues(new Sink(),b).length,0);
});
test('a stand beside a race track looks at the track',()=>{
  const v=venuesOf(world([stand('s',rect(60,20,180,45))],{pitches:[],places:[{category:'race_track',x:120,z:150,confidence:.9}]}))[0];
  assert.ok(v.open && v.mid[1]>45);
  // Another stand in front of it is a stand of its own, not an old outline on the field.
  const two=venuesOf(world([stand('s',rect(60,20,180,45)),stand('t',rect(60,55,180,70))],{pitches:[],places:[{category:'race_track',x:120,z:190,confidence:.9}]}));
  assert.deepEqual(two.map(q=>q.stands[0].id).sort(),['s','t']);assert.ok(two.every(q=>!q.stale.size));
});
test('the survey gives a bank its rows, two decks stay two, a roof hides seats',()=>{
  const one=world([stand('n',rect(80,70,180,94))]),rise=(d,a,k)=>a+d*k;
  let r=readVenue(venuesOf(one)[0],survey(one,(x,z)=>z<94 && z>70 && x>80 && x<180?rise(94-z,1.5,.5):0));
  const seat=r.strips.filter(s=>s.kind==='seat');
  assert.equal(seat.length,1);
  const m=seat[0].list[seat[0].list.length>>1];
  assert.ok(Math.abs(m.y1-13.5)<1.5 && Math.abs(m.d0-6)<2.5,JSON.stringify(m));
  const deep=world([stand('n',rect(80,40,180,94))]);
  r=readVenue(venuesOf(deep)[0],survey(deep,(x,z)=>{const d=94-z;return d>0 && d<54 && x>80 && x<180?d<24?rise(d,1.5,.4):rise(d-24,18,.6):0;}));
  assert.equal(r.strips.filter(s=>s.kind==='seat').length,2);
  r=readVenue(venuesOf(one)[0],survey(one,(x,z)=>z<94 && z>70 && x>80 && x<180?16:0));
  assert.ok(r.strips.some(s=>s.kind==='roof') && r.strips.some(s=>s.kind==='seat' && s.under));
});
test('what is built can be walked: steps no higher than a foot lifts, from the field to the back row; nothing is NaN',()=>{
  for (const seen of [true,false]) {
    const tile=world([stand('n',rect(80,64,180,94))]),v=venuesOf(tile)[0];
    if (seen) tile.lidar={venues:{[v.id]:survey(tile,(x,z)=>z<94 && z>64 && x>80 && x<180?1.5+(94-z)*.55:0)}};
    const sink=new Sink(),out=buildVenues(sink,tile),steps=sink.colliders.filter(c=>c.kind==='step');
    assert.equal(out.length,1);
    assert.ok(sink.colliders.every(c=>c.id==='b:n'));
    for (const m of sink.output().meshes) assert.ok(m.position.every(q=>q===q) && m.index.every(i=>i<m.position.length/3));
    // Climb: from the ground to every step that touches one already reached and is at most a foot's lift above it.
    const on=steps.map(c=>({y:c.y1,b:box(c.ring)})),touch=(p,q)=>p[0]<q[2]+.1 && p[2]>q[0]-.1 && p[1]<q[3]+.1 && p[3]>q[1]-.1,got=new Set(on.filter(c=>c.y<=100.42)),todo=[...got];
    assert.ok(todo.length);
    while (todo.length) {const c=todo.pop();for (const q of on) if (!got.has(q) && q.y<=c.y+.42 && touch(c.b,q.b)) {got.add(q);todo.push(q);}}
    assert.ok(got.size>on.length*.97,`${seen}: ${got.size} of ${on.length} steps, up to ${Math.max(...[...got].map(c=>c.y))} of ${Math.max(...on.map(c=>c.y))}`);
  }
});
test('a field with stands of its own gives up the small bleachers and masts; the same field alone keeps them',()=>{
  const none={pads:[],diamonds:[],tracks:[],playgrounds:[],pools:[],rinks:[],skates:[]},plan=(stands,sport)=>{
    const tile={...world(stands),origin:{x:0,z:0},padded:[-8,-8,264,264]};
    Object.assign(tile.vectors,{nearBuildings:stands,ranges:[],barriers:[],landmarks:[],trees:[],roads:[],paths:[],parking:[],water:[],playgrounds:[],pools:[],buildings:[],courts:[],decks:[],floodlights:[],land:[]});tile.rawHeight=tile.height;
    const f={id:'p',frame:makeFrame(130,125,1,0,54.865,24.385),sport,turf:false,wear:{a:0,b:0,mid:0},lit:true,over:false};
    return planRecreation({...none,fields:[f]},tile).recipes.flatMap(r=>r.pieces ?? []).filter(p=>/bleacher|lightPole|grandstand/.test(p.kind)).length;
  };
  for (const sport of ['football','soccer']) {assert.equal(plan([stand('n',rect(80,70,180,94))],sport),0,sport);assert.ok(plan([],sport)>0,sport);}
});
test('a ballpark has its warning track between lawn and seats, on neither, and only where there are seats',()=>{
  const lawn=rect(75,75,185,185),north=stand('n',rect(70,40,190,69)),stands=[north],tile={...world(stands),origin:{x:0,z:0},padded:[-8,-8,264,264]},pitch={id:'p',sport:'baseball',outer:lawn,box:box(lawn)};
  Object.assign(tile.vectors,{pitches:[pitch],nearBuildings:stands,ranges:[],barriers:[],landmarks:[],trees:[],roads:[],paths:[],parking:[],water:[],playgrounds:[],pools:[],buildings:[],courts:[],decks:[],floodlights:[],land:[]});tile.rawHeight=tile.height;
  const obs={home:[80,80],bx:Math.SQRT1_2,bz:Math.SQRT1_2,base:27.4,arc:29,foul:2,grass:true,sure:true},plan=planRecreation({pads:[],diamonds:[{obs,pitch}],tracks:[],fields:[],playgrounds:[],pools:[],rinks:[],skates:[]},tile),soil=plan.recipes.find(r=>r.kind==='diamond').regions;
  const on=(x,z)=>soil.filter(g=>insideShape(x,z,g)).length;
  assert.equal(on(130,72),1);assert.equal(on(130,180),0);assert.equal(on(130,188),0);
});
test('a hall beside the race track is no stand; a bowl mapped as a shop is a bowl; a block with a pitch on its roof is not',()=>{
  const race={pitches:[],places:[{category:'race_track',x:120,z:190,confidence:.9}]};
  assert.equal(venuesOf(world([stand('hall',rect(60,20,150,100))],race)).length,0);
  const shop=o=>stand('b',o,{stand:false,kind:'commercial'});
  assert.deepEqual(venuesOf(world([shop(rect(20,30,240,220))]))[0].stands.map(b=>b.id),['b']);
  assert.equal(venuesOf(world([shop(rect(70,95,190,155))])).length,0);
});

test('the player walks from the field up every flight to the back of a stand, also where the front rows do not lie level',()=>{
  const tile=world([stand('n',rect(80,64,180,94))]),v=venuesOf(tile)[0];
  tile.lidar={venues:{[v.id]:survey(tile,(x,z)=>z<94 && z>64 && x>80 && x<180?1.5+(x-80)*.012+(94-z)*.5:0)}};
  const sink=new Sink();buildVenues(sink,tile);
  const all=sink.colliders.map(c=>({c,b:c.ring?box(c.ring):[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r]})),walker=createWalker({groundAt:()=>({y:100,nx:0,ny:1,nz:0,surface:'grass'}),colliders:(x,z,r)=>all.filter(({b})=>b[0]<x+r && b[2]>x-r && b[1]<z+r && b[3]>z-r).map(q=>q.c)});
  // The lowest tread of each flight: a step that starts at the ground.
  const feet=all.filter(({c})=>c.kind==='step' && c.y0<100-.4 && c.y1<100.4 && c.y1-c.y0<1.1);
  assert.ok(feet.length>1,`${feet.length} flights`);
  for (const {b} of feet) {
    walker.place((b[0]+b[2])/2,b[3]+2);
    for (let t=0;t<60*30;t++) walker.update(1/60,{moveX:0,moveY:1},Math.PI,[]);
    // The first flight ends where the shallower of its two sections does, at 111.6.
    assert.ok(walker.state.y>111,`stopped at ${walker.state.y.toFixed(1)}, z ${walker.state.z.toFixed(1)}`);
  }
});
test('where one end of a section is deeper than the other, the steps still reach the back rail: nobody falls out behind the last row',()=>{
  const inside=([x,z],r)=>r.reduce((c,[a,b],i)=>{const [d,e]=r[(i+1)%r.length];return (b>z)!==(e>z) && x<(d-a)*(z-b)/(e-b)+a?!c:c;},false);
  const tile=world([stand('s',[[80,90],[180,90],[180,82],[150,74],[118,81],[80,70]])]),sink=new Sink();buildVenues(sink,tile);
  const rails=sink.colliders.filter(c=>c.kind==='building' && c.ring?.length===4 && size(c.ring)<5 && c.y1-c.y0>1.55 && Math.max(...c.ring.map(q=>q[1]))<84),treads=sink.colliders.filter(c=>c.kind==='step');
  let looked=0;
  for (const c of rails) {
    // The long sides of a back rail run along the stand; its inner one lies toward the field.
    const l=c.ring.map((q,i)=>[q,c.ring[(i+1)%4]]).filter(([p,q])=>Math.abs(p[0]-q[0])>3).sort((p,q)=>q[0][1]+q[1][1]-p[0][1]-p[1][1])[0];
    if (!l) continue;
    for (const f of [.1,.3,.5,.7,.9]) {looked++;const q=[l[0][0]+(l[1][0]-l[0][0])*f,l[0][1]+(l[1][1]-l[0][1])*f+.15];assert.ok(treads.some(t=>inside(q,t.ring)),`no step before the rail at ${q.map(v=>v.toFixed(1))}`);}
  }
  assert.ok(looked>=20,String(looked));
});

test('a flat roof carries on over its neighbours: one height, not a new one at every section',()=>{
  const tile=world([stand('n',rect(80,60,180,94))]),r=readVenue(venuesOf(tile)[0],survey(tile,(x,z)=>x>80 && x<180 && z>60 && z<94?14+((Math.floor(x/9)%2)?.6:0):0)),roofs=r.strips.filter(s=>s.kind==='roof');
  assert.equal(roofs.length,1,JSON.stringify(roofs.map(s=>s.list.length)));
  const y=roofs[0].list.map(q=>q.y1);
  assert.ok(Math.max(...y)-Math.min(...y)<1.6);
});
test('a ballpark mapped with its track: the soil lies inside the line, all between is lawn; the lawn is told to the ground',()=>{
  const lawn=rect(75,75,185,185),north=stand('n',rect(70,40,190,72)),stands=[north],bare=(x,z)=>x<79 || x>181 || z<79 || z>181;
  const tile={...world(stands),origin:{x:0,z:0},padded:[-8,-8,264,264],imagery:{ndvi:(x,z)=>bare(x,z)?0:.5,color:(x,z,out=[])=>{const c=bare(x,z)?[150,105,75]:[70,110,60];c.forEach((v,i)=>{out[i]=v;});return out;}}},pitch={id:'p',sport:'baseball',outer:lawn,box:box(lawn)};
  Object.assign(tile.vectors,{pitches:[pitch],nearBuildings:stands,ranges:[],barriers:[],landmarks:[],trees:[],roads:[],paths:[],parking:[],water:[],playgrounds:[],pools:[],buildings:[],courts:[],decks:[],floodlights:[],land:[]});tile.rawHeight=tile.height;
  const obs={home:[84,84],bx:Math.SQRT1_2,bz:Math.SQRT1_2,base:27.4,arc:29,foul:2,grass:true,sure:true},r=planRecreation({pads:[],diamonds:[{obs,pitch}],tracks:[],fields:[],playgrounds:[],pools:[],rinks:[],skates:[]},tile).recipes.find(r=>r.kind==='diamond');
  const on=(x,z)=>r.regions.filter(g=>insideShape(x,z,g)).length;
  assert.equal(on(130,183.8),1);assert.equal(on(130,181),0);
  assert.ok(insideShape(130,181,{outer:r.lawn.outer,holes:[]}));
});
test('a bowl dug into a hill keeps its seats over the ground, also between the rays',()=>{
  const tile=world([stand('n',rect(80,60,180,94))]),h=(x,z)=>100+(z<94?Math.max(0,94-z)*.42+.5*Math.sin(x*.9)*Math.min(1,(94-z)/6):0);tile.height=h;
  const s=survey(tile,(x,z)=>x>80 && x<180 && z>60 && z<94?1+(94-z)*.4:0);tile.lidar={venues:{[venuesOf(tile)[0].id]:s}};
  const sink=new Sink();buildVenues(sink,tile);
  const rows=sink.output().colliders.filter(c=>c.kind==='step'),under=rows.filter(c=>{const x=c.ring.reduce((t,q)=>t+q[0],0)/c.ring.length,z=c.ring.reduce((t,q)=>t+q[1],0)/c.ring.length;return h(x,z)>c.y1+.05;});
  assert.ok(rows.length>50);assert.equal(under.length,0,`${under.length} of ${rows.length}`);
});
test('no ground shows in the passage between two decks either, nor over any tread of a deep bowl nobody surveyed',()=>{
  const tile=world([stand('n',rect(70,20,190,94))]),h=(x,z)=>100+(z<94?Math.max(0,94-z)*.5+.8*Math.sin(x*.4)*Math.min(1,(94-z)/9):0);tile.height=h;
  const sink=new Sink();buildVenues(sink,tile);
  const rows=sink.output().colliders.filter(c=>c.kind==='step'),over=c=>{const x=c.ring.reduce((t,q)=>t+q[0],0)/c.ring.length,z=c.ring.reduce((t,q)=>t+q[1],0)/c.ring.length;return h(x,z)-c.y1;};
  assert.ok(rows.length>150);assert.ok(Math.max(...rows.map(over))<.02,String(Math.max(...rows.map(over))));
});
test('a horseshoe whose open end a large block of no known height fills has its last stand there; a tall one, a flat or a gap stays what it is',()=>{
  const U=[[40,50],[200,50],[200,85],[75,85],[75,165],[200,165],[200,200],[40,200]],ids=o=>venuesOf(world([stand('u',U),stand('e',rect(202,60,245,190),{stand:false,kind:'commercial',...o})]))[0].stands.map(b=>b.id).sort().join();
  assert.equal(ids({}),'e,u');assert.equal(ids({height:18}),'u');assert.equal(ids({kind:'apartments'}),'u');
  assert.equal(venuesOf(world([stand('n',rect(70,50,190,90)),stand('s',rect(70,160,190,200)),stand('e',rect(195,60,235,190),{stand:false,kind:'commercial'})]))[0].stands.length,2);
});
test('the block over the seats is closed at both ends, and its glass stays under its roof',()=>{
  const tile=world([stand('n',rect(60,56,200,94))]),s=survey(tile,(x,z)=>x>60 && x<200 && z>56 && z<94?z>72?1+(94-z)*.4:32:0);tile.lidar={venues:{[venuesOf(tile)[0].id]:s}};
  const sink=new Sink();buildVenues(sink,tile);
  const o=sink.output(),ends={w:0,e:0};
  for (const m of o.meshes.filter(m=>m.lod!=='near')) for (let i=0;i<m.index.length;i+=3) {
    const [a,b,c]=[0,1,2].map(j=>[0,1,2].map(q=>m.position[m.index[i+j]*3+q])),u=b.map((v,q)=>v-a[q]),v=c.map((w,q)=>w-a[q]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n),top=Math.max(a[1],b[1],c[1]);
    // Walls look away from the middle of the block, those of its two ends too.
    if (m.material==='bldgWall' && top>125) {const x=(a[0]+b[0]+c[0])/3-130,z=(a[2]+b[2]+c[2])/3-64;assert.ok(n[0]*x+n[2]*z>0,`${x} ${z}`);if (Math.abs(x)>40) ends[x<0?'w':'e']+=l/2;}
  }
  const glass=o.meshes.filter(m=>m.lod==='near').flatMap(m=>Array.from({length:m.position.length/3},(_,i)=>m.position[i*3+1])).filter(y=>y>116);
  assert.ok(glass.length && Math.min(...glass)>132-13,String(Math.min(...glass)));
  assert.ok(ends.w>100 && ends.e>100,JSON.stringify(ends));
});
test('a big bowl nobody surveyed has one press box, over the middle of a long side; a small stand has none',()=>{
  const v=venuesOf(world([stand('b',rect(20,30,240,220),{stand:false,kind:'',plain:true})]))[0],r=readVenue(v,null),box=r.strips.filter(s=>s.kind==='mass');
  assert.equal(box.length,1);
  const [x,z]=along(r.curve,(box[0].from+2)%r.curve.n,box[0].list[2].d0),seats=Math.max(...r.strips.filter(s=>s.kind==='seat').flatMap(s=>s.list.map(q=>q.y1)));
  assert.ok(Math.abs(x-130)<20 && (z<60 || z>190),`${x} ${z}`);assert.ok(box[0].list[0].y0>seats+4);
  assert.equal(readVenue(venuesOf(world([stand('n',rect(80,70,180,94))]))[0],null).strips.filter(s=>s.kind==='mass').length,0);
});
test('the plot about a closed arena, mapped in slices, is no ring of its own: the arena stays a building',()=>{
  const hall=stand('hall',rect(60,60,190,170),{kind:'stadium',name:'Civic Arena'}),slice=(x0,z0,x1,z1,name)=>({kind:'stadium',name,outer:rect(x0,z0,x1,z1),box:[x0,z0,x1,z1]}),none={pitches:[]};
  assert.equal(venuesOf(world([hall],{...none,grounds:[slice(60,172,190,230,'Civic Arena')]})).length,0);
  assert.equal(venuesOf(world([{...hall,name:''}],{...none,grounds:[slice(60,172,190,230,'Civic Arena'),slice(192,60,240,170,'Civic Arena')]})).length,0);
  // The ring of a rodeo ground with its stand beside it still is one.
  assert.equal(venuesOf(world([stand('n',rect(60,40,190,58))],{...none,grounds:[slice(60,60,190,140,'Rodeo')]})).length,1);
});
test('nothing is planted between a field and its stands; behind them and off an open side it may be',()=>{
  const court=courtOf(venuesOf(world([stand('n',rect(70,50,190,86))]))[0]).outer,on=(x,z)=>inside(x,z,court);
  assert.ok(on(130,130) && on(130,90) && on(100,88));assert.ok(!on(130,60) && !on(130,172));
});
test('past its margin a tile repeats the height at its edge: a venue that reaches farther stands on the wider survey',()=>{
  const tile=world([stand('n',rect(70,-30,190,86))]),real=(x,z)=>100+(z<86?(86-z)*.35:0);
  tile.padded=[-8,-8,264,264];tile.height=(x,z)=>real(x,Math.max(-8,z));tile.far=real;
  const sink=new Sink();buildVenues(sink,tile);
  const rows=sink.output().colliders.filter(c=>c.kind==='step'),far=rows.filter(c=>c.ring[0][1]<-12);
  assert.ok(far.length>10);assert.ok(rows.every(c=>c.y1>real(...[0,1].map(i=>c.ring.reduce((t,q)=>t+q[i],0)/c.ring.length))-.05));
});

test('the soil of a ballpark has the colour of its picture, infield and track each by itself; shade, seats and lawn do not count',()=>{
  const lawn=rect(75,75,185,185),north=stand('n',rect(70,40,190,72)),stands=[north],rim=(x,z)=>x<79 || x>181 || z<79 || z>181,skin=(x,z)=>Math.hypot(x-97,z-97)<36;
  const plan=paint=>{
    const tile={...world(stands),origin:{x:0,z:0},padded:[-8,-8,264,264],imagery:{ndvi:(x,z)=>rim(x,z) || skin(x,z)?0:.5,color:(x,z,out=[])=>{paint(x,z).forEach((v,i)=>{out[i]=v;});return out;}}},pitch={id:'p',sport:'baseball',outer:lawn,box:box(lawn)};
    Object.assign(tile.vectors,{pitches:[pitch],nearBuildings:stands,ranges:[],barriers:[],landmarks:[],trees:[],roads:[],paths:[],parking:[],water:[],playgrounds:[],pools:[],buildings:[],courts:[],decks:[],floodlights:[],land:[]});tile.rawHeight=tile.height;
    const obs={home:[84,84],bx:Math.SQRT1_2,bz:Math.SQRT1_2,base:27.4,arc:29,foul:2,grass:true,sure:true},r=planRecreation({pads:[],diamonds:[{obs,pitch}],tracks:[],fields:[],playgrounds:[],pools:[],rinks:[],skates:[]},tile).recipes.find(r=>r.kind==='diamond');
    return {infield:r.regions.find(g=>insideShape(114,114,g))?.finish,track:r.regions.find(g=>insideShape(130,183.8,g) || insideShape(130,73.5,g))?.finish};
  };
  const green=[70,110,60],tan=[195,165,130],red=[172,131,110],a=plan((x,z)=>rim(x,z)?(x+z)%3<1?[150,146,140]:red:skin(x,z)?x<92?tan.map(v=>v*.45):tan:green);
  assert.equal(a.infield,'soil@195@165@130');assert.equal(a.track,'soil@172@131@110');
  assert.equal(plan(()=>green).track,'infield-red','a picture that shows no soil says nothing');
  const [t,q]=[a.infield,a.track].map(n=>finishOf(n).rgb),grey=finishOf('soil@120@120@120').rgb,wild=finishOf('soil@250@60@10').rgb;
  assert.ok(q[0]/q[1]>t[0]/t[1] && t[0]>q[0],'the track is redder and darker');
  for (const c of [t,q,grey,wild]) assert.ok(c[0]>c[1]*1.1 && c[1]>c[2]*1.2 && c[0]/c[1]<2.4,`${c}`);
});
test('where nobody surveyed, a house behind the seats does not make a stand of twice the height',()=>{
  // The outline runs 14 m farther back over 16 m of its 220.
  const read=o=>readVenue(venuesOf(world([stand('b',o,{stand:false,kind:'',plain:true})]))[0],null),top=(r,kind)=>Math.max(...r.strips.filter(s=>s.kind===kind).flatMap(s=>s.list.map(q=>q.y1)));
  const plain=read(rect(20,30,240,220)),r=read([[20,30],[240,30],[240,220],[138,220],[138,234],[122,234],[122,220],[20,220]]);
  assert.ok(Math.abs(top(r,'seat')-top(plain,'seat'))<1.5,`${top(r,'seat')} ${top(plain,'seat')}`);
  assert.ok(top(r,'mass')<top(plain,'mass')+1.5);
});

test('in a ballpark nobody surveyed the press house stands behind home, not where the outline is deepest',()=>{
  // Deepest in the east; home in the south-west corner of the field.
  const w=world([stand('b',[[20,30],[290,30],[290,220],[20,220]],{stand:false,kind:'',plain:true})]);for (const p of w.vectors.pitches) p.sport='baseball';
  const v=venuesOf(w)[0],[x0,,,z1]=v.field.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[1e9,1e9,-1e9,-1e9]),h=Math.SQRT1_2;
  const middle=plate=>{const r=readVenue(v,null,plate),s=r.strips.find(q=>q.kind==='mass'),q=s && r.curve.rays[(s.from+(s.list.length>>1))%r.curve.n];return q && [q.x,q.z];};
  const p=middle({x:x0+4,z:z1-4,bx:h,bz:-h});
  assert.ok(p && Math.hypot(p[0]-x0,p[1]-z1)<42,`${p} ${[x0,z1]}`);
});

test('two long outlines beside a football field are its bleachers, whatever the map calls them; a lone one is not',()=>{
  const row=(id,o)=>stand(id,o,{stand:false,kind:'',plain:true,height:4}),n=rect(95,82,165,92),s=rect(95,160,165,168);
  const both=venuesOf(world([row('n',n),row('s',s)]));
  assert.equal(both.length,1);assert.equal(both[0].stands.length,2);
  assert.equal(venuesOf(world([row('n',n)])).length,0);
  // Nor are two that stand across to it.
  assert.equal(venuesOf(world([row('n',rect(100,40,110,92)),row('s',rect(140,40,150,92))])).length,0);
  const w=world([row('n',n),row('s',s)]);for (const p of w.vectors.pitches) p.sport='american_football;soccer';
  assert.equal(venuesOf(w).length,1,'one field for two games');
});
test('small stands are open frames with a press box over the home side: no brick, no gates, nothing solid under the rows',()=>{
  const row=(id,o)=>stand(id,o,{stand:false,kind:'',plain:true,height:4}),sink=new Sink();
  buildVenues(sink,{...world([row('n',rect(85,80,175,92)),row('s',rect(105,160,155,166))])});
  const o=sink.output();
  assert.ok(!o.meshes.some(m=>/bldgWall|bldgFacade/.test(m.material)),o.meshes.map(m=>m.material).join());
  assert.ok(o.colliders.some(c=>c.kind==='building' && c.y1-c.y0>2 && c.y0>103),'the box stands over the rows');
  assert.ok(!o.colliders.some(c=>c.kind==='building' && c.y0<100.2 && c.y1>103.5),'one can walk under it');
});

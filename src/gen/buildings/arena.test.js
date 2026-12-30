import test from 'node:test';
import assert from 'node:assert/strict';
import {archAt,archOver,hallFittings,hallIn,hallWall,planHall,shut} from './arena.js';
import {rakeOf,stadiumParts} from './parts-stadium.js';
import {area,inside} from './poly.js';
import {ringEdges} from './flat.js';
import {openRuns,sidesOf} from './arena-sides.js';
import {Sink} from './mesh.js';
import {hashString} from '../../core/rng.js';
import {regionAt} from '../../core/region.js';

const rect=(cx,cz,w,d)=>[[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx+w/2,cz+d/2],[cx-w/2,cz+d/2]];
const solid=(ring,y1)=>{const xs=ring.map(q=>q[0]),zs=ring.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
  return {id:'s0',ring,holes:[],y0:0,y1,rh:0,shape:'flat',area:Math.abs(area(ring)),span:Math.min(w,d),length:Math.max(w,d),box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};};
const survey=height=>{const cols=74,rows=60,y=new Float32Array(cols*rows);for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y[j*cols+i]=100+height(-111+(i+.5)*3,-90+(j+.5)*3);return {ground:100,cells:{x0:-111,z0:-90,step:3,cols,rows,y}};};
const OUT=rect(0,0,130,110),within=(x,z,w,d)=>Math.abs(x)<w/2 && Math.abs(z)<d/2;
const tiled=(more={})=>({vectors:{pitches:[],paths:[],roads:[],nearBuildings:[],...more},imagery:null,height:()=>0});
const place=(obs,year=0)=>({id:'a',b:{id:'a',kind:'stadium',name:'Example Arena',outer:OUT,area:14300,holes:[]},f:{seed:4,year},obs});
const steps=survey((x,z)=>within(x,z,90,72)?22:within(x,z,130,110)?9:NaN);

test('a high hall is read out of the lower rooms about it, as a plain plan',()=>{
  const h=hallIn(solid(OUT,20),steps);
  assert.ok(h && Math.abs(h.low-9)<.5 && Math.abs(h.high-22)<.5);
  assert.ok(h.ring.length<=28 && Math.abs(Math.abs(area(h.ring))-90*72)<900,`${area(h.ring)}`);
  assert.equal(hallIn(solid(OUT,20),survey((x,z)=>within(x,z,130,110)?18:NaN)),null,'one level is one hall');
  assert.equal(hallIn(solid(OUT,20),survey((x,z)=>{const d=Math.max(Math.abs(x)/65,Math.abs(z)/55);return d<.4?0:d<1?(d-.4)*40:NaN;})),null,'a bowl is no hall');
});
test('built over from wall to wall is closed; a field in the middle is not',()=>{
  assert.ok(shut(solid(OUT,20),survey(()=>18)));
  assert.ok(!shut(solid(OUT,20),survey((x,z)=>within(x,z,60,40)?0:18)));
});
test('the entrance stands where a walk arrives, before the wall; the dock on another side',()=>{
  const s=solid(OUT,20),tile=tiled({paths:[{id:'w',kind:'footway',cls:'footway',width:3,points:[[0,140],[0,90],[0,56]]}],roads:[{id:'r',cls:'residential',points:[[-200,-75],[200,-75]]}]}),p=place(steps,1995),hall=stadiumParts([s],p,tile);
  assert.ok(hall?.front && hall.why==='walk',hall?.why);
  assert.ok(hall.front.nz>.95 && Math.abs(hall.front.x)<8,'on the side of the walk');
  assert.ok(!inside(hall.front.x+hall.front.nx*hall.front.out,hall.front.z+hall.front.nz*hall.front.out,OUT));
  assert.ok(hall.dock && Math.abs(hall.dock.nz)<.1,'goods neither at the entrance nor on the street');
  const street=stadiumParts([solid(OUT,20)],p,tiled({roads:[{id:'r',cls:'residential',points:[[-200,-75],[200,-75]]}]}));
  assert.ok(street.why==='street' && street.front.nz<-.95,'no walk: it looks at the street');
});
test('its time chooses the cladding',()=>{
  const look=(year,seed=8)=>planHall({...place(null,year),f:{seed,year}},[solid(OUT,20)],tiled()).look;
  assert.equal(look(1950),'brick');assert.equal(look(1972),'concrete');assert.equal(look(2011),'glass');
});
test('an arched roof falls to its long sides and its walls follow it; a dome is no arch',()=>{
  const ring=rect(0,0,130,70),arch=survey((x,z)=>within(x,z,130,70)?20-(z/35)**2*9:NaN),s=solid(ring,20),a=archOver(s,arch,1);
  assert.ok(a && Math.abs(a.high-20)<1 && Math.abs(a.low-11)<2,JSON.stringify(a));
  assert.ok(archAt(a,40,0)>archAt(a,40,34)+6 && Math.abs(archAt(a,-60,5)-archAt(a,60,5))<.01);
  assert.equal(archOver(solid(ring,20),survey((x,z)=>within(x,z,130,70)?20-((z/35)**2+(x/65)**2)*6:NaN),1),null);
  const p={...place(arch),b:{...place().b,outer:ring}};stadiumParts([s],p,tiled());
  assert.ok(s.seating.arch && s.ring.length>8);
  const at=rakeOf(s).at;let worst=0;
  s.ring.forEach((q,i)=>{const n=s.ring[(i+1)%s.ring.length];worst=Math.max(worst,Math.abs(at((q[0]+n[0])/2,(q[1]+n[1])/2)-(at(...q)+at(...n))/2));});
  assert.ok(worst<.3,`the wall leaves the roof by ${worst} m`);
});
test('a hall nobody surveyed stands as high as halls so wide do',()=>{
  const s=solid(OUT,7);stadiumParts([s],place(null),tiled());
  assert.ok(s.y1>18 && s.y1<28,`${s.y1}`);
});
test('entrance and dock hold together near and far, on level ground and on a slope',()=>{
  for (const year of [1950,1972,2011]) for (const slope of [0,.03]) {
    const tile={...tiled(),height:(x,z)=>z*slope},p=place(steps,year),s=solid(OUT,20),hall=stadiumParts([s],p,tile),top=[];
    for (const far of [false,true]) {
      const sink=new Sink();let y=-Infinity;
      for (const [n,k,f] of [['bldgFar','far',false],['bldgTrim']]) {const b=sink.buf(n,k,f);if (!b) continue;const v=b.vertex.bind(b);b.vertex=(x,h,z,...r)=>{assert.ok([x,h,z].every(Number.isFinite));y=Math.max(y,h);return v(x,h,z,...r);};if (b.trimFace) {const t=b.trimFace.bind(b);b.trimFace=(q,...r)=>{for (const c of q) {assert.ok(c.every(Number.isFinite));y=Math.max(y,c[1]);}return t(q,...r);};}}
      hallFittings(sink,p,hall,1,far,tile);top.push(y);
      assert.equal(sink.colliders.length>0,!far);
      assert.ok(sink.colliders.every(c=>c.y1>c.y0 && c.ring.flat().every(Number.isFinite)));
    }
    assert.ok(!Number.isFinite(top[0]) || Math.abs(top[0]-top[1])<1,`${year} ${top}`);
  }
});

test('sides that people come to are told from yards and alleys, and one long curve is one side',()=>{
  // A round front in the north on a street with a walk; a yard in the south; a wall 8 m off in the east.
  const arc=Array.from({length:13},(_,i)=>{const a=Math.PI+i/12*Math.PI;return [Math.cos(a)*60,-40+Math.sin(a)*22];}),ring=[...arc,[60,55],[-60,55]],r=area(ring)>0?ring:ring.slice().reverse();
  const line=(z,o)=>({points:[[-200,z],[200,z]],...o}),wall=[[68,-60],[90,-60],[90,60],[68,60]];
  const near=[{id:'w',outer:wall,area:2640,box:[68,-60,90,60]}];
  const s=sidesOf(ringEdges(r),r,{roads:[line(-86,{cls:'primary'}),line(64,{cls:'service'})],paths:[line(-74,{cls:'footway'})],nearBuildings:near}),runs=openRuns(s);
  assert.equal(runs.length,1,runs.map(q=>`${q.len} ${q.mid.x} ${q.mid.z}`).join());
  assert.ok(runs[0].bent && runs[0].tall && runs[0].mid.nz<-.95 && Math.abs(runs[0].mid.x)<8);
  assert.ok(s.list.filter(q=>q.nz>.95).every(q=>q.open<.1),'the yard');
  assert.ok(s.list.filter(q=>q.nx>.95 && Math.abs(q.z)<25).every(q=>q.open<.55),'the alley');
});
test('glass and doors stand on every open side, none on the yard',()=>{
  const tile=tiled({roads:[{id:'n',cls:'primary',points:[[-200,-80],[200,-80]]},{id:'w',cls:'secondary',points:[[-90,-200],[-90,200]]},{id:'s',cls:'service',points:[[-200,64],[200,64]]}],paths:[{id:'a',cls:'footway',points:[[-200,-68],[200,-68]]},{id:'b',cls:'footway',points:[[-78,-200],[-78,200]]}]});
  const hall=planHall(place(null,2005),[solid(OUT,20)],tile);
  assert.ok(hall.front.nz<-.9 || hall.front.nx<-.9);
  assert.ok(hall.foot(0,-55,0,-1)>0 && hall.foot(-65,0,-1,0)>0 && hall.foot(0,55,0,1)<1);
  assert.ok(hall.doors.some(d=>d.nx*hall.front.nx+d.nz*hall.front.nz<.2) && hall.doors.every(d=>d.nz<.5),JSON.stringify(hall.doors));
  assert.ok(hall.walks.length>0 && hall.walks.flat(2).every(Number.isFinite));
});

const FRONT=tiled({roads:[{id:'n',cls:'primary',points:[[-200,-80],[200,-80]]}],paths:[{id:'a',cls:'footway',points:[[-200,-68],[200,-68]]}]});
/** Every polygon of the walls round a hall: {m (material), p (corners)}. */
const walled=(hall,s)=>{
  const out=[],sink=new Sink();
  for (const e of ringEdges(s.ring)) hallWall(sink,{s,e,s0:0,s1:e.len,y0:0,y1:s.y1,floor:0,seed:1,ground:true},hall);
  for (const m of sink.output().meshes) for (let i=0;i<m.index.length;i+=3) out.push({m:m.material,p:[0,1,2].map(k=>Array.from(m.position.slice(m.index[i+k]*3,m.index[i+k]*3+3)))});
  return out;
};
test('a front of glass runs through under a roof that hangs out over it, darker than the wall, without a gap at a corner',()=>{
  const s=solid(OUT,18),p={...place(null,2008),f:{seed:4,year:2008}},hall=planHall(p,[s],FRONT);
  assert.equal(hall.look,'glass');assert.equal(hall.glazed,'sheet');assert.ok(hall.eave.lean>2.4);
  const all=walled(hall,s),front=all.filter(q=>q.p.every(c=>Math.abs(c[2]+55)<1.2)),glass=front.filter(q=>q.m==='bldgFacade').flatMap(q=>q.p);
  assert.ok(Math.max(...glass.map(c=>c[1]))>15 && Math.min(...glass.map(c=>c[1]))<.1,'nearly from the ground to the eave');
  assert.ok(!front.some(q=>q.m==='bldgTrim' && Math.min(...q.p.map(c=>c[1]))<14),'no posts before it');
  const lum=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
  assert.ok(lum(hall.eave.colour)<lum(hall.skin.wall.colour)*.6);
  const L=hall.eave.lean;
  for (const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]) assert.ok(all.filter(q=>q.p.some(c=>Math.hypot(c[0]-x*(65+L),c[2]-z*(55+L))<.02)).length>=4,'both sides meet at the corner');
});
test('an arena on a campus of brick is of its brick, all of it or the foot under the glass; what the map says stands',()=>{
  const on=(seed,lat,lon,b={})=>{const p=place(null,1973);return planHall({...p,b:{...p.b,...b},f:{seed,year:1973,area:9000,fix:[0,0],region:regionAt(lat,lon),zone:{campus:'Some University'}}},[solid(OUT,18)],FRONT);};
  const brick=Array.from({length:40},(_,i)=>on(hashString(`b${i}`),44.3,-96.8)),plaster=Array.from({length:40},(_,i)=>on(hashString(`b${i}`),35,-106.8));
  assert.ok(brick.every(h=>h.look!=='concrete' && h.skin.name==='clay') && new Set(brick.map(h=>String(h.brick))).size===1);
  assert.ok(plaster.some(h=>h.look==='concrete'));
  assert.equal(on(7,44.3,-96.8,{facadeMaterial:'metal'}).skin.name,'silver');
});
test('a hall of a brick campus is brick on every side, most of each wall; glass stands at its entrance alone; a city arena is left as it was',()=>{
  const plan=(seed,year,campus)=>{const p=place(null,year);return planHall({...p,f:{seed,year,area:9000,fix:[0,0],region:regionAt(44.3,-96.8),zone:campus?{campus:'Some University'}:null}},[solid(OUT,18)],FRONT);};
  for (const year of [1955,1973,1995,2012]) for (let i=0;i<6;i++) {
    const hall=plan(hashString(`c${i}`),year,true),s=solid(OUT,18),sides={};
    assert.equal(hall.laid,year>2004?'panels':'piers');assert.equal(hall.eave,null);
    const sink=new Sink();
    for (const ground of [true,false]) for (const e of ringEdges(s.ring)) hallWall(sink,{s,e,s0:0,s1:e.len,y0:ground?0:18,y1:ground?18:30,floor:0,seed:1,ground},hall);
    for (const m of sink.output().meshes) if (m.material!=='bldgTrim') for (let i=0;i<m.index.length;i+=3) {
      const k=[0,1,2].map(j=>m.index[i+j]*3),[a,b,c]=k.map(j=>Array.from(m.position.slice(j,j+3))),u=b.map((v,j)=>v-a[j]),w=c.map((v,j)=>v-a[j]),X=(u[1]*w[2]-u[2]*w[1])/2,Z=(u[0]*w[1]-u[1]*w[0])/2,A=Math.hypot(X,Z),n=Math.abs(X)>Math.abs(Z)?X>0?'e':'w':Z>0?'s':'n';
      const q=sides[n]??={brick:0,all:0};q.all+=A;if (hall.brick.every((v,j)=>Math.abs(Math.sqrt(v)*255-m.color[k[0]+j])<2.5)) q.brick+=A;
    }
    assert.ok(Object.keys(sides).length===4 && Object.values(sides).every(q=>q.brick>q.all*.5),`${year} ${JSON.stringify(sides)}`);
    assert.ok(hall.foot(hall.front.x,hall.front.z,hall.front.nx,hall.front.nz)===2 && hall.foot(65,40,1,0)===0);
  }
  assert.ok([1973,1995,2012].every(year=>!plan(5,year,false).laid));
});
test('halls wear what the map says, else many things; glass comes in sheets, bands and over a closed foot',()=>{
  const hall=(seed,b={},year=0)=>{const p=place(null,year);return planHall({...p,b:{...p.b,...b},f:{seed,year}},[solid(OUT,18)],FRONT);},many=Array.from({length:200},(_,i)=>hall(hashString(`w${i}`)));
  assert.equal(hall(7,{facadeMaterial:'brick'}).skin.name,'clay');assert.equal(hall(7,{facadeColor:'#c0c0c0'}).skin.name,'silver');
  const count=f=>many.reduce((m,h)=>({...m,[f(h)]:(m[f(h)] ?? 0)+1}),{}),skins=count(h=>h.skin.name),glazed=count(h=>h.glazed);
  assert.ok(Object.keys(skins).length===5 && Math.max(...Object.values(skins))<110,JSON.stringify(skins));
  assert.ok(Object.keys(glazed).length===3 && glazed.sheet>glazed.raised,JSON.stringify(glazed));
});

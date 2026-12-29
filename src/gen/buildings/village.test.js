// The faults a player sees first, counted over an invented village: what one wall, one doorstep and one roof may not hold together.
// Read from the finished geometry, not from the ledger (claims.js), so that a kit that never asks the ledger is caught as well.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateBuildings,planBuildings} from './index.js';
import {OPEN} from './openings.js';
import {inside} from './poly.js';
import {regionAt} from '../../core/region.js';
import {rng} from '../../core/rng.js';
import {STRIDE} from '../../core/packets.js';

const NAME=Object.fromEntries(Object.entries(OPEN).map(([k,v])=>[v,k])),DOOR=/^(door|doorLite|sidelite|entrance|service|patio)$/,GARAGE=/^garage/;
const HANGS={bldgLamp:[.13,.26,.12],'home.letters':[.19,.16,.12],'home.hose':[.2,.25,.2],'home.dish':[.1,.1,.1]};
const PLACES=[[42,-83],[33.7,-84.4],[33.4,-112],[47.6,-122.3]];

/** Rows of what has a floor out of doors over another: three-deckers, houses for two families with a porch on either floor, flats along a gallery, balconies, motels. */
const STACKED=[
  {at:[42.3,-71.06],year:1910,kind:'apartments',w:7.8,d:14,every:11,height:9.6,levels:3},
  {at:[43.04,-87.95],year:1916,kind:'house',w:9.6,d:14,every:15,height:7.6,levels:2},
  {at:[33.9,-118.2],year:1962,kind:'apartments',w:42,d:11,every:58,height:6.4,levels:2},
  {at:[41.9,-87.9],year:1978,kind:'apartments',w:42,d:16,every:58,height:9.2,levels:3},
  {at:[35.1,-106.6],year:1964,kind:'motel',w:44,d:10,every:60,height:6.6,levels:2,trade:'motel'},
];
/** Four rows of homes on streets sixty metres apart, sheds and garages behind them, on ground that falls to the south-east. */
function village(k,slope,stacked=null) {
  const r=rng(77+k),buildings=[],add=(ring,kind,height,levels=0)=>{
    const a=(r()-.5)*.24,[cx,cz]=ring[0],outer=ring.map(([x,z])=>[cx+(x-cx)*Math.cos(a)-(z-cz)*Math.sin(a),cz+(x-cx)*Math.sin(a)+(z-cz)*Math.cos(a)]),xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]);
    buildings.push({id:'b'+buildings.length,outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],area:(Math.max(...xs)-Math.min(...xs))*(Math.max(...zs)-Math.min(...zs))*.8,part:false,height,minHeight:0,levels,kind});
  };
  if (stacked) for (let j=0;j<2;j++) for (const z of [10+j*60,50+j*60-stacked.d]) for (let x=6;x+stacked.w<250;x+=stacked.every) add([[x,z],[x+stacked.w,z],[x+stacked.w,z+stacked.d],[x,z+stacked.d]],stacked.kind,stacked.height,stacked.levels);
  else for (let j=0;j<4;j++) for (let i=0;i<10;i++) {
    const x=8+i*24+r()*3,z=14+j*60,w=9+r()*8,d=7+r()*5,n=w*(.35+r()*.3),b=2+r()*4,rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
    add(r()<.45?[[x,z],[x+w,z],[x+w,z+d],[x+n,z+d],[x+n,z+d+b],[x,z+d+b]]:rect(x,z,w,d),'house',r()<.5?4.5:7.5);
    if (r()<.6) add(rect(x+(r()<.5?0:w-6),z+d+b+7,r()<.5?6.2:3.2,r()<.7?6:2.8),r()<.6?'garage':'shed',3);
  }
  const none={},line=z=>({id:'r'+z,cls:'residential',service:'',points:[[-64,z],[320,z]],box:[-64,z,320,z],bridge:false,level:0}),height=(x,z)=>100-x*slope-z*slope*.7;
  for (const q of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) none[q]=[];
  return {key:'0,0',tx:0,tz:0,bounds:[0,0,256,256],padded:[-64,-64,320,320],origin:{},seed:1,region:regionAt(...(stacked?.at ?? PLACES[k])),housing:{at:(x)=>({year:stacked?.year ?? [1922,1955,1978,2006][Math.floor(x/64)%4]})},
    vectors:{...none,buildings,nearBuildings:buildings,roads:[0,60,120,180,240].map(line)},imagery:null,rawHeight:height,height,surfaceAt:()=>'ground',clearance:()=>12,lidar:null};
}
/** Every pane with its place on the wall: x,z its middle, y its foot, r to the right seen from outside, n outward. */
function openings(meshes) {
  const out=[];
  for (const m of meshes) if (m.material==='bldgOpening') {
    const P=m.position,U=m.uv,X=m.extra.aOpen.array;
    for (let i=0;i<m.index.length;i+=6) {
      const [a,b,c]=[m.index[i],m.index[i+1],m.index[i+2]],w=X[a*4],h=X[a*4+1],du=U[b*2]-U[a*2],dv=U[c*2+1]-U[b*2+1];
      if (!(du>0 && dv>0)) continue;
      const rx=(P[b*3]-P[a*3])/du,rz=(P[b*3+2]-P[a*3+2])/du;
      if (Math.abs(Math.hypot(rx,rz)-1)>.05) continue;
      const t=w/2-U[a*2],k=NAME[Math.floor(X[a*4+2]/256)%32] ?? '';
      out.push({k,w,h,x:P[a*3]+rx*t,y:P[a*3+1]-U[a*2+1],z:P[a*3+2]+rz*t,rx,rz,nx:-rz,nz:rx,door:DOOR.test(k),garage:GARAGE.test(k)});
    }
  }
  return out;
}
const on=(a,b)=>a.nx*(b.nx ?? a.nx)+a.nz*(b.nz ?? a.nz)>.95 && Math.abs((b.x-a.x)*a.nx+(b.z-a.z)*a.nz)<.3?(b.x-a.x)*a.rx+(b.z-a.z)*a.rz:null;

function faults(tile) {
  const out=generateBuildings(tile),open=openings(out.meshes),count={doors:0,garages:0,windows:0,lamps:0,overlap:0,hung:0,drop:0,buried:0},seen=[],say=(k,q)=>{count[k]++;seen.push(`${k} ${q.k ?? q.kind} ${q.x.toFixed(1)},${q.z.toFixed(1)}`);};
  assert.deepEqual(out.meta.errors,[]);
  // Level ground made by the kits: colliders, and the tops of slabs, landings and ramps that have none.
  const floors=out.colliders.filter(c=>c.ring && /porch|stairs|deck/.test(c.kind)).map(c=>({ring:c.ring,at:()=>c.y1}));
  for (const m of out.meshes) if (/Trim|Detail/.test(m.material) && m.lod!=='far') for (let i=0,P=m.position;i<m.index.length;i+=3) {
    const v=[0,1,2].map(k=>m.index[i+k]*3),y=v.map(k=>P[k+1]);
    if (Math.max(...y)-Math.min(...y)>1.2) continue;
    const ring=v.map(k=>[P[k],P[k+2]]),[a,b,c]=ring,A=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
    // A ramp is as high as it is where one stands.
    if (Math.abs(A)>.15) floors.push({ring,at:(x,z)=>{const s=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(z-a[1]))/A,t=((b[0]-a[0])*(z-a[1])-(x-a[0])*(b[1]-a[1]))/A;return y[0]+(y[1]-y[0])*s+(y[2]-y[0])*t;}});
  }
  open.forEach((a,i)=>{
    if (a.k!=='louver') count[a.garage?'garages':a.door?'doors':'windows']++;
    for (let j=i+1;j<open.length;j++) {
      const b=open[j],s=Math.abs(b.x-a.x)<8 && Math.abs(b.z-a.z)<8?on(a,b):null;
      if (s!==null && (a.w+b.w)/2-Math.abs(s)>.04 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.04) say('overlap',a);
    }
    if (a.k==='louver') return;
    const x=a.x+a.nx*.45,z=a.z+a.nz*.45,ground=tile.height(x,z);
    if (a.door || a.garage) {
      let floor=ground;
      for (const f of floors) if (Math.abs(f.ring[0][0]-x)<9 && Math.abs(f.ring[0][1]-z)<9 && inside(x,z,f.ring)) {const y=f.at(x,z);if (y<a.y+.2 && y>floor) floor=y;}
      if (a.y-floor>.45) say('drop',{...a,k:`${a.k} ${(a.y-floor).toFixed(2)}`});
      if (ground-a.y>.35) say('buried',a);
    } else if (ground-a.y>.1) say('buried',a);
  });
  for (const {kind,count:n,data} of out.instances) if (HANGS[kind]) for (let i=0;i<n;i++) {
    const l={kind,x:data[i*STRIDE],y:data[i*STRIDE+1],z:data[i*STRIDE+2]},[half,below,above]=HANGS[kind];
    count.lamps+=kind==='bldgLamp';
    for (const a of open) {const s=a.k!=='louver' && Math.abs(l.x-a.x)<5 && Math.abs(l.z-a.z)<5?on(a,l):null;if (s!==null && Math.abs(s)<a.w/2+half-.04 && l.y-below+.03<a.y+a.h && l.y+above-.03>a.y) say('hung',l);}
  }
  return {count,seen};
}

/**
 * Every flight of steps: how high its head stands over the ground, how much room is over it, and the doors it runs across. -> [{deck,high,room,door}]
 * deck: whether it is the stair of a deck or of a long gallery, which are as high as they are.
 */
function flights(tile,trade) {
  tile.buildingPlan=planBuildings(tile);
  if (trade) for (const p of tile.buildingPlan.buildings) p.trade=trade;
  const out=generateBuildings(tile),doors=openings(out.meshes).filter(q=>q.door || q.garage),flat=[],list=[];
  assert.deepEqual(out.meta.errors,[]);
  for (const m of out.meshes) if (/Trim|Detail|Roof/.test(m.material) && m.lod!=='far') for (let i=0,P=m.position;i<m.index.length;i+=3) {
    const v=[0,1,2].map(k=>m.index[i+k]*3);
    if (Math.max(...v.map(k=>P[k+1]))-Math.min(...v.map(k=>P[k+1]))<.05) flat.push({ring:v.map(k=>[P[k],P[k+2]]),y:P[v[0]+1]});
  }
  const mid=ring=>[(ring[0][0]+ring[2][0])/2,(ring[0][1]+ring[2][1])/2];
  const long=out.colliders.filter(c=>c.kind==='porch' && c.ring && Math.hypot(c.ring[1][0]-c.ring[0][0],c.ring[1][1]-c.ring[0][1])>12);
  let last=null;
  out.colliders.forEach((c,i)=>{
    if (c.kind!=='stairs') {last=null;return;}
    const m=mid(c.ring),before=last?.at(-1);
    if (before && before.id===c.id && c.y1<before.y1 && Math.hypot(m[0]-before.m[0],m[1]-before.m[1])<1) last.push({...c,m});
    else {last=[{...c,m}];list.push({treads:last,landing:out.colliders[i-1]});}
  });
  return {upstairs:doors.filter(q=>q.y-tile.height(q.x,q.z)>2.4).length,kinds:out.meta.classes,flights:list.map(({treads,landing})=>{
    const [head,next]=treads,rise=next?head.y1-next.y1:.17,y=head.y1+rise,own=landing?.id===head.id && landing.ring?landing:null,parts=own?.kind==='porch' && Math.abs(own.y1-y)<.1?[own,...treads]:treads;
    const back=next?[2,3.5].map(k=>head.m.map((v,a)=>v+(v-next.m[a])*k)):[],over=flat.filter(q=>q.y>y+.12 && q.y<y+1.9 && Math.abs(q.ring[0][0]-head.m[0])<60 && [head.m,...back].some(p=>inside(...p,q.ring))).map(q=>q.y-y);
    return {id:head.id,deck:own?.kind==='deck' || long.some(c=>c.id===head.id && Math.abs(c.y1-y)<.1),high:y-tile.height(...head.m),room:Math.min(9,...over),
      door:doors.some(q=>parts.some(t=>t.y1>q.y+.3 && t.y0<q.y+1.9 && [.3,.7,1.2].some(o=>[-.3,0,.3].some(s=>inside(q.x+q.rx*s*q.w+q.nx*o,q.z+q.rz*s*q.w+q.nz*o,t.ring)))))};
  })};
}

test('no flight of steps goes up to an upper floor, ends under one, or stands before another door',()=>{
  let upstairs=0,all=0;
  for (const s of STACKED) for (const slope of [0,.05]) {
    // (A porch on a slope stands higher at its front; a storey is 2.6 m and more.)
    const got=flights(village(0,slope,s),s.trade),what=`${s.kind} ${s.year} on ${slope}`;
    if (process.env.SHOW) console.log(what,got.upstairs,got.flights.length,Object.entries(got.kinds).map(([k,v])=>`${k} ${v.count}`).join(),got.flights.filter(f=>!f.deck && f.high>1.75 || f.room<1.9 || f.door).slice(0,4).map(f=>JSON.stringify(f)).join('\n'));
    upstairs+=got.upstairs;all+=got.flights.length;
    assert.ok(got.upstairs>9,`${what}: doors upstairs`);
    assert.deepEqual(got.flights.filter(f=>!f.deck && f.high>(slope?2.4:1.75)),[],`${what}: high`);
    assert.deepEqual(got.flights.filter(f=>f.room<1.9),[],`${what}: under a floor`);
    assert.deepEqual(got.flights.filter(f=>f.door),[],`${what}: before a door`);
  }
  assert.ok(upstairs>400 && all>150,`${upstairs} ${all}`);
});

test('over a village on a slope no opening stands in another, nothing hangs on glass, and every door has a floor',()=>{
  const all={},seen=[];
  for (let k=0;k<PLACES.length;k++) for (const slope of [0,.05]) {const f=faults(village(k,slope));seen.push(...f.seen);for (const n in f.count) all[n]=(all[n] ?? 0)+f.count[n];}
  if (process.env.SHOW) console.log(all,seen.slice(0,40));
  // As many as there were: a fault is cured by moving a piece, not by leaving it out.
  assert.ok(all.doors>400 && all.garages>120 && all.windows>3000 && all.lamps>300,JSON.stringify(all));
  assert.equal(all.overlap,0,seen.filter(s=>s.startsWith('overlap')).join('; '));
  assert.equal(all.hung,0,seen.filter(s=>s.startsWith('hung')).join('; '));
  assert.ok(all.drop<=(all.doors+all.garages)*.01,seen.filter(s=>s.startsWith('drop')).join('; '));
  assert.ok(all.buried<=(all.doors+all.garages)*.01,seen.filter(s=>s.startsWith('buried')).join('; '));
});

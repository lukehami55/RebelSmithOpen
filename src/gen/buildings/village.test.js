// The faults a player sees first, counted over an invented village: what one wall, one doorstep and one roof may not hold together.
// Read from the finished geometry, not from the ledger (claims.js), so that a kit that never asks the ledger is caught as well.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateBuildings} from './index.js';
import {OPEN} from './openings.js';
import {inside} from './poly.js';
import {regionAt} from '../../core/region.js';
import {rng} from '../../core/rng.js';
import {STRIDE} from '../../core/packets.js';

const NAME=Object.fromEntries(Object.entries(OPEN).map(([k,v])=>[v,k])),DOOR=/^(door|doorLite|sidelite|entrance|service|patio)$/,GARAGE=/^garage/;
const HANGS={bldgLamp:[.13,.26,.12],'home.letters':[.19,.16,.12],'home.hose':[.2,.25,.2],'home.dish':[.1,.1,.1]};
const PLACES=[[42,-83],[33.7,-84.4],[33.4,-112],[47.6,-122.3]];

/** Four rows of homes on streets sixty metres apart, sheds and garages behind them, on ground that falls to the south-east. */
function village(k,slope) {
  const r=rng(77+k),buildings=[],add=(ring,kind,height)=>{
    const a=(r()-.5)*.24,[cx,cz]=ring[0],outer=ring.map(([x,z])=>[cx+(x-cx)*Math.cos(a)-(z-cz)*Math.sin(a),cz+(x-cx)*Math.sin(a)+(z-cz)*Math.cos(a)]),xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]);
    buildings.push({id:'b'+buildings.length,outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],area:(Math.max(...xs)-Math.min(...xs))*(Math.max(...zs)-Math.min(...zs))*.8,part:false,height,minHeight:0,levels:0,kind});
  };
  for (let j=0;j<4;j++) for (let i=0;i<10;i++) {
    const x=8+i*24+r()*3,z=14+j*60,w=9+r()*8,d=7+r()*5,n=w*(.35+r()*.3),b=2+r()*4,rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
    add(r()<.45?[[x,z],[x+w,z],[x+w,z+d],[x+n,z+d],[x+n,z+d+b],[x,z+d+b]]:rect(x,z,w,d),'house',r()<.5?4.5:7.5);
    if (r()<.6) add(rect(x+(r()<.5?0:w-6),z+d+b+7,r()<.5?6.2:3.2,r()<.7?6:2.8),r()<.6?'garage':'shed',3);
  }
  const none={},line=z=>({id:'r'+z,cls:'residential',service:'',points:[[-64,z],[320,z]],box:[-64,z,320,z],bridge:false,level:0}),height=(x,z)=>100-x*slope-z*slope*.7;
  for (const q of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) none[q]=[];
  return {key:'0,0',tx:0,tz:0,bounds:[0,0,256,256],padded:[-64,-64,320,320],origin:{},seed:1,region:regionAt(...PLACES[k]),housing:{at:(x)=>({year:[1922,1955,1978,2006][Math.floor(x/64)%4]})},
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

test('over a village on a slope no opening stands in another, nothing hangs on glass, and every door has a floor',()=>{
  const all={},seen=[];
  for (let k=0;k<PLACES.length;k++) for (const slope of [0,.09]) {const f=faults(village(k,slope));seen.push(...f.seen);for (const n in f.count) all[n]=(all[n] ?? 0)+f.count[n];}
  if (process.env.SHOW) console.log(all,seen.slice(0,40));
  // As many as there were: a fault is cured by moving a piece, not by leaving it out.
  assert.ok(all.doors>400 && all.garages>120 && all.windows>3000 && all.lamps>300,JSON.stringify(all));
  assert.equal(all.overlap,0,seen.filter(s=>s.startsWith('overlap')).join('; '));
  assert.equal(all.hung,0,seen.filter(s=>s.startsWith('hung')).join('; '));
  assert.ok(all.drop<=(all.doors+all.garages)*.01,seen.filter(s=>s.startsWith('drop')).join('; '));
  assert.ok(all.buried<=(all.doors+all.garages)*.01,seen.filter(s=>s.startsWith('buried')).join('; '));
});

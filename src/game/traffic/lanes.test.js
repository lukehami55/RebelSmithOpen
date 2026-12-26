import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {heal} from './heal.js';
import {World} from '../../world/world.js';
import {rng} from '../../core/rng.js';

// Tiles of a street grid as the world merges them: lanes cut at the tile edges and joined by links from either side,
// junction links at the crossings, some lanes that stop short of the next (heal bridges them), an id a neighbour also
// sends, lanes too short to keep. The incremental index must equal the full rebuild after any sequence of tiles coming
// and going, refreshed after each or after several, with heal run as traffic runs it.
const T=256,B=64;
const hash=t=>{let h=2166136261;for (let i=0;i<t.length;i++) h=Math.imul(h^t.charCodeAt(i),16777619);return (h>>>0)/4294967296;};
const tileKey=(x,z)=>`${Math.floor(x/T)},${Math.floor(z/T)}`;
/** One tile's lanes and links. Crossings every B metres; a lane per direction between two crossings, owned by the tile of
 * its middle; at each crossing links from every lane in to the lanes out on the other arms (one junction), each owned by the
 * crossing's tile or the tile its lane in comes from, some by both. */
function tileOf(tx,tz,R) {
  const lanes=[],links=[],key=`${tx},${tz}`;
  const line=(a,b,n=6)=>Array.from({length:n+1},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,0]);
  const ARMS=[[1,0],[-1,0],[0,1],[0,-1]];
  // The lane leaving crossing (i,j) along arm d, and the lane coming into it from arm d.
  const out=(i,j,[dx,dz])=>{const ox=-dz*1.8,oz=dx*1.8,a=[i*B+dx*6+ox,j*B+dz*6+oz],b=[(i+dx)*B-dx*6+ox,(j+dz)*B-dz*6+oz];return {id:`L${i},${j}>${i+dx},${j+dz}`,a,b};};
  const into=(i,j,[dx,dz])=>out(i+dx,j+dz,[-dx,-dz]);
  for (let i=tx*T/B-1;i<=(tx+1)*T/B;i++) for (let j=tz*T/B-1;j<=(tz+1)*T/B;j++) for (const d of ARMS) {
    const L=out(i,j,d),short=hash(L.id)<.06;
    const mid=[(L.a[0]+L.b[0])/2,(L.a[1]+L.b[1])/2];
    if (tileKey(...mid)===key) {
      const end=short?[L.b[0]-d[0]*3,L.b[1]-d[1]*3]:L.b;
      lanes.push({id:L.id,points:hash(L.id+'p')<.02?[[...L.a,0]]:line(L.a,end),speed:R()<.3?20:12,width:3.4,cls:R()<.2?'secondary':'residential',
        control:R()<.3?'signal':R()<.2?'stop':'none',stopAt:B-14,minor:hash(L.id+'m')<.1,edge:`e${d[0]*2+d[1]}:${d[0]?j:i}`,signal:null,left:null,right:null});
    }
    // Links at crossing (i,j): from the lane in along arm d to each lane out on another arm.
    const In=into(i,j,d);
    if (hash(In.id)<.06) continue; // that lane stops short: nothing leaves it
    for (const e of ARMS) {
      if (e===d) continue;
      const O=out(i,j,e),turn=e[0]===-d[0] && e[1]===-d[1]?'s':d[0]*e[1]-d[1]*e[0]>0?'l':'r',id=`${In.id}|${O.id}`;
      if (turn==='l' && hash(id)<.3) continue;
      // Its owner: the crossing's tile, or the tile its lane in comes from; now and then both send it (set again in its place).
      const from=tileKey((In.a[0]+In.b[0])/2,(In.a[1]+In.b[1])/2),at=tileKey(i*B,j*B),h=hash(id+'o');
      if (h<.25?from===key:at===key || h>.85 && from===key) links.push({id,from:In.id,to:O.id,points:line(In.b,O.a,3),speed:turn==='s'?12:6,width:3.4,junction:`J${i},${j}`,turn});
    }
  }
  // An id a neighbour sends too.
  if (R()<.3) lanes.push({id:'shared',points:line([tx*T+5,tz*T+5],[tx*T+40,tz*T+5]),speed:10,width:3,next:[]});
  return {key,tx,tz,meta:{lanes,links,walks:[]}};
}
function bare() {
  const w=Object.create(World.prototype);
  return Object.assign(w,{tiles:new Map(),openLanes:new Map(),joints:new Map(),ends:new Map(),linked:0,network:{lanes:[],links:[],walks:[],byId:new Map(),version:0},tileAt:()=>null});
}
/** Everything that can steer a car; each lane object is named by its id and which object of that id it is. */
function snapshot(index,names) {
  const tok=l=>{
    if (!l) return null;
    if (l.temp) return 'gap:'+l.id;
    let seen=names.get(l.id);
    if (!seen) names.set(l.id,seen=[]);
    let k=seen.indexOf(l);
    if (k<0) {k=seen.length;seen.push(l);}
    return l.id+'#'+k;
  };
  // Junction rules as a driver would get them now: a kept answer must be the one worked out afresh.
  const lanes=index.list.map(l=>[tok(l),l.raw.id,l.nextLanes.map(tok),l.prevLanes.map(tok),l.isLink?index.conflicts(l).map(c=>[tok(c.link),c.merge]):null,l.bridged===l.raw.next,l.points===l.raw.points]);
  const ids=[...index.byId].map(([id,l])=>[id,tok(l)]).sort((a,b)=>a[0]<b[0]?-1:1);
  const cells=[];
  for (let x=-2;x<18;x++) for (let z=-2;z<18;z++) {const s=[...index.nearby(x*64+32,z*64+32,1)].map(tok);if (s.length) cells.push([x,z,s]);}
  const junctions=[...index.junctions].map(([j,l])=>[j,l.map(tok)]).sort((a,b)=>a[0]<b[0]?-1:1);
  return {lanes,ids,cells,junctions,rebuilt:index.rebuilt};
}

for (const seed of [1,2,3,4]) test(`incremental lane index equals the full rebuild (seed ${seed})`,()=>{
  const R=rng(seed),grid=[];
  for (let tx=0;tx<4;tx++) for (let tz=0;tz<4;tz++) grid.push([tx,tz]);
  const w=bare(),A=createLaneIndex(),B=createLaneIndex({full:true}),nA=new Map(),nB=new Map(),here=new Map();
  let healedA=0,healedB=0,steps=0;
  for (let step=0;step<70;step++) {
    // One or more tiles come or go, then the index looks (as at a tile, or at the next frame).
    const n=R()<.7?1:1+Math.floor(R()*3);
    for (let k=0;k<n;k++) {
      const [tx,tz]=grid[Math.floor(R()*grid.length)],key=`${tx},${tz}`;
      if (here.has(key) && R()<.15) {const t=here.get(key);w.unmergeLanes(t);w.mergeLanes(t);} // out and back before the index looks
      else if (here.has(key) && R()<.55) {w.unmergeLanes(here.get(key));here.delete(key);}
      else if (!here.has(key)) {
        // A tile from the shelf comes back as it was; otherwise it is made again.
        const t=here.get('shelf'+key) && R()<.5?here.get('shelf'+key):tileOf(tx,tz,rng(seed*1000+tx*10+tz+step*7919));
        w.mergeLanes(t);here.set(key,t);here.set('shelf'+key,t);
      }
    }
    if (R()<.1) w.network.version++; // a refresh with nothing changed still lets heal's bridges go
    A.refresh(w.network);B.refresh(w.network);
    healedA+=heal(A);healedB+=heal(B);
    assert.deepEqual(snapshot(A,nA),snapshot(B,nB),`step ${step}`);
    assert.equal(healedA,healedB);
    steps++;
  }
  assert.ok(healedB>0,'heal bridged something');
  assert.equal(steps,70);
});

test('a refresh that changes nothing costs nothing',()=>{
  const w=bare(),A=createLaneIndex();
  w.mergeLanes(tileOf(0,0,rng(9)));
  assert.equal(A.refresh(w.network),true);
  assert.equal(A.refresh(w.network),false);
});

test('a position along a lane is the binary search\'s, whatever was asked before',()=>{
  const index=createLaneIndex(),R=rng(17);
  // The old lookup, searched from scratch every time.
  const ref=(lane,s)=>{const {cum,points}=lane;let lo=0,hi=cum.length-1;while (hi-lo>1) {const m=lo+hi>>1;if (cum[m]<=s) lo=m; else hi=m;}
    const a=points[lo],b=points[hi],d=cum[hi]-cum[lo] || 1,t=(s-cum[lo])/d;return [a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t,(b[0]-a[0])/d,lo];};
  for (let k=0;k<60;k++) {
    // Some points repeated (segments of no length), a few lanes of two points only.
    const pts=[[0,0,0]],n=2+Math.floor(R()*(k%5?20:1));
    for (let i=1;i<n;i++) {const p=pts[i-1];pts.push(R()<.15?[...p]:[p[0]+R()*9,0,p[2]+R()*4-2]);}
    const lane=index.prepare({id:'t'+k,points:pts,speed:12,next:[]}),out={};
    for (let q=0;q<200;q++) {
      // Walked forward, jumped about, off either end, not a number.
      const s=q%50===0?NaN:R()<.6?(q*.7)%(lane.length+8)-4:R()*(lane.length+10)-5;
      index.at(lane,s,out);
      const [x,z,dx,lo]=ref(lane,s);
      assert.ok(Object.is(out.x,x) && Object.is(out.z,z) && Object.is(out.dx,dx) && out.i===lo,`lane ${k} s ${s}`);
    }
  }
});

test('a link that came before the lane it runs into is joined to it when that lane comes',()=>{
  // Tile 1 has lane a and the link from a into b; b comes with tile 2. The world gives the link a new next when b comes.
  const line=(x0,x1)=>[[x0,0,0],[x1,0,0]];
  const t1={key:'1',meta:{lanes:[{id:'a',points:line(0,40),speed:12,width:3}],links:[{id:'a|b',from:'a',to:'b',points:line(40,46),speed:8,width:3,junction:'J'}],walks:[]}};
  const t2={key:'2',meta:{lanes:[{id:'b',points:line(46,90),speed:12,width:3}],links:[],walks:[]}};
  for (const full of [false,true]) {
    const w=bare(),index=createLaneIndex({full});
    w.mergeLanes(t1);index.refresh(w.network);
    assert.deepEqual(index.byId.get('a|b').nextLanes,[]);
    w.mergeLanes(t2);index.refresh(w.network);
    assert.equal(index.byId.get('a|b').nextLanes[0],index.byId.get('b'),full?'full':'incremental');
    assert.deepEqual(index.byId.get('b').prevLanes,[index.byId.get('a|b')]);
    // And let go when b goes again.
    w.unmergeLanes(t2);index.refresh(w.network);
    assert.deepEqual(index.byId.get('a|b').nextLanes,[]);
  }
});

test('a bridge heal made stands while both its ends do, and is made again when its far end comes back',()=>{
  const line=(x0,x1,z=0)=>[[x0,z,0],[(x0+x1)/2,z,0],[x1,z,0]]; // as tiles draw them: x, z, height
  // p stops 4 m short of q: nothing in the map joins them. Another street far off comes and goes.
  const near={key:'1',meta:{lanes:[{id:'p',points:line(0,40),speed:12,width:3,edge:'e1'}],links:[],walks:[]}};
  const on={key:'2',meta:{lanes:[{id:'q',points:line(44,90),speed:12,width:3,edge:'e2'}],links:[],walks:[]}};
  const far={key:'3',meta:{lanes:[{id:'r',points:line(1000,1060,500),speed:12,width:3,edge:'e3'}],links:[],walks:[]}};
  for (const full of [false,true]) {
    const w=bare(),index=createLaneIndex({full}),step=()=>{index.refresh(w.network);return heal(index);};
    w.mergeLanes(near);w.mergeLanes(on);
    assert.equal(step(),1);
    const p=()=>index.byId.get('p'),q=()=>index.byId.get('q'),bridge=p().nextLanes[0];
    assert.ok(bridge.temp && bridge.nextLanes[0]===q());
    // Something else comes: the same bridge still carries p into q.
    w.mergeLanes(far);step();
    assert.equal(p().nextLanes[0],bridge,full?'full':'incremental');
    assert.ok(q().prevLanes.includes(bridge));
    // q goes: the bridge goes with it. q comes back: p is bridged to it again.
    w.unmergeLanes(on);step();
    assert.deepEqual(p().nextLanes,[]);
    w.mergeLanes(on);assert.equal(step(),1);
    assert.ok(p().nextLanes[0].temp && p().nextLanes[0].nextLanes[0]===q());
  }
});

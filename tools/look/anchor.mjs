// Same place, same look, from any start. Opens the game at three start points near one place (the place itself,
// 37 m off and 913 m off), carries every tile decision around the place into one frame fixed on the Earth, and
// counts what differs: instances (kind, position, yaw, size, variant, tint), mesh vertex colours, uvs and extras,
// collider ids, decide() records.
// node tools/look/anchor.mjs --at lat,lon --dist work/p4-x/dist --nobuild [--radius 220] [--out FILE.json] [--offsets 37,913] [--dir .6,.8]
import {writeFile} from 'node:fs/promises';
import {arg,launch,openGame} from './lib.mjs';
import {computeWorldOrigin,toWorld} from '../../src/data/geography.js';

const at=arg('at','45.0372,-93.4174').split(',').map(Number),radius=Number(arg('radius','220'));
const offsets=arg('offsets','37,913').split(',').map(Number);

// In the page: everything decided near (xP,zP), carried into the place's own frame by the affine map (x-xP)*ax.
function dump({xP,zP,ax,az,R}) {
  const r=window.rebel,w=r.world,TILE=256,inst=[],verts=[],coll=[],dec={},tiles=[];
  const local=(x,z)=>[(x-xP)*ax,(z-zP)*az],near=(X,Z)=>X*X+Z*Z<=R*R;
  const hit=(x,z)=>{let h=Math.imul(Math.round(x*10),374761393)^Math.imul(Math.round(z*10),668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)%12===0;};
  for (const t of w.tiles.values()) {
    const [X0,Z0]=local(t.tx*TILE,t.tz*TILE),[X1,Z1]=local((t.tx+1)*TILE,(t.tz+1)*TILE);
    if (Math.hypot(Math.max(X0,0,-X1),Math.max(Z0,0,-Z1))>R) continue;
    tiles.push([X0,Z0,X1,Z1]);
    for (const p of t.instances) for (let k=0;k<p.count;k++) {
      const d=p.data,o=k*12,[X,Z]=local(d[o],d[o+2]);
      if (near(X,Z)) inst.push([p.kind,X,Z,d[o+1],...Array.from(d.subarray(o+3,o+12))]);
    }
    for (const p of t.packets) {
      if (!p.position) continue;
      const P=p.position,n=P.length/3,ex=Object.entries(p.extra ?? {});
      for (let i=0;i<n;i++) {
        const [X,Z]=local(P[i*3],P[i*3+2]);
        if (!near(X,Z) || !hit(X,Z)) continue;
        const v=[];
        if (p.color) v.push('c',p.color[i*3],p.color[i*3+1],p.color[i*3+2]);
        if (p.uv) v.push('u',p.uv[i*2],p.uv[i*2+1]);
        // Extras that hold a world position (a porch bulb) are places, not choices.
        for (const [name,{array,itemSize}] of ex) if (name!=='aPorchBulb') {v.push(name);for (let j=0;j<itemSize;j++) v.push(array[i*itemSize+j]);}
        verts.push([p.material,X,Z,P[i*3+1],v]);
      }
    }
    for (const c of t.colliders ?? []) {
      let x=c.x,z=c.z;
      if (c.ring?.length) {x=0;z=0;for (const q of c.ring) {x+=q[0];z+=q[1];}x/=c.ring.length;z/=c.ring.length;}
      if (!Number.isFinite(x)) continue;
      const [X,Z]=local(x,z);
      if (near(X,Z)) coll.push([String(c.id ?? ''),c.kind ?? c.type ?? '',X,Z]);
    }
    for (const [k,v] of Object.entries(t.meta?.decisions ?? t.decisions ?? {})) dec[k]=JSON.stringify(v);
  }
  return {inst,verts,coll,dec,tiles};
}

async function loadFrom(session,start) {
  const place=computeWorldOrigin(at[0],at[1]);
  const {page,logs}=await openGame(session,start,{settle:240});
  // The page's own frame (its origin need not be the start: see world frame in work/p4-contracts.md); go() is measured from home.
  const {origin,home}=await page.evaluate(()=>({origin:window.rebel.world.origin,home:window.rebel.home ?? {x:0,z:0}}));
  const [xP,zP]=toWorld(at[0],at[1],origin);
  const ax=place.mPerDegLon/origin.mPerDegLon,az=place.mPerDegLat/origin.mPerDegLat;
  console.log('start',start.map(v=>v.toFixed(5)).join(','),'origin',origin.centerLat.toFixed(6),origin.centerLon.toFixed(6),'home',home.x.toFixed(1),home.z.toFixed(1));
  await page.evaluate(([x,z])=>window.rebel.go(x,z,180,0,-60),[xP-home.x,zP-home.z]);
  await page.waitForFunction(([x,z,R])=>{
    const w=window.rebel.world;
    for (const key of w.needed(x,z)) {
      const [tx,tz]=key.split(',').map(Number),gap=Math.hypot(Math.max(tx*256-x,0,x-(tx+1)*256),Math.max(tz*256-z,0,z-(tz+1)*256));
      if (gap<=R+20 && !w.tiles.has(key)) return false;
    }
    return true;
  },[xP,zP,radius],{timeout:300000,polling:1000}).catch(()=>logs.add('not all tiles'));
  await page.waitForTimeout(1500);
  const out=await page.evaluate(dump,{xP,zP,ax,az,R:radius});
  await page.close();
  return {...out,origin:[origin.centerLat,origin.centerLon],logs:[...logs].slice(0,6)};
}

const covered=(tiles,X,Z)=>tiles.some(([a,b,c,d])=>X>=a+.5 && X<c-.5 && Z>=b+.5 && Z<d-.5);
const close=(a,b,t)=>Math.abs(a-b)<=t;
const turn=(a,b)=>{const d=Math.abs(((a-b)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);return d;};

/** Pairs items of one kind by position (nearest within tol) in two lists. */
function pair(A,B,key,tol) {
  const grid=new Map(),cell=v=>Math.floor(v/1);
  B.forEach((b,i)=>{const k=key(b)+'|'+cell(b[1])+','+cell(b[2]);(grid.get(k) ?? grid.set(k,[]).get(k)).push(i);});
  const used=new Set(),pairs=[],lostA=[];
  for (const a of A) {
    let best=-1,bd=tol;
    for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) for (const i of grid.get(key(a)+'|'+(cell(a[1])+dx)+','+(cell(a[2])+dz)) ?? []) {
      if (used.has(i)) continue;
      const d=Math.hypot(B[i][1]-a[1],B[i][2]-a[2]);
      if (d<bd) {bd=d;best=i;}
    }
    if (best<0) lostA.push(a);else {used.add(best);pairs.push([a,B[best]]);}
  }
  return {pairs,lostA,lostB:B.filter((_,i)=>!used.has(i))};
}

function compare(A,B) {
  const both=(X,Z)=>covered(A.tiles,X,Z) && covered(B.tiles,X,Z),out={instances:{},verts:{},colliders:{},decisions:{}},bump=(o,k,why)=>{(o[k] ??={n:0,why:{}}).n++;o[k].why[why]=(o[k].why[why] ?? 0)+1;};
  const ia=A.inst.filter(q=>both(q[1],q[2])),ib=B.inst.filter(q=>both(q[1],q[2]));
  const ip=pair(ia,ib,q=>q[0],.2);
  let same=0;
  for (const [a,b] of ip.pairs) {
    // a: kind,X,Z,y,yaw,sx,sy,sz,variant,r,g,b,extra
    const why=[];
    if (!close(a[3],b[3],.15)) why.push('height');
    if (turn(a[4],b[4])>.03) why.push('yaw');
    if (![5,6,7].every(i=>close(a[i],b[i],Math.max(.02,Math.abs(a[i])*.02)))) why.push('size');
    if (a[8]!==b[8]) why.push('variant');
    if (![9,10,11].every(i=>close(a[i],b[i],.02))) why.push('tint');
    if (!close(a[12],b[12],.02)) why.push('extra');
    if (why.length) bump(out.instances,a[0],why.join('+'));else same++;
  }
  for (const a of ip.lostA) bump(out.instances,a[0],'only-first');
  for (const b of ip.lostB) bump(out.instances,b[0],'only-second');
  // Vertices: matched by material and position (5 cm), compared by colour, uv phase and extras.
  const va=A.verts.filter(q=>both(q[1],q[2])),vb=B.verts.filter(q=>both(q[1],q[2]));
  const vp=pair(va.map(q=>[q[0]+'@'+Math.round(q[3]*10),q[1],q[2],q[4],q[3]]),vb.map(q=>[q[0]+'@'+Math.round(q[3]*10),q[1],q[2],q[4],q[3]]),q=>q[0],.05);
  let vsame=0,vmatched=0;
  for (const [a,b] of vp.pairs) {
    vmatched++;
    const x=a[3],y=b[3],why=[];
    let tag='';
    for (let i=0;i<Math.max(x.length,y.length);i++) {
      if (typeof x[i]==='string') {tag=x[i];if (x[i]!==y[i]) {why.push('layout');break;}continue;}
      const t=tag==='c'?6:tag==='u'?.02:.02;
      let d=Math.abs(x[i]-y[i]);
      if (tag==='u') d=Math.min(Math.abs(((x[i]-y[i])%1+1.5)%1-.5),d);
      if (!(d<=t) && !(Number.isNaN(x[i]) && Number.isNaN(y[i]))) {why.push(tag);}
    }
    const m=a[0].split('@')[0];
    if (why.length) bump(out.verts,m,[...new Set(why)].join('+'));else vsame++;
  }
  const lostV={};
  for (const a of vp.lostA) lostV[a[0].split('@')[0]]=(lostV[a[0].split('@')[0]] ?? 0)+1;
  // Colliders: matched by kind and centre, compared by id.
  const ca=A.coll.filter(q=>both(q[2],q[3])).map(q=>[q[1],q[2],q[3],q[0]]),cb=B.coll.filter(q=>both(q[2],q[3])).map(q=>[q[1],q[2],q[3],q[0]]);
  const cp=pair(ca,cb,q=>q[0],.2);
  let csame=0;
  for (const [a,b] of cp.pairs) if (a[3]!==b[3]) bump(out.colliders,a[0]+' '+(a[3].split(/[:@ ]/)[0] || '(none)'),'id');else csame++;
  for (const a of cp.lostA) bump(out.colliders,a[0],'only-first');
  for (const b of cp.lostB) bump(out.colliders,b[0],'only-second');
  // decide(): same key, other value; keys held by one only (a key with coordinates in it moves with the start).
  let dsame=0;
  for (const [k,v] of Object.entries(A.dec)) if (k in B.dec) {if (B.dec[k]!==v) bump(out.decisions,k.split('|')[0],'value');else dsame++;} else bump(out.decisions,k.split('|')[0],'only-first');
  for (const k of Object.keys(B.dec)) if (!(k in A.dec)) bump(out.decisions,k.split('|')[0],'only-second');
  const total=o=>Object.values(o).reduce((s,v)=>s+v.n,0);
  return {counts:{instances:total(out.instances),instancesSame:same,vertices:total(out.verts),verticesSame:vsame,verticesUnmatched:vp.lostA.length,colliders:total(out.colliders),collidersSame:csame,decisions:total(out.decisions),decisionsSame:dsame},
    ...out,unmatchedVertices:lostV};
}

const report={at,radius,runs:[]},again=arg('compare','');
if (again) {
  // Two dumps kept earlier (--keep): compare offline.
  const {readFileSync}=await import('node:fs'),fix=d=>{if (d.inst[0]?.length===14) d.inst=d.inst.map(q=>[q[0],q[1],q[2],q[3],...q.slice(5)]);return d;};
  const [A,B]=again.split(',').map(f=>fix(JSON.parse(readFileSync(f,'utf8'))));
  report.runs.push(show(compare(A,B),again));
} else {
const session=await launch({});
try {
  // --dir north,east: the way the other starts lie (default .6,.8).
  const [dn,de]=arg('dir','.6,.8').split(',').map(Number),place=computeWorldOrigin(at[0],at[1]),start=d=>[at[0]+d*dn/place.mPerDegLat,at[1]+d*de/place.mPerDegLon];
  const keep=arg('keep',''),base=await loadFrom(session,at);
  if (keep) await writeFile(`${keep}-0.json`,JSON.stringify(base));
  for (const d of offsets) {
    const other=await loadFrom(session,start(d));
    if (keep) await writeFile(`${keep}-${d}.json`,JSON.stringify(other));
    report.runs.push({offset:d,origins:[base.origin,other.origin],logs:[base.logs,other.logs],...show(compare(base,other),`offset ${d} m`)});
  }
} finally {await session.close();}
}
function show(result,name) {
  console.log(`${name}:`,JSON.stringify(result.counts));
  for (const [k,v] of Object.entries(result.instances).sort((a,b)=>b[1].n-a[1].n).slice(0,30)) console.log('  inst',k,v.n,JSON.stringify(v.why));
  for (const [k,v] of Object.entries(result.verts).sort((a,b)=>b[1].n-a[1].n).slice(0,20)) console.log('  vert',k,v.n,JSON.stringify(v.why));
  for (const [k,v] of Object.entries(result.colliders).sort((a,b)=>b[1].n-a[1].n).slice(0,15)) console.log('  coll',k,v.n,JSON.stringify(v.why));
  for (const [k,v] of Object.entries(result.decisions).sort((a,b)=>b[1].n-a[1].n).slice(0,12)) console.log('  dec ',k,v.n,JSON.stringify(v.why));
  return result;
}
const file=arg('out','');
if (file) await writeFile(file,JSON.stringify(report,null,1));

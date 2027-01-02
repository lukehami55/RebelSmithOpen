// What hits do to the world. Everything that stands is a building's shell, a tree, or a loose piece of some kit; pieces
// answer by their matter and their shape (world/matter.js), what they carried falls after them (world/support.js), and
// what is gone stays gone for the session, also when its tile leaves and returns (world/ledger.js). Costs are bounded.
import * as THREE from 'three';
import {collapse as removeTriangles,formOf,keyOf,lift,partTriangles,ringGap} from '../../world/destruction.js';
import {contacts,standing} from '../../world/support.js';
import {MATTER} from '../../world/matter.js';
import {createLedger} from '../../world/ledger.js';
import {speck} from '../../render/warm.js';
import {createHeap} from './heap.js';
import {createRubble} from './rubble.js';
import {PLAIN,createWreck} from './wreck.js';
import {createBodies,hideRow,reachOf,redraw} from './bodies.js';
import {createBursts} from './burst.js';
import {createPieces} from './pieces.js';
import {createBuildings,byMaterial} from './buildings.js';
import {createTrees} from './trees.js';
import {createFire} from './fire.js';
import {cutHole} from './walls.js';
import {createShells} from './shell.js';
import {members,panels} from './panels.js';
import {STRIDE} from '../../core/packets.js';
import {rng} from '../../core/rng.js';
import {SPANS,onSpan} from '../../gen/props/spans.js';
import {clamp} from '../core/math.js';
import {blastFalloff} from '../combat/weapon.js';
import {note,noting} from '../../world/undo.js';
import {createUndo} from './undo.js';
import {PAVED} from '../fx/marks.js';
import {createBridges,deckAt} from './bridges.js';
import {lays} from '../../render/moving.js';

const SHELL=/^(building|porch|deck|post|tank|roof|canopy|steps)$/,FIXED=/^(wall|pier|abutment|rock|poolwall|span)$/;
// The deck of a bridge, which no house owns, takes blows as a wall does.
// A row of a stand is part of its building.
const kindOf=c=>c.kind==='step'?'building':c.kind==='deck' && !c.id && /concrete|metal/.test(c.material ?? '')?'span':c.kind ?? 'building';
const FUEL=/^(pump|dispenser|propane)/;
// How near a blast of a given reach its heart is, in which it breaks more than it shoves (breakup.js blowAt).
const heartOf=radius=>.6+radius*.13;
/** Does it come apart, by its rule? What is drawn sheared or stretched along its length goes whole. */
const breaks=n=>n.type==='inst' && (n.rule.act==='break' || n.rule.act==='crumble');
const DUST={wood:'wood',steel:'concrete',brick:'brick',concrete:'concrete',stone:'concrete',plastic:'plaster',glass:'plaster'};

const sphereOf=at=>{
  if (!at) return null;
  if (at.length===4) return at.every(Number.isFinite)?at:null;
  const b=at.isBox3?[at.min.x,at.min.y,at.min.z,at.max.x,at.max.y,at.max.z]:at.box?.length===6?at.box:null,s=b && [(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2+(at.isBox3?0:5)];
  return s?.every(Number.isFinite)?s:null;
};
/** A sphere about nodes ({x,z,y0,y1,r}) and what they may throw, `more` metres. */
const spanOf=(list,more)=>{
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (const n of list) {const r=n.r ?? 1;b[0]=Math.min(b[0],n.x-r);b[1]=Math.min(b[1],n.y0);b[2]=Math.min(b[2],n.z-r);b[3]=Math.max(b[3],n.x+r);b[4]=Math.max(b[4],n.y1);b[5]=Math.max(b[5],n.z+r);}
  return [(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2+more];
};

/** undo: keep what is needed to give the town back (mark, back). heaps: a material for the heaps of fallen buildings, else that of the ruins.
 *  burns: options for the fire (game/destruction/fire.js), such as homes:false for a game that keeps the fires of buildings itself. */
export function createDestruction({scene,world,effects,events,renderer,camera,detail=1,link=null,early=false,burns={},undo=false,heaps=null}) {
  const source=world.source,ledger=createLedger(),heap=createHeap(),R=rng(5150),r=(a,b)=>a+R()*(b-a),timers=[],jobs=[],jets=[],groups=new Map(),wear=new Map();
  // Shadows are drawn again only where casters changed (render/sun.js): give a building, a box, [x,y,z,r], or nothing for anywhere.
  const dirty=at=>{const s=sphereOf(at);if (s && source.castersNear) source.castersNear(...s);else source.castersDirty=true;};
  world.rubble=createRubble(world,heap);
  const ruin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});ruin.userData.inner=true;
  // What a placed thing was made of had no plaster on it: its pieces are scuffed, and what stands is near as clean as it was.
  const stands=ruin.clone(),flung=ruin.clone();stands.userData.grime=.1;flung.userData.grime=.4;
  world.eye=camera.position;
  const wreck=createWreck(scene,{renderer,camera,heap,noise:effects.particles.map,onDirty:dirty}),bodies=createBodies(scene,world,{heap,onDirty:dirty,limit:Math.round(300*Math.min(1.3,detail))}),pieces=createPieces(world),shells=createShells(world),trees=createTrees(scene,world,{effects,events,onDirty:dirty});
  let beat=0,warmed=false,crush=()=>{},hurtCount=0,vehicles=()=>[],alight=()=>[],loud=0;
  const plants=()=>source.plants ?? null;
  // Rays meet a tall piece (a trailer, a boxcar, a bus, a tank) by its own box: its stand-in body stops at 2.1 m.
  world.pieceHit=(ax,ay,az,bx,by,bz,limit=1,n={})=>{
    const L=Math.hypot(bx-ax,bz-az),steps=Math.max(1,Math.ceil(L/40)),dx=bx-ax,dy=by-ay,dz=bz-az;
    let best=limit,seen=null;
    for (let s=0;s<steps;s++) {
      const m=(s+.5)/steps;
      for (const q of pieces.instances(ax+dx*m,az+dz*m,L/steps/2+1,Math.min(ay,by)-1,Math.max(ay,by)+1)) {
        if (q.y1-q.y0<2.2 || q.hu+q.hv<1.4 || (seen??=new Set()).has(q.key)) continue;
        seen.add(q.key);
        const ox=ax-q.x,oz=az-q.z,pu=ox*q.ux+oz*q.uz,pv=-ox*q.uz+oz*q.ux,du=dx*q.ux+dz*q.uz,dv=-dx*q.uz+dz*q.ux;
        let t0=0,t1=best,axis=-1,sign=0;
        for (const [o,d,lo,hi,k] of [[pu,du,-q.hu,q.hu,0],[ay,dy,q.y0,q.y1,1],[pv,dv,-q.hv,q.hv,2]]) {
          if (Math.abs(d)<1e-9) {if (o<lo || o>hi) {t0=2;break;} continue;}
          let a=(lo-o)/d,b=(hi-o)/d,sg=-1;
          if (a>b) {[a,b]=[b,a];sg=1;}
          if (a>t0) {t0=a;axis=k;sign=sg;}
          if (b<t1) t1=b;
          if (t0>t1) break;
        }
        if (t0<=t1 && t0<best && axis>=0) {
          best=t0;
          const nu=axis===0?sign:0,nv=axis===2?sign:0;
          Object.assign(n,{nx:nu*q.ux-nv*q.uz,ny:axis===1?sign:0,nz:nu*q.uz+nv*q.ux,kind:q.kind,piece:q});
        }
      }
    }
    return best<limit?best:-1;
  };

  const groupOf=key=>{
    let g=groups.get(key);
    if (!g) {groups.set(key,g=new THREE.Group());g.matrixAutoUpdate=false;g.name='ruins '+key;scene.add(g);}
    return g;
  };
  const materialFor=name=>name==='ruin'?ruin:source.materials?.[name] ?? null;
  const centreOf=c=>c.type==='cylinder'?[c.x,c.z]:c.ring.reduce((s,[x,z])=>[s[0]+x/c.ring.length,s[1]+z/c.ring.length],[0,0]);
  function tileOf(c) {
    const [x,z]=centreOf(c),own=source.tileAt?.(x,z);
    if (own?.colliders?.includes(c)) return own;
    for (const t of source.tiles?.values?.() ?? []) if (x>t.bounds[0]-90 && x<t.bounds[2]+90 && z>t.bounds[1]-90 && z<t.bounds[3]+90 && t.colliders.includes(c)) return t;
    return own ?? null;
  }
  const meshOf=(tile,packet)=>tile.group?.children.find(m=>m.userData.packet===packet);
  /** hold: a list to put the drawing of it in, for when what replaces it is ready; it is gone for every sum at once. */
  function erase(tile,packet,triangles,hold=null) {
    const range=removeTriangles(packet,triangles),mesh=range && meshOf(tile,packet);
    if (!mesh) return;
    const show=()=>{const index=mesh.geometry.index;index.addUpdateRange(range[0],range[1]-range[0]);index.needsUpdate=true;};
    if (hold) hold.push(show); else show();
  }
  // Pieces made over the next frames, ahead of the long sums; what they replace goes when they are there.
  const quick=[];
  function* swap(make,hold) {const made=yield* make;for (const f of hold) f();dirty(made?.box);}
  // A step of a long sum that ran over its share of a frame is noted (api.slow), so the next slice can be found.
  const slow=[],label=new WeakMap(),about=new WeakMap();
  function step(list) {
    const t=performance.now(),{done,value}=list[0].next(),d=performance.now()-t;
    if (d>12) {slow.push(`${label.get(list[0]) ?? '?'} ${d.toFixed(0)}`);if (slow.length>40) slow.shift();}
    return done?'done':value;
  }
  /** The long sums for up to ms. One that is ready and waits for its moment (push.hold) lets the next one past. */
  function turn(ms) {
    let waiting=0;
    for (const end=performance.now()+ms;jobs.length>waiting && performance.now()<end;) {
      const job=jobs[0],at=step(jobs);
      if (at==='done') jobs.splice(jobs.indexOf(job),1);
      else if (at==='wait') {jobs.push(jobs.shift());waiting++;}
    }
  }
  /** of: the building it is about, where it is about one alone. */
  const named=(name,g,of=null)=>{label.set(g,name);if (of) about.set(g,of);return g;};
  /** A sum that cannot wait its turn (something is already in there): before all others, after those about the same building. */
  function ahead(job=null,b=about.get(job)) {
    const mine=jobs.filter(j=>b && about.get(j)===b),rest=jobs.filter(j=>!mine.includes(j));
    let i=0;
    rest.forEach((j,k)=>{if (!about.has(j)) i=k+1;}); // one that may be about this building too
    rest.splice(i,0,...mine,...job?[job]:[]);
    jobs.splice(0,jobs.length,...rest);
  }
  function drop(tile,c) {if (!c.gone) {c.gone=true;if (tile) ledger.collider(tile,c);}}
  /** Sound and dust of something landing, not too many at once. */
  function thud(matter,x,y,z,speed,heavy=1) {
    if (speed>3 && heavy>.3) effects.dust(x,y+.15,z,.35+.25*Math.min(3,heavy),DUST[matter] ?? 'ground',2);
    if (loud>5 || speed<2.2) return;
    loud++;
    if (matter==='glass') events.emit('glass',{x,y,z,n:2});
    else events.emit('crash',{speed:Math.min(9,speed*clamp(heavy,.35,1.4)),x,y,z,kind:MATTER[matter]?.sound ?? 'wood'});
  }

  // --- pieces ---------------------------------------------------------------------
  /** The state of support round a place, before something is taken out of it. */
  function before(x,z,reach) {let n;const g=beforeIn(x,z,reach);do n=g.next(); while (!n.done);return n.value;}
  function* beforeIn(x,z,reach) {
    const nodes=yield* pieces.gatherIn(x,z,reach+5);
    for (const o of bodies.near(x,z,reach+5)) if (o.held) nodes.push(Object.assign({type:'body',body:o,key:'body'+o.id,x:o.p.x,z:o.p.z,ux:1,uz:0,hu:o.half.x,hv:o.half.z,y0:o.p.y-o.half.y,y1:o.p.y+o.half.y,reach:2.2,rule:{matter:o.matter,act:'fly',hp:10,parts:1}},{held:false}));
    for (const n of nodes) if (n.type==='body') n.held=pieces.holds(n,false);
    // What an earlier blow left standing carries what is on it.
    for (const q of bursts.near(x,z,reach+5)) nodes.push({type:'body',rem:true,body:q,key:q.id,x:q.x,z:q.z,ux:1,uz:0,hu:q.hu,hv:q.hv,y0:q.y0,y1:q.y1,reach:9,rule:{matter:q.matter,act:'none',hp:1e9},held:true});
    const links=contacts(nodes);
    return {nodes,links,stood:standing(nodes,links)};
  }
  /** After it: whatever stood and now does not comes down. */
  function after(was,x,z,reach,how) {
    const gone=new Set();
    was.nodes.forEach((n,i)=>{if (!pieces.alive(n)) gone.add(i);else if (n.held && !n.rem) n.held=pieces.holds(n,Math.hypot(n.x-x,n.z-z)>reach+9);});
    const now=standing(was.nodes,was.links,gone),fall=[];
    was.nodes.forEach((n,i)=>{if (was.stood[i] && !now[i] && !gone.has(i)) fall.push(n);});
    // Lettering and other fixings go with what they were on.
    if (fall.length) breakNodes(fall,{...how,fall:true,quiet:fall.length>14});
    return fall.length;
  }
  const spot=new THREE.Vector3();
  /** Pieces leave their places. how: {dx,dz,speed,up,weapon,at,burnt,fall,unhurried}. unhurried: over the next frames, for a blow nobody times (a giant's foot on a long fence). */
  function breakNodes(list,how) {
    const it=breaking(list,how);
    if (how.unhurried) {quick.push(named('breaking',it));return list.length;}
    let n;do n=it.next(); while (!n.done);
    return n.value;
  }
  function* breaking(list,how) {
    list=list.filter(pieces.alive);
    if (!list.length) return 0;
    const {dx=0,dz=0,speed=4,weapon='blast',at=null,burnt=false,fall=false}=how;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for (const n of list) {x0=Math.min(x0,n.x-n.r);x1=Math.max(x1,n.x+n.r);z0=Math.min(z0,n.z-n.r);z1=Math.max(z1,n.z+n.r);}
    const cx=(x0+x1)/2,cz=(z0+z1)/2,reach=Math.hypot(x1-x0,z1-z0)/2,was=fall?null:yield* beforeIn(cx,cz,reach),loose=new Map(),touched=new Set();
    if (how.unhurried && !(list=list.filter(pieces.alive)).length) return 0; // something else had it meanwhile
    for (const n of list) {
      touched.add(n.tile);
      if (n.type==='body') {n.body.held=false;bodies.wake(n.body,dx*speed*.3,0,dz*speed*.3);continue;}
      const rule=n.rule,m=MATTER[rule.matter],mid=(n.y0+n.y1)/2;
      if (n.type==='inst') {
        const plan=breaks(n)?n.plan ?? bursts.plan(n,rule.matter,heartFor(how)) ?? bursts.plan(n,rule.matter,null):null,row=hideRow(source.instancer,n.packet,n.o,Boolean(plan));
        ledger.row(n.tile,n.kind,row);
        dropFor(n,row,how,rule,plan);
      } else {
        let l=loose.get(n.tile);
        if (!l) loose.set(n.tile,l=[]);
        l.push(n);
      }
      if (!how.quiet) {
        if (rule.matter==='wood' && !burnt) effects.splinters(n.x,mid,n.z,clamp(.25+n.r*.4,.2,1.1),dx,dz);
        else if (rule.matter==='glass') effects.glass(n.x,mid,n.z,dx || .7,0,dz || .7,clamp(n.r*2,.4,2),10);
        else if (/brick|concrete|stone/.test(rule.matter)) effects.masonry(n.x,mid,n.z,dx,.3,dz,clamp(n.r,.3,1.6),rule.matter==='stone'?'concrete':rule.matter,m.chip,Math.round(4+n.r*5));
        else if (rule.matter==='steel' || rule.matter==='sheet') effects.sparks(n.x,mid,n.z,-dx,-dz,.6,weapon==='bullet'?3:5);
      }
    }
    // Loose triangles of one tile fall together, each member by itself.
    for (const [tile,nodes] of loose) {
      const lifted=[],byMatter=nodes[0].rule.matter,packets=new Map(),hold=[];
      for (const n of nodes) {if (!packets.has(n.packet)) packets.set(n.packet,[]);packets.get(n.packet).push(...n.tris);}
      for (const [packet,tris] of packets) {
        const live=tris.filter(t=>packet.index[t*3]!==packet.index[t*3+1]);
        if (!live.length) continue;
        const p=lift(packet,live);
        if (burnt) blacken(p);
        lifted.push(p);
        ledger.triangles(tile,packet,live);
        erase(tile,packet,live,hold);
      }
      const base=Math.min(...nodes.map(n=>n.y0)),top=Math.max(...nodes.map(n=>n.y1)),ground=build.groundCache(base+.6),push=clamp(speed,0,11),carried=how.carry?.sections ?? [],near=p=>at?clamp(1.5-Math.hypot(p[0]-at.x,p[2]-at.z)/3.2,.12,1):1;
      const net=byMatter==='net' || byMatter==='cloth',parts=net?panels(byMaterial(lifted),{cell:2.6,seed:nodes.length,limit:5000}):members(byMaterial(lifted),{longest:byMatter==='wood'?2.1:3.4,seed:nodes.length});
      quick.push(named('pieces',swap(wreck.addIn(parts.slice(0,900),{materialFor,ruin,ground,random:R,parent:groupOf(tile.key),castShadow:!net,sections:carried,
        move(c,k) {
          const rides=carried.length?how.carry.go(carried,c,k,ground):null;
          if (rides) return rides;
          // Standing things go over about their foot; what is thrown goes as far as the blow was hard.
          const h=c.c[1]-base,q=near(c.c),go=h*(net?.75:.55)*(push>1.5?1:.35)+push*q*.16*(.4+k());
          return {x:c.c[0]+dx*go+(k()-.5)*(.25+push*.05),z:c.c[2]+dz*go+(k()-.5)*(.25+push*.05),start:how.delay ?? k()*.05+(1-q)*.05,vy:push*q*.22*k(),spin:net?0:push>6?.8*q:.1,lean:.7,sink:.05,
            // A net that lies down is no thicker than its wire: counted by its box it made a mound of half a metre, and the car that broke the fence flew off it.
            bulk:net?.02:.6};
        }}),hold)));
      thudLater(byMatter,cx,base,cz,clamp(3+top-base,3,8),.25);
    }
    // Bodies that stood for what is gone: theirs when nothing drawn is left in them.
    for (const tile of touched) if (tile) for (const c of world.colliders(cx,cz,reach+1)) {
      if (c.gone || SHELL.test(c.kind ?? 'building') || FIXED.test(c.kind) || /^(tree|saguaro|rubble|remains|car)$/.test(c.kind)) continue;
      if (!list.some(n=>n.type!=='body' && pieces.overlaps(c,n,.25))) continue;
      const own=tileOf(c),left=pieces.behind(c),done=c.kind==='fence'?left.reduce((s,n)=>s+n.tris?.length || 1,0)<6:!left.length;
      if (done) {drop(own,c);if (FUEL.test(c.kind)) pump(...centreOf(c).toSpliced(1,0,c.y0));}
    }
    if (was) timers.push({t:0,f:t=>{if (t<.1) return false;after(was,cx,cz,reach,{dx,dz,speed:Math.min(2,speed*.4),weapon:'fall',burnt});return true;}});
    dirty(spanOf(list,4+clamp(speed,0,11)*.5));
    return list.length;
  }
  function thudLater(matter,x,y,z,speed,t) {timers.push({t:0,f:q=>{if (q<t) return false;thud(matter,x,y,z,speed);return true;}});}
  function blacken(p) {
    let at=0;
    for (const l of p.layout) {
      if (l.name==='color') for (let v=0;v<p.count;v++) for (let k=0;k<3;k++) p.data[v*p.stride+at+k]*=.4;
      at+=l.size;
    }
  }
  /** The heart of a blow that breaks things by their pieces: {x,y,z,power,core}, or null when all of a thing goes. */
  function heartFor({weapon,at,blow,speed=4,fall,burnt}) {
    if (blow) return blow;
    if (!at || fall || burnt) return null;
    return weapon==='car'?{x:at.x,y:at.y,z:at.z,power:16*speed,core:1.3}:weapon==='bullet'?{x:at.x,y:at.y,z:at.z,power:150,core:.3}:null;
  }
  /** One instance comes loose by its rule; with a plan (burst.js) in pieces, as far as the blow broke it. */
  function dropFor(n,row,how,rule,plan=null) {
    const {dx=0,dz=0,speed=4,weapon='blast',at=null,burnt=false,fall=false}=how,x=n.x,z=n.z,blast=weapon!=='car' && weapon!=='bullet' && !fall,old=wear.get(n.key);
    const act=fall && rule.act==='hinge' && n.y0>(world.groundAt(n.x,n.z,n.y0+1)?.y ?? n.y0)+.6?'fly':rule.act,tone=burnt?[.16,.15,.14]:blast && at && Math.hypot(at.x-x,at.z-z)<3.2?[.5,.48,.46]:[1,1,1];
    const soft=rule.matter==='net' || rule.matter==='cloth',push=soft?speed*.35:speed;
    if (plan) {
      const panes=bursts.burst(n,row,rule.matter,plan,how,()=>redraw(source.instancer,n.kind,row));
      panes.sort((p,q)=>q[3]-p[3]).slice(0,4).forEach(([px,py,pz,a])=>effects.glass(px,py,pz,dx || .7,0,dz || .7,clamp(Math.sqrt(a),.4,1.6),10));
      if (panes.length) events.emit('glass',{x,y:n.y1-.5,z,n:Math.min(6,panes.length)});
      const top=clamp(3+n.y1-n.y0,3,8),heavy=/concrete|brick|stone/.test(rule.matter);
      for (const t of heavy?[.2]:[.35,.8]) thudLater(rule.matter,x,n.y0+.1,z,top,t+R()*.15);
    }
    const list=plan?[]:bodies.loosen(n.kind,row,{dx,dz,speed:fall?.6:Math.max(1.5,push),up:fall?0:weapon==='car'?1+speed*.13:blast?1.6+speed*.36:.8,mode:act==='hinge'?'hinge':'free',at:at && !fall?{x:at.x,y:at.y,z:at.z}:null,tone,matter:rule.matter,delay:fall?R()*.16:0,spin:fall?.35:1,keep:act==='hinge' && rule.matter==='steel' && weapon==='bullet'?.8:0});
    for (const o of list) {
      o.onHit=(px,py,pz,s)=>{thud(rule.matter,px,py,pz,s,clamp(rule.heavy/60,.3,2));if (rule.dark && !o.burst) {o.burst=true;effects.glass(px,py+.2,pz,0,1,0,.5,8);}};
      o.onSplash=(px,py,pz,s)=>events.emit('splash',{x:px,y:py,z:pz,speed:clamp(s,1,6),size:.7});
      if (burnt || how.flaming) o.hot=1;
    }
    if (old?.bodies) for (const o of old.bodies) bodies.wake(o,dx*speed*.4,1,dz*speed*.4);
    if (rule.dark) {
      effects.sparks(x,n.y1-.2,z,0,0,1,14);
      events.emit('dark',{x,y:n.y1,z});
    }
    if (rule.spark) effects.sparks(x,n.y0+.6,z,0,0,1.4,18);
    if (rule.wires && !(plan && Math.max(-1e9,...plan.stay.map(q=>q.y1))>n.y0+(n.y1-n.y0)*.8)) {cutWires(row[0],row[2],n.y1);withPole(row,how);}
    if (rule.jet) jets.push({x,y:n.y0+.1,z,t:0,life:45});
    if (rule.fuel) pump(x,n.y0,z);
    if (weapon==='fire' || !list.length) thud(rule.matter,x,n.y0+.5,z,4);
  }
  /** The lamp on a pole, its guy, and its double from the tile beside it go down with it. */
  function withPole(row,{dx=0,dz=0,speed=4}) {
    for (const t of pieces.tilesNear(row[0],row[2],2)) for (const packet of t.instances ?? []) if (/^pole\./.test(packet.kind)) for (let o=0;o<packet.count*STRIDE;o+=STRIDE) {
      const d=packet.data;
      if (!d[o+6] || Math.hypot(d[o]-row[0],d[o+2]-row[2])>.3) continue;
      const own=hideRow(source.instancer,packet,o);
      ledger.row(t,packet.kind,own);
      if (packet.kind!=='pole.guy') bodies.loosen(packet.kind,own,{dx,dz,speed,mode:'hinge',matter:'wood'});
    }
  }
  /** Conductors that ended at a pole come down and lie where they fall. */
  function cutWires(x,z,top) {
    const clusters=[];
    for (const t of pieces.tilesNear(x,z,80)) for (const packet of t.instances ?? []) if (SPANS[packet.kind]) for (let k=0;k<packet.count;k++) {
      const o=k*STRIDE,d=packet.data,l=d[o+6];
      if (!l) continue;
      const ux=Math.sin(d[o+3]),uz=Math.cos(d[o+3]),ex=d[o]+ux*l,ez=d[o+2]+uz*l;
      if (Math.hypot(d[o]-x,d[o+2]-z)>.9 && Math.hypot(ex-x,ez-z)>.9) continue;
      const ya=d[o+1],rise=d[o+5];
      effects.sparks(d[o],ya,d[o+2],0,0,1.2,12);effects.sparks(ex,ya+rise,ez,0,0,1.2,12);
      ledger.row(t,packet.kind,hideRow(source.instancer,packet,o));
      const {at,sag}=SPANS[packet.kind];
      for (const c of at) for (let q=0;q<9;q++) {
        const half=l/18*.99,r=c[2]*.8;
        clusters.push({tris:null,c:onSpan(c,sag,d[o],ya,d[o+2],d[o+3],rise,l,(q+.5)/9),axes:[[ux,0,uz],[uz,0,-ux],[0,1,0]],half:[half,r,r],loose:{boxes:[[0,0,0,half,r,r,[.03,.03,.032]]]}});
      }
    }
    if (clusters.length) wreck.add(clusters.slice(0,160),{materialFor,ruin,ground:(px,pz)=>world.groundAt(px,pz)?.y ?? top-9,random:()=>.5,castShadow:false,
      move:c=>({x:c.c[0]+Math.sin(c.c[0]*1.3+c.c[2])*.35,z:c.c[2]+Math.cos(c.c[2]*1.1)*.35,start:Math.hypot(c.c[0]-x,c.c[2]-z)*.012,vy:0,spin:0,sink:0,bulk:0})});
    effects.sparks(x,top-.5,z,0,0,1.5,22);
  }
  function pump(x,y,z) {
    events.emit('fuel',{x,y:y+.6,z,radius:9,power:210});
    effects.explosion(x,y+.8,z,6.5,{kind:'fuel'});
    fire.bed({x,y:y+.1,z,length:3.2,width:2.8,size:2.8,height:.2,fuel:70});
  }
  /** Wear on one piece: marks, a lean, a broken part, then gone. Returns true when it is. */
  function hurtNode(n,amount,how,out=null) {
    const rule=n.rule;
    if (rule.act==='none') return false;
    // A blast breaks what it is too much for, piece by piece, near it and not at the far end.
    if (how.blow && breaks(n)) {
      hurtCount++;
      const plan=n.plan=bursts.plan(n,rule.matter,how.blow);
      if (plan) {wear.delete(n.key);if (out) out.push(n); else breakNodes([n],how);return true;}
      if (bursts.can(n.kind,rule.matter)) return false;
    }
    let w=wear.get(n.key);
    if (!w) wear.set(n.key,w={hp:rule.hp,stage:0});
    // A bullet does little to stone or thick steel.
    w.hp-=amount*(how.weapon==='bullet' && /stone|concrete|brick/.test(rule.matter)?.35:1);
    hurtCount++;
    // Something long loses the part that was struck, not all of itself.
    if (w.hp<=0 && n.type==='mesh' && Math.max(n.hu,n.hv)>3.4 && how.weapon!=='car' && how.at && biteNode(n,how)) {w.hp=rule.hp;return false;}
    if (w.hp<=0) {wear.delete(n.key);if (out) out.push(n); else breakNodes([n],how);return true;}
    if (w.hp<rule.hp*.55 && !w.stage) {w.stage=1;return partial(n,w,how);}
    return false;
  }
  /** A bite out of a long deck, wall or run. */
  function biteNode(n,how) {
    const a=how.at,u=clamp((a.x-n.x)*n.ux+(a.z-n.z)*n.uz,-n.hu,n.hu),v=clamp(-(a.x-n.x)*n.uz+(a.z-n.z)*n.ux,-n.hv,n.hv),x=n.x+n.ux*u-n.uz*v,z=n.z+n.uz*u+n.ux*v,y=clamp(a.y,n.y0,n.y1),size=how.weapon==='bullet'?.35:how.speed>10?2.7:1.7,flat=n.h<Math.min(n.hu,n.hv)*2;
    const near=(how.bites??=[]).find(q=>Math.hypot(q[0]-x,q[1]-z)<size*.7);
    if (near && near[2]===n.packet) return true;
    const nx=flat?0:-n.uz,nz=flat?0:n.ux,hole=cutHole({tile:n.tile,id:null,shells,x,y,z,nx,ny:flat?1:0,nz,rx:size,ry:size*(flat?1:.8),depth:flat?Math.max(.6,n.h+.3):Math.min(n.hu,n.hv)+.3,seed:Math.round(x*31+z*17)>>>0,match:new RegExp('^'+n.material+'$'),onGone:(packet,list)=>ledger.triangles(n.tile,packet,list)});
    if (!hole) return false;
    how.bites.push([x,z,n.packet]);
    const ground=build.groundCache(n.y0+.6);
    wreck.add(members(byMaterial(hole.fallen),{longest:1.6}).slice(0,200),{materialFor,ruin,ground,random:R,parent:groupOf(n.tile.key),move:(c,k)=>({x:c.c[0]+(c.c[0]-x)*k()*1.4+(k()-.5),z:c.c[2]+(c.c[2]-z)*k()*1.4+(k()-.5),start:k()*.06,vy:1.5+k()*3,spin:.6,lean:.5,sink:.05})});
    for (const c of world.colliders(x,z,size)) if (!c.gone && (c.id && c.id===n.id || c.material===n.rule.matter) && c.ring && !SHELL.test(c.kind) && !FIXED.test(c.kind)) {const [cx,cz]=centreOf(c);if (Math.hypot(cx-x,cz-z)<size*.9) drop(tileOf(c),c);}
    if (n.rule.matter==='wood') effects.splinters(x,y,z,1.2,0,0); else effects.masonry(x,y,z,nx,.5,nz,size*.5,'concrete',MATTER[n.rule.matter].chip,8);
    thud(n.rule.matter,x,y,z,6,1);
    dirty([x,y,z,size+4]);
    return true;
  }
  /** Half way: a post leans, a thing of pieces loses those that were struck. The rest stays where it is, still solid. Returns true when it is no longer the thing it was. */
  function partial(n,w,how) {
    if (n.type!=='inst' || how.weapon==='fire') return false;
    const {rule}=n,{dx=0,dz=0}=how;
    if (rule.act!=='hinge' && rule.act!=='break' && rule.act!=='crumble' || rule.wires || rule.fuel) return false;
    if (breaks(n)) {
      n.plan=bursts.plan(n,rule.matter,heartFor(how));
      if (!n.plan?.stay.length) {n.plan=null;return false;}
      wear.delete(n.key);breakNodes([n],how);
      return true;
    }
    const colliders=world.colliders(n.x,n.z,n.r+1).filter(c=>!c.gone && (c.instance?.kind===n.kind || c.kind===n.kind) && pieces.overlaps(c,n));
    if (!colliders.length) return false; // nothing would be left to hit
    {
      const row=n.packet.data.slice(n.o,n.o+STRIDE),list=bodies.loosen(n.kind,row,{dx,dz,speed:1.5,mode:'hinge',matter:rule.matter,keep:.11+R()*.08});
      if (!list.length) return false;
      hideRow(source.instancer,n.packet,n.o);
      ledger.row(n.tile,n.kind,row);
      list[0].held=true;w.bodies=list;w.node=n;
      for (const c of colliders) c.leaning={node:n,row,body:list[0],wear:w};
      if (rule.dark && R()<.6) events.emit('dark',{x:n.x,y:n.y1,z:n.z});
      dirty([n.x,(n.y0+n.y1)/2,n.z,n.y1-n.y0+(n.r ?? 2)+3]);
    }
    return false;
  }
  /** A piece that was already half broken goes the rest of the way. */
  function finish(c,how) {
    const l=c.leaning,{dx=0,dz=0,speed=4}=how;
    c.leaning=null;
    drop(tileOf(c),c);
    for (const q of world.colliders(l.node.x,l.node.z,l.node.r+1)) if (q.leaning?.node===l.node) {q.leaning=null;drop(tileOf(q),q);}
    const was=before(l.node.x,l.node.z,l.node.r);
    for (const o of l.wear.bodies) {
      o.held=false;
      if (o.mode==='hinge') {
        o.dx=dx || o.dx;o.dz=dz || o.dz;o.limit=Math.PI/2+.05;o.bounces=0;o.rate=.6+speed*.08;o.age=0;
        if (o.rest) bodies.rouse(o);
        o.onHit=(x,y,z,s)=>{thud(l.node.rule.matter,x,y,z,s,1);if (l.node.rule.dark) effects.glass(x,y+.2,z,0,1,0,.5,8);};
      } else bodies.wake(o,dx*speed*.4+r(-.5,.5),1+speed*.15,dz*speed*.4+r(-.5,.5));
    }
    if (l.node.rule.jet) jets.push({x:l.node.x,y:l.node.y0+.1,z:l.node.z,t:0,life:45});
    timers.push({t:0,f:t=>{if (t<.1) return false;after(was,l.node.x,l.node.z,l.node.r,{dx,dz,speed:1,weapon:'fall'});return true;}});
    thud(l.node.rule.matter,l.node.x,l.node.y0+.6,l.node.z,speed);
    return true;
  }

  // --- trees, walls -------------------------------------------------------------
  function fellTree(tile,c,{dx,dz,speed=4}) {
    const x=c.x,z=c.z,t=trees.fall(x,z,{dx,dz,speed});
    drop(tile,c);
    ledger.tree(tile,x,z,keyOf(c));
    for (const q of tile.meta?.vegetation?.list ?? []) if (Math.hypot(q.x-x,q.z-z)<.4) q.gone=true;
    if (!t) {effects.leaves(x,c.y0+4,z,3,[.12,.2,.05],1.5);effects.splinters(x,c.y0+1,z,1.5,dx,dz);return true;}
    effects.splinters(x,t.y+.5,z,1+t.trunk*2,dx,dz);
    events.emit('crash',{speed:7,x,y:t.y+1,z,kind:'tree'});
    t.onLand=(lx,lz,hard)=>{
      const g=world.groundAt(lx,lz,t.y+4)?.y ?? t.y,bare=t.burn.value.x>.6;
      if (!bare) effects.leaves(lx,g+1,lz,2.5,[.12,.2,.05],t.height*.22);
      effects.dust(lx,g+.4,lz,1.8,'ground',8);
      events.emit('thump',{x:lx,y:g,z:lz,k:clamp(hard/14,.3,1.2)});
      crush(lx,lz,t.height*.22,40+hard*6);
      // What it comes down on.
      blastNodes(lx,g+.8,lz,t.radius*.8,30+hard*3,{weapon:'fall',speed:2,blow:{x:lx,y:g+.8,z:lz,power:30+hard*3,core:Math.max(.8,t.radius*.4)}});
      const l=Math.hypot(t.dx,t.dz) || 1;
      for (let k=.35;k<.95;k+=.2) for (const q of world.colliders(x+t.dx/l*t.height*k,z+t.dz/l*t.height*k,.7)) if (!q.gone && q.kind==='fence') damage({weapon:'car',collider:q,x:lx,y:g+.8,z:lz,dx:t.dx,dz:t.dz,speed:7,mass:1500});
    };
    return true;
  }
  /** A bite out of a wall of stone, block or concrete: it stands, with a hole in its edge. */
  function bite(c,hit,size) {
    const tile=tileOf(c);
    if (!tile || !hit.triangle) return false;
    const hole=cutHole({tile,id:null,shells,x:hit.x,y:hit.y,z:hit.z,nx:hit.nx,ny:hit.ny ?? 0,nz:hit.nz,rx:size,ry:size*.8,depth:.45,seed:Math.round(hit.x*31+hit.z*17)>>>0,match:/^(concrete|recBuild|railPanel|stone|bridge$)/,onGone:(packet,list)=>ledger.triangles(tile,packet,list)});
    if (!hole) return false;
    const ground=build.groundCache(hit.y);
    wreck.add(panels(byMaterial(hole.fallen),{cell:.5,seed:3,limit:1500}),{materialFor,ruin,ground,random:R,parent:groupOf(tile.key),core:wreck.core.concrete,stuff:'concrete',extra:Math.round(7+size*8),where:k=>[hit.x+(k()-.5)*size,hit.y+(k()-.5)*size,hit.z+(k()-.5)*size],
      move:(q,k)=>({x:q.c[0]+hit.nx*(.4+k()*1.6)+(k()-.5),z:q.c[2]+hit.nz*(.4+k()*1.6)+(k()-.5),start:k()*.05,vy:1+k()*2,spin:.8,lean:.4,sink:.1})});
    effects.masonry(hit.x,hit.y,hit.z,hit.nx,0,hit.nz,size,'concrete',null,9);
    events.emit('crash',{speed:7,x:hit.x,y:hit.y,z:hit.z,kind:'wall'});
    dirty([hit.x,hit.y,hit.z,size+4]);
    return true;
  }

  /** A deck of concrete stands, with its surface broken out and lying about. */
  function crater(x,y,z,size,tile) {
    const ground=build.groundCache(y);
    effects.wounds?.add(PAVED,x,y,z,0,1,0,size*3.2,[1,1,1],1,R()+1);
    wreck.add([],{materialFor,ruin,ground,random:R,parent:tile?groupOf(tile.key):undefined,core:wreck.core.concrete,stuff:'concrete',extra:Math.round(10+size*10),
      where:k=>[x+(k()-.5)*size*1.6,y+k()*.2,z+(k()-.5)*size*1.6],move(q,k) {const a=k()*6.283,d=size*(.6+3.4*k()*k());return {x:x+Math.cos(a)*d,z:z+Math.sin(a)*d,start:k()*.05,vy:2+k()*3,spin:1,lean:.4,sink:.1};}});
    hurtCount++;
  }

  // --- entry points ---------------------------------------------------------------
  /** One hit on one collider or one drawn thing. Returns true when the thing in the way is gone. */
  function damage(hit) {
    const c=hit.collider ?? null,l=Math.hypot(hit.dx ?? 0,hit.dz ?? 0) || 1,dx=(hit.dx ?? 0)/l,dz=(hit.dz ?? 0)/l,speed=hit.speed ?? 6,kind=c?kindOf(c):null;
    if (c?.gone || kind==='rubble' || kind==='car') return false;
    const how={dx,dz,weapon:hit.weapon,speed:hit.weapon==='bullet'?2.5:Math.max(3,speed),at:{x:hit.x,y:hit.y,z:hit.z},unhurried:hit.unhurried};
    // The very piece that was struck, when the ray says which.
    const node=hit.hit?pieces.struck(hit.hit):null;
    if (node && hit.weapon!=='car') return hurtNode(node,hit.amount ?? 10,how);
    if (!c) return false;
    if (c.remains) return strikeRemains(c,hit,how);
    if (c.leaning) {
      const w=c.leaning.wear;
      if (hit.weapon==='car') return speed>c.leaning.node.rule.car*.5?finish(c,how):false;
      w.hp-=hit.amount;hurtCount++;
      return w.hp<=0?finish(c,how):false;
    }
    const tile=tileOf(c);
    if (!tile) return false;
    if (SHELL.test(kind)) return damageShell(c,kind,hit,dx,dz,speed);
    if (kind==='tree' || kind==='saguaro') {
      const rad=c.r ?? .25;
      if (hit.weapon==='car') {
        const need=(6+rad*78)/Math.sqrt((hit.mass ?? 1480)/1480);
        if (speed<need) {if (speed>4) {effects.leaves(c.x,c.y0+3.5,c.z,clamp(speed/10,.4,1.6),[.12,.2,.05],1.2);hurtCount++;}return false;}
        return fellTree(tile,c,{dx,dz,speed});
      }
      c.health??=50+rad*900;
      c.health-=hit.amount;hurtCount++;
      if (hit.weapon==='bullet') effects.splinters(hit.x,hit.y,hit.z,.12,-dx,-dz);
      return c.health<=0?fellTree(tile,c,{dx,dz,speed:5}):false;
    }
    if (FIXED.test(kind)) {
      hurtCount++;
      if (hit.weapon==='car') {if (speed>9) effects.masonry(hit.x,hit.y,hit.z,hit.nx ?? -dx,0,hit.nz ?? -dz,.5,'concrete',null,5);return false;}
      if (hit.weapon==='bullet') return false;
      c.health??=220;
      c.health-=hit.amount;
      return false;
    }
    const behind=pieces.behind(c);
    if (hit.weapon==='car') {
      const light=1/Math.sqrt((hit.mass ?? 1480)/1480);
      if (kind==='fence') {
        if (speed<=(/concrete|brick|stone/.test(c.material)?13:3.4)*light) return false;
        drop(tile,c);
        const list=behind.filter(n=>n.hu<4 && n.hv<4 || pieces.overlaps(c,n,0));
        breakNodes(list,how);
        if (!list.length) effects.splinters(hit.x,c.y0+.9,hit.z,.7,dx,dz);
        events.emit('crash',{speed:5,x:hit.x,y:c.y0+1,z:hit.z,kind:'fence'});
        return true;
      }
      const stout=behind.reduce((s,n)=>Math.max(s,n.rule.act==='none'?0:n.rule.car),0) || 5.5;
      if (speed<=stout*light) {
        if (speed>stout*light*.55) for (const n of behind.slice(0,6)) hurtNode(n,n.rule.hp*.5,how);
        return Boolean(c.gone);
      }
      const fuelled=kind==='prop' && nearFuel(tile,c);
      drop(tile,c);
      if (FUEL.test(kind)) pump(...centreOf(c).toSpliced(1,0,c.y0));
      const list=behind.filter(n=>n.rule.act!=='none');
      if (fuelled) for (const n of list) n.rule.fuel=true;
      breakNodes(list,how);
      if (!list.length) effects.crash(hit.x,c.y0+.6,hit.z,dx,dz,.8,c.material ?? 'metal');
      events.emit('crash',{speed:Math.min(9,speed*.6),x:hit.x,y:c.y0+.8,z:hit.z,kind:MATTER[list[0]?.rule.matter]?.sound ?? 'wood'});
      return true;
    }
    if (!behind.length) {
      c.health??=60;c.health-=hit.amount;hurtCount++;
      if (c.health>0) return false;
      drop(tile,c);
      effects.crash(hit.x,hit.y,hit.z,dx,dz,.8,c.material ?? 'metal');
      return true;
    }
    if (kind==='prop' && nearFuel(tile,c)) for (const n of behind) n.rule.fuel=true;
    const near=behind.map(n=>({n,d:Math.hypot(n.x-hit.x,(n.y0+n.y1)/2-hit.y,n.z-hit.z)})).sort((a,b)=>a.d-b.d)[0].n;
    hurtNode(near,hit.amount,how);
    return Boolean(c.gone);
  }
  /** A blow to what an earlier one left standing. Returns true when the body that was struck is gone. */
  function strikeRemains(c,hit,how) {
    const q=c.remains;
    if (hit.weapon==='car' && how.speed*Math.sqrt((hit.mass ?? 1480)/1480)<3) return false;
    if (hit.weapon==='bullet' && (q.hp-=hit.amount)>0) return false;
    q.hp=45;hurtCount++;
    if (!bursts.again(q,heartFor(how) ?? {...how.at,power:hit.amount ?? 60,core:1.2},how)) return false;
    thud(q.matter,hit.x,hit.y,hit.z,Math.min(9,how.speed),1);
    return Boolean(c.gone);
  }
  const nearFuel=(tile,c)=>{const [x,z]=centreOf(c);return (tile.meta?.buildings?.covers ?? []).some(v=>v.kind==='fuel' && ringGap(v.outer,x,z)<4) || (tile.meta?.buildings?.structures ?? []).some(s=>s.kind==='canopy' && ringGap(s.ring,x,z)<3);};
  function damageShell(c,kind,hit,dx,dz,speed) {
    const b=build.buildingOf(c);
    if (!b) return false;
    if (hit.weapon==='bullet') {
      b.hp-=hit.amount*.02;hurtCount++;
      if (hit.material==='bldgOpening' || b.material==='glass') {effects.glass(hit.x,hit.y,hit.z,hit.nx ?? 0,0,hit.nz ?? 1,.3,4);build.windows(b,hit.x,hit.y,hit.z,.9);}
      else if (hit.material==='bldgFacade') build.windows(b,hit.x,hit.y,hit.z,.7);
      // A post can be shot through.
      if (kind==='post' && b.material==='wood') {c.health??=150;c.health-=hit.amount;if (c.health<=0) return build.breakWing(c,{dx,dz,speed:2})>0;}
      return false;
    }
    // A vehicle: posts and porches give, walls of light houses open.
    const energy=speed*Math.sqrt((hit.mass ?? 1480)/1480);
    if (hit.weapon==='car' && (kind==='post' && energy>(b.material==='concrete'?17:9) || (kind==='porch' || kind==='deck' || kind==='steps') && energy>12)) {
      build.breakWing(c,{dx,dz,speed,push:hit.push ?? null});
      effects.splinters(hit.x,hit.y,hit.z,1,dx,dz);
      events.emit('crash',{speed:7,x:hit.x,y:hit.y,z:hit.z,kind:'wood'});
      build.hurt(b,b.full*.08,{x:hit.x,y:hit.y,z:hit.z,weapon:'car'});
      return true;
    }
    if (hit.weapon==='car' && energy<8) return false;
    const soft=b.material==='wood' || b.material==='metal' || b.material==='brick' && b.area<400,size=soft && energy>11?clamp(.55+energy*.03,.7,1.6):0;
    hurtCount++;
    const blow=energy*energy*(soft?.34:.1);
    build.hurt(b,blow,{x:hit.x,y:b.base+Math.max(.9,hit.y-b.base),z:hit.z,nx:hit.nx ?? -dx,ny:0,nz:hit.nz ?? -dz,weapon:'car',size,reach:energy>12?3.5:0,direct:size>0,power:blow*1.4,radius:2.6,push:hit.push ?? null});
    return b.gone;
  }

  function gapTo(c,x,y,z) {
    const dy=y<c.y0?c.y0-y:y>c.y1?y-c.y1:0,d=c.type==='cylinder'?Math.max(0,Math.hypot(x-c.x,z-c.z)-c.r):ringGap(c.ring,x,z);
    return Math.hypot(d,dy);
  }
  const nodeGap=(n,x,y,z)=>{
    const a=Math.max(0,Math.abs((x-n.x)*n.ux+(z-n.z)*n.uz)-n.hu),b=Math.max(0,Math.abs(-(x-n.x)*n.uz+(z-n.z)*n.ux)-n.hv),c=y<n.y0?n.y0-y:y>n.y1?y-n.y1:0;
    return Math.hypot(a,b,c);
  };
  /** Every loose piece in reach takes its share of a blow. */
  function blastNodes(x,y,z,radius,power,how) {const g=blastNodesIn(x,y,z,radius,power,how);let n;do n=g.next(); while (!n.done);return n.value;}
  /** The same over a few frames (a strike reaches hundreds of pieces). */
  function* blastNodesIn(x,y,z,radius,power,how) {
    const list=pieces.instances(x,z,radius,y-radius,y+radius);
    yield;
    list.push(...(yield* pieces.meshesIn(x-radius*.7,z-radius*.7,x+radius*.7,z+radius*.7,y-radius*.7,y+radius*.7)).filter(n=>!n.decor));
    yield;
    const colliders=world.colliders(x,z,radius+2),broken=[];
    let n0=0;
    for (const n of list) {
      if (++n0%40===0) yield;
      if (n.decor || !pieces.alive(n)) continue;
      const d=nodeGap(n,x,y,z);
      if (d>=radius) continue;
      const given=colliders.find(c=>c.material && (n.id?c.id===n.id:c.kind===n.kind || c.instance?.kind===n.kind));
      pieces.dress(n,given?.material ?? null);
      if (breaks(n)) yield* bursts.ready(n.kind,n.rule.matter);
      hurtNode(n,power*blastFalloff(d,radius)*(n.rule.matter==='net'?.45:1),{...how,dx:0,dz:0,at:{x,y,z}},broken);
    }
    for (const q of bursts.near(x,z,radius)) if (bursts.again(q,how.blow ?? {x,y,z,power,core:heartOf(radius)},{...how,dx:0,dz:0,at:{x,y,z}})) {yield;thud(q.matter,q.x,y,q.z,7,1);}
    // One blow, one break: each goes its own way from the middle.
    const groups=new Map();
    for (const n of broken) {const a=Math.round(Math.atan2(n.z-z,n.x-x)/.7854);if (!groups.has(a)) groups.set(a,[]);groups.get(a).push(n);}
    for (const [a,g] of groups) {yield;breakNodes(g,{...how,dx:Math.cos(a*.7854),dz:Math.sin(a*.7854),at:{x,y,z}});}
    return broken.length;
  }
  /** A blast: every thing in reach once. spec {radius,power}; hit: what the round struck, if anything. */
  function blast(x,y,z,spec,weapon,hit=null) {
    const list=(world.colliders(x,z,spec.radius+4) ?? []).filter(c=>!c.gone && c.kind!=='car' && c.kind!=='rubble').map(c=>({c,d:gapTo(c,x,y,z)})).filter(o=>o.d<spec.radius).sort((a,b)=>a.d-b.d);
    const seen=new Set(),big=spec.power>400,struck=hit?.collider && SHELL.test(kindOf(hit.collider))?keyOf(hit.collider):null;
    let down=0,cratered=false;
    // Loose pieces, plants and the street round about over the next frames: the frame of the blow carries only the fireball and the walls.
    quick.push(named('nodes',blastNodesIn(x,y,z,spec.radius*.95,spec.power,{weapon,speed:big?13:9,blow:{x,y,z,power:spec.power,core:heartOf(spec.radius)}})));
    for (const {c,d} of list) {
      if (c.gone) continue;
      const id=keyOf(c),kind=kindOf(c),shell=SHELL.test(kind),amount=spec.power*blastFalloff(d,spec.radius);
      if (shell) {
        if (kind!=='building' && (kind==='post'?amount>80:amount>110) && d<spec.radius*.5) {const [cx,cz]=centreOf(c),l=Math.hypot(cx-x,cz-z) || 1;build.breakWing(c,{dx:(cx-x)/l,dz:(cz-z)/l,speed:6,y});}
        if (seen.has(id)) continue;
        seen.add(id);
        const b=build.buildingOf(c);
        if (!b || b.gone) continue;
        let at=null;
        if (id===struck && hit) at={x:hit.x,y:hit.y,z:hit.z,nx:hit.nx,ny:hit.ny,nz:hit.nz};
        else if (d<spec.radius*.45 && world.raycast) { // the wall that faces the blast
          const tx=clamp(x,b.box[0],b.box[3]),tz=clamp(z,b.box[2],b.box[5]),ty=clamp(y,b.base+.8,b.roof-.4),px=(tx+b.x*.02)/1.02-x,py=ty-y,pz=(tz+b.z*.02)/1.02-z,pl=Math.hypot(px,py,pz);
          const w=pl>.05?world.raycast(x,y,z,px/pl,py/pl,pz/pl,spec.radius,{posts:false,ground:false}):null;
          if (w?.triangle && w.collider && keyOf(w.collider)===id) at=w;
          // In the recess of a door, or beside a wall askew to the box, that line runs along the wall: straight at the nearest wall instead.
          else at=build.facing(b,x,y,z,spec.radius*.45);
        }
        const size=at?clamp((big?3.1:1.65)*(1-d/spec.radius*.8),.7,big?4:2):0,cap=down>=2?spec.power*.2:Infinity;
        if (build.hurt(b,Math.min(amount,cap),{x:at?.x ?? x,y:at?.y ?? y,z:at?.z ?? z,nx:at?.nx ?? 0,ny:at?.ny ?? 0,nz:at?.nz ?? 0,weapon,size,reach:spec.radius*(big?1.5:1.35),direct:Boolean(at),power:Math.min(spec.power,cap),radius:spec.radius})) down++;
        continue;
      }
      const [cx,cz]=centreOf(c),l=Math.hypot(cx-x,cz-z) || 1;
      if (kind==='span' && d<1.2 && !cratered) {cratered=true;crater(x,c.y1+.22,z,big?1.5:.8,tileOf(c));}
      if (FIXED.test(kind)) {if (d<1.2) {const w=hit?.triangle && hit.collider===c?hit:null;if (!w || !bite(c,w,big?1.5:.95)) effects.masonry(x,y,z,(x-cx)/l,0,(z-cz)/l,.9,'concrete',null,8);}continue;}
      if (kind==='tree' || kind==='saguaro' || c.leaning) damage({weapon,collider:c,x,y,z,amount,dx:(cx-x)/l,dz:(cz-z)/l,speed:4+9*amount/spec.power});
    }
    for (const o of bodies.near(x,z,spec.radius)) {
      if (o.held && Math.hypot(o.p.x-x,o.p.y-y,o.p.z-z)>spec.radius*.5) continue;
      const bx=o.p.x-x,bz=o.p.z-z,l=Math.hypot(bx,bz) || 1,k=blastFalloff(l,spec.radius)*(big?9:6)/(1+o.half.length()*1.5);
      o.held=false;
      bodies.wake(o,bx/l*k,k*.7,bz/l*k);
    }
    quick.push(named('after',blastAfter(x,y,z,spec,weapon,big,seen)));
  }
  /** Dust off the eaves and sills of a house that felt it. */
  function shed(b,x,y,z,reach) {
    if (!b || b.gone || !effects.knock) return;
    const at=(px,py,pz)=>{const dx=x-px,dz=z-pz,d=Math.hypot(dx,y-py,dz) || 1;if (d<reach) effects.knock(px+dx/d*.25,py,pz+dz/d*.25,1.1-.4*d/reach,undefined,dx/d*.5,dz/d*.5,d/340);};
    const w=b.windows ?? [];
    for (let k=0,n=Math.min(5,w.length/3|0);k<n;k++) {const i=(R()*(w.length/3)|0)*3;at(w[i],w[i+1]-.6,w[i+2]);}
    for (let k=0;k<6;k++) {const i=R()*b.ring.length|0,p=b.ring[i],q=b.ring[(i+1)%b.ring.length],u=R();at(p[0]+(q[0]-p[0])*u,Math.min(b.roof,b.base+b.height*.8),p[1]+(q[1]-p[1])*u);}
  }
  function* blastAfter(x,y,z,spec,weapon,big,seen) {
    yield;
    // Shrubs near it are torn up, further off they lose leaves.
    const stems=[];
    for (const s of plants()?.shrubs?.(x,z,spec.radius*.75) ?? []) {
      const d=Math.hypot(s.x-x,s.z-z);
      if (d<spec.radius*.42) tearShrub(s,false,stems); else if (R()<.5) effects.leaves(s.x,s.y+s.height*.5,s.z,.5,s.tint,.5);
    }
    if (stems.length) lay(stems,x,z);
    yield;
    // The wave shakes the crowns, and knocks the dust off roofs, sills and cars, nearest first.
    const wave=spec.radius*(big?2.6:2.2);
    let left=big?16:11;
    for (const c of world.colliders(x,z,wave) ?? []) if (c.kind==='tree' && !c.gone && left>0) {
      const d=Math.hypot(c.x-x,c.z-z),k=1-d/wave;
      if (k<=0) continue;
      left--;effects.leaves(c.x,c.y0+3.2+R()*2.5,c.z,.35+1.5*k*k,[.12,.2,.05],1.7);
    }
    left=14;
    for (const v of vehicles(x,z,wave)) if (left-->0) {const dx=v.x-x,dz=v.z-z,d=Math.hypot(dx,dz) || 1;effects.knock?.(v.x+r(-.5,.5),v.y+1.35,v.z+r(-.5,.5),1,undefined,dx/d*1.4,dz/d*1.4,d/340);}
    yield;
    // Windows of the street further off.
    for (const t of source.tiles?.values?.() ?? []) {
      if (x<t.bounds[0]-40 || x>t.bounds[2]+40 || z<t.bounds[1]-40 || z>t.bounds[3]+40) continue;
      for (const s of t.meta?.buildings?.structures ?? []) {
        if (seen.has(s.id) || Math.hypot(s.centre[0]-x,s.centre[2]-z)>spec.radius*1.6+40) continue;
        const c=t.colliders.find(q=>q.id===s.id && !q.gone),gap=c?gapTo(c,x,y,z):Infinity;
        if (gap<spec.radius*2.4) shed(build.buildingOf(c),x,y,z,spec.radius*2.8);
        if (gap<spec.radius*1.5) {const b=build.buildingOf(c);if (b) build.windows(b,x,y,z,spec.radius*1.6);}
      }
    }
    yield;
    if (weapon!=='fall') fire.ignite(x,y,z,{heat:big?2.6:1.5,reach:spec.radius*.55});
  }
  function lay(clusters,x,z) {
    const tile=source.tileAt?.(x,z);
    wreck.add(clusters,{materialFor,ruin,ground:(px,pz)=>world.groundAt(px,pz)?.y ?? clusters[0].c[1],random:R,parent:tile?groupOf(tile.key):undefined,castShadow:false,move:(c,k)=>({x:c.c[0]+(k()-.5)*.8,z:c.c[2]+(k()-.5)*.8,start:0,vy:k(),spin:0,sink:0,bulk:0})});
  }
  function tearShrub(s,burnt=false,into=null) {
    const got=plants()?.takeShrub?.(s.x,s.z,.3);
    if (!got) return false;
    if (!burnt) effects.leaves(s.x,s.y+s.height*.5,s.z,1+s.radius,s.tint ?? [.14,.24,.06],s.radius);
    // Stems are left, broken off or burnt to the ground.
    const clusters=into ?? [];
    for (let k=0;k<(burnt?5:into?2:4);k++) {const a=R()*6.283,h=r(.1,.3)*Math.min(1.2,s.height);clusters.push({tris:null,c:[s.x+Math.cos(a)*.12,s.y+h,s.z+Math.sin(a)*.12],axes:[[Math.cos(a),0,Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],[0,1,0]],half:[h,.013,.012],loose:{boxes:[[0,0,0,h,.013,.012,burnt?[.03,.028,.026]:[.2,.14,.08]]]}});}
    if (!into) lay(clusters,s.x,s.z);
    hurtCount++;
    return true;
  }
  /** A vehicle's nose: what it meets that has no body of its own, plants and slight pieces. */
  function ram(x,y,z,dx,dz,speed,mass=1480,wide=1) {
    let hit=0;
    const light=1/Math.sqrt(mass/1480),list=pieces.instances(x,z,wide,y-.5,y+.7).filter(n=>n.rule===undefined && pieces.dress(n,null) && n.rule.act!=='none' && n.y1>y-.2 && speed>n.rule.car*light);
    if (list.length) hit+=breakNodes(list,{dx,dz,speed:Math.min(14,speed),weapon:'car',at:{x,y,z}});
    if (speed>3 && mass>300) for (const s of plants()?.shrubs?.(x,z,wide) ?? []) if (tearShrub(s)) hit++;
    // Loose pieces in the way are shoved ahead and aside; light ones fly, heavy ones slide.
    if (speed>(mass<200?.3:1.5)) for (const o of bodies.near(x,z,wide+.7)) if (o.mode==='free' && !o.held && o.p.y<y+1.4 && o.p.y>y-1.2 && shove(o,x,z,dx,dz,speed,mass)) hit++;
    if (speed>1.5) effects.debris.kick?.(x,y,z,wide+.5,dx*speed,dz*speed);
    return hit;
  }
  /** As much as the one that strikes it outweighs it: a car throws a board, a foot slides a block along and leaves a beam. */
  function shove(o,x,z,dx,dz,speed,mass) {
    const kg=8000*o.half.x*o.half.y*o.half.z*(MATTER[o.matter]?.heavy ?? 1),side=((o.p.x-x)*-dz+(o.p.z-z)*dx)>0?1:-1;
    if (mass<200) {
      if (kg>mass*.9) return false;
      const v=Math.min(speed+.25,speed*1.2*mass/(mass+kg));
      if (v<.12) return false;
      bodies.wake(o,dx*v-dz*side*v*.18,.05*v,dz*v+dx*side*v*.18,.3);
      return true;
    }
    const share=Math.min(1.2,1.6*mass/(mass+kg)),v=speed*share;
    if (v<.4) return false;
    bodies.wake(o,dx*v-dz*side*v*.35,(.3+speed*.1)*share,dz*v+dx*side*v*.35);
    return true;
  }
  /** Something on its way (a person, a car in traffic) meets loose pieces lying in its path. Feet at y, body r round. */
  function nudge(x,y,z,vx,vz,mass,r,h=1.6) {
    const s=Math.hypot(vx,vz),list=bodies.list;
    if (s<.25 || !list.length) return 0;
    const dx=vx/s,dz=vz/s;
    let n=0;
    for (const o of list) {
      if (o.mode!=='free' || o.held || o.delay>0) continue;
      const ox=o.p.x-x,oz=o.p.z-z,reach=r+Math.max(o.half.x,o.half.z)*1.1+.12;
      if (ox*ox+oz*oz>reach*reach || o.p.y-o.half.y>y+h || o.p.y+o.half.y<y-.25 || ox*dx+oz*dz<-.05) continue;
      if (!o.rest && o.v.x*dx+o.v.z*dz>s*.8) continue; // already on its way
      if (shove(o,x,z,dx,dz,s,mass)) n++;
    }
    return n;
  }

  // --- fire -------------------------------------------------------------------------
  const tinted=new Map();
  /** Out of the window above, or of the wall where there is none. */
  function climb(f) {
    const b=f.b,want=b.base+b.height/b.floors+1.4,w=b.windows ?? [];
    let best=null,least=3.6;
    for (let k=0;k<w.length;k+=3) {
      const d=Math.hypot(w[k]-f.x,w[k+2]-f.z)+Math.abs(w[k+1]-want)*.7;
      if (d>=least || Math.abs((w[k]-f.x)*f.nx+(w[k+2]-f.z)*f.nz)>.6) continue;
      least=d;best=[w[k],w[k+1],w[k+2]];
    }
    const at=best ?? [f.x-f.nx*.18,Math.min(want,b.roof-1),f.z-f.nz*.18];
    if (best) build.windows(b,...best,1.2);
    else if (!build.open(b,at[0],at[1],at[2],f.nx,0,f.nz,.8,{quiet:true})) return;
    fire.light({id:b.id+'/up'+f.id,type:'building',b,x:at[0]-f.nx*.1,y:at[1]-(best?.55:.5),z:at[2]-f.nz*.1,nx:f.nx,nz:f.nz,r:.4,size:2,burn:1,fuel:70,up:true,wide:1.5},{by:f});
  }
  /** Burns a hole in the roof over a wall that is alight, each higher up the slope, and stands in it. */
  function burnThrough(f,b,k) {
    const deep=1.5+k*1.7,side=[0,1.6,-1.6][k]+(R()-.5)*1.2,x=f.x-f.nx*deep-f.nz*side,z=f.z-f.nz*deep+f.nx*side,g=world.raycast?.(x,b.roof+9,z,0,-1,0,12+b.height,{posts:false,ground:false});
    if (!g?.triangle || g.ny<.3 || g.y<b.base+2 || !/^bldg/.test(g.material ?? 'bldg')) return false;
    build.char(b,g.x,g.y,g.z,3.2,.75);
    const open=build.open(b,g.x,g.y,g.z,g.nx,g.ny,g.nz,1.05,{quiet:true});
    // Each sheet from the hole, or from the covering round it.
    const foot=(px,pz)=>Math.hypot(px-g.x,pz-g.z)<.95 && open?g.y-.45:g.y-((px-g.x)*g.nx+(pz-g.z)*g.nz)/g.ny-.12;
    fire.bed({b,type:'roof',x:g.x,y:g.y-.3,z:g.z,fx:-f.nz,fz:f.nx,length:2.7,width:2.1,size:2.4,height:0,tall:1.15,fuel:75,foot,face:{nx:g.nx,ny:g.ny,nz:g.nz}});
    return true;
  }
  const fireHooks={
    jets,alive:n=>pieces.alive(n),wallNormal:(b,x,z)=>build.wallNormal(b,x,z),buildingOf:c=>build.buildingOf(c),
    nodes:(x,z,reach)=>pieces.instances(x,z,reach).map(n=>pieces.dress(n,null)),
    sooted(n) {if (!tinted.has(n.key)) fireHooks.tintNode(n,.5);},
    shrubs:(x,z,reach)=>plants()?.shrubs?.(x,z,reach) ?? [],
    takeShrub:s=>tearShrub(s,true),
    vehicles:(x,z,reach)=>vehicles(x,z,reach),alight:()=>alight(),
    tintNode(n,k) {
      if (!pieces.shown(n.packet.data,n.o)) return;
      let t=tinted.get(n.key);
      if (!t) {
        tinted.set(n.key,t=[n.packet.data[n.o+8],n.packet.data[n.o+9],n.packet.data[n.o+10]]);
        if (noting()) {const was=t;note({kind:n.kind,run() {n.packet.data.set(was,n.o+8);tinted.delete(n.key);}});}
      }
      for (let i=0;i<3;i++) n.packet.data[n.o+8+i]=t[i]*k*(i?1:1.06);
      source.instancer?.dirty.add(n.kind);
      hurtCount++;
    },
    burntNode(n) {breakNodes([pieces.dress({...n},null)],{weapon:'fire',speed:.4,burnt:true});},
    burntPanel(c) {if (!c.gone) {const list=pieces.behind(c);drop(tileOf(c),c);breakNodes(list,{weapon:'fire',speed:.6,burnt:true,dx:r(-1,1),dz:r(-1,1)});}},
    charPanel(c) {for (const n of pieces.behind(c)) charMesh(n);},
    burnTree(c,f) {const t=trees.light(c.x,c.z);if (t) {t.burnt=true;if (f) f.tree=t;for (const q of tileOf(c)?.meta?.vegetation?.list ?? []) if (Math.hypot(q.x-c.x,q.z-c.z)<.4) q.gone=true;}return t;},
    treeDone(c) {const tile=tileOf(c);if (!c.gone && tile && (R()<.5 || c.r<.14)) fellTree(tile,c,{dx:effects.particles.wind.x+r(-.6,.6),dz:effects.particles.wind.z+r(-.6,.6),speed:2});},
    char:(b,x,y,z,reach,k)=>build.char(b,x,y,z,reach,k),
    fireInBuilding(f,u) {
      const b=f.b;
      b.hp-=b.full*.0026*(.3+f.k);
      build.burn(b,f.x,f.y,f.z,.3+f.k);
      if (u>.16 && !f.burst) {f.burst=true;build.windows(b,f.x,f.y+1,f.z,3.4);}
      // Up a storey, then through the roof.
      if (u>.34 && !f.climbed && !f.up && b.height/b.floors*1.6<b.height+1) {f.climbed=true;climb(f);}
      const through=[.45,.6,.75].findIndex((v,k)=>u>v && (b.roofFires ?? 0)===k);
      if (f.up && through>=0 && burnThrough(f,b,through)) b.roofFires=through+1;
      if (b.hp<=0 && !b.gone) build.hurt(b,1,{x:f.x,y:f.y,z:f.z,weapon:'fire'});
    },
  };
  const fire=createFire({world,effects,events,random:R,detail,hooks:fireHooks,...burns});
  /** Blacken loose triangles. */
  function charMesh(n) {
    if (n.type!=='mesh' || !n.packet.color) return;
    const mesh=meshOf(n.tile,n.packet),k=n.packet.colorSize ?? 3;
    let lo=Infinity,hi=-1;
    const done=new Set(),c=n.packet.color;
    if (noting()) {const was=[];for (const t of n.tris) for (let i=0;i<3;i++) {const q=n.packet.index[t*3+i]*k;was.push(q,c[q],c[q+1],c[q+2]);}note({packet:n.packet,run() {for (let i=0;i<was.length;i+=4) c.set(was.slice(i+1,i+4),was[i]);}});}
    for (const t of n.tris) for (let i=0;i<3;i++) {const v=n.packet.index[t*3+i];if (done.has(v)) continue;done.add(v);for (let q=0;q<3;q++) n.packet.color[v*k+q]*=.42;lo=Math.min(lo,v);hi=Math.max(hi,v);}
    const a=mesh?.geometry.attributes.color;
    if (a && hi>=0) {a.addUpdateRange(lo*k,(hi-lo+1)*k);a.needsUpdate=true;}
  }

  const bridges=createBridges({world,source,shells,wreck,ledger,materialFor,ruin,groundCache:base=>build.groundCache(base),groupOf,dirty,effects,events,drop,tileOf});
  const build=createBuildings({world,source,effects,events,shells,wreck,heap,ledger,ruin,heaps,groupOf,materialFor,erase,dirty,tileOf,timers,jobs,named,ahead,random:R,detail,before,beforeIn,onCrush:(...a)=>crush(...a),
    after,
    release(x,y,z,reach) {
      const list=pieces.gather(x,z,reach+.4,y-reach,y+reach).filter(n=>!n.held || Math.hypot(n.x-x,(n.y0+n.y1)/2-y,n.z-z)<reach).filter(n=>Math.hypot(n.x-x,(n.y0+n.y1)/2-y,n.z-z)<reach*1.05 && n.y0>(world.groundAt(n.x,n.z,n.y0+1)?.y ?? -1e9)+.4);
      if (list.length) breakNodes(list,{weapon:'fall',speed:2,fall:true});
    },
    fireInHole(b,h) {
      fire.light({id:`${b.id}/h${Math.round(h.x*3)},${Math.round(h.z*3)}`,type:'building',b,x:h.x-h.nx*.1,y:h.y-h.ry*.5,z:h.z-h.nz*.1,nx:h.nx,nz:h.nz,r:.4,size:Math.max(1.4,h.rx),burn:1,fuel:r(55,85)});
    },
    rubbleFire:(x,y,z,wood)=>fire.bed({x,y,z,length:r(1.8,3.2),width:r(1.4,2.6),size:2.2,height:.25,fuel:wood?r(50,80):r(30,50)}),
    later:(t,f)=>timers.push({t:0,f:q=>{if (q<t) return false;f();return true;}}),
    fireFalls:(b,rest,test)=>fire.fallWith(b,rest,test),
  });
  const bursts=createBursts({source,world,wreck,stands,flung,groundCache:y=>build.groundCache(y),groupOf,quick:(name,g)=>quick.push(named(name,g)),ledger,random:R,dirty});

  // --- returning tiles --------------------------------------------------------------
  scene.addEventListener('viewdrawn',build.afterDraw);
  const offNear=source.onNear?.((tile,packet)=>{const list=ledger.gone(tile.key,packet);if (list.length) erase(tile,packet,list);build.nearCut(tile,packet);});
  function reapply(tile) {
    const g=groups.get(tile.key);
    if (g) g.visible=true;
    const t=ledger.reapply(tile,{erase:(packet,list)=>erase(tile,packet,list),hide:(packet,o)=>{hideRow(source.instancer,packet,o);}});
    if (t) {
      if (t.added.length) {for (const c of t.added) if (!tile.colliders.includes(c)) tile.colliders.push(c);tile.grid=null;}
      // A fallen building leaves nothing, also where its walls had been cut before it fell.
      for (const id of t.buildings.keys()) {
        for (const packet of tile.packets) {const list=partTriangles(packet,id);if (list?.length) erase(tile,packet,list);}
        for (const c of tile.colliders) if (keyOf(c)===id) c.gone=true;
      }
      for (const [x,z,id] of t.trees) {
        for (const c of tile.colliders) if (keyOf(c)===id) c.gone=true;
        for (const q of tile.meta?.vegetation?.list ?? []) if (Math.hypot(q.x-x,q.z-z)<.4) q.gone=true;
      }
    }
    build.reapply(tile);
  }
  /** Another place: nothing that was broken here belongs there. */
  function reset() {
    ledger.clear();heap.clear();wear.clear();tinted.clear();
    bursts.reset();fire.reset();trees.reset();build.reset();wreck.reset();bodies.reset();shells.reset();
    for (const g of groups.values()) {g.traverse(o=>o.geometry?.dispose());scene.remove(g);}
    groups.clear();
    timers.length=jobs.length=jets.length=quick.length=0;hurtCount=0;
    past?.clear();
    events.emit('reset',{});
  }
  // A game that gives the town back (undo): what it changes is noted from the start.
  const past=undo?createUndo({source,ledger,heap,fire,trees,build,wreck,bodies,shells,groups,work:[timers,jobs,jets,quick],dirty,bursts}):null;
  let epoch=source.epoch;
  function checkVisit() {
    if (source.epoch!==epoch) {epoch=source.epoch;reset();}
  }
  const offRestore=source.onRestore?.(tile=>{checkVisit();reapply(tile);});
  const off=source.onTile?.((kind,tile)=>{
    checkVisit();
    if (kind==='add') {past?.add(tile);if (!offRestore) reapply(tile);stand(tile);}
    else if (kind==='remove') {
      shells.forget(tile.key);
      const g=groups.get(tile.key);
      if (g) g.visible=false;
      fire.dropFor(f=>f.b?.tile.key===tile.key);
    }
  });

  // Every look destruction can show, as stand-ins hidden in the scene. With `early` (the game) they are put there with the first tile, while
  // the place is made: the loading warm-up links them on the side and the drawing of everything before play (render/warm.js) gives
  // them their shadow passes and first questions, so a shot straight after arrival makes no program. Without `link` they are there from the start, and the scene's
  // own first drawing of one of everything (render/warm.js, before play) links them and their shadow passes. With `link` (the game's
  // render/prepare.js, programs linked in the background with the frame's own target bound) they come LATE seconds into play, a few
  // at a time, long before a weapon is likely out; warm(), when one comes out, links whatever is left at once.
  // They have the numbers of what the tiles bring (bytes, floats): a driver makes a program ready for those too.
  let looks=null,waiting=[],played=0;
  const LATE=8,BREAKS=/^(bldg|rec|yard|dock|boat|concrete|deck|stone|rail|bridge|water(Dock|Timber))/,forms=new Set();
  const formed=(name,form)=>{const k=name+form.map(a=>a.name+a.size+a.normalized+a.type.name);return !forms.has(k) && Boolean(forms.add(k));};
  function stand(tile=null) {
    const brought=[];
    for (const p of tile?.packets ?? []) if (BREAKS.test(p.material)) {const form=formOf(p);if (form.length && formed(p.material,form) && materialFor(p.material)?.isMaterial) brought.push([materialFor(p.material),form]);}
    if (looks && brought.length) {const more=wreck.warmers(brought);if (link && !early) waiting.push(...more);else looks.add(...more);}
    if (looks || !source.materials || !Object.keys(source.instancer?.prototypes ?? {}).length) return;
    const bases=[...Object.keys(source.materials).filter(n=>BREAKS.test(n) && formed(n,PLAIN)).map(materialFor),ruin].filter(m=>m?.isMaterial).concat(brought);
    // A room laid open, and a mound (walls.js), whose numbers are all floats.
    const own=[PLAIN,PLAIN.map(a=>({...a,normalized:false,type:Float32Array}))].map(form=>Object.assign(new THREE.Mesh(speck(form),ruin),{castShadow:true,receiveShadow:true,frustumCulled:false}));
    looks=new THREE.Group();looks.name='destruction looks';looks.visible=false;
    const all=[...own,...wreck.warmers(bases),...bodies.warmers()];
    if (link && !early) waiting=all;else looks.add(...all);
    scene.add(looks);
  }
  // A look and its shadow pass are linked by `link` (render/prepare.js) in its slow lane: one program at a time, resting between,
  // so that linking them never crowds the frames of play; warm() (a weapon out) hands what is left at once.
  function hand(some,now=false) {looks.add(...some);link(some,true,!now);}
  // Tiles made while the place is built make the looks too (stand() on every tile): they are handed over only LATE seconds into
  // play all the same, or the warm-up's drawing of everything (render/warm.js, at settle) would link all of them at once.
  function feed(dt) {
    played+=dt;
    if (played<=LATE) return;
    if (!looks) stand();
    if (waiting.length) hand(waiting.splice(0));
  }
  // The kinds of thing about the player are taken apart ahead of need, a sliver a frame, so that the first of a kind a car runs into costs no more than the next.
  let coming=[],around=null;
  function foresee() {
    const p=camera.position;
    if (!around || Math.hypot(p.x-around[0],p.z-around[1])>14) {
      around=[p.x,p.z];
      const seen=new Set();
      coming=pieces.instances(p.x,p.z,30).filter(n=>!seen.has(n.kind) && seen.add(n.kind) && !bursts.made(n.kind) && breaks(pieces.dress(n,null))).map(n=>bursts.ready(n.kind,n.rule.matter));
    }
    for (const end=performance.now()+.4;coming.length && performance.now()<end;) if (coming[0].next().done) coming.shift();
  }
  function update(dt) {
    loud=Math.max(0,loud-dt*9);
    if (link) feed(dt);else if (!looks) stand();
    {const t0=performance.now();pieces.prime(camera.position.x,camera.position.z,jobs.length?.4:1);const d=performance.now()-t0;if (d>12) slow.push(`prime ${d.toFixed(0)}`);}
    // Long sums, a slice a frame; pieces that stand in for what broke first.
    for (const end=performance.now()+3;quick.length && performance.now()<end;) if (step(quick)==='done') quick.shift();
    turn(4);
    if (!quick.length && !jobs.length) foresee();
    for (let i=timers.length-1;i>=0;i--) {const t=timers[i];if (!t) continue;t.t+=dt;const t0=performance.now(),done=t.f(t.t),d=performance.now()-t0;if (d>12) slow.push(`timer ${d.toFixed(0)}`);if (done) {const k=timers.indexOf(t);if (k>=0) timers.splice(k,1);}}
    {const t0=performance.now();wreck.update(dt);bodies.update(dt);trees.update(dt);const d=performance.now()-t0;if (d>12) slow.push(`pieces ${d.toFixed(0)}`);}
    fire.update(dt);build.update(dt);
    // Pieces in the air are movers by themselves (render/watch.js). Where nothing is laid over the outer shadow maps, those that show them follow them every sixth frame (render/sun.js).
    // (Marked 'moving' for tools that replay the old rule, which had no such refresh.)
    if (!lays.on && ++beat%6===0 && source.castersNear) {
      const flying=bodies.list.filter(o=>!o.rest);
      for (const s of [...[...wreck.handles].filter(h=>!h.done && wreck.clock<h.until-.8).map(h=>sphereOf(h.box)),flying.length && reachOf(flying,1)]) if (s) source.castersNear(...s,'moving');
    }
    for (let i=jets.length-1;i>=0;i--) { // a broken main
      const j=jets[i];
      j.t+=dt;
      if (j.t>j.life) {jets.splice(i,1);continue;}
      const k=Math.min(1,(j.life-j.t)/6);
      j.clock=(j.clock ?? 0)+dt;
      while (j.clock>.022) {j.clock-=.022;j.gust=(j.gust ?? 1)+(r(.72,1.12)-(j.gust ?? 1))*.3;
        // Water torn to streaks, uneven as it comes, and the white spray it drags up and drifts off as.
        const up=9.2*k*j.gust,white=r(.62,.86);
        effects.particles.drop({x:j.x+r(-.07,.07),y:j.y+r(0,.25),z:j.z+r(-.07,.07),vx:r(-.75,.75),vy:up*r(.8,1.05),vz:r(-.75,.75),size:r(.035,.1),sizeEnd:r(.05,.16),r:white,g:white*1.05,b:white*1.08,alpha:r(.45,.85),life:1.7*k+.2,lift:-9.8,stretch:r(.09,.2),floor:j.y-.1,weak:true});
        if (R()<.4) effects.smoke({x:j.x+r(-.05,.05),y:j.y+r(0,.4),z:j.z+r(-.05,.05),vx:r(-.35,.35),vy:up*r(.75,1),vz:r(-.35,.35),size:r(.12,.26),sizeEnd:r(.7,1.7),ease:1.5,r:.78,g:.82,b:.85,alpha:r(.12,.34)*k,life:r(.9,1.7),lift:-7.5,drag:.5,wind:.3,spin:r(-1,1),weak:true});}
    }
  }
  const api={
    damage,blast,update,ram,nudge,reset,jets,shatter:breakNodes,slow,named:(n,g)=>named(n,g),/** What is being worked out about this building comes before all else. */hurry:b=>ahead(null,b),ledger,wreck,bodies,bursts,trees,fire,pieces,heap,build,shells,
    /** More of the long sums for up to ms, nothing else stepped (update() has had its own slice): while the sandbox holds a fall in slow motion. */
    work(ms) {
      const end=performance.now()+ms;
      while (quick.length && performance.now()<end) if (step(quick)==='done') quick.shift();
      if (performance.now()<end) turn(end-performance.now());
      return quick.length+jobs.length;
    },
    ignite:(x,y,z,o)=>fire.ignite(x,y,z,o),
    /** The bridge nearest to (x,z) within reach loses a stretch of its deck, r metres about or as much as it is broad. Returns where, or null. */
    breach(x,z,reach,r,push) {
      const deck=deckAt(world.colliders(x,z,reach),x,z,(px,pz,below)=>world.groundAt(px,pz,below)?.y ?? -Infinity);
      if (deck) quick.push(named('bridge',bridges.breach(deck,clamp(deck.half+1,r,r*1.6),push)));
      return deck;
    },
    fires:fire.fires,buildingOf:build.buildingOf,
    collapse(collider,weapon='rocket',push=null) {const b=build.buildingOf(collider);if (b) build.collapse(b,b.x,b.base+b.height*.4,b.z,weapon,push);return b;},
    /** Compile what a collapse needs, once, off the frame. */
    /** Link what is not linked yet (the game calls this when a weapon comes out). */
    warm() {
      if (warmed) return;
      stand();
      if (!looks) return;
      warmed=true;
      // Whatever has not come yet goes to the linker at once, its shadow passes with it.
      if (link) {const some=waiting.splice(0);if (some.length) hand(some,true);link.hurry?.();return;}
      if (renderer.compileAsync) {looks.visible=true;renderer.compileAsync(looks,camera,scene).catch(()=>{}).finally(()=>{looks.visible=false;});}
    },
    set onCrush(f) {crush=f;},
    /** With undo: the town as it stands now, and back to that. */
    mark:()=>past.mark(),
    back(m) {wear.clear();if (m.whole) wreck.reset();past.back(m);},
    /** (x,z,r) -> [{x,y,z,ignite()}]: vehicles a fire can reach. */
    set vehicles(f) {vehicles=f;},
    /** () -> [{id,x,y,z,size,k}]: what burns and is not ours. */
    set alight(f) {alight=f;},
    state:()=>({holes:build.holes,fires:fire.burning,gone:ledger.events,fallen:build.fallen.length,hurt:hurtCount,loose:bodies.list.length,awake:bodies.awake,vertices:wreck.vertices,heap:heap.cells}),
    dispose() {past?.dispose();scene.removeEventListener('viewdrawn',build.afterDraw);offRestore?.();offNear?.();off?.();wreck.dispose();bodies.dispose();trees.dispose();for (const g of groups.values()) scene.remove(g);ruin.dispose();stands.dispose();flung.dispose();},
  };
  return api;
}

// Instanced vehicle renderer for traffic, parked cars and wrecks. Four detail tiers of
// the same body overlap in distance and cross-fade by screen-space dither, so nothing
// swaps. Traffic and close cars cast the low body
// in the nearest map, the far body (finer than a texel of the others) in the two beyond. A parked car under another deck that
// the sun cannot reach casts into none (dark()): the deck over it already shades all it could.
//
//   const fleet=createFleet(scene);
//   const car=fleet.add({type:'suv',x,y,z,yaw,pitch:0,roll:0,paint:[r,g,b],fixed:false});
//   fleet.update(camera,dt,time)      once per frame
//   fleet.remove(car)
//   const group=fleet.addPacket(packet)   InstancePacket kind 'car.parked' (variant = index in TYPES, tint = paint)
//   fleet.removePacket(group)
import * as THREE from 'three';
import {buildBody,SPECS as BODY_SPECS,TYPES,wheelsOf} from './bodies.js';
import {parkingAtlas,parkedShell} from './parked-shell.js';
import {parkedBody} from './specs.js';
import {letters,platesOf,stateAt} from './plates.js';
import {stateMix} from '../traffic/shares.js';
import {loadForged} from './forged.js';
import {buildMotorcycle,motorcycle} from './motorcycle.js';
import {contactTexture} from './contact.js';
import {createFarLamps} from './far-lamps.js';
import {skinUniforms,vehicleMaterial} from './material.js';
import {withBurn} from './wear.js';
import {buildWheel} from './wheel.js';
import {splitDoor} from './doors.js';
import {env} from '../../render/environment.js';
import {STRIDE} from '../../core/packets.js';
import {clamp,damp,hypot2,hypot3,smoothstep} from '../core/math.js';
import {cascadeVersion,cascadesNow,innermost,perCascade,skipEmpty,sunward} from '../../render/cascades.js';
import {lays,moves} from '../../render/moving.js';
import {cabinOf} from './cabin.js';
import {castingBody,paneDepth} from './glass-shadow.js';
import {tell} from '../../render/casters.js';

// Traffic-only two-wheelers have no cabin, doors or four-wheel player
// suspension. Keep parked packet indices and the garage list unchanged.
export {TYPES};
export const SPECS={...BODY_SPECS,motorcycle};
const MOVING_TYPES=[...TYPES,'motorcycle'];
// in start, in end, out start, out end (metres from the camera)
export const BANDS={near:[-2,-1,36,46],mid:[36,46,110,135],low:[110,135,190,220],far:[190,220,520,600]};
export const PARKED_BANDS={near:[-2,-1,24,26],mid:[24,26,90,110],low:[90,110,190,220],far:BANDS.far};
const PARK_AS={sedan:'sedan',sedann:'sedan',coupe:'sedan',hatch:'hatch',cuvs:'cuvm',cuvm:'cuvm',cuvl:'cuvm',
  suv:'suv',boxy:'suv',minivan:'suv',pickup:'pickup',pickupn:'pickup',van:'van',truck:'truck'};
const TIER_NAMES=Object.keys(BANDS);
const CONTACT=90;

// Real US paint mix, linear rgb.
export const PAINTS=[[[.74,.75,.76],24],[[.012,.012,.014],18],[[.09,.095,.1],17],[[.52,.53,.54],13],[[.02,.045,.14],8],[[.24,.012,.014],8],[[.035,.1,.17],3],[[.03,.07,.05],2.5],[[.14,.1,.07],2],[[.42,.36,.26],2],[[.3,.06,.015],1.5],[[.06,.02,.03],1.5]];
export function randomPaint(random) {
  let r=random()*PAINTS.reduce((s,p)=>s+p[1],0);
  for (const [c,w] of PAINTS) if ((r-=w)<=0) return c;
  return PAINTS[0][0];
}
export function randomType(random) {
  const r=random();
  return r<.12?'sedan':r<.26?'sedann':r<.4?'cuvm':r<.49?'cuvs':r<.58?'cuvl':r<.65?'suv':r<.68?'boxy':r<.76?'pickupn':r<.83?'pickup':r<.88?'minivan':r<.92?'hatch':r<.97?'van':'truck';
}

// Assign finishes without consuming traffic RNG or creating more draw lists.
// Service blue and cab yellow carry the matching marks in the shared skin.
const freight=[[.65,.68,.7],[.085,.19,.29],[.47,.5,.51],[.34,.044,.028],[.77,.75,.68],[.055,.18,.16],[.23,.27,.31]];
const service=[[.57,.68,.75],[.32,.57,.66],[.66,.69,.71]],taxi=[.92,.46,.014],haulers=[[.02,.15,.055],[.72,.73,.72],[.02,.075,.24],[.035,.21,.05],[.5,.13,.012],[.3,.32,.33]];
export function fleetPaint(type,paint,cabs,seed) { // cabs: their share here (traffic.js cabsOf)
  if (type==='garbage') return haulers[Math.floor(seed*haulers.length)];
  if (type==='trailer') return freight[Math.floor(seed*freight.length)];
  if ((type==='sedan' || type==='sedann' || type==='minivan') && seed<cabs) return taxi;
  if (type==='van' || type==='pickup' || type==='pickupn' || type==='truck') {
    const share=type[0]==='p'?.16:type==='van'?.52:.62;
    if (seed<share) return service[Math.floor(seed/share*service.length)];
  }
  return paint;
}

// Keep age with the vehicle when drivers change or a parked car is claimed.
// A few nearly new examples in every class, more road film on working stock.
export function finishOf(type,seed) {
  const work=['pickup','pickupn','van','truck','semi','rig','trailer','bus','schoolbus','garbage'].includes(type);
  const service=type==='ambulance' || type==='police';
  const age=(seed*17+.31)%1;
  return Math.floor(255*(work?Math.sqrt(age):service?age*.48:age*age));
}

// The existing fourth paint component carries the driver. Negative values
// still mean parked. Live cars store an age byte and a fractional driver.
const paintTag=car=>car.fixed?car.who:car.finish+car.who*.5;

function geometryOf(shell,spec=null) {
  const g=new THREE.BufferGeometry(),a=shell.arrays(),edge=new Int8Array(a.position.length/3*2);
  if (spec) for (let k=0;k<edge.length/2;k++) {
    const x=a.position[k*3],z=a.position[k*3+2],back=spec.end;
    edge[k*2]=Math.round(clamp(z>0?z/spec.front:-z/back,-1,1)*127);edge[k*2+1]=Math.round(clamp(x/(spec.width/2),-1,1)*127);
  }
  g.setAttribute('aEdge',new THREE.BufferAttribute(edge,2,true));
  g.setAttribute('position',new THREE.BufferAttribute(a.position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(a.normal,3,true));
  g.setAttribute('aColor',new THREE.BufferAttribute(a.color,4,true));
  g.setAttribute('aSkin',new THREE.BufferAttribute(a.uv,2));
  g.setAttribute('aSurf',new THREE.BufferAttribute(a.surf,3,false));
  g.setIndex(new THREE.BufferAttribute(a.index,1));
  return g;
}

let sent=0; // rows sent to the card by kept lists (tools)
// Stable insertion sorts in place (the order Array.prototype.sort gives, without its working copy). The lists are sorted already but for
// the few entries placed this frame, so this is one pass in most frames.
function sortByAt(list) {
  for (let i=1;i<list.length;i++) {
    const e=list[i],a=e.at;
    if (list[i-1].at<=a) continue;
    let j=i-1;
    while (j>=0 && list[j].at>a) {list[j+1]=list[j];j--;}
    list[j+1]=e;
  }
}
function sortHoles(list) {
  for (let i=1;i<list.length;i++) {
    const h=list[i],a=h[0];
    if (list[i-1][0]<=a) continue;
    let j=i-1;
    while (j>=0 && list[j][0]>a) {list[j+1]=list[j];j--;}
    list[j+1]=h;
  }
}
/** An instanced mesh that grows and carries paint and light attributes. persist: blocks kept from frame to frame (keep) stay where they
 *  are on the card; only blocks that come or go are packed again, and what is pushed each frame is written after them. */
function instanced(parent,geometry,material,capacity,{paint=true,castShadow=false,receiveShadow=true,persist=false,inMap=null}={}) {
  let mesh=null,cap=0,n=0,mat=null,pa=null,la=null,wa=null;
  // persist: the blocks held (in order on the card) and this frame's pushes, staged until end() knows where the blocks end.
  const order=[],held=new Map();
  let frame=0,total=0,high=0,dcap=0,dm=null,dp=null,dl=null,dw=null;
  const holes=[];
  const stage=k=>{
    if (k<=dcap) return;
    const c=Math.max(64,k*2),grow=(a,w)=>{const b=new Float32Array(c*w);if (a) b.set(a);return b;};
    dm=grow(dm,16);if (paint) {dp=grow(dp,4);dl=grow(dl,4);dw=grow(dw,4);}
    dcap=c;
  };
  const sorting={counts:[0,0,0],at:[],room:REACH-6},make=n=>{
    const old=mesh,g=geometry.clone();
    if (paint) {
      g.setAttribute('aPaint',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
      g.setAttribute('aLights',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
      g.setAttribute('aWear',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
    }
    mesh=new THREE.InstancedMesh(g,material,n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow;mesh.count=0;mesh.visible=false;
    mesh.name='fleet';
    if (castShadow) {mesh.customDepthMaterial=paneDepth();perCascade(mesh,()=>sorting,inMap);skipEmpty(mesh);}
    // A stand-in only casts: in the picture itself it would be drawn for nothing (colour and depth are off).
    if (castShadow && !paint) {let held=0;mesh.onBeforeRender=()=>{held=mesh.count;mesh.count=0;};mesh.onAfterRender=()=>{mesh.count=held;};mesh.blank=()=>true;}
    cap=n;
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      if (paint) for (const k of ['aPaint','aLights','aWear']) g.attributes[k].array.set(old.geometry.attributes[k].array);
      mesh.count=old.count;
      parent.remove(old);old.dispose();old.geometry.dispose();
    }
    parent.add(mesh);
    // The arrays push writes, held here (a push per car per frame: thousands downtown).
    mat=mesh.instanceMatrix.array;
    if (paint) {pa=g.attributes.aPaint.array;la=g.attributes.aLights.array;wa=g.attributes.aWear.array;}
  };
  make(capacity);
  // Room for k rows: on the card (direct) or in the stage (persist).
  const room=k=>{if (persist) stage(k);else while (k>cap) {mesh.count=n;make(cap*2);}};
  // end()'s working state, kept from frame to frame so that a frame makes nothing (perf audit B11: garbage collection): the row ranges
  // written ([start, end) pairs, flat, merged with the last when they touch), the blocks new this frame, spare hole pairs and spare entries.
  const ranges=[],fresh=[],spareHoles=[],spareEntries=[];
  let nr=0,nf=0;
  const dirty=(a,k)=>{
    if (k<=0) return;
    if (nr && a<=ranges[nr-1] && a+k>=ranges[nr-2]) {ranges[nr-2]=Math.min(ranges[nr-2],a);ranges[nr-1]=Math.max(ranges[nr-1],a+k);}
    else {ranges[nr++]=a;ranges[nr++]=a+k;}
  };
  const park=(a,k)=>{for (let r=a;r<a+k;r++) {mat.fill(0,r*16,r*16+16);mat[r*16+13]=-1e5;mat[r*16+15]=1;}dirty(a,k);};
  const move=(e,to)=>{
    const k=e.b.n;
    mat.copyWithin(to*16,e.at*16,(e.at+k)*16);
    if (paint) {pa.copyWithin(to*4,e.at*4,(e.at+k)*4);la.copyWithin(to*4,e.at*4,(e.at+k)*4);wa.copyWithin(to*4,e.at*4,(e.at+k)*4);}
    dirty(to,k);e.at=to;
  };
  const hole=(a,k)=>{const h=spareHoles.pop() ?? [0,0];h[0]=a;h[1]=k;holes.push(h);};
  const dropHole=i=>{const h=holes[i];for (let j=i;j<holes.length-1;j++) holes[j]=holes[j+1];holes.pop();spareHoles.push(h);};
  // Gaps side by side become one.
  const mergeHoles=()=>{for (let i=0;i<holes.length-1;) {if (holes[i][0]+holes[i][1]===holes[i+1][0]) {holes[i][1]+=holes[i+1][1];dropHole(i+1);} else i++;}};
  const trim=()=>{while (holes.length && holes[holes.length-1][0]+holes[holes.length-1][1]===high) {const h=holes.pop();high=h[0];spareHoles.push(h);}};
  const same=(to,from,size)=>{for (let i=0,o=high*size,k=n*size;i<k;i++) if (to[o+i]!==from[i]) return false;return true;};
  const copy=(to,from,size)=>{for (let i=0,o=high*size,k=n*size;i<k;i++) to[o+i]=from[i];};
  const flagAll=(a,size)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true;};
  const flagSent=(a,size)=>{a.clearUpdateRanges();for (let i=0;i<nr;i+=2) if (ranges[i]<total) a.addUpdateRange(ranges[i]*size,(Math.min(ranges[i+1],total)-ranges[i])*size);a.needsUpdate=true;};
  return {
    sorting,
    begin() {n=0;frame++;},
    push(matrix,car,wear=car.wear) {
      room(n+1);
      const M=persist?dm:mat,P=persist?dp:pa,L=persist?dl:la,R=persist?dw:wa,m=n*16;
      for (let k=0;k<16;k++) M[m+k]=matrix[k];
      if (paint) {
        const o=n*4,c=car.paint,l=car.lamps;
        P[o]=c[0];P[o+1]=c[1];P[o+2]=c[2];P[o+3]=paintTag(car);
        L[o]=l[0];L[o+1]=l[1];L[o+2]=l[2];L[o+3]=l[3];
        R[o]=wear[0];R[o+1]=wear[1];R[o+2]=wear[2];R[o+3]=wear[3];
      }
      n++;
    },
    /** persist: a block (fillAll's form, never changed while held) is drawn this frame. Written only when it comes or moves. */
    keep(b) {
      let e=held.get(b);
      if (!e) {e=spareEntries.pop() ?? {b:null,at:-1,f:0};e.b=b;e.at=-1;held.set(b,e);order.push(e);}
      e.f=frame;
    },
    end() {
      if (!persist) {
        mesh.count=n;mesh.visible=n>0;
        if (!n) return;
        flagAll(mesh.instanceMatrix,16);
        if (paint) {flagAll(mesh.geometry.attributes.aPaint,4);flagAll(mesh.geometry.attributes.aLights,4);flagAll(mesh.geometry.attributes.aWear,4);}
        return;
      }
      // A block not kept this frame leaves a hole of parked rows (a point far below: nothing drawn); a new block takes the first hole it
      // fits, else goes on the end. Holes past a quarter of the rows: everything closes up once. What is pushed this frame follows the blocks.
      nr=0;nf=0;
      let w=0;
      for (let i=0;i<order.length;i++) {
        const e=order[i];
        if (e.f===frame) {if (e.at<0) fresh[nf++]=e;else order[w++]=e;continue;}
        held.delete(e.b);
        if (e.at>=0) {park(e.at,e.b.n);hole(e.at,e.b.n);}
        e.b=null;spareEntries.push(e);
      }
      order.length=w;
      let gaps=0;
      for (let i=0;i<holes.length;i++) gaps+=holes[i][1];
      if (gaps>Math.max(16,high/8)) {
        // Many gaps at once (a turn of the head): every block down in turn.
        sortByAt(order);
        let at=0;
        for (let i=0;i<order.length;i++) {const e=order[i];if (e.at!==at) move(e,at);at+=e.b.n;}
        while (holes.length) spareHoles.push(holes.pop());
        high=at;
      }
      for (let f=0;f<nf;f++) {
        const e=fresh[f],k=e.b.n;
        let i=0;
        while (i<holes.length && holes[i][1]<k) i++;
        if (i<holes.length) {const h=holes[i];e.at=h[0];if (h[1]===k) dropHole(i);else {h[0]+=k;h[1]-=k;}}
        else {e.at=high;high+=k;}
        while (high+n>cap) {mesh.count=Math.min(total,cap);make(cap*2);}
        mat.set(e.b.m,e.at*16);
        if (paint) {pa.set(e.b.paint,e.at*4);la.set(e.b.lights,e.at*4);wa.set(e.b.wear,e.at*4);}
        dirty(e.at,k);
        order.push(e);
        fresh[f]=null;
      }
      // What gaps are left are filled from the end, as a list drops an item: the block nearest the end that fits the lowest gap moves into
      // it (a few a frame), its own rows become a gap, and gaps at the end shorten the run. The rows drawn stay all but whole cars.
      sortHoles(holes);
      mergeHoles();
      sortByAt(order);
      trim();
      for (let moves=0;moves<12 && holes.length && order.length;moves++) {
        // The lowest gap, and the block nearest the end that fits it.
        const gap=holes[0];
        let last=null;
        for (let j=order.length-1;j>=0 && order[j].at>gap[0];j--) if (order[j].b.n<=gap[1]) {last=order[j];break;}
        if (!last) break;
        const from=last.at,k=last.b.n;
        move(last,gap[0]);
        if (gap[1]===k) dropHole(0);else {gap[0]+=k;gap[1]-=k;}
        park(from,k);hole(from,k);sortHoles(holes);
        mergeHoles();
        sortByAt(order);
        trim();
      }
      while (high+n>cap) {mesh.count=Math.min(total,cap);make(cap*2);}
      // This frame's pushes after the blocks: written only when they differ from what the card holds there (a still eye writes nothing).
      if (n && !(same(mat,dm,16) && (!paint || same(pa,dp,4) && same(la,dl,4) && same(wa,dw,4)))) {
        copy(mat,dm,16);
        if (paint) {copy(pa,dp,4);copy(la,dl,4);copy(wa,dw,4);}
        dirty(high,n);
      }
      total=high+n;
      mesh.count=total;mesh.visible=total>0;
      let any=false;
      for (let i=0;i<nr;i+=2) if (ranges[i]<total) {any=true;sent+=Math.min(ranges[i+1],total)-ranges[i];}
      if (!any) return;
      flagSent(mesh.instanceMatrix,16);
      if (paint) {flagSent(mesh.geometry.attributes.aPaint,4);flagSent(mesh.geometry.attributes.aLights,4);flagSent(mesh.geometry.attributes.aWear,4);}
    },
    get count() {return persist?total:n;},
    get mesh() {return mesh;},
    /** A cell's cars of one type at once (drawOf): matrices, paint, lamps and wear end to end. */
    fillAll(b) {
      room(n+b.n);
      const M=persist?dm:mat,P=persist?dp:pa,L=persist?dl:la,R=persist?dw:wa;
      M.set(b.m,n*16);
      if (paint) {P.set(b.paint,n*4);L.set(b.lights,n*4);R.set(b.wear,n*4);}
      n+=b.n;
    },
    /** Many at once, without paint: matrices end to end. */
    fill(matrices) {
      room(n+matrices.length/16);
      (persist?dm:mat).set(matrices,n*16);
      n+=matrices.length/16;
    },
    dispose() {parent.remove(mesh);mesh.dispose();mesh.geometry.dispose();geometry.dispose();},
  };
}

/** What a cell draws as a whole (all of it in one band): its shown cars not under another deck, by type, as fillAll takes them; those under
 *  a deck go one by one (their sight test asks of the eye). Remade when the cell's cars change (cell.blocks too). */
function drawOf(list,garages) {
  const by={},covered=[],up=[],ids=new Set();
  let low=Infinity;
  // up: covered cars over their garage's ground deck (its lowest car + 1 m, which only falls as tiles add cars: a car once up stays up).
  for (const car of list) if (!car.hidden) {
    if (!car.under) {(by[car.type] ??=[]).push(car);continue;}
    ids.add(car.garage);
    if (car.y-(garages.get(car.garage)?.y0 ?? car.y)>1) {up.push(car);low=Math.min(low,car.y);} else covered.push(car);
  }
  for (const type in by) {
    const cars=by[type],n=cars.length,b={n,m:new Float32Array(n*16),paint:new Float32Array(n*4),lights:new Float32Array(n*4),wear:new Float32Array(n*4)};
    cars.forEach((car,k)=>{b.m.set(car.matrix,k*16);const c=car.paint;b.paint.set([c[0],c[1],c[2],paintTag(car)],k*4);b.lights.set(car.lamps,k*4);b.wear.set(car.wear,k*4);});
    by[type]=b;
  }
  return {by,covered,up,low,ids};
}
// A car and how far a shadow map may move before it is drawn.
// Past 190 m kinds of one family are the same dozen pixels and share one far body; in the wide shadow maps (15 cm a texel and up) they
// share the smallest one's stand-in, which lies inside each of them. Fewer lists sent to the card as cells and cars come and go.
const ALL=3,REACH=26,FAR_AS={cuvs:'cuvm',cuvl:'cuvm',boxy:'suv',sedann:'sedan',coupe:'sedan',pickupn:'pickup'},RUN_AS={cuvm:'cuvs',cuvl:'cuvs',boxy:'suv',sedann:'sedan',coupe:'sedan',pickupn:'pickup'};
/** Matrices of the cars of a cell, end to end, by type, less those out(car) leaves out. */
function blocksOf(list,out=null) {
  const by={};
  for (const car of list) if (!car.hidden && !out?.(car)) (by[car.type] ??=[]).push(car);
  for (const type in by) {
    const cars=by[type],m=new Float32Array(cars.length*16);
    cars.forEach((car,k)=>m.set(car.matrix,k*16));
    by[type]=m;
  }
  return by;
}
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),V=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),W=new THREE.Matrix4(),S3=new THREE.Vector3();

// The footprint is flat. Use the unused Y scale for its 1-based atlas row,
// keeping all families in the existing single draw and cached matrix stream.
const contactRows=new Map(MOVING_TYPES.map((t,i)=>[SPECS[t],i+1]));
function footprint(car) {
  const b=car.spec;
  M4.fromArray(car.contactMatrix ?? car.matrix);
  W.makeScale(b.width*1.5,contactRows.get(b),(b.front-b.end)*1.16);
  W.setPosition(0,.015,(b.front+b.end)/2);
  return M4.multiply(W).elements;
}

// Of the cars that park at each kind of place, how many are there at an hour (weekday): home, curb by homes, work, shop, curb by shops and offices, curb
// of a street packed with homes.
const HERE={2:[.95,.95,.95,.95,.95,.92,.85,.7,.58,.55,.55,.55,.55,.55,.55,.58,.65,.75,.85,.9,.92,.94,.95,.95],3:[.92,.92,.92,.92,.92,.9,.85,.75,.65,.62,.62,.62,.62,.62,.62,.65,.7,.78,.85,.88,.9,.91,.92,.92],
  4:[.05,.05,.05,.05,.05,.08,.25,.6,.88,.92,.92,.9,.85,.88,.9,.88,.75,.45,.22,.14,.1,.08,.06,.05],5:[.05,.04,.04,.04,.04,.05,.1,.2,.35,.5,.65,.75,.82,.8,.75,.75,.78,.82,.78,.65,.48,.3,.15,.08],
  6:[.3,.28,.26,.25,.25,.27,.35,.55,.78,.9,.94,.96,.97,.96,.95,.93,.9,.86,.84,.8,.72,.6,.46,.36],
  7:[.98,.98,.98,.98,.98,.97,.95,.92,.89,.87,.86,.86,.86,.86,.86,.87,.89,.92,.94,.96,.97,.98,.98,.98]};
/** Is a parked car there at hour h? Each car keeps its own chance, so the same ones come and go. */
export const presentAt=(car,h)=>{const t=HERE[car.park];if (!t) return true;const a=((Math.floor(h)%24)+24)%24,f=h-Math.floor(h);return car.chance<t[a]*(1-f)+t[(a+1)%24]*f;};
let hourNow=12;

/** Can no line from an eye dy above a covered car's deck (h away, level) reach any of the car through a garage side e metres off, within
 *  its own bay (fleet gridOf stops a line at a bay's slot and its rows' ends, so it never passes under a split-level neighbour)?
 *  Eye above: the line to the car's lowest point (its sill, 0.15 m) passes the side higher than the ceiling (3.2 m clear at most, fh 3.5,
 *  and half a storey more), the deck rising 7% along all of the line.
 *  Eye below: the line to its roof (top) passes the side lower than the spandrel (spandrel m over the deck). ramp: how much the deck
 *  can rise or fall between the car and the side along the line (a ramp's grade times the part of the line along it). */
export function sightShut(e,dy,h,top=2.2,spandrel=0,ramp=.07*e) {
  if (e<=0 || h<1) return false;
  // From above a half storey more (measured: some covered rows show under a higher ceiling than their own deck's).
  if (dy>0) return .15+(dy-.15)*e/h>3.2+1.75+.07*e;
  return top+(dy-top)*e/h<spandrel-ramp;
}

export function createFleet(scene,{scale=1,cull=()=>false}={}) { // cull(): is the camera given to update() the one the picture is drawn with?
  const group=tell(new THREE.Group()); // (fleet.stood, and those that move are movers)
  group.name='Vehicles';
  group.matrixAutoUpdate=false;
  scene.add(group);
  const running=new THREE.Group(); // the shadows of those that move
  running.matrixAutoUpdate=false;
  group.add(running);
  const uniforms={uViewer:{value:new THREE.Vector3()},uTime:{value:0}};
  const scaled=(table,factor)=>Object.fromEntries(Object.entries(table).map(([k,b])=>[k,b.map((v,i)=>k==='far' && i>1?v:v<0?v:v*factor)]));
  // The high-quality traffic multiplier would keep full-detail parked
  // bodies to 39 m and the middle bodies past the entire 90–110 m fade.
  const bands=scaled(PARKED_BANDS,Math.min(1,scale)),driving=scaled(BANDS,scale);
  // The distances where what a parked car draws changes: band starts and ends (bodies, wheels), the far end, the contact shadow's reach.
  const EDGES=[bands.near[3],bands.mid[0],bands.mid[3],bands.low[0],bands.low[3],bands.far[0],bands.far[3],CONTACT];
  const skins=Object.fromEntries(TYPES.filter(t=>!SPECS[t].trailer).map(t=>[t,skinUniforms(t)]));
  const plain=Object.fromEntries(Object.entries(driving).map(([k,b])=>[k,vehicleMaterial(uniforms,b,{parked:bands[k]})]));
  const dressed={},families={};
  /** A tier's material for a kind: one program, its own skin. */
  const materialOf=(type,tier)=>skins[type] || type==='motorcycle'?(dressed[type+tier] ??=vehicleMaterial(uniforms,driving[tier],{parked:bands[tier],skin:skins[type],inside:tier==='near',motorcycle:type==='motorcycle',family:type==='motorcycle'?null:families[tier] ??={}})):plain[tier];
  // Made here tier by tier, not as each kind's bodies are: three draws in the order materials were made in, and all of a tier share a
  // program (the motorcycle has its own), so a street of cars changes it three times, not with every kind.
  for (const tier in bands) for (const type of MOVING_TYPES) if (type!=='motorcycle' && !(tier==='far' && FAR_AS[type])) materialOf(type,tier);
  for (const tier in bands) materialOf('motorcycle',tier);
  const wheelMaterial=vehicleMaterial(uniforms,driving.near,{wheel:true,parked:bands.near});
  const proxyMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const tiers={},wheels={};
  // The same, as arrays made once (update() walks them every frame): the tiers in TYPES order, each tier's lists (listsOf), the wheel
  // lists, the open-door parts. castN, blockN: how many of a tier's cast[k] and blocks[k] are this frame's (the arrays are not emptied).
  const tierAll=[],listsAll=[],wheelAll=[],openedAll=[];
  let built=false,settled=typeof document==='undefined';
  const loading=loadForged().then(()=>{settled=true;});
  const PRIME=typeof location==='undefined' || new URLSearchParams(location.search).get('prime')!=='0'; // (perf audit) ?prime=0: made at the first update, as before
  // The near and middle instances still share the forged bodies with traffic.
  // Beyond them only fixed passenger vehicles use the parking atlas. Types
  // with the same distant silhouette share both draws and shadow batches.
  const traffic={},atlas=parkingAtlas(),painted={
    low:vehicleMaterial(uniforms,bands.low,{atlas}),far:vehicleMaterial(uniforms,bands.far,{atlas})
  };
  function build() {
    built=true;
    const stand={paint:false,castShadow:true,receiveShadow:false,persist:true},kept={persist:true};
    const proxy=(b,type)=>{const spec=SPECS[type],own=castingBody(b,spec,spec.panes?.length?cabinOf(spec).z-.19:-99);return own.scale(.95,.965,.975).translate(0,.02,0);};
    function tier(type,low,far,stock) {
      // (Made once for all the lists that hold it: each keeps its own copy.)
      const lowCast=proxy(low,type),farCast=proxy(far,type);
      const t={
        low:instanced(group,low,stock?painted.low:materialOf(type,'low'),64,kept),
        far:!stock&&FAR_AS[type]?null:instanced(group,far,stock?painted.far:materialOf(type,'far'),128,kept),
        shadow:instanced(group,lowCast,proxyMaterial,32,{...stand,inMap:k=>k===0}),
        // The far body, by the first map it stands in; those of the last list stand in all three.
        shades:[0,1,2,ALL].map(s=>instanced(group,farCast,proxyMaterial,64,{...stand,inMap:k=>s===ALL || k>=1 && k>=s})),
        shadowOld:instanced(group,lowCast,proxyMaterial,8,{...stand,persist:false}),
        shadeOld:instanced(group,farCast,proxyMaterial,8,{...stand,persist:false}),
        // Cars that move, for whichever map: near the player the low body, else the far one (render/moving.js).
        run:stock?null:instanced(running,lowCast,proxyMaterial,16,{...stand,persist:false,inMap:k=>k<2}),
        runs:stock || RUN_AS[type]?null:instanced(running,farCast,proxyMaterial,32,{...stand,persist:false,inMap:k=>k>0}),
        cast:[[],[],[],[]],blocks:[[],[],[],[]],castN:[0,0,0,0],blockN:[0,0,0,0]};
      tierAll.push(t);listsAll.push([t.low,t.far,t.shadow,...t.shades,t.run,t.runs,t.shadowOld,t.shadeOld].filter(Boolean));
      return t;
    }
    const stock={};
    for (const type of MOVING_TYPES) {
      const g=d=>geometryOf(type==='motorcycle'?buildMotorcycle(d):buildBody(type,d),SPECS[type]);
      const t=traffic[type]=tier(type,g('low'),g('far'),false);
      t.near=instanced(group,g('near'),materialOf(type,'near'),24,kept);
      t.mid=instanced(group,g('mid'),materialOf(type,'mid'),48,kept);
      listsAll.at(-1).push(t.near,t.mid);
      const family=PARK_AS[type];
      if (family) {
        if (!stock[family]) {
          const body=parkedShell(family,SPECS[family]);
          stock[family]=tier(family,body,body.clone(),true);
        }
        tiers[type]={...stock[family],near:t.near,mid:t.mid};
      } else tiers[type]=t;
    }
    for (const type in traffic) {
      const t=traffic[type];
      t.far??=traffic[FAR_AS[type]].far;t.runs??=traffic[RUN_AS[type]].runs;
    }
    const styleOf={};
    letters();
    for (const type of TYPES) for (const style of SPECS[type].wheels ?? [SPECS[type].wheel]) styleOf[style]??=type;
    for (const style of Object.keys(styleOf)) {
      const shell=buildWheel({...SPECS[styleOf[style]],wheel:style,radius:1});
      wheels[style]=instanced(group,geometryOf(shell),wheelMaterial,96,{persist:true});
    }
    wheelAll.push(...Object.values(wheels));
  }
  const contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture(MOVING_TYPES.map(t=>SPECS[t])),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  contactMaterial.onBeforeCompile=s=>{ // fades with distance before its cut-off
    s.uniforms.uViewer=uniforms.uViewer;
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vMapUv.y=(vMapUv.y+floor(length(instanceMatrix[1].xyz)+.5)-1.)/${MOVING_TYPES.length}.;`);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uViewer;varying float vDist;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDist;').replace('#include <alphamap_fragment>',`diffuseColor.a*=1.-smoothstep(${CONTACT*.55},${CONTACT-4}.,vDist);`);
  };
  contactMaterial.customProgramCacheKey=()=>'game-contact';
  const lamps=createFarLamps(group);
  const contact=instanced(group,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),contactMaterial,96,{paint:false,receiveShadow:false,persist:true});
  const cars=new Set(),moving=new Set(),cells=new Map(); // all; those that may move; parked ones by cell
  // Garages by id: the box their parked cars stand in, and those the eye is at this frame.
  // rule.covered (for tools, A/B in one page): 1 the sight test below, 2 near and mid bodies only, 3 no rule (every covered car drawn).
  // rule.sight: false (the default since perf audit B7) asks no sight test: a covered car is drawn and the deck or spandrel of its own
  // garage, drawn with its tile, hides it where no line reaches it (the picture is the same; the test cost ~2 ms of main thread a
  // frame downtown and saved a fraction of a millisecond of GPU). The strip (past the far body's start, from an eye no higher than an
  // upper deck's ceiling) stays: it leaves out 1-4 pixels that are seen. true: the sight test (tools, A/B in one page).
  // rule.shade (tools, A/B in one page): 1 a car under another deck that the sun cannot reach (dark()) casts into no shadow map,
  // 2 no car under another deck casts (not exact: the sun reaches the outer rows), 0 every car casts into the maps that reach it.
  const garages=new Map(),atGarage=new Set(),rule={covered:1,shade:1,keep:true,shutKept:true,shadeKept:true,liveKept:true,sight:false,cellCasts:true};
  const stats={liveMade:0,shutKept:0,coveredKept:0,coveredLive:0,loose:0,picMade:0,deepMade:0,deepKept:0,live:0,written:0,why:{}}; // for tools: cells worked out again, cars decided frame by frame, rows sent to the card // keep (tools): false writes every car every frame, as before blocks were kept
  /** Where a garage stands, from its own cars on every deck, never past its outline: in each frame its stalls take (cars by yaw, 2 deg),
   *  a row of cars is its stalls' depth (+-2.4 m of 2.65) along its run (+-1.2 m of 1.35 past the end cars, gaps up to 20 m bridged),
   *  and two rows facing across an aisle (8-14 m apart) fill it. Rows back to back stay apart (0.5 m): a split-level garage is open
   *  there. Laid on 0.5 m cells, a cell only where all of it is inside. Remade when the garage's cars change (v). deck: the decks
   *  as the sun meets them, rows back to back joined too (a slot between split levels is roofed by the next half level up). */
  const GRID=.5,BINS=32;
  function gridOf(b,deck=false) {
    const key=deck?'deck':'grid';
    if (b[key]?.v===b.v) return b[key];
    const x0=b.x0-4,z0=b.z0-4,nx=Math.ceil((b.x1-b.x0+8)/GRID)+1,nz=Math.ceil((b.z1-b.z0+8)/GRID)+1,cells=new Uint8Array(nx*nz);
    const byKey=new Map();
    for (const c of b.cars) {const k=Math.round(((c.yaw%Math.PI)+Math.PI)%Math.PI/(Math.PI/90))%90;if (!byKey.has(k)) byKey.set(k,[]);byKey.get(k).push(c);}
    // Orientation groups: the most taken 2-degree key and the keys either side of it (never a chain: a row turned further is its own group).
    const seen=new Set(),groups=[];
    for (const k of [...byKey.keys()].sort((a,b)=>byKey.get(b).length-byKey.get(a).length || a-b)) {
      if (seen.has(k)) continue;
      const g=[k,(k+1)%90,(k+89)%90].filter(q=>byKey.has(q) && !seen.has(q));
      for (const q of g) seen.add(q);
      groups.push(g);
    }
    for (const g of groups) {
      const main=g.reduce((m,k)=>byKey.get(k).length>byKey.get(m).length?k:m,g[0]),a=main*Math.PI/90,fx=Math.sin(a),fz=Math.cos(a),sx=fz,sz=-fx;
      const pts=g.flatMap(k=>byKey.get(k)).map(c=>{c.along=[sx,sz];return {u:c.x*sx+c.z*sz,v:c.x*fx+c.z*fz};}).sort((p,q)=>p.v-q.v);
      // A row: cars within 0.8 m across (a stall's wobble), never a chain drifting across.
      const rows=[];
      for (const p of pts) {const r=rows.at(-1);if (r && p.v-r.first<.8) {r.us.push(p.u);r.sum+=p.v;} else rows.push({us:[p.u],sum:p.v,first:p.v});}
      const segs=rows.map(r=>{
        r.v=r.sum/r.us.length;r.us.sort((p,q)=>p-q);
        const out=[[r.us[0],r.us[0]]];
        for (const u of r.us) {const l=out.at(-1);if (u-l[1]<=20) l[1]=u; else out.push([u,u]);}
        return out;
      });
      const rects=[];
      rows.forEach((r,i)=>{
        for (const [u0,u1] of segs[i]) rects.push([u0-1.2,u1+1.2,r.v-2.4,r.v+2.4]);
        // The decks: every row within 14 m across (split levels lay their rows between one another's).
        for (let j=i+1;j<Math.min(rows.length,deck?Infinity:i+2);j++) {
          const n=rows[j];
          if (n.v-r.v>14) break;
          if (n.v-r.v>(deck?0:8)) for (const [a0,a1] of segs[i]) for (const [b0,b1] of segs[j]) {const lo=Math.max(a0,b0)-1.2,hi=Math.min(a1,b1)+1.2;if (hi>lo) rects.push([lo,hi,r.v,n.v]);}
        }
      });
      const inR=(q,x,z)=>{const u=x*sx+z*sz,v=x*fx+z*fz;return u>=q[0] && u<=q[1] && v>=q[2] && v<=q[3];};
      for (const q of rects) {
        let xa=Infinity,xb=-Infinity,za=Infinity,zb=-Infinity;
        for (const [u,v] of [[q[0],q[2]],[q[1],q[2]],[q[0],q[3]],[q[1],q[3]]]) {const x=u*sx+v*fx,z=u*sz+v*fz;xa=Math.min(xa,x);xb=Math.max(xb,x);za=Math.min(za,z);zb=Math.max(zb,z);}
        for (let j=Math.max(0,Math.floor((za-z0)/GRID));j<=Math.min(nz-1,Math.floor((zb-z0)/GRID));j++) for (let i=Math.max(0,Math.floor((xa-x0)/GRID));i<=Math.min(nx-1,Math.floor((xb-x0)/GRID));i++) {
          const cx=x0+i*GRID,cz=z0+j*GRID;
          if (inR(q,cx,cz) && inR(q,cx+GRID,cz) && inR(q,cx,cz+GRID) && inR(q,cx+GRID,cz+GRID)) cells[j*nx+i]=1;
        }
      }
    }
    b[key]={v:b.v,x0,z0,nx,nz,cells};
    for (const c of b.cars) c[deck?'deckInset':'inset']=null;
    return b[key];
  }
  /** How far from a car, level, toward compass bin k of BINS, the garage reaches (the cells above; 0.5 m steps, at most 200 m). Null when
   *  this frame's budget of steps is spent (the car is then drawn: a later frame works it out). The decks (dark()) have their own budget,
   *  so the shadows never hold back the sight test of the picture. */
  const budget=[0,0];
  function insetOf(car,b,k,deck=false) {
    const key=deck?'deckInset':'inset';
    if (car[key]?.[k]>=0) return car[key][k];
    if (budget[+deck]<=0) return null;
    const g=gridOf(b,deck),a=k*2*Math.PI/BINS,ux=Math.cos(a),uz=Math.sin(a);
    car[key] ??=new Float32Array(BINS).fill(-1);
    let s=0;
    for (;s<200;s+=GRID) {
      const i=Math.floor((car.x+ux*s-g.x0)/GRID),j=Math.floor((car.z+uz*s-g.z0)/GRID);
      if (i<0 || j<0 || i>=g.nx || j>=g.nz || !g.cells[j*g.nx+i]) break;
    }
    budget[+deck]-=s/GRID+1;
    return car[key][k]=s;
  }
  /** A car under another deck that no line from the eye can reach through the open side: the deck over it (eye above) or the deck edge
   *  under the line (eye below) stands in the way, all the way across the car. Margins: a split-level neighbour bay half a storey higher
   *  or lower (fh <= 3.5), the ramp's rise along the line (<= 6%); the cells never reach past the outline. */
  function shut(car,vx,vy,vz) {
    const b=garages.get(car.garage);
    if (!b) return false;
    const dx=vx-car.x,dz=vz-car.z,h=hypot2(dx,dz);
    if (h<1) return false;
    // The two bins either side of the line; the lesser, less 2% (a side square to the line between them is at most that nearer).
    const t=(Math.atan2(dz,dx)/(2*Math.PI/BINS)+BINS)%BINS,k0=Math.floor(t)%BINS,e0=insetOf(car,b,k0),e1=e0===null?null:insetOf(car,b,(k0+1)%BINS);
    if (e1===null) return false;
    const e=Math.min(e0,e1)*.98,run=car.along?Math.abs(dx*car.along[0]+dz*car.along[1])/h:1;
    // Spandrels stand at every deck edge but the ground's (its door, its plinth): 1.07 m (garages/plan.js SPANDREL), 1 m taken.
    return sightShut(e,vy-car.y,h,car.spec.tall ?? car.spec.height,car.y-b.y0>1?1:0,.07*run*e);
  }
  /** shut() from this eye, and whether it holds for every eye within `move` metres of it: no step of the eye that far can carry the line
   *  across the ceiling or spandrel (sightShut's slopes in height and level distance, the ramp's share of the line), into the next pair of
   *  bins, or across the deck's level. -> 0 open, 1 shut, and +2 when sure; -1 while its insets are not worked out (shut() draws it). */
  function shutFor(car,vx,vy,vz,move,ymove=move) {
    const b=garages.get(car.garage);
    if (!b) return 2;
    const dx=vx-car.x,dz=vz-car.z,h=hypot2(dx,dz);
    if (h<1) return 0;
    const t=(Math.atan2(dz,dx)/(2*Math.PI/BINS)+BINS)%BINS,k0=Math.floor(t)%BINS,e0=insetOf(car,b,k0),e1=e0===null?null:insetOf(car,b,(k0+1)%BINS);
    if (e1===null) return -1;
    const e=Math.min(e0,e1)*.98,run=car.along?Math.abs(dx*car.along[0]+dz*car.along[1])/h:1,dy=vy-car.y,top=car.spec.tall ?? car.spec.height,spandrel=car.y-b.y0>1?1:0;
    const closed=sightShut(e,dy,h,top,spandrel,.07*run*e)?1:0;
    if (e<=0 || Math.abs(dy)<=ymove || h<=2*move) return closed;
    const turn=move/(h-move)/(2*Math.PI/BINS),f=t-Math.floor(t);
    if (Math.min(f,1-f)<=turn) return closed;
    // How far the test's quantity is from its threshold, and how much a step of `move` can change it.
    const g=dy>0?.15+(dy-.15)*e/h-(4.95+.07*e):top+(dy-top)*e/h-(spandrel-.07*run*e);
    const change=e/(h-move)*ymove+(Math.abs(dy>0?dy-.15:dy-top)+ymove)*e/(h*(h-move))*move+(dy>0?0:.07*e/(h-move)*move);
    return closed+(Math.abs(g)>change*1.05?2:0);
  }

  /** shut() for a car asked of every frame, kept while the eye stays where the answer provably cannot change: the widest of WINDOWS
   *  (metres across; up or down the least of that, YMOVE and the eye's height off the car less a hair) for which shutFor's own test is
   *  sure, worked out in the same pass as the answer (the insets read once). Past it, or when the garage changes, asked again. */
  const WINDOWS=[8,4,2,1];
  function shutKept(car,vx,vy,vz) {
    if (!rule.shutKept) return shut(car,vx,vy,vz);
    const k=car.kept,b=garages.get(car.garage);
    if (k && k.b===b && k.v===b?.v && (k.x-vx)**2+(k.z-vz)**2<k.m*k.m && Math.abs(k.y-vy)<k.ym) {stats.shutKept++;return k.a;}
    car.kept=null;
    if (!b) return false;
    const dx=vx-car.x,dz=vz-car.z,h=hypot2(dx,dz);
    if (h<1) return false;
    const t=(Math.atan2(dz,dx)/(2*Math.PI/BINS)+BINS)%BINS,k0=Math.floor(t)%BINS,e0=insetOf(car,b,k0),e1=e0===null?null:insetOf(car,b,(k0+1)%BINS);
    if (e1===null) return false;
    const e=Math.min(e0,e1)*.98,run=car.along?Math.abs(dx*car.along[0]+dz*car.along[1])/h:1,dy=vy-car.y,top=car.spec.tall ?? car.spec.height,spandrel=car.y-b.y0>1?1:0;
    const closed=sightShut(e,dy,h,top,spandrel,.07*run*e);
    if (e<=0) return closed;
    // As shutFor(car,vx,vy,vz,m,ym), for each window m from the widest: sure when no step of m can carry the line across the threshold
    // or into the next pair of bins, nor the eye across the deck's level.
    const f=t-Math.floor(t),fb=Math.min(f,1-f),g=dy>0?.15+(dy-.15)*e/h-(4.95+.07*e):top+(dy-top)*e/h-(spandrel-.07*run*e);
    for (const m of WINDOWS) {
      const ym=Math.min(m,YMOVE);
      if (Math.abs(dy)<=ym || h<=2*m || fb<=m/(h-m)/(2*Math.PI/BINS)) continue;
      const change=e/(h-m)*ym+(Math.abs(dy>0?dy-.15:dy-top)+ym)*e/(h*(h-m))*m+(dy>0?0:.07*e/(h-m)*m);
      if (Math.abs(g)>change*1.05) {car.kept={x:vx,y:vy,z:vz,m,ym,a:closed,b,v:b.v};return closed;}
    }
    return closed;
  }
  /** A car under another deck that the sun cannot reach: from all of it, the line toward the sun meets the deck over it before it
   *  leaves the garage (its sill, 0.15 m, passes the side higher than the ceiling, the bay beside it and the ramp's rise; the side
   *  no nearer than the deck inset less the car's own reach). Its shadow lies wholly in the deck's: it casts into no map.
   *  Null while its insets are not worked out (it casts). Kept until the sun turns or the garage's cars change. */
  function dark(car) {
    if (!car.under) return false;
    const b=garages.get(car.garage),v=cascadeVersion(),s=sunward();
    if (!b || !s) return false;
    if (car.darkAt===v && car.darkOf===b.v) return car.dark;
    const l=hypot2(s.x,s.z),t=(Math.atan2(s.z,s.x)/(2*Math.PI/BINS)+BINS)%BINS,k0=Math.floor(t)%BINS,e0=insetOf(car,b,k0,true),e1=e0===null?null:insetOf(car,b,(k0+1)%BINS,true);
    if (e1===null) return null;
    const sp=car.spec,e=Math.min(e0,e1)*.98,reach=hypot2(Math.max(sp.front,-sp.end),sp.width/2);
    // A two-bay continuous ramp (garages/plan.js): its cars stand at many heights, and the bay beside a car's lies up to a storey
    // (3.5 m at most) higher or lower; level decks are one over another, 3.2 m clear at most.
    if (b.rampOf!==b.v) {const ys=new Set();for (const c of b.cars) ys.add(Math.round((c.y-b.y0)*10));b.ramp=ys.size>12;b.rampOf=b.v;}
    car.darkAt=v;car.darkOf=b.v;
    return car.dark=s.y>.02 && .15+(e-reach)*s.y/Math.max(l,1e-3)>3.2+(b.ramp?3.5:0)+.07*e;
  }
  /** Are a cache's garages as they were: castsOf's [id, garage, v] each (gs.every without a closure a call). */
  function garagesHold(gs) {
    for (let i=0;i<gs.length;i++) {const g=gs[i];if (garages.get(g[0])!==g[1] || g[1].v!==g[2]) return false;}
    return true;
  }
  /** The same for the pictures' [garage, v] each. */
  function picGaragesHold(gs) {
    for (let i=0;i<gs.length;i++) {const g=gs[i],b=g[0];if (garages.get(b.id)!==b || b.v!==g[1]) return false;}
    return true;
  }
  /** What a parked car of the cell does not cast under the rule (rule.shade). */
  const shaded=car=>rule.shade===2?car.under:rule.shade===1 && dark(car)===true;
  /** A cell's shadow copies under the rule; under rule 1 made again while any of its cars under a deck is not worked out, or the sun
   *  or one of its garages has changed since. */
  function castsOf(cell) {
    const k=rule.shade,held=(cell.blocks ??={})[k],v=cascadeVersion();
    if (held && (k!==1 || held.v===v && !held.pending && garagesHold(held.gs))) return held.by;
    let pending=0;
    const gs=new Map();
    const by=blocksOf(cell.list,k===1?car=>{if (!car.under) return false;const b=garages.get(car.garage);if (b) gs.set(car.garage,[car.garage,b,b.v]);const d=dark(car);if (d===null) pending++;return d===true;}:k===2?car=>car.under:null);
    for (const type in by) by[type]={n:by[type].length/16,m:by[type]}; // a block a kept list holds (written when it comes or moves)
    cell.blocks[k]={by,v,pending,gs:[...gs.values()]};
    return by;
  }

  const opened=new Map(),spins=new Float32Array(4);
  /** Parts for a vehicle whose door is open: body without it, the door, and where it hangs. */
  function parts(type) {
    if (!opened.has(type)) {
      const {body,door,hinge}=splitDoor(type);
      opened.set(type,{body:instanced(group,geometryOf(body,SPECS[type]),materialOf(type,'near'),2),door:instanced(group,geometryOf(door),materialOf(type,'near'),2),hinge});
      openedAll.push(opened.get(type));
    }
    return opened.get(type);
  }
  function pose(car) {
    if (car.q) Q.set(car.q[0],car.q[1],car.q[2],car.q[3]); else Q.setFromEuler(E.set(car.pitch || 0,car.yaw || 0,car.roll || 0));
    M4.compose(V.set(car.x,car.y,car.z),Q,ONE);
    M4.toArray(car.matrix);
    if (car.spec.motorcycle) {
      // The contact patch lies in the road plane even on a banked turn.
      Q.setFromEuler(E.set(car.pitch,car.yaw,0));
      M4.compose(V.set(car.x,car.y,car.z),Q,ONE).toArray(car.contactMatrix ??=new Float32Array(16));
      const a=car.riderPose ??=new Float32Array(4);
      a[0]=car.wheelAngle;a[1]=car.steer;
      a[2]=car.vacant || car.wrecked?-1:1-smoothstep(.25,2.1,Math.abs(car.spin)*car.spec.radius);
      a[3]=car.wear[3];
    }
  }
  const serial={};
  function add({type='sedan',x=0,y=0,z=0,yaw=0,pitch=0,roll=0,paint=[.5,.5,.5],fixed=false,cabs=0,basePaint=null,finish=0,rim=null}) {
    if (!SPECS[type]) type='sedan';
    // Packet order can change with tile loads. Keep parked finishes tied to
    // their spot and preserve them when take() promotes one to a live car.
    if (!basePaint) {
      const seed=fixed?Math.abs(Math.sin(x*43.71+z*17.83)*8191)%1:((serial[type]=(serial[type] ?? 0)+1)*.61803398875)%1;
      paint=fleetPaint(type,paint,cabs,seed);
      finish=finishOf(type,seed);
      const {wheels:rims,wheel}=SPECS[type];
      rim=rims?rims[Math.floor(seed*7919)%rims.length]:wheel;
    }
    const car={type,rim:rim ?? SPECS[type].wheel,spec:SPECS[type],x,y,z,yaw,pitch,roll,paint,fixed,finish,matrix:new Float32Array(16),lamps:[0,0,0,0],lights:{head:0,brake:0,turn:0,reverse:0},wear:new Float32Array(4),spin:0,lost:0,door:0,hubs:null,q:null,wheelAngle:0,steer:0,hidden:false,who:fixed?-1-finish/256:0,char:0,basePaint:paint,
      // What only some get later on, named here so that all cars stay one kind of object to the engine: it finds a field of one kind at
      // once, and of ten kinds by looking its name up, some hundred times a car and frame.
      cell:null,parked:false,park:0,chance:0,garage:0,under:false,home:null,owner:null,airborne:false,contactMatrix:null,riderPose:null,wheelPoses:null,lit:0};
    pose(car);
    cars.add(car);
    moving.add(car);
    return car;
  }
  function remove(car) {
    if (car.garage) {const b=garages.get(car.garage);if (b) {b.cars.delete(car);b.v++;if (!--b.n) garages.delete(car.garage);}car.garage=0;}
    const cell=car.cell;
    if (cell) {
      const i=cell.list.indexOf(car);
      if (i>=0) {cell.list.splice(i,1);cell.blocks=cell.draw=cell.pic=null;changes++;}
      if (!cell.list.length) cells.delete(cell.key);
      car.cell=null;
    }
    moving.delete(car);
    return cars.delete(car);
  }
  const SIZE=48;
  let changes=0;
  /** A parked car goes to its cell: it will not move while it is there. */
  function settle(car) {
    const i=Math.floor(car.x/SIZE),j=Math.floor(car.z/SIZE),key=`${i},${j}`;
    let cell=cells.get(key);
    if (!cell) cells.set(key,cell={key,x:(i+.5)*SIZE,y:car.y,z:(j+.5)*SIZE,y0:car.y,y1:car.y,r:0,list:[]});
    cell.y0=Math.min(cell.y0,car.y);cell.y1=Math.max(cell.y1,car.y);
    cell.y=(cell.y0+cell.y1)/2;
    cell.r=hypot2(SIZE*.7072+4,(cell.y1-cell.y0)/2+2);
    cell.list.push(car);
    cell.blocks=cell.draw=cell.pic=null;
    car.cell=cell;
    moving.delete(car);
    changes++;
  }
  /** Parked cars within r of a point; away: instead those not there at this hour. */
  function parkedNear(x,z,r,visit,away=false) {
    for (let j=Math.floor((z-r)/SIZE);j<=Math.floor((z+r)/SIZE);j++) for (let i=Math.floor((x-r)/SIZE);i<=Math.floor((x+r)/SIZE);i++) {
      const cell=cells.get(`${i},${j}`);
      if (cell) for (const f of cell.list) if (f.fixed && f.hidden===away && (f.x-x)**2+(f.z-z)**2<r*r) visit(f);
    }
  }
  /** A car that stood is gone, or stands again: the shadow maps of what stands are told where. Set by the game. */
  const stood=car=>{const b=car.spec;api.stood?.(car.x,car.y+(b.tall ?? b.height)/2,car.z,Math.hypot(b.front-b.end,b.width)/2+1);};
  const taken=new Set(),spot=(x,z)=>`${Math.round(x*4)},${Math.round(z*4)}`;
  /** Make a parked car its own: it leaves its packet for good and does not come back with its tile. */
  function take(car) {
    if (!car.parked) return car;
    taken.add(spot(car.x,car.z));
    stood(car);
    const own=add({...car,fixed:false});
    own.wear.set(car.wear);own.home=[car.x,car.z];own.steer=car.steer;
    remove(car);
    return own;
  }

  /** A parked car that was taken stands in its place again. */
  function putBack(car) {stood(car);taken.delete(spot(car.x,car.z));cars.add(car);settle(car);}

  // wheelsOf by spec, made once (a spec never changes; pushWheels asked it per near car per frame).
  const axlesOf=new Map();
  /** Wheels for one vehicle near the camera. */
  function pushWheels(car,into=null) {
    const {spec}=car,list=wheels[car.rim],m=car.matrix;
    // Standing wheels disappear into the middle body's baked wheels.
    // Carry the body origin in their unused spin channels so all four
    // use the body's dither distance, even when seen end on.
    if(car.fixed){spins[0]=m[12];spins[1]=m[13];spins[2]=m[14];}
    else spins[1]=spins[2]=0;
    spins[3]=car.wear[3];
    let all=axlesOf.get(spec);
    if (!all) axlesOf.set(spec,all=wheelsOf(spec));
    for (let k=0;k<all.length*2;k++) {
      // Both tractor rear axles ride the same suspension pair.
      const index=k<4?k:k-2,pose=car.wheelPoses?.[index];
      if (car.lost>>index&1) continue;
      const w=all[k>>1],x=w[0],r=w[1],a=w[2],twin=w[3],side=k%2?-1:1;
      const angle=pose?.angle ?? car.wheelAngle,steer=pose?.steer ?? (k<2 && !spec.trailer?car.steer:0);
      if(!car.fixed)spins[0]=smoothstep(16,42,Math.abs(pose?.spin ?? car.spin));
      // Axle along x; the right-hand wheel is turned to face out, so it spins the other way.
      Q.setFromEuler(E.set(side>0?angle:-angle,steer+(side>0?0:Math.PI),0,'YXZ'));
      for (let d=0;d<(twin?2:1);d++) {
        W.compose(V.set(side*(x-d*r*.64),car.hubs?.[index] ?? r,a),Q,S3.setScalar(r));
        M4.fromArray(m).multiply(W);
        if (into) into(list,M4.elements,car,spins);else list.push(M4.elements,car,spins);
      }
    }
  }
  // A cell near the eye: what its parked cars draw in the picture, worked out from where the eye is and where it looks, and kept while the
  // eye stays within MOVE of there and turns less than TURN, as blocks that stay on the card. The blocks hold what the car-by-car pass draws
  // and no more: a car whose answer could change within MOVE and TURN is decided each frame, as that pass did. That is a car within MOVE of
  // a band's start or end or of the contact shadow's reach, or that may come into or leave the view cone (loose), and the low and far
  // bodies of a car under another deck (shut(), the strip). A car that cannot come into the cone (its sphere grown by MOVE, the cone by
  // TURN) is left out. A cell with a car not standing still (door open, not fixed) goes car by car.
  const MOVE=8,YMOVE=1,TURN=.1,COS_TURN=Math.cos(TURN);
  // Working cells out again takes at most REBUILD ms a frame (the time spent working them out, not the frame's other fleet work); past it a
  // cell is drawn car by car that frame (the same picture), so a big garage coming into reach never holds a frame up.
  const REBUILD=2;let rebuildSpent=0;
  const sameCone=(a,b)=>a===b || !!a && !!b && a[3]===b[3] && a[4]===b[4] && a[0]*b[0]+a[1]*b[1]+a[2]*b[2]>=COS_TURN;
  // Rebuilds' working state, kept from rebuild to rebuild so that working a cell out again makes only what it keeps (perf audit B11):
  // cars gathered by instance list in the order the lists are first met (a Map's insertion order, as before), the garages met (first met
  // first), the cone widened by TURN, rows staged before a block is cut from them, and [list, entry] pairs for the cache's map.
  let stamp=0,gn=0,gsN=0,en=0,rk=0,rowCap=0,rm=null,rp=null,rl=null,rw=null;
  const gathered=new Map(),gOrder=[],gsK=[],gsV=[],ents=[],WIDE=[0,0,0,0],NO_SIG=new Uint8Array(0),NO_BLOCKS=[];
  const gatherStart=()=>{stamp++;gn=0;gsN=0;en=0;};
  const gather=(list,car)=>{
    let g=gathered.get(list);
    if (!g) gathered.set(list,g={list,a:[],n:0,stamp:0});
    if (g.stamp!==stamp) {g.stamp=stamp;g.n=0;gOrder[gn++]=g;}
    g.a[g.n++]=car;
  };
  /** Did the old cache gather the same cars for this list (then its block is kept as it is)? */
  const sameGather=(g,b)=>{if (!b || g.n!==b.length) return false;for (let i=0;i<g.n;i++) if (g.a[i]!==b[i]) return false;return true;};
  /** Let go of what the working state holds (no car or garage kept alive by it). */
  const gatherEnd=()=>{
    for (let i=0;i<gn;i++) {const g=gOrder[i];for (let k=0;k<g.n;k++) g.a[k]=null;g.n=0;gOrder[i]=null;}
    for (let i=0;i<gsN;i++) gsK[i]=null;
    for (let i=0;i<en;i++) ents[i]=null;
    gn=gsN=en=0;
  };
  const meet=g=>{for (let i=0;i<gsN;i++) if (gsK[i]===g) return;gsK[gsN]=g;gsV[gsN++]=g.v;};
  /** The garages met, as [garage, v] pairs: the old cache's own array when it holds the same. */
  const metOf=old=>{
    if (old && old.length===gsN) {let i=0;while (i<gsN && old[i][0]===gsK[i] && old[i][1]===gsV[i]) i++;if (i===gsN) return old;}
    const out=[];
    for (let i=0;i<gsN;i++) out.push([gsK[i],gsV[i]]);
    return out;
  };
  /** The cache's list -> {b, cars} map: the old one's, filled again. */
  const carsOf=old=>{const cars=old ?? new Map();cars.clear();for (let i=0;i<en;i+=2) cars.set(ents[i],ents[i+1]);return cars;};
  const rowRoom=k=>{
    if (k<=rowCap) return;
    const c=Math.max(64,k*2),grow=(a,w)=>{const b=new Float32Array(c*w);if (a) b.set(a);return b;};
    rm=grow(rm,16);rp=grow(rp,4);rl=grow(rl,4);rw=grow(rw,4);rowCap=c;
  };
  /** One row staged: a matrix, its car's paint and lamps, a wear. */
  const row=(m,car,w)=>{rowRoom(rk+1);rm.set(m,rk*16);const c=car.paint,o=rk*4;rp[o]=c[0];rp[o+1]=c[1];rp[o+2]=c[2];rp[o+3]=paintTag(car);rl.set(car.lamps,o);rw.set(w,o);rk++;};
  const wheelRow=(list,m,car,w)=>row(m,car,w);
  /** The rows staged, as a block. */
  const cut=()=>({n:rk,m:rm.slice(0,rk*16),paint:rp.slice(0,rk*4),lights:rl.slice(0,rk*4),wear:rw.slice(0,rk*4)});
  /** A block of the cars gathered for one list: matrices, paint, lamps and wear end to end. */
  const blockOfGather=g=>{
    const n=g.n,b={n,m:new Float32Array(n*16),paint:new Float32Array(n*4),lights:new Float32Array(n*4),wear:new Float32Array(n*4)};
    for (let k=0;k<n;k++) {const car=g.a[k];b.m.set(car.matrix,k*16);const c=car.paint;b.paint[k*4]=c[0];b.paint[k*4+1]=c[1];b.paint[k*4+2]=c[2];b.paint[k*4+3]=paintTag(car);b.lights.set(car.lamps,k*4);b.wear.set(car.wear,k*4);}
    return b;
  };
  /** Is d within MOVE of a distance where what a parked car draws changes (EDGES)? */
  const nearEdge=d=>{for (let i=0;i<EDGES.length;i++) if (Math.abs(d-EDGES[i])<MOVE) return true;return false;};
  function picOf(cell,vx,vy,vz,cone) {
    const old=cell.pic;
    if (old && old.rule===rule.covered && old.sight===rule.sight && (old.x-vx)**2+(old.y-vy)**2+(old.z-vz)**2<MOVE*MOVE && sameCone(old.cone,cone)
      && (!old.gs.length || Math.abs(old.y-vy)<YMOVE && picGaragesHold(old.gs))) return old;
    if (rebuildSpent>=REBUILD) return null; // this frame's share of working out is spent: car by car, as before
    const t0=performance.now();
    try {return makePic(cell,vx,vy,vz,cone,old);} finally {rebuildSpent+=performance.now()-t0;}
  }
  function makePic(cell,vx,vy,vz,cone,old) {
    stats.picMade++;
    gatherStart();
    const covered=[],loose=[],near=bands.near[3],all=cell.list;
    let wide=null;
    if (cone) {WIDE[0]=cone[0];WIDE[1]=cone[1];WIDE[2]=cone[2];WIDE[3]=cone[3]+TURN;WIDE[4]=cone[4];wide=WIDE;}
    let live=false;
    for (let i=0;i<all.length;i++) {
      const car=all[i];
      if (car.hidden) continue;
      if (!car.fixed || car.door>.005) {live=true;break;}
      const dx=car.x-vx,dy=car.y-vy,dz=car.z-vz,d=hypot3(dx,dy,dz),t=tiers[car.type],deep=car.under && rule.covered<3;
      if (d>bands.far[3]+MOVE) continue; // past the far end (cells across it): never drawn
      if (wide) {
        if (!inCone(wide,dx,dy,dz,d,6+MOVE)) continue; // stays out of the cone while the picture is kept
        // In it for sure: its middle stays inside the cone from anywhere within MOVE, looking anywhere within TURN. Else frame by frame.
        const depth=cone[4]?hypot2(dx,dz):d;
        if (!(depth>MOVE*1.2 && Math.acos(Math.max(-1,Math.min(1,(dx*cone[0]+dy*cone[1]+dz*cone[2])/depth)))+Math.asin(MOVE/depth)<cone[3]-TURN)) {loose.push(car);continue;}
      }
      if (nearEdge(d)) {loose.push(car);continue;}
      if (d<near) {gather(t.near,car);gather(wheels[car.rim],car);}
      if (d>bands.mid[0] && d<bands.mid[3]) gather(t.mid,car);
      if (!deep) {if (d>bands.low[0] && d<bands.low[3]) gather(t.low,car);if (d>bands.far[0]) gather(t.far,car);}
      else if (d>bands.low[0]) {
        // Under another deck, past the mid body: its low and far bodies kept as coveredOf keeps them, where the answer holds for every eye
        // within MOVE and YMOVE (shutFor sure, the strip's height clear of the eye's). Decided each frame where it may not, and where the
        // eye could come to its garage within MOVE (there every car is drawn).
        const g=garages.get(car.garage),low=d<bands.low[3],far=d>bands.far[0];
        if (g && vx>g.x0-12-MOVE && vx<g.x1+12+MOVE && vz>g.z0-12-MOVE && vz<g.z1+12+MOVE && vy>g.y0-6-MOVE && vy<g.y1+14+MOVE) covered.push(car);
        else {
          if (g) meet(g);
          let sure=true,strip=false,shutNow=false;
          if (far && car.y-(g?.y0 ?? car.y)>1) {strip=vy-car.y<3.2;if (Math.abs(vy-car.y-3.2)<=YMOVE) sure=false;}
          if (low || far && !strip) {
            if (rule.covered===2) shutNow=true;
            else if (rule.sight) {const r=shutFor(car,vx,vy,vz,MOVE,YMOVE);if (r<0) sure=false;else {shutNow=(r&1)===1;if (r<2) sure=false;}}
          }
          if (!sure) {covered.push(car);stats.coveredLive++;}
          else {stats.coveredKept++;if (low && !shutNow) gather(t.low,car);if (far && !(shutNow || strip)) gather(t.far,car);}
        }
      }
      if (d<CONTACT && !car.airborne) gather(contact,car);
    }
    const blocks=[];
    if (!live) for (let i=0;i<gn;i++) {
      const g=gOrder[i],list=g.list,was=old?.cars.get(list);
      if (sameGather(g,was?.cars)) {blocks.push([list,was.b]);ents[en++]=list;ents[en++]=was;continue;}
      rk=0;
      if (list===contact) for (let k=0;k<g.n;k++) {const car=g.a[k];row(footprint(car),car,car.wear);}
      else if (wheelAll.includes(list)) for (let k=0;k<g.n;k++) pushWheels(g.a[k],wheelRow);
      else for (let k=0;k<g.n;k++) {const car=g.a[k];row(car.matrix,car,car.wear);}
      const b=cut();
      blocks.push([list,b]);ents[en++]=list;ents[en++]={b,cars:g.a.slice(0,g.n)};
    }
    stats.loose+=loose.length;
    let kc=null;
    if (cone) {kc=old?.cone ?? [0,0,0,0];kc[0]=cone[0];kc[1]=cone[1];kc[2]=cone[2];kc[3]=cone[3];kc[4]=cone[4];}
    const pic={x:vx,y:vy,z:vz,cone:kc,rule:rule.covered,sight:rule.sight,gs:metOf(old?.gs),live,blocks,covered,loose,cars:carsOf(old?.cars)};
    gatherEnd();
    return cell.pic=pic;
  }
  /** A cell past the mid body: its cars under another deck in the low and far bodies, decided as show() decides them with the cell's distance,
   *  kept as blocks while the eye stays within MOVE of where they were decided, the bands the cell is in and its garages unchanged. A car whose
   *  answer could change within MOVE (shutFor not sure, its strip's height near the eye's, insets still to come) is decided every frame. */
  function coveredOf(w,low,far,vx,vy,vz) {
    const c=w.deep,skipUp=!low && far && rule.covered<3 && vy-w.low<3.2;
    if (c) {
      const why=c.low!==low || c.far!==far || c.skipUp!==skipUp || c.rule!==rule.covered || c.sight!==rule.sight?'flags':!c.firm?'firm':(c.x-vx)**2+(c.z-vz)**2>=MOVE*MOVE?'move':Math.abs(c.y-vy)>=YMOVE?'height':picGaragesHold(c.gs)?null:'garage';
      if (!why) {stats.deepKept++;return c;}
      stats.why[why]=(stats.why[why] ?? 0)+1;
    } else stats.why.none=(stats.why.none ?? 0)+1;
    if (rebuildSpent>=REBUILD) return null;
    const t0=performance.now();
    try {return makeCovered(w,low,far,vx,vy,vz,c,skipUp);} finally {rebuildSpent+=performance.now()-t0;}
  }
  /** One car of makeCovered: gathered into its lists when sure, else into live. */
  function coverOne(car,low,far,vx,vy,vz,live) {
    const t=tiers[car.type],under=car.under && rule.covered<3,g=garages.get(car.garage);
    if (g) meet(g);
    let sure=true,strip=false,shutNow=false;
    if (under && far && car.y-(g?.y0 ?? car.y)>1) {strip=vy-car.y<3.2;if (Math.abs(vy-car.y-3.2)<=YMOVE) sure=false;}
    if (under && (low || far && !strip)) {
      if (rule.covered===2) shutNow=true;
      else if (rule.sight) {const r=shutFor(car,vx,vy,vz,MOVE,YMOVE);if (r<0) sure=false;else {shutNow=(r&1)===1;if (r<2) sure=false;}}
    }
    if (!sure) {live.push(car);return;}
    if (low && !shutNow) gather(t.low,car);
    if (far && !(shutNow || strip)) gather(t.far,car);
  }
  function makeCovered(w,low,far,vx,vy,vz,c,skipUp) {
    stats.deepMade++;
    gatherStart();
    const live=[];
    for (let i=0;i<w.covered.length;i++) coverOne(w.covered[i],low,far,vx,vy,vz,live);
    if (!skipUp) for (let i=0;i<w.up.length;i++) coverOne(w.up[i],low,far,vx,vy,vz,live);
    const blocks=[];
    for (let i=0;i<gn;i++) {
      const g=gOrder[i],list=g.list,was=c?.cars.get(list);
      if (sameGather(g,was?.cars)) {blocks.push([list,was.b]);ents[en++]=list;ents[en++]=was;}
      else {const b=blockOfGather(g);blocks.push([list,b]);ents[en++]=list;ents[en++]={b,cars:g.a.slice(0,g.n)};}
    }
    // Whether the strip's skip itself can change within MOVE (the eye's height against the lowest upper deck's).
    const firm=!(far && !low && rule.covered<3 && Math.abs(vy-w.low-3.2)<=YMOVE);
    stats.live+=live.length;
    const deep={x:vx,y:vy,z:vz,low,far,skipUp,rule:rule.covered,sight:rule.sight,firm,gs:metOf(c?.gs),blocks,live,cars:carsOf(c?.cars)};
    gatherEnd();
    return w.deep=deep;
  }
  // own: the free camera of the tools draws the frame from elsewhere; while it updates the fleet the game's own update (from the
  // player's camera, a frame drawn by nobody) is left out: the lists it wrote were written again before the frame was drawn.
  let ownedAt=-1e9;
  // This frame's eye, view cone and step, for the per-car and per-cell work below (made once, not a closure each frame: perf audit B11).
  let VX=0,VY=0,VZ=0,CONE=null,DT=0;
  const END=bands.far[3],FULL=bands.mid[3];
  /**
   * Whose shade a car throws: its own body's, near and far, whatever is drawn of it. A parked one's threw that of its plain hull (parked-shell.js)
   * from 26 metres on, a hand's breadth wider all round and square before: all along a street the shade of the parked cars shrank with a
   * jerk as one came by. Only what the widest map alone reaches, a hundred metres off and more, has the plain hull's: its texels are wider than that.
   */
  const shadeOf=(type,map,fixed=true)=>fixed && map===2?tiers[type]:traffic[type];
  /** One car at distance d from the eye. map: the innermost shadow map that reaches it. seen: may it be in the picture? */
  function cast(car,d,map) {
    if (!car.fixed && rule.shadeKept && live) {goes[goesN++]=car;car.inMap=map;car.away=d;return;}
    if (map===0 && car.fixed && d>=bands.near[3]) map=ALL;
    const t=shadeOf(car.type,map,car.fixed);
    t.cast[map][t.castN[map]++]=car;
  }
  function show(car,d,map,seen) {
    if (map<3 && !shaded(car) && !(car.spec.motorcycle && car.riderPose[2]<0)) cast(car,d,map);
    if (seen) bodies(car,d);
  }
  /** The cars that move, and throw a shadow: at most MOVERS of them, the nearest. */
  function castMoving() {
    if (goesN>MOVERS) {
      goes.length=goesN;goes.sort((a,b)=>a.away-b.away);goesN=MOVERS;
    }
    for (let i=0;i<goesN;i++) {
      const car=goes[i],t=traffic[car.type],list=car.inMap?t.runs:t.run;
      list.push(car.matrix,car);
      cascadesNow(list.sorting.at);
    }
  }
  const MOVERS=320,goes=[];
  let goesN=0,live=false;
  // Round the body as drawn, whatever its pitch and roll.
  const awaying=moves(running,(push,map)=>{
    for (let i=0;i<goesN;i++) {
      const car=goes[i],b=car.spec;
      if (map===2 && !car.inMap) continue;
      const tall=(b.tall ?? b.height)/2,off=(b.front+b.end)/2,m=car.matrix;
      push(m[12]+m[4]*tall+m[8]*off,m[13]+m[5]*tall+m[9]*off,m[14]+m[6]*tall+m[10]*off,Math.hypot(b.front-b.end,b.width,tall*2)/2+.35);
    }
  },{wide:true});
  /** What one car in the picture draws at distance d from the eye. */
  function bodies(car,d) {
    const t=car.fixed?tiers[car.type]:traffic[car.type],range=car.fixed?bands:driving;
    if (car.spec.motorcycle) {
      for (const k of TIER_NAMES) if (d>range[k][0] && d<range[k][3]) t[k].push(car.matrix,car,car.riderPose);
      if (d<CONTACT && !car.airborne) contact.push(footprint(car),car);
      return;
    }
    if (d<range.near[3]) {
      if (car.door>.005) {
        const o=parts(car.type),h=o.hinge;
        o.body.push(car.matrix,car);
        // (In the car's own axes, so that its paint, dust and pressings stay where they are when it moves.)
        W.makeRotationY(-car.door);const e=W.elements;
        M4.fromArray(car.matrix).multiply(W.setPosition(h[0]-e[0]*h[0]-e[8]*h[2],0,h[2]-e[2]*h[0]-e[10]*h[2]));
        o.door.push(M4.elements,car);
      } else t.near.push(car.matrix,car);
      pushWheels(car);
    }
    if (d>range.mid[0] && d<range.mid[3]) t.mid.push(car.matrix,car);
    // Under another deck a car shows only through the open sides. Past the mid body's start (110-135 m) one that no line from the eye
    // can reach through them is left out of the low and far bodies (shut()). Past the far body's start (190-220 m), from an eye no higher
    // than its ceiling, it shows at most between the spandrel (1.07 m) and its roof, a strip of 1-4 pixels: it dithers out with the
    // low body (not on the ground deck, which has no spandrel all round). On or in its own garage every car is drawn.
    // The sight test (thousands of cars downtown) only where its answer can change what is drawn.
    const low=d>range.low[0] && d<range.low[3],far=d>range.far[0];
    const under=d>range.low[0] && car.under && rule.covered<3 && !atGarage.has(car.garage);
    const strip=under && far && VY-car.y<3.2 && car.y-(garages.get(car.garage)?.y0 ?? car.y)>1;
    const shutNow=under && (low || far && !strip) && (rule.covered===2 || rule.sight && shutKept(car,VX,VY,VZ));
    if (low && !shutNow) t.low.push(car.matrix,car);
    if (far && !(shutNow || strip)) t.far.push(car.matrix,car);
    if (d<CONTACT && !car.airborne) contact.push(footprint(car),car);
  }
  /** What deep() would draw of a car (bit 1 the low body, bit 2 the far one), without drawing it. */
  function deepOf(car,d) {
    const low=d>bands.low[0] && d<bands.low[3],far=d>bands.far[0];
    if (!low && !far) return 0;
    const under=car.under && rule.covered<3 && !atGarage.has(car.garage);
    const strip=under && far && VY-car.y<3.2 && car.y-(garages.get(car.garage)?.y0 ?? car.y)>1;
    const shutNow=under && (low || far && !strip) && (rule.covered===2 || rule.sight && shutKept(car,VX,VY,VZ));
    return (low && !shutNow?1:0) | (far && !(shutNow || strip)?2:0);
  }
  /** A far cell's covered cars decided each frame: their rows kept as blocks, made again only when a decision changes (deep(), as blocks). */
  function liveKept(c,d) {
    const n=c.live.length;
    if (!c.sig || c.sig.length!==n) {c.sig=n?new Uint8Array(n).fill(255):NO_SIG;c.liveBlocks=null;}
    let same=!!c.liveBlocks;
    for (let i=0;i<n;i++) {const v=deepOf(c.live[i],d);if (v!==c.sig[i]) {c.sig[i]=v;same=false;}}
    if (!same) {
      gatherStart();
      for (let i=0;i<n;i++) {const car=c.live[i],t=tiers[car.type];if (c.sig[i]&1) gather(t.low,car);if (c.sig[i]&2) gather(t.far,car);}
      let out=NO_BLOCKS;
      if (gn) {out=[];for (let i=0;i<gn;i++) out.push([gOrder[i].list,blockOfGather(gOrder[i])]);}
      gatherEnd();
      c.liveBlocks=out;
      stats.liveMade++;
    }
    const lb=c.liveBlocks;
    for (let i=0;i<lb.length;i++) lb[i][0].keep(lb[i][1]);
  }
  /** The low and far bodies of a parked car under another deck, as show() decides them. */
  function deep(car,d) {
    const t=tiers[car.type],low=d>bands.low[0] && d<bands.low[3],far=d>bands.far[0];
    if (!low && !far) return;
    const under=car.under && rule.covered<3 && !atGarage.has(car.garage);
    const strip=under && far && VY-car.y<3.2 && car.y-(garages.get(car.garage)?.y0 ?? car.y)>1;
    const shutNow=under && (low || far && !strip) && (rule.covered===2 || rule.sight && shutKept(car,VX,VY,VZ));
    if (low && !shutNow) t.low.push(car.matrix,car);
    if (far && !(shutNow || strip)) t.far.push(car.matrix,car);
  }
  /** Is the eye at this garage (every car of it drawn)? */
  const atOne=(b,id)=>{if (VX>b.x0-12 && VX<b.x1+12 && VZ>b.z0-12 && VZ<b.z1+12 && VY>b.y0-6 && VY<b.y1+14) atGarage.add(id);};
  /** A car that may move: posed, its lamps eased, drawn and cast. */
  function moveOne(car) {
    if (car.hidden) return;
    const dx=car.x-VX,dy=car.y-VY,dz=car.z-VZ,d=hypot3(dx,dy,dz);
    if (d>END) return;
    const seen=!CONE || inCone(CONE,dx,dy,dz,d,6),map=innermost(car.x,car.y,car.z,REACH);
    if (!car.fixed) {
      // Behind the eye and outside every shadow map nobody asks how it stands.
      if (seen || map<3) pose(car);
      const l=car.lights,p=car.lamps;
      p[0]=damp(p[0],l.head,6,DT);p[1]=damp(p[1],l.brake,18,DT);p[2]=l.turn;p[3]=damp(p[3],l.reverse,10,DT);
    }
    show(car,d,map,seen);
    if (seen && !car.fixed) lamps.push(car,d,VX,VZ);
  }
  /** A cell of parked cars: most are far, behind, or outside every shadow map, and asked of once. */
  function cellOne(cell) {
    const vx=VX,vy=VY,vz=VZ,cone=CONE,end=END,full=FULL;
    const dx=cell.x-vx,dy=cell.y-vy,dz=cell.z-vz,d=hypot3(dx,dy,dz);
    if (d-cell.r>end) return;
    // A cell is in the picture unless all of it lies outside the cone about the view.
    const seen=!cone || inCone(cone,dx,dy,dz,d,cell.r),map=innermost(cell.x,cell.y,cell.z,cell.r+REACH);
    // A cell the nearest map reaches only in part gives that map its cars one by one: the map is small, a cell of garages is not.
    // A cell the nearest map reaches only in part (each) gave that map its cars one by one. With rule.cellCasts (the default since
    // B7) it casts as one block, as cells wholly in reach do: a car outside a map's box and its reach is outside that map's view from
    // the sun, so drawing it there changes no texel (far bodies go to maps 1 and 2 as before; the nearest takes low bodies only).
    const whole=d+cell.r<=end,partial=!rule.cellCasts && map===0 && innermost(cell.x,cell.y,cell.z,REACH-cell.r)!==0;
    // Only a cell touching the detailed shadow radius needs to split its casters.
    const each=partial || map<3 && d-cell.r<bands.near[3];
    if (map<3 && whole && !each) {
      // The shadows of a cell that lies within reach as a whole are one copy.
      const b=castsOf(cell);
      const to=map || ALL;
      for (const type in b) {const t=shadeOf(type,to);t.blocks[to][t.blockN[to]++]=b[type];}
    }
    if (!seen && (whole && !each || map>2)) return;
    const plain=d-cell.r>full && d+cell.r<end;
    // All of the cell past the mid body: every car in it takes the same bodies (show() with the cell's distance), so those not under a deck
    // are copied as one block a type, not car by car (downtown: thousands of parked cars a frame). A cell across the far end too: a far
    // body past it is dithered out whole by its band (material.js uBand), so drawing it there changes no pixel; shadows stay car by car.
    if (d-cell.r>full && seen && !each && (whole || map>2)) {
      const w=cell.draw ??= drawOf(cell.list,garages);
      const low=d>bands.low[0] && d<bands.low[3],far=d>bands.far[0];
      if (rule.keep) {for (const type in w.by) {const b=w.by[type];if (low) tiers[type].low.keep(b);if (far) tiers[type].far.keep(b);}}
      else for (const type in w.by) {const b=w.by[type];if (low) tiers[type].low.fillAll(b);if (far) tiers[type].far.fillAll(b);}
      let at=false;
      if (atGarage.size) for (const id of w.ids) if (atGarage.has(id)) {at=true;break;}
      if (rule.keep && !at) {
        const c=coveredOf(w,low,far,vx,vy,vz);
        if (c) {
          const cb=c.blocks;
          for (let i=0;i<cb.length;i++) cb[i][0].keep(cb[i][1]);
          if (rule.liveKept) liveKept(c,d);else for (let i=0;i<c.live.length;i++) deep(c.live[i],d);
          return;
        }
      }
      for (let i=0;i<w.covered.length;i++) show(w.covered[i],d,3,true);
      // Past the low body, from no higher than any of their ceilings, the upper covered cars all dither out (show()'s strip): skipped
      // as a whole unless the eye is at one of their garages.
      if (!low && far && rule.covered<3 && !at && vy-w.low<3.2) return;
      for (let i=0;i<w.up.length;i++) show(w.up[i],d,3,true);
      return;
    }
    const p=!plain && seen && rule.keep?picOf(cell,vx,vy,vz,cone):null;
    if (p && !p.live) {
      const pb=p.blocks;
      for (let i=0;i<pb.length;i++) pb[i][0].keep(pb[i][1]);
      for (let i=0;i<p.loose.length;i++) {
        const car=p.loose[i],q=hypot3(car.x-vx,car.y-vy,car.z-vz);
        if (q<=end && (!cone || inCone(cone,car.x-vx,car.y-vy,car.z-vz,q,6))) bodies(car,q);
      }
      for (let i=0;i<p.covered.length;i++) {
        const car=p.covered[i],q=hypot3(car.x-vx,car.y-vy,car.z-vz);
        if (q<=end && (!cone || inCone(cone,car.x-vx,car.y-vy,car.z-vz,q,6))) deep(car,q);
      }
      // Shadows as the car-by-car pass gave them.
      if (!(whole && !each)) for (let i=0;i<cell.list.length;i++) {
        const car=cell.list[i];
        if (car.hidden) continue;
        const q=hypot3(car.x-vx,car.y-vy,car.z-vz),m=partial?innermost(car.x,car.y,car.z,REACH):map;
        if (q<=end && m<3 && !shaded(car)) cast(car,q,m);
      }
      return;
    }
    for (let i=0;i<cell.list.length;i++) {
      const car=cell.list[i];
      if (car.hidden) continue;
      const q=plain?d:hypot3(car.x-vx,car.y-vy,car.z-vz);
      if (q<=end) show(car,q,partial?innermost(car.x,car.y,car.z,REACH):whole&&!each?3:map,seen && (plain || !cone || inCone(cone,car.x-vx,car.y-vy,car.z-vz,q,6)));
    }
  }
  function update(camera,dt,time=0,own=false) {
    if (own) ownedAt=performance.now();else if (performance.now()-ownedAt<250) return;
    if (!cars.size) {
      // The last one gone: its wheels, its shadow on the road and its lamps too.
      if (built) {
        for (const list of [...listsAll,wheelAll,...openedAll.map(o=>[o.body,o.door]),[contact]]) for (const l of list) {l.begin();l.end();}
        lamps.begin(camera,camera.view?.fullHeight ?? camera.userData?.height);lamps.end();
      }
      return;
    }
    if (!built) {if (!settled) return;build();}
    camera.updateMatrixWorld();
    const vx=camera.matrixWorld.elements[12],vy=camera.matrixWorld.elements[13],vz=camera.matrixWorld.elements[14];
    uniforms.uViewer.value.set(vx,vy,vz);
    const cone=coneOf(camera);
    uniforms.uTime.value=time%1000;
    platesOf(env.place.lat,env.place.lon);
    VX=vx;VY=vy;VZ=vz;CONE=cone;DT=dt;
    for (let i=0;i<tierAll.length;i++) {
      const t=tierAll[i],ls=listsAll[i];
      for (let k=0;k<ls.length;k++) ls[k].begin();
      t.castN.fill(0);t.blockN.fill(0);
    }
    for (let i=0;i<wheelAll.length;i++) wheelAll[i].begin();
    for (let i=0;i<openedAll.length;i++) {openedAll[i].body.begin();openedAll[i].door.begin();}
    contact.begin();
    lamps.begin(camera,camera.view?.fullHeight ?? camera.userData?.height);
    atGarage.clear();
    budget[0]=budget[1]=20000;
    rebuildSpent=0;
    garages.forEach(atOne);
    goesN=0;live=lays.on;
    moving.forEach(moveOne);
    // Parked cars by the cell: most are far, behind, or outside every shadow map, and asked of once.
    cells.forEach(cellOne);
    castMoving();
    for (let i=0;i<tierAll.length;i++) {
      const t=tierAll[i];
      // The nearest map takes the low body; all three take the far one, the nearest only when its sorting is out of date. Whole cells'
      // copies are kept on the card (written when they come or move), car-by-car casters pushed each frame.
      if (!rule.shadeKept) {
        const near=t.shadowOld.sorting,far=t.shadeOld.sorting;
        for (const k of [0,ALL]) {
          for (let j=0;j<t.castN[k];j++) {const car=t.cast[k][j];t.shadowOld.push(car.matrix,car);}
          for (let j=0;j<t.blockN[k];j++) t.shadowOld.fill(t.blocks[k][j].m);
        }
        near.counts[0]=t.shadowOld.count;near.counts[1]=near.counts[2]=far.counts[0]=0;
        for (const k of [ALL,0,1,2]) {
          for (let j=0;j<t.castN[k];j++) {const car=t.cast[k][j];t.shadeOld.push(car.matrix,car);}
          for (let j=0;j<t.blockN[k];j++) t.shadeOld.fill(t.blocks[k][j].m);
          if (k===1 || k===2) far.counts[k]=t.shadeOld.count;
        }
        cascadesNow(near.at);cascadesNow(far.at);
        continue;
      }
      for (let j=0;j<t.castN[0];j++) {const car=t.cast[0][j];t.shadow.push(car.matrix,car);}
      for (let j=0;j<t.blockN[0];j++) t.shadow.keep(t.blocks[0][j]);
      cascadesNow(t.shadow.sorting.at);
      for (let k=0;k<=ALL;k++) {
        const s=t.shades[k];
        for (let j=0;j<t.castN[k];j++) {const car=t.cast[k][j];s.push(car.matrix,car);}
        for (let j=0;j<t.blockN[k];j++) s.keep(t.blocks[k][j]);
        cascadesNow(s.sorting.at);
      }
      // Let go of this frame's shadow blocks (a cell gone is not kept alive by them).
      for (let k=0;k<=ALL;k++) for (let j=0;j<t.blockN[k];j++) t.blocks[k][j]=null;
    }
    for (let i=0;i<listsAll.length;i++) for (let k=0,ls=listsAll[i];k<ls.length;k++) ls[k].end();
    for (let i=0;i<wheelAll.length;i++) wheelAll[i].end();
    for (let i=0;i<openedAll.length;i++) {openedAll[i].body.end();openedAll[i].door.end();}
    contact.end();
    lamps.end();
    stats.written=sent;
  }
  // What stands well outside the picture is not drawn in it: the view's corners and a wide margin, so that no turn of the head shows it missing.
  const inCone=(c,dx,dy,dz,d,r)=>{
    if (c[4]) d=hypot2(dx,dz);
    return d<r*1.2 || Math.acos(Math.max(-1,Math.min(1,(dx*c[0]+dy*c[1]+dz*c[2])/d)))-Math.asin(r/d)<c[3];
  };
  const ahead=[0,0,0,0];
  function coneOf(camera) {
    const view=cull();
    if (!view || !camera.fov) return null;
    const e=camera.matrixWorld.elements,t=Math.tan(camera.fov*Math.PI/360),half=Math.atan(t*hypot2(1,camera.aspect))+.16;
    // The water camera flips only Y. Both views fit in the horizontal
    // wedge through the four screen corners, even with bank and pitch.
    // Round its width outward to keep the cell cache stable on a slope.
    ahead[4]=view==='mirror';
    if (ahead[4]) {
      const length=hypot2(e[8],e[10]);
      if (length<.01 || camera.view?.enabled || camera.filmOffset || camera.zoom<1) return null;
      const x=-e[8]/length,z=-e[10]/length;
      let angle=0;
      for (let i=-1;i<=1;i+=2) for (let j=-1;j<=1;j+=2) {
        const a=-e[8]+t*(i*camera.aspect*e[0]+j*e[4]),b=-e[10]+t*(i*camera.aspect*e[2]+j*e[6]);
        const front=a*x+b*z;
        if (front<=0) return null;
        angle=Math.max(angle,Math.atan2(Math.abs(a*z-b*x),front));
      }
      ahead[0]=x;ahead[1]=0;ahead[2]=z;ahead[3]=Math.ceil(angle*40)/40+.01;
      return ahead;
    }
    if (half>1.45) return null;
    ahead[0]=-e[8];ahead[1]=-e[9];ahead[2]=-e[10];ahead[3]=half;
    return ahead;
  }
  function addPacket(packet) {
    const list=[],pickups=stateMix(stateAt(env.place.lat,env.place.lon))[2];
    for (let k=0;k<packet.count;k++) {
      const o=k*STRIDE,d=packet.data;
      if (taken.has(spot(d[o],d[o+2]))) continue;
      const h=Math.abs(Math.sin(d[o]*91.7+d[o+2]*47.3))*1e4%1,kind=parkedBody(TYPES[Math.round(d[o+7])] ?? 'sedan',h,pickups);
      // `extra` is grade in radians. Garage rows face across their ramp,
      // while other stalls sample height along the length of the vehicle.
      const deck=d[o+4]>1.5,grade=d[o+11];
      const car=add({type:kind,x:d[o],y:d[o+1],z:d[o+2],yaw:d[o+3],pitch:deck?0:grade,roll:deck?grade:0,paint:[d[o+8],d[o+9],d[o+10]],fixed:true});
      car.parked=true;car.park=d[o+5]>1.5?Math.round(d[o+5]):1;car.chance=Math.abs(Math.sin(d[o]*12.9898+d[o+2]*78.233))*43758.5453%1;
      car.hidden=!presentAt(car,hourNow);
      const lock=h*17.3%1;if (lock<.34 && !SPECS[kind].trailer) car.steer=(lock<.17?-1:1)*(.08+(h*131.7%1)*.36); // left with the wheels turned
      car.lamps[2]=.25; // left standing: wears the season (render/season-shade.js)
      if (deck) { // in a garage (garages/build.js): its id, and whether a deck lies over it
        car.garage=d[o+4];car.under=d[o+6]>1.5;
        let b=garages.get(car.garage);
        if (!b) garages.set(car.garage,b={id:car.garage,x0:car.x,x1:car.x,z0:car.z,z1:car.z,y0:car.y,y1:car.y,n:0,v:0,cars:new Set(),grid:null});
        b.cars.add(car);b.v++;
        b.x0=Math.min(b.x0,car.x);b.x1=Math.max(b.x1,car.x);b.z0=Math.min(b.z0,car.z);b.z1=Math.max(b.z1,car.z);b.y0=Math.min(b.y0,car.y);b.y1=Math.max(b.y1,car.y);b.n++;
      }
      settle(car);
      list.push(car);
    }
    return list;
  }
  /** The hour changed (the player did it): parked cars come and go out of the cells. Returns the cars that changed. */
  function hourly(h) {
    hourNow=h;
    const changed=[];
    for (const cell of cells.values()) {
      let any=false;
      for (const car of cell.list) {const hide=!presentAt(car,h);if (hide!==car.hidden && !car.owner) {car.hidden=hide;changed.push(car);any=true;}}
      if (any) {cell.blocks=cell.draw=cell.pic=null;changes++;}
    }
    return changed;
  }
  /** The parked car standing at a point, seen or not. */
  function parkedAt(x,z) {
    const cell=cells.get(`${Math.floor(x/SIZE)},${Math.floor(z/SIZE)}`);
    return cell?.list.find(f=>(f.x-x)**2+(f.z-z)**2<.8) ?? null;
  }
  const api={group,tiers,rule,stood:null,stats,garages,atGarage,add,remove,update,addPacket,
    /** The tiers made now, while the place is being made, so that their programs are linked with it in the background (main.js). */
    /** Settles once the bodies kept in a file are here, or are known not to come: nothing is drawn, or built, before. */
    loading,prime() {if (!built && settled && PRIME) build();},hourly,parkedAt,parkedNear,get changes() {return changes;},pose,cars,bands,traffic,take,putBack,taken:(x,z)=>taken.has(spot(x,z)),forget:()=>taken.clear(),
    removePacket(list) {list.forEach(remove);},
    counts() {return Object.fromEntries(Object.entries(tiers).map(([k,t])=>[k,[t.near.count,t.mid.count,t.low.count+(t.low===traffic[k].low?0:traffic[k].low.count),t.far.count+(t.far===traffic[k].far?0:traffic[k].far.count)]]));},
    /** Its paint changed where it stands, not its shape: the shadows stay as they are. */
    dusted(car) {if (car.cell) car.cell.draw=car.cell.pic=null;},
    /** Blacken and wreck a vehicle for good. */
    wreck(car) {if (car.cell) car.cell.blocks=car.cell.draw=car.cell.pic=null;car.wear[3]=withBurn(car.wear[3],Math.max(car.wear[3]%256,.5));car.wear[0]=Math.max(car.wear[0],.45);car.wear[1]=Math.max(car.wear[1],.5);car.lights.head=car.lights.brake=car.lights.turn=car.lights.reverse=0;car.lamps.fill(0);car.wrecked=true;},
    dispose() {
      for (const ls of listsAll) for (const l of ls) l.dispose();
      for (const l of Object.values(wheels)) l.dispose();
      for (const o of opened.values()) {o.body.dispose();o.door.dispose();}
      wheelMaterial.dispose();atlas.dispose();painted.low.dispose();painted.far.dispose();
      contact.dispose();contactMaterial.map.dispose();contactMaterial.dispose();lamps.dispose();scene.remove(group);
      for (const m of [...Object.values(plain),...Object.values(dressed)]) m.dispose();
      for (const k of Object.values(skins)) k.dispose();
      proxyMaterial.dispose();awaying();
    }};
  return api;
}

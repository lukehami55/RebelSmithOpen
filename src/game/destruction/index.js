// What hits do to the world: marks, broken windows, holes, fires, collapse, falling trees and poles,
// sections of fence, pumps that go up. Costs are bounded, and everything destroyed stays destroyed
// for the session, also when its tile leaves and returns.
import * as THREE from 'three';
import {belongings,collapse as removeTriangles,createRecord,findTriangles,inRing,keyOf,lift,merge,partTriangles,ringArea,ringGap} from '../../world/destruction.js';
import {createShatter} from './shatter.js';
import {createPatches,cutHole,buildPocket,buildMound} from './walls.js';
import {createTopple,takeInstance} from './topple.js';
import {STRIDE} from '../../core/packets.js';
import {hashPoint,rng} from '../../core/rng.js';
import {clamp} from '../core/math.js';
import {blastFalloff} from '../combat/weapon.js';

const BUILDING=/^(building|porch|deck|unit|post|tank|roof|canopy)$/,TOUGH={wood:.85,metal:.8,brick:1.25,glass:1.3,concrete:1.7};
const CUT={wood:1.25,metal:1.15,brick:1,glass:1.1,concrete:.85};
// [kinds, speed a car needs, health, how it goes]
const PROPS=[
  [/^sign\.|^yard\.sign/,{car:3,hp:30,act:'fly'}],[/mailbox/,{car:2.5,hp:25,act:'fly'}],[/hydrant/,{car:6.5,hp:70,act:'fly',jet:true}],[/^bin|trash|cone/,{car:2,hp:20,act:'fly'}],
  [/pump|dispenser|propane/,{car:8,hp:80,act:'pump'}],
  [/lamp\.residential/,{car:7,hp:80,act:'hinge',dark:true}],[/lamp|light/,{car:10.5,hp:150,act:'hinge',dark:true}],[/^signal/,{car:12,hp:190,act:'hinge',dark:true}],
  [/^pole/,{car:13,hp:170,act:'hinge',wires:true}],[/^pylon/,{car:60,hp:900,act:'hinge'}],[/shelter/,{car:9,hp:110,act:'fly'}],
  [/^play\.(deck|tower|posts|firePole)/,{car:7.5,hp:120,act:'hinge'}],[/^(play|sport|site|yard|dock|boat|water)/,{car:5.5,hp:65,act:'fly'}],
];
const ruleOf=kind=>PROPS.find(([re])=>re.test(kind))?.[1] ?? {car:5.5,hp:60,act:'fly'};
const SOFT=/^(veg:|car\.|water|bird|fish|butterfly|squirrel|animal)/;
const CORE={wood:[[.34,.25,.16],[.4,.37,.33]],brick:[[.25,.13,.1],[.38,.36,.33]],concrete:[[.36,.35,.34],[.3,.29,.28]],metal:[[.3,.3,.31],[.4,.36,.3]],glass:[[.33,.33,.34],[.25,.25,.26]]};
const HOLES=60,FIRES=9,FALLEN=10;

export function createDestruction({scene,world,effects,events,renderer,camera,detail=1}) {
  const source=world.source,record=createRecord(),R=rng(5150),r=(a,b)=>a+R()*(b-a);
  const dirty=()=>{source.castersDirty=true;};
  const shatter=createShatter(scene,{renderer,camera,onDirty:dirty}),patches=createPatches(world),topple=createTopple(scene,world,{effects,events,onDirty:dirty});
  const ruin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,side:THREE.DoubleSide}),groups=new Map(),state=new Map(),fires=[],dusts=[],timers=[],jets=[];
  const stumpGeo=new THREE.CylinderGeometry(.5,.62,1,9),stumpMat=new THREE.MeshStandardMaterial({color:0x6d533a,roughness:.95});
  const stumps=new THREE.InstancedMesh(stumpGeo,stumpMat,40);
  Object.assign(stumps,{count:0,frustumCulled:false,castShadow:true,receiveShadow:true,name:'stumps'});
  scene.add(stumps);
  let stumpAt=0,holes=0,warmed=false;
  const m4=new THREE.Matrix4();

  const groupOf=key=>{
    let g=groups.get(key);
    if (!g) {groups.set(key,g=new THREE.Group());g.matrixAutoUpdate=false;g.name='ruins '+key;scene.add(g);}
    return g;
  };
  const materialFor=name=>source.materials?.[name] ?? null;
  const centreOf=c=>c.type==='cylinder'?[c.x,c.z]:c.ring.reduce((s,[x,z])=>[s[0]+x/c.ring.length,s[1]+z/c.ring.length],[0,0]);
  function tileOf(c) {
    const [x,z]=centreOf(c),own=source.tileAt?.(x,z);
    if (own?.colliders?.includes(c)) return own;
    for (const t of source.tiles?.values?.() ?? []) if (x>t.bounds[0]-60 && x<t.bounds[2]+60 && z>t.bounds[1]-60 && z<t.bounds[3]+60 && t.colliders.includes(c)) return t;
    return own ?? null;
  }
  const meshOf=(tile,packet)=>tile.group?.children.find(m=>m.userData.packet===packet);
  function erase(tile,packet,triangles) {
    const range=removeTriangles(packet,triangles),mesh=range && meshOf(tile,packet);
    if (!mesh) return;
    const index=mesh.geometry.index;
    index.clearUpdateRanges();index.addUpdateRange(range[0],range[1]-range[0]);index.needsUpdate=true;
  }
  function dropCollider(tile,c) {c.gone=true;void tile;}
  function addColliders(tile,list) {
    tile.colliders.push(...list);
    tile.grid=null;
  }

  // --- buildings ----------------------------------------------------------------
  /** The building a collider belongs to, with its health. */
  function buildingOf(c) {
    if (c.gone) return null;
    const tile=tileOf(c);
    if (!tile) return null;
    const id=keyOf(c);
    let b=state.get(id);
    if (b && b.tile===tile) return b;
    const s=(tile.meta?.buildings?.structures ?? []).find(q=>q.id===id);
    let ring=s?.ring ?? c.ring,base=s?.base ?? c.y0+1,roof=s?.roof ?? c.y1,box=s?.box;
    if (!ring) ring=Array.from({length:10},(_,k)=>[c.x+Math.cos(k/10*6.283)*c.r,c.z+Math.sin(k/10*6.283)*c.r]);
    const mine=tile.colliders.filter(q=>keyOf(q)===id);
    if (!box) box=mine.reduce((o,q)=>{for (const [x,z] of q.ring ?? [[q.x-q.r,q.z-q.r],[q.x+q.r,q.z+q.r]]) {o[0]=Math.min(o[0],x);o[2]=Math.min(o[2],z);o[3]=Math.max(o[3],x);o[5]=Math.max(o[5],z);}o[1]=Math.min(o[1],q.y0);o[4]=Math.max(o[4],q.y1);return o;},[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
    const area=ringArea(ring),height=Math.max(2,roof-base),material=s?.material ?? c.material ?? (area<280 && height<9?'wood':'concrete'),floors=s?.floors ?? Math.max(1,Math.round(height/3.2));
    const hp=560*Math.pow(clamp(area,12,9000)/150,.62)*Math.pow(height/5,.5)*(TOUGH[material] ?? 1);
    const old=b;
    b={id,tile,ring,base,roof,box,area,height,material,floors,hp:old?.hp ?? hp,full:hp,holes:old?.holes ?? [],pockets:old?.pockets ?? [],windows:s?.windows ?? null,broken:old?.broken ?? new Set(),stage:old?.stage ?? 0,burning:old?.burning ?? 0,colliders:mine,kind:s?.kind ?? 'building',colours:s?.colours ?? null,x:(box[0]+box[3])/2,z:(box[2]+box[5])/2,gone:false};
    state.set(id,b);
    return b;
  }
  const others=(b)=>(b.tile.meta?.buildings?.structures ?? []).filter(s=>s.id!==b.id && s.box[0]<b.box[3]+3 && s.box[3]>b.box[0]-3 && s.box[2]<b.box[5]+3 && s.box[5]>b.box[2]-3).map(s=>s.ring);
  const storeys=b=>{const out=[],h=b.height/b.floors;for (let k=1;k<b.floors+1;k++) out.push(b.base+h*k-.1);return out;};

  /** Break open a wall or roof at a point. */
  function open(b,x,y,z,nx,ny,nz,size,{seed=hashPoint(x,z,Math.round(y*4)),quiet=false,push=3}={}) {
    if (b.gone || holes>=HOLES) return false;
    for (const h of b.holes) if (Math.hypot(h.x-x,h.y-y,h.z-z)<Math.max(h.rx,size)*.8) return false;
    const wide=size*(CUT[b.material] ?? 1),flat=Math.abs(ny)>.6,rx=wide,ry=flat?wide:wide*.86;
    // Never below the floor line: a hole at the foot of a wall would open the ground.
    if (!flat) y=Math.max(y,b.base+ry*.72);
    const depth=flat?.8:Math.min(.9,.5+size*.12);
    const hole=cutHole({tile:b.tile,id:b.id,patches,x,y,z,nx,ny,nz,rx,ry,depth,seed});
    if (!hole || !hole.solid) return false;
    holes++;
    b.holes.push({x,y,z,nx,ny,nz,rx,ry,depth,seed});
    const room=Math.min(flat?1.5:b.height>9?2.2:1.5,Math.sqrt(b.area)*.3),pocket=buildPocket(hole,b.material,{depth:room,floors:storeys(b),seed,charred:quiet?.4:.35},ruin);
    groupOf(b.tile.key).add(pocket);
    b.pockets.push(pocket);
    effects.decals.clear((px,py,pz)=>Math.hypot(px-x,py-y,pz-z)<Math.max(rx,ry)*.95);
    if (!quiet) {
      fling(b,hole,nx,ny,nz,push);
      effects.masonry(x,y,z,nx,ny,nz,size,b.material,hole.tone && hole.tone.map((v,k)=>v*.55+(CORE[b.material] ?? CORE.concrete)[0][k]*.45),Math.round((8+size*7)*detail));
      for (let k=0;k<(b.material==='wood'?1:4);k++) {const a=R()*6.283,d=Math.max(rx,ry)*r(1,1.5),u=hole.u,v=hole.v;effects.decals.add('chip',x+u[0]*Math.cos(a)*d+v[0]*Math.sin(a)*d,y+u[1]*Math.cos(a)*d+v[1]*Math.sin(a)*d,z+u[2]*Math.cos(a)*d+v[2]*Math.sin(a)*d,nx,ny,nz,r(.5,1.1)*Math.min(1.6,size*.6),R()*6.3);}
      if (!flat) effects.decals.add('soot',x+nx*.02,y+ry*1.4,z+nz*.02,nx,ny,nz,rx*2.6,0,{upright:true,tall:1.35,lift:.035});
    }
    dirty();
    return true;
  }
  /** The bits cut from a hole fly out of it. */
  function fling(b,hole,nx,ny,nz,push) {
    const list=byMaterial(hole.fallen);
    shatter.add(list,materialFor,(x,y,z,k)=>{
      const g=world.groundAt(x+nx*2,z+nz*2,y)?.y ?? b.base;
      return {vx:nx*push*(.4+k(6))+(k(7)-.5)*2.4,vy:ny*push+1+k(8)*2.6,vz:nz*push*(.4+k(6))+(k(9)-.5)*2.4,delay:k(10)*.06,spin:3+k(11)*5,floor:g+.03};
    },{cell:b.material==='wood'?.7:.55,limit:900,parent:groupOf(b.tile.key),core:{material:ruin,colours:CORE[b.material] ?? CORE.concrete,thickness:b.material==='wood' || b.material==='metal'?.07:.16}});
  }
  const byMaterial=pieces=>{
    const map=new Map();
    for (const p of pieces) {const key=p.material+p.stride;if (!map.has(key)) map.set(key,[]);map.get(key).push(p);}
    return [...map.values()].map(merge);
  };
  /** Blow out windows near a point. */
  function windows(b,x,y,z,reach) {
    const w=b.windows;
    let heard=0;
    if (!w?.length) return;
    for (let k=0;k<w.length;k+=3) {
      if (b.broken.has(k)) continue;
      const d=Math.hypot(w[k]-x,w[k+1]-y,w[k+2]-z);
      if (d>reach || R()>1.25-d/reach) continue;
      b.broken.add(k);
      if (b.broken.size>90) return;
      const n=wallNormal(b,w[k],w[k+2]);
      if (b.holes.some(h=>Math.hypot(h.x-w[k],h.y-w[k+1],h.z-w[k+2])<h.rx+.6)) continue;
      effects.decals.add('broken',w[k],w[k+1],w[k+2],n[0],0,n[1],b.height>12?1.5:1.15,0,{upright:true,tall:1.15,lift:.05});
      if (heard++<7) effects.glass(w[k],w[k+1],w[k+2],n[0],0,n[1],1.1,9);
    }
    if (heard) events.emit('glass',{x,y,z,n:heard});
  }
  function wallNormal(b,x,z) {
    let best=Infinity,n=[0,1];
    for (let i=0,j=b.ring.length-1;i<b.ring.length;j=i++) {
      const p=b.ring[j],q=b.ring[i],ux=q[0]-p[0],uz=q[1]-p[1],l=ux*ux+uz*uz || 1,t=clamp(((x-p[0])*ux+(z-p[1])*uz)/l,0,1),d=Math.hypot(x-p[0]-ux*t,z-p[1]-uz*t);
      if (d<best) {
        best=d;
        const s=Math.sqrt(l);
        n=[uz/s,-ux/s];
        if (inRing(b.ring,p[0]+ux*.5+n[0]*.3,p[1]+uz*.5+n[1]*.3)) n=[-n[0],-n[1]];
      }
    }
    return n;
  }
  /** Damage to a building at a point. Returns true when it came down. */
  function hurtBuilding(b,amount,{x,y,z,nx=0,ny=0,nz=0,weapon='rocket',size=0,reach=0,direct=false}) {
    if (b.gone) return false;
    b.hp-=amount;
    if (reach) windows(b,x,y,z,reach);
    if (size && direct) open(b,x,y,z,nx,ny,nz,size,{push:weapon==='car'?2:4});
    const left=b.hp/b.full,big=b.area>700 || b.height>11;
    if (direct && big && size) for (const [k,at] of [[1,.72],[2,.46],[3,.22]]) if (left<at && b.stage<k) { // a section of the front comes away
      b.stage=k;
      const grow=clamp(3.2+b.height*.12+k,3.4,7.5),up=Math.abs(ny)>.6?0:r(1,2.5);
      open(b,x,Math.min(b.roof-1,y+up+grow*.6),z,nx,ny,nz,grow,{push:2.2});
      cloud(b.x,b.base,b.z,[[x-3,z-3],[x+3,z-3],[x+3,z+3],[x-3,z+3]],b.material,1.2,y);
    }
    if (weapon!=='car' && weapon!=='bullet' && left<.62 && b.burning<3 && fires.length<FIRES && R()<.8) {
      const h=b.holes[b.holes.length-1];
      if (h) ignite(b,h);
    }
    if (b.hp>0) return false;
    if (weapon==='bullet') {b.hp=1;return false;}
    const count=b.tile.packets.reduce((s,p)=>s+(partTriangles(p,b.id)?.length ?? 0),0);
    if (count>70000 || b.area*b.height>90000) {b.hp=b.full*.04;return false;} // burns, but stands
    collapse(b,x,y,z,weapon);
    return true;
  }
  function ignite(b,h,life=r(55,85)) {
    b.burning++;
    const n=[h.nx,h.nz],flat=Math.abs(h.ny)>.6;
    fires.push({key:Symbol('house fire'),b,x:h.x-h.nx*.5,y:h.y-h.ry*.5,z:h.z-h.nz*.5,fx:flat?1:-n[1],fz:flat?0:n[0],length:h.rx*1.5,width:flat?h.rx:.6,height:.4,t:0,life,k:1});
    effects.decals.add('soot',h.x+h.nx*.03,h.y+h.ry*1.9,h.z+h.nz*.03,h.nx,h.ny,h.nz,h.rx*3,0,{upright:true,tall:1.8,lift:.04});
  }
  /** Dust that boils up around a footprint for a while. */
  function cloud(x,y,z,ring,material,seconds,top) {dusts.push({x,y,z,ring,material,left:seconds,seconds,clock:0,top});}

  /** Everything of a building comes down. */
  function collapse(b,x,y,z,weapon,{quiet=false}={}) {
    if (b.gone) return;
    b.gone=true;
    const tile=b.tile,own=belongings(tile,b.id,{ring:b.ring,box:[b.box[0]-1.6,b.box[1]-.5,b.box[2]-1.6,b.box[3]+1.6,Math.max(b.box[4],b.roof)+7,b.box[5]+1.6],others:others(b)});
    const pieces=[],random=rng(hashPoint(b.x,b.z,7)),pile=clamp(b.height*.14+Math.sqrt(b.area)*.02,.45,5),key=b.id;
    for (const {packet,triangles} of own.packets) {
      if (!quiet) pieces.push(lift(packet,triangles));
      erase(tile,packet,triangles);
    }
    const patched=patches.strip(tile,(px,py,pz)=>py>b.box[1]-1 && ringGap(b.ring,px,pz)<1.4);
    if (!quiet) pieces.push(...patched);
    for (const p of b.pockets) {p.parent?.remove(p);p.geometry.dispose();}
    holes=Math.max(0,holes-b.holes.length);
    b.pockets.length=b.holes.length=0;
    for (const c of b.colliders) dropCollider(tile,c);
    for (const c of own.colliders) dropCollider(tile,c);
    const hidden=hideInside(tile,b.ring,.8,b.box[1]-.5,Math.max(b.box[4],b.roof)+8);
    effects.decals.clear((px,py,pz)=>py>b.base-2 && px>b.box[0]-1.5 && px<b.box[3]+1.5 && pz>b.box[2]-1.5 && pz<b.box[5]+1.5 && ringGap(b.ring,px,pz)<1.2);
    const mound=buildMound({ring:b.ring,base:b.base-.3,height:pile,material:b.material,seed:random()*1000,groundAt:(gx,gz)=>world.groundAt(gx,gz,b.base+1),id:b.id+':rubble'},ruin),group=groupOf(tile.key);
    group.add(mound.mesh);
    addColliders(tile,mound.colliders);
    record.add(key,{type:'building',tile:tile.key,ring:b.ring,box:b.box,roof:b.roof,hide:hidden.map(h=>[h.kind,h.row[0],h.row[2]]),colliders:mound.colliders,others:others(b)});
    state.delete(b.id);
    for (let i=fires.length-1;i>=0;i--) if (fires[i].b===b) fires.splice(i,1);
    dirty();
    if (quiet) return;
    // Chunks: away from the blast near it, inward and down elsewhere; tall ones go storey by storey.
    const tall=b.height>13,span=Math.sqrt(b.area),hitY=clamp(y,b.base+1,b.roof),wood=b.material==='wood';
    const heap=(px,pz,k)=>{const g=ringGap(b.ring,px,pz),in01=g===0?1:clamp(1-g/1.6,0,1),cx=clamp(1-Math.hypot(px-b.x,pz-b.z)/(span*.7+1),0,1);return (world.groundAt(px,pz,b.base+1)?.y ?? b.base)+in01*pile*(.25+.6*cx)*(.5+.6*k)+.02;};
    const list=byMaterial(pieces.concat(slabs(b,random)));
    const handle=shatter.add(list,name=>name==='#slab'?ruin:materialFor(name),(px,py,pz,k)=>{
      const ox=px-b.x,oz=pz-b.z,ol=Math.hypot(ox,oz) || 1,e=clamp(ol/(span*.55),0,1.3),h01=clamp((py-b.base)/b.height,0,1.3),dx=px-x,dy=py-y,dz=pz-z,d=Math.hypot(dx,dy,dz) || 1,near=weapon==='car'?0:clamp(1-d/(span*.5+4),0,1);
      const out=(.25+1.9*e*e*(.3+h01))*(wood?1:.75),kick=near*near*9;
      const delay=tall?(py>=hitY?k(6)*.22:Math.sqrt(2*(hitY-py)/5.4)+k(6)*.18):.04+d*.022+k(6)*.34+(h01>.85?.16:0)-near*.1;
      const vx=ox/ol*out+dx/d*kick+(k(7)-.5)*1.2,vz=oz/ol*out+dz/d*kick+(k(8)-.5)*1.2,vy=near*near*(3+5*k(9))-(tall?.5:0)-k(10)*.4,fall=Math.sqrt(Math.max(.1,py-b.base)*2/9.81),lx=px+vx*fall,lz=pz+vz*fall;
      return {vx,vy,vz,delay:Math.max(0,delay),spin:.5+1.6*k(11)+near*3,floor:heap(lx,lz,k(12))};
    },{cell:clamp(span*.13,1.5,2.4),limit:Math.round((b.height>13?14000:8500)*Math.min(1.3,detail)),parent:group,core:{material:ruin,colours:CORE[b.material] ?? CORE.concrete,thickness:wood || b.material==='metal'?.1:.2}});
    keepFew(tile.key,handle);
    // The heap rises out of the dust.
    mound.mesh.position.y=-pile-1.2;mound.mesh.updateMatrix();
    const last=tall?Math.sqrt(2*Math.max(2,hitY-b.base)/5.4)+.6:.9;
    timers.push({t:0,f(t) {const u=clamp((t-last*.4)/(last*.9+.3),0,1);mound.mesh.position.y=(-pile-1.2)*(1-u*u*(3-2*u));mound.mesh.updateMatrix();if (u>=1) {dirty();return true;}return false;}});
    for (const h of hidden.slice(0,6)) effects.debris.piece('slab',{x:h.row[0],y:h.row[1]+.5,z:h.row[2],vx:r(-3,3),vy:r(1,4),vz:r(-3,3),size:[r(.4,.9),1.2,r(.4,.8)],color:[.4,.4,.39],life:80},R);
    cloud(b.x,b.base,b.z,b.ring,b.material,last+1.6,b.roof);
    effects.masonry(x,y,z,0,.4,0,Math.min(5,span*.3),b.material,null,Math.round(26*detail));
    if (wood) for (let k=0;k<3;k++) effects.splinters(b.x+r(-.3,.3)*span,b.base+b.height*r(.2,.8),b.z+r(-.3,.3)*span,1.6);
    if (weapon!=='car') for (let k=0;k<Math.min(3,1+Math.round(span/12)) && fires.length<FIRES;k++) {
      const a=R()*6.283,d=span*.28*R(),fx=b.x+Math.cos(a)*d,fz=b.z+Math.sin(a)*d;
      timers.push({t:0,f:t=>{if (t<last+.5+k*.6) return false;fires.push({key:Symbol('rubble fire'),x:fx,y:b.base+pile*.5,z:fz,fx:1,fz:0,length:r(2.6,4.6),width:r(2.2,3.6),height:.5,t:0,life:r(55,90),k:1});return true;}});
    }
    events.emit('collapse',{x:b.x,y:b.base,z:b.z,size:span,height:b.height,ring:b.ring,material:b.material});
  }
  /** Floors and inner walls that were never drawn: loose plates so a falling house is not a shell. */
  function slabs(b,random) {
    const layout=[{name:'position',size:3,normalized:false,type:Float32Array},{name:'normal',size:3,normalized:true,type:Int16Array},{name:'color',size:3,normalized:false,type:Float32Array}],out=[],step=2.4,wood=b.material==='wood';
    const put=(x,y,z,nx,ny,nz,c)=>out.push(x,y,z,nx*32767,ny*32767,nz*32767,...c);
    const face=(a,q,c,d,n,col)=>{for (const p of [a,q,c,a,c,d]) put(...p,...n,col);};
    let n=0;
    for (let f=0;f<b.floors && n<520;f++) {
      const y=b.base+b.height/b.floors*f+.1;
      for (let x=b.box[0];x<b.box[3];x+=step) for (let z=b.box[2];z<b.box[5];z+=step) {
        if (!inRing(b.ring,x+step/2,z+step/2) || n++>520) continue;
        const t=.6+.5*random(),col=wood?[.36*t,.26*t,.17*t]:[.36*t,.35*t,.33*t],under=[.09*t,.085*t,.08*t],h=.16,X=x+step,Z=z+step;
        face([x,y+h,z],[x,y+h,Z],[X,y+h,Z],[X,y+h,z],[0,1,0],col);face([x,y,z],[X,y,z],[X,y,Z],[x,y,Z],[0,-1,0],under);
        face([x,y,Z],[X,y,Z],[X,y+h,Z],[x,y+h,Z],[0,0,1],col);face([X,y,z],[x,y,z],[x,y+h,z],[X,y+h,z],[0,0,-1],col);
        if (random()<.4 && b.height/b.floors>2.2) { // a piece of inner wall standing on it
          const H=b.height/b.floors*.8,c=wood?[.6*t,.57*t,.52*t]:[.42*t,.41*t,.4*t];
          face([x,y+h,z],[X,y+h,z],[X,y+H,z],[x,y+H,z],[0,0,1],c);
        }
      }
    }
    return out.length?[{material:'#slab',layout,stride:9,data:Float32Array.from(out),count:out.length/9}]:[];
  }
  const fallen=[];
  /** Oldest falls keep their heap; their thousands of chunks go once nobody is near. */
  function keepFew(key,handle) {
    fallen.push({key,handle});
    for (let i=0;i<fallen.length && fallen.length>FALLEN;i++) {
      const b=fallen[i].handle.meshes[0]?.geometry.boundingSphere;
      if (b && effects.eye.distanceTo(b.center)<260) continue;
      fallen[i].handle.remove();fallen.splice(i--,1);
    }
  }
  const reaches=new WeakMap();
  function reachOf(packet) { // where a packet's instances stand, once
    let b=reaches.get(packet);
    if (!b) {
      b=[Infinity,Infinity,-Infinity,-Infinity];
      for (let k=0;k<packet.count;k++) {const x=packet.data[k*STRIDE],z=packet.data[k*STRIDE+2];if (x<b[0]) b[0]=x;if (z<b[1]) b[1]=z;if (x>b[2]) b[2]=x;if (z>b[3]) b[3]=z;}
      reaches.set(packet,b);
    }
    return b;
  }
  /** Hide instances standing in a ring. Returns [{kind,row}]. */
  function hideInside(tile,ring,margin,y0,y1) {
    const out=[],box=ring.reduce((o,[x,z])=>[Math.min(o[0],x),Math.min(o[1],z),Math.max(o[2],x),Math.max(o[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
    for (const packet of tile.instances ?? []) {
      if (SOFT.test(packet.kind) || packet.kind==='wire') continue;
      const b=reachOf(packet);
      if (b[0]>box[2]+margin || b[2]<box[0]-margin || b[1]>box[3]+margin || b[3]<box[1]-margin) continue;
      for (let k=0;k<packet.count;k++) {
        const o=k*STRIDE,d=packet.data,x=d[o],z=d[o+2];
        if (x<box[0]-margin || x>box[2]+margin || z<box[1]-margin || z>box[3]+margin || d[o+1]<y0 || d[o+1]>y1 || !d[o+5] && !d[o+4]) continue;
        if (ringGap(ring,x,z)>margin) continue;
        out.push({kind:packet.kind,row:d.slice(o,o+STRIDE)});
        d[o+4]=d[o+5]=d[o+6]=0;
        source.instancer?.dirty.add(packet.kind);
      }
    }
    return out;
  }

  // --- props, fences, trees ------------------------------------------------------
  const health=(c,full)=>c.health ??= full;
  function propKind(tile,c) {
    const want=c.instance?.kind ?? c.kind,[x,z]=centreOf(c);
    for (const packet of tile.instances ?? []) {
      if (packet.kind!==want && !packet.kind.startsWith(want+'.')) continue;
      for (let k=0;k<packet.count;k++) if (Math.hypot(packet.data[k*STRIDE]-x,packet.data[k*STRIDE+2]-z)<.45 && packet.data[k*STRIDE+5]) return packet.kind;
    }
    return null;
  }
  function breakProp(tile,c,rule,{dx,dz,speed,weapon}) {
    const [x,z]=centreOf(c),kind=propKind(tile,c),entry={type:'prop',tile:tile.key,hide:[],ring:c.ring ?? null};
    dropCollider(tile,c);
    record.add(c.id?.startsWith('b:')?`${keyOf(c)}#${centreOf(c).map(v=>v.toFixed(1))}`:keyOf(c),entry);
    if (c.id && !c.id.startsWith('b:')) for (const q of tile.colliders) if (q.id===c.id) dropCollider(tile,q);
    const row=kind && takeInstance(source.instancer,tile,kind,x,z,.45);
    const y=row?row[1]:c.y0;
    if (row) {
      entry.hide.push([kind,row[0],row[2]]);
      const body=topple.fall(kind,row,{dx,dz,speed:Math.max(3,speed),mode:rule.act==='hinge'?'hinge':'fly',up:weapon==='car'?1.5+speed*.12:3+speed*.3,dark:rule.dark});
      if (body) body.onLand=(lx,ly,lz,hard)=>{events.emit('crash',{speed:Math.min(9,hard),x:lx,y:ly,z:lz,kind:/pole|sign|lamp|signal/.test(kind)?'pole':'wood'});effects.dust(lx,ly+.2,lz,.7,'ground',3);if (rule.dark) effects.glass(lx,ly+.2,lz,0,1,0,.5,8);};
      if (rule.dark) {effects.sparks(x,y+body?.height*.5 || y+2,z,0,0,1,14);for (const h of hideInside(tile,[[x-.6,z-.6],[x+.6,z-.6],[x+.6,z+.6],[x-.6,z+.6]],.1,y-1,y+14)) if (/light|glow|halo/.test(h.kind)) entry.hide.push([h.kind,h.row[0],h.row[2]]);}
      if (/^signal\.mast/.test(kind)) for (const packet of tile.instances) if (packet.kind==='signal.head') for (let k=0;k<packet.count;k++) {
        const o=k*STRIDE,d=packet.data,ex=d[o]-row[0],ez=d[o+2]-row[2],along=Math.abs(ex*Math.sin(row[3])+ez*Math.cos(row[3]));
        if (Math.hypot(ex,ez)<row[7]+1 && along<.6 && d[o+5]) {const head=takeInstance(source.instancer,tile,'signal.head',d[o],d[o+2],.05);if (head) {entry.hide.push(['signal.head',head[0],head[2]]);topple.fall('signal.head',head,{dx,dz,speed:2,mode:'fly',up:.5,dark:true});}}
      }
      if (rule.wires) cutWires(tile,row[0],row[2],entry,y);
    } else if (c.ring || c.material) wreckThing(tile,c.id?.startsWith('b:')?{...c,id:null}:c,{dx,dz,speed},entry);
    if (rule.jet) jets.push({x,y:y+.1,z,t:0,life:45});
    if (rule.act==='pump') pump(x,y,z);
    if (!row) effects.crash(x,c.y0+.6,z,dx,dz,.8,c.material ?? 'metal');
    dirty();
    return true;
  }
  function cutWires(tile,x,z,entry,y) {
    for (const t of [tile,...(source.tiles?.values?.() ?? [])]) {
      if (t!==tile && (x<t.bounds[0]-64 || x>t.bounds[2]+64 || z<t.bounds[1]-64 || z>t.bounds[3]+64)) continue;
      for (const packet of t.instances ?? []) if (packet.kind==='wire') for (let k=0;k<packet.count;k++) {
        const o=k*STRIDE,d=packet.data;
        if (!d[o+6]) continue;
        const ex=d[o]+Math.sin(d[o+3])*d[o+6],ez=d[o+2]+Math.cos(d[o+3])*d[o+6];
        if (Math.hypot(d[o]-x,d[o+2]-z)>.7 && Math.hypot(ex-x,ez-z)>.7) continue;
        entry.hide.push(['wire',d[o],d[o+2]]);
        effects.sparks(d[o],d[o+1],d[o+2],0,0,1.2,12);effects.sparks(ex,d[o+1]+d[o+5],ez,0,0,1.2,12);
        d[o+4]=d[o+5]=d[o+6]=0;source.instancer?.dirty.add('wire');
      }
    }
    effects.sparks(x,y+9,z,0,0,1.5,22);
  }
  function pump(x,y,z) {
    events.emit('fuel',{x,y:y+.6,z,radius:9,power:210});
    effects.explosion(x,y+.8,z,6.5,{kind:'fuel'});
    if (fires.length<FIRES+2) fires.push({key:Symbol('fuel fire'),x,y:y+.1,z,fx:1,fz:0,length:3.4,width:3,height:.2,t:0,life:70,k:1});
  }
  /** Parts or triangles of a labelled thing (fence panel, dock, boat, playground piece) come apart. */
  function wreckThing(tile,c,{dx=0,dz=0,speed=4},entry) {
    const [cx,cz]=centreOf(c),round=c.ring?0:c.r+(c.kind==='pump'?.25:.15),ring=c.ring ?? Array.from({length:8},(_,k)=>[c.x+Math.cos(k*.785)*round,c.z+Math.sin(k*.785)*round]),pieces=[];
    const box=ring.reduce((o,[x,z])=>[Math.min(o[0],x-.4),o[1],Math.min(o[2],z-.4),Math.max(o[3],x+.4),o[4],Math.max(o[5],z+.4)],[Infinity,c.y0-.6,Infinity,-Infinity,c.y1+.9,-Infinity]);
    for (const packet of tile.packets ?? []) {
      if (!/^(rec|yard|dock|boat|water\w|bldgTrim|prop)/.test(packet.material) || /Paint|Surface/.test(packet.material)) continue;
      const mine=c.id?partTriangles(packet,c.id):null;
      // A labelled run may be long: only what stands in this section falls.
      const list=mine && mine.length<2500 && c.kind!=='fence'?mine:findTriangles(packet,box,(x,y,z)=>ringGap(ring,x,z)<.3,mine);
      if (!list.length) continue;
      pieces.push(lift(packet,list));
      erase(tile,packet,list);
    }
    const hidden=hideInside(tile,ring,.35,c.y0-.8,c.y1+2.5);
    if (entry) {entry.ring=ring;entry.box=box;entry.id=c.id ?? null;entry.fence=c.kind==='fence';entry.hide.push(...hidden.map(h=>[h.kind,h.row[0],h.row[2]]));}
    hidden.slice(0,5).forEach(h=>topple.fall(h.kind,h.row,{dx:dx+r(-.4,.4),dz:dz+r(-.4,.4),speed:speed*.7+2,mode:'fly',up:2+R()*3}));
    if (!pieces.length) return hidden.length>0;
    shatter.add(byMaterial(pieces),materialFor,(x,y,z,k)=>{
      const g=world.groundAt(x+dx*1.5,z+dz*1.5,y+.5)?.y ?? c.y0,push=clamp(speed*.35,.8,5),near=clamp(1.2-Math.hypot(x-cx,z-cz)/3,.25,1);
      return {vx:dx*push*(.5+k(6))*near+(k(7)-.5),vy:.5+k(8)*push*.6,vz:dz*push*(.5+k(6))*near+(k(9)-.5),delay:k(10)*.08,spin:2+k(11)*4,floor:g+.04};
    },{cell:.8,limit:1400,parent:groupOf(tile.key)});
    return true;
  }
  function breakFence(tile,c,hit) {
    dropCollider(tile,c);
    const entry={type:'fence',tile:tile.key,hide:[]};
    record.add(keyOf(c)+`#${centreOf(c).map(v=>v.toFixed(1))}`,entry);
    wreckThing(tile,c,hit,entry);
    const [x,z]=centreOf(c);
    entry.at=[x,z];
    effects.splinters(x,c.y0+.9,z,.7,hit.dx,hit.dz);
    events.emit('crash',{speed:5,x,y:c.y0+1,z,kind:'fence'});
    dirty();
    return true;
  }
  function fellTree(tile,c,{dx,dz,speed=4,burn=0}) {
    const x=c.x,z=c.z;
    dropCollider(tile,c);
    const t=topple.fallTree(x,z,{dx,dz,speed,burn});
    if (!t) {effects.leaves(x,c.y0+4,z,3,[.12,.2,.05],1.5);effects.splinters(x,c.y0+1,z,1.5,dx,dz);}
    for (const q of tile.meta?.vegetation?.list ?? []) if (Math.hypot(q.x-x,q.z-z)<.4) q.gone=true;
    record.add(keyOf(c),{type:'tree',tile:tile.key,x,z});
    if (!t) return true;
    const base=t.row[1],rad=Math.max(.1,c.r);
    stumps.setMatrixAt(stumpAt%40,m4.makeScale(rad*2.1,.55,rad*2.1).setPosition(x,base+.22,z));
    stumpAt++;stumps.count=Math.min(40,stumpAt);stumps.instanceMatrix.needsUpdate=true;
    effects.splinters(x,base+.5,z,1+rad*2,dx,dz);
    events.emit('crash',{speed:7,x,y:base+1,z,kind:'tree'});
    t.onLand=(lx,lz,hard)=>{
      const g=world.groundAt(lx,lz,base+4)?.y ?? base;
      effects.leaves(lx,g+1,lz,2.5,[.12,.2,.05],t.height*.22);effects.dust(lx,g+.4,lz,1.8,'ground',8);
      events.emit('thump',{x:lx,y:g,z:lz,k:clamp(hard/14,.3,1.2)});
      crush(lx,lz,t.height*.22,40+hard*6);
    };
    if (burn>0 && fires.length<FIRES+2) t.onRest=()=>{fires.push({key:Symbol('tree fire'),x:x+t.dx*t.height*.6,y:base+.6,z:z+t.dz*t.height*.6,fx:t.dx,fz:t.dz,length:t.height*.5,width:t.height*.2,height:1.2,t:0,life:r(35,60),k:.8});};
    return true;
  }
  let crush=()=>{};

  // --- entry points ---------------------------------------------------------------
  /** One hit on one collider. Returns true when the thing in the way is gone. */
  function damage(hit) {
    const c=hit.collider;
    if (!c || c.gone || c.kind==='rubble' || c.kind==='car') return false;
    const tile=tileOf(c);
    if (!tile) return false;
    const kind=c.kind ?? 'building',l=Math.hypot(hit.dx ?? 0,hit.dz ?? 0) || 1,dx=(hit.dx ?? 0)/l,dz=(hit.dz ?? 0)/l,speed=hit.speed ?? 6;
    if (BUILDING.test(kind)) {
      const b=buildingOf(c);
      if (!b) return false;
      if (hit.weapon==='bullet') {
        b.hp-=hit.amount*.02;
        if (hit.material==='bldgOpening' || b.material==='glass') {effects.glass(hit.x,hit.y,hit.z,hit.nx ?? 0,0,hit.nz ?? 1,.3,4);}
        return false;
      }
      // A vehicle: posts and porches give, walls of light houses open.
      const energy=speed*Math.sqrt((hit.mass ?? 1480)/1480);
      if (kind==='post' && energy>9 || (kind==='porch' || kind==='deck') && energy>12) {
        dropCollider(tile,c);
        const entry={type:'prop',tile:tile.key,hide:[]};
        record.add(keyOf(c)+`#${centreOf(c).map(v=>v.toFixed(1))}`,entry);
        wreckThing(tile,{...c,id:null,material:c.material},{dx,dz,speed},entry);
        effects.splinters(hit.x,hit.y,hit.z,1,dx,dz);
        hurtBuilding(b,b.full*.12,{x:hit.x,y:hit.y,z:hit.z,weapon:'car'});
        return true;
      }
      if (energy<8) return false;
      const soft=b.material==='wood' || b.material==='metal' || b.material==='brick' && b.area<400,size=soft && energy>11?clamp(.55+energy*.03,.7,1.6):0;
      hurtBuilding(b,energy*energy*(soft?.34:.1),{x:hit.x,y:b.base+Math.max(.9,hit.y-b.base),z:hit.z,nx:hit.nx ?? -dx,ny:0,nz:hit.nz ?? -dz,weapon:'car',size,reach:energy>12?3.5:0,direct:size>0});
      return b.gone;
    }
    if (kind==='tree' || kind==='saguaro') {
      const rad=c.r ?? .25;
      if (hit.weapon==='car') {
        const need=(6+rad*78)/Math.sqrt((hit.mass ?? 1480)/1480);
        if (speed<need) {if (speed>4) effects.leaves(c.x,c.y0+3.5,c.z,clamp(speed/10,.4,1.6),[.12,.2,.05],1.2);return false;}
        return fellTree(tile,c,{dx,dz,speed});
      }
      health(c,50+rad*900);
      c.health-=hit.amount;
      if (hit.weapon==='bullet') effects.splinters(hit.x,hit.y,hit.z,.12,-dx,-dz);
      return c.health<=0?fellTree(tile,c,{dx,dz,speed:5,burn:hit.weapon==='bullet'?0:.8}):false;
    }
    if (kind==='wall' || kind==='pier' || kind==='abutment' || kind==='rock') {
      if (hit.weapon==='car' && speed>9) effects.masonry(hit.x,hit.y,hit.z,hit.nx ?? -dx,0,hit.nz ?? -dz,.5,'concrete',null,5);
      return false;
    }
    if (kind==='fence') {
      if (hit.weapon==='car') return speed>(c.material==='concrete'?14:3.6)?breakFence(tile,c,{dx,dz,speed}):false;
      health(c,c.material==='concrete'?160:40);
      c.health-=hit.amount;
      return c.health<=0?breakFence(tile,c,{dx,dz,speed:5}):false;
    }
    const inst=propKind(tile,c),rule=ruleOf(inst ?? c.instance?.kind ?? kind);
    if (kind==='prop' && nearFuel(tile,c)) Object.assign(c,{kind:'pump'});
    const use=c.kind==='pump'?ruleOf('pump'):rule;
    if (hit.weapon==='car') return speed>use.car/Math.sqrt((hit.mass ?? 1480)/1480)?breakProp(tile,c,use,{dx,dz,speed,weapon:'car'}):false;
    health(c,use.hp);
    c.health-=hit.amount;
    return c.health<=0?breakProp(tile,c,use,{dx,dz,speed:hit.weapon==='bullet'?3:7,weapon:hit.weapon}):false;
  }
  const nearFuel=(tile,c)=>(tile.meta?.buildings?.covers ?? []).some(v=>v.kind==='fuel' && ringGap(v.outer,c.x ?? centreOf(c)[0],c.z ?? centreOf(c)[1])<4) || (tile.meta?.buildings?.structures ?? []).some(s=>s.kind==='canopy' && ringGap(s.ring,c.x ?? centreOf(c)[0],c.z ?? centreOf(c)[1])<3);

  function gapTo(c,x,y,z) {
    const dy=y<c.y0?c.y0-y:y>c.y1?y-c.y1:0,d=c.type==='cylinder'?Math.max(0,Math.hypot(x-c.x,z-c.z)-c.r):ringGap(c.ring,x,z);
    return Math.hypot(d,dy);
  }
  /** A blast: every thing in reach once. spec {radius,power}; hit: what the round struck, if anything. */
  function blast(x,y,z,spec,weapon,hit=null) {
    const list=(world.colliders(x,z,spec.radius+4) ?? []).filter(c=>!c.gone && c.kind!=='car' && c.kind!=='rubble').map(c=>({c,d:gapTo(c,x,y,z)})).filter(o=>o.d<spec.radius).sort((a,b)=>a.d-b.d);
    const seen=new Set(),big=spec.power>400,struck=hit?.collider && BUILDING.test(hit.collider.kind ?? 'building')?keyOf(hit.collider):null;
    let down=0;
    for (const {c,d} of list) {
      const id=keyOf(c),building=BUILDING.test(c.kind ?? 'building');
      if (building && seen.has(id)) continue;
      const amount=spec.power*blastFalloff(d,spec.radius);
      if (building) {
        seen.add(id);
        const b=buildingOf(c);
        if (!b || b.gone) continue;
        let at=null;
        if (id===struck && hit) at={x:hit.x,y:hit.y,z:hit.z,nx:hit.nx,ny:hit.ny,nz:hit.nz};
        else if (d<spec.radius*.45 && world.raycast) { // the wall that faces the blast
          const tx=clamp(x,b.box[0],b.box[3]),tz=clamp(z,b.box[2],b.box[5]),ty=clamp(y,b.base+.8,b.roof-.4),px=(tx+b.x*.02)/1.02-x,py=ty-y,pz=(tz+b.z*.02)/1.02-z,pl=Math.hypot(px,py,pz);
          const w=pl>.05?world.raycast(x,y,z,px/pl,py/pl,pz/pl,spec.radius,{posts:false,ground:false}):null;
          if (w?.triangle && w.collider && keyOf(w.collider)===id) at=w;
        }
        const size=at?clamp((big?3.1:1.65)*(1-d/spec.radius*.8),.7,big?4:2):0;
        const cap=down>=2?spec.power*.2:Infinity;
        if (hurtBuilding(b,Math.min(amount,cap),{x:at?.x ?? x,y:at?.y ?? y,z:at?.z ?? z,nx:at?.nx ?? 0,ny:at?.ny ?? 0,nz:at?.nz ?? 0,weapon,size,reach:spec.radius*(big?1.5:1.35),direct:Boolean(at)})) down++;
        continue;
      }
      const [cx,cz]=centreOf(c),l=Math.hypot(cx-x,cz-z) || 1;
      if (c.kind==='wall' || c.kind==='pier') {if (d<1.2) effects.masonry(x,y,z,(x-cx)/l,0,(z-cz)/l,.9,'concrete',null,8);continue;}
      damage({weapon,collider:c,x,y,z,amount,dx:(cx-x)/l,dz:(cz-z)/l,speed:4+9*amount/spec.power});
    }
    // Windows of the street further off.
    for (const t of source.tiles?.values?.() ?? []) {
      if (x<t.bounds[0]-40 || x>t.bounds[2]+40 || z<t.bounds[1]-40 || z>t.bounds[3]+40) continue;
      for (const s of t.meta?.buildings?.structures ?? []) {
        if (seen.has(s.id) || Math.hypot(s.centre[0]-x,s.centre[2]-z)>spec.radius*1.6+40) continue;
        const c=t.colliders.find(q=>q.id===s.id && !q.gone);
        if (c && gapTo(c,x,y,z)<spec.radius*1.5) {const b=buildingOf(c);if (b) windows(b,x,y,z,spec.radius*1.6);}
      }
    }
  }

  // --- returning tiles --------------------------------------------------------------
  function reapply(tile) {
    const g=groups.get(tile.key);
    if (g) g.visible=true;
    for (const [id,e] of record.entries()) {
      if (e.tile!==tile.key) continue;
      for (const [kind,x,z] of e.hide ?? []) takeInstance(source.instancer,tile,kind,x,z,.06);
      if (e.type==='building') {
        const own=belongings(tile,id,{ring:e.ring,box:[e.box[0]-1.6,e.box[1]-.5,e.box[2]-1.6,e.box[3]+1.6,Math.max(e.box[4],e.roof)+7,e.box[5]+1.6],others:e.others});
        for (const {packet,triangles} of own.packets) erase(tile,packet,triangles);
        for (const c of own.colliders) c.gone=true;
        addColliders(tile,e.colliders);
      } else if (e.type==='tree') {
        for (const c of tile.colliders) if (keyOf(c)===id) c.gone=true;
        timers.push({t:0,f:()=>{topple.takeTree(e.x,e.z);return true;}}); // vegetation adds its tile on its own update
        for (const q of tile.meta?.vegetation?.list ?? []) if (Math.hypot(q.x-e.x,q.z-e.z)<.4) q.gone=true;
      } else {
        const bare=id.split('#')[0];
        for (const c of tile.colliders) if (keyOf(c)===bare && (!e.at || Math.hypot(centreOf(c)[0]-e.at[0],centreOf(c)[1]-e.at[1])<.3) && (id===bare || e.at || `${bare}#${centreOf(c).map(v=>v.toFixed(1))}`===id)) c.gone=true;
        if (e.ring && e.box) for (const packet of tile.packets ?? []) {
          if (!/^(rec|yard|dock|boat|water\w|bldgTrim|prop)/.test(packet.material) || /Paint|Surface/.test(packet.material)) continue;
          const mine=e.id?partTriangles(packet,e.id):null,list=mine && mine.length<2500 && !e.fence?mine:findTriangles(packet,e.box,(x,y,z)=>ringGap(e.ring,x,z)<.3,mine);
          if (list.length) erase(tile,packet,list);
        }
      }
    }
    // Holes are cut again from the same seeds.
    for (const b of [...state.values()]) if (b.tile.key===tile.key && b.holes.length) {
      const again=b.holes.slice();
      b.tile=tile;b.holes=[];holes=Math.max(0,holes-again.length);
      for (const p of b.pockets) {p.parent?.remove(p);p.geometry.dispose();}
      b.pockets=[];
      for (const h of again) cutAgain(b,h);
    }
  }
  function cutAgain(b,h) {
    const hole=cutHole({tile:b.tile,id:b.id,patches,...h});
    if (!hole) return;
    holes++;
    b.holes.push(h);
    const pocket=buildPocket(hole,b.material,{depth:Math.min(Math.abs(h.ny)>.6?1.5:b.height>9?2.2:1.5,Math.sqrt(b.area)*.3),floors:storeys(b),seed:h.seed},ruin);
    groupOf(b.tile.key).add(pocket);b.pockets.push(pocket);
  }
  /** Another place: nothing that was broken here belongs there. */
  function reset() {
    record.clear();state.clear();
    for (const g of groups.values()) {g.traverse(o=>o.geometry?.dispose());scene.remove(g);}
    groups.clear();
    fires.length=dusts.length=timers.length=jets.length=0;
    for (const f of fallen) f.handle.remove();
    fallen.length=0;holes=0;stumpAt=stumps.count=0;
    topple.reset();patches.reset();
    events.emit('reset',{});
  }
  let epoch=source.epoch;
  const off=source.onTile?.((kind,tile)=>{
    if (source.epoch!==epoch) {epoch=source.epoch;reset();}
    if (kind==='add') reapply(tile);
    else if (kind==='remove') {
      patches.forget(tile.key);
      const g=groups.get(tile.key);
      if (g) g.visible=false;
      for (let i=fires.length-1;i>=0;i--) if (fires[i].b?.tile.key===tile.key) fires.splice(i,1);
    }
  });

  function update(dt) {
    shatter.update(dt);topple.update(dt);
    for (let i=timers.length-1;i>=0;i--) {const t=timers[i];t.t+=dt;if (t.f(t.t)) timers.splice(i,1);}
    for (let i=fires.length-1;i>=0;i--) {
      const f=fires[i];
      f.t+=dt;
      if (f.t>f.life+30) {fires.splice(i,1);if (f.b) f.b.burning--;continue;}
      const k=clamp(f.t/2.5,0,1)*clamp((f.life-f.t)/14,0,1)*f.k;
      if (k>.02) {
        effects.blaze(f.key,{...f,k},dt);
        f.sound=(f.sound ?? 0)-dt;
        if (f.sound<0) {f.sound=1.2;events.emit('crackle',{x:f.x,y:f.y,z:f.z,k});}
        // A fire that is left alone brings a small house down.
        if (f.b && !f.b.gone && f.b.hp<f.b.full*.4 && f.b.area<420) {f.b.hp-=f.b.full*.006*dt;if (f.b.hp<=0) {hurtBuilding(f.b,1,{x:f.x,y:f.y,z:f.z,weapon:'fire'});continue;}}
      }
      effects.column(f.key,{x:f.x,y:f.y+f.length*.5,z:f.z,size:1.1+f.length*.35,k:Math.max(k,.35*clamp((f.life+30-f.t)/30,0,1))},dt);
    }
    for (let i=dusts.length-1;i>=0;i--) {
      const d=dusts[i];
      d.left-=dt;d.clock+=dt;
      if (d.left<=0) {dusts.splice(i,1);continue;}
      const u=1-d.left/d.seconds;
      const every=.02+.02*(1-Math.min(1,d.ring.length/12));
      while (d.clock>every) {
        d.clock-=every;
        const k=R()*d.ring.length|0,a=d.ring[k],b=d.ring[(k+1)%d.ring.length],t=R(),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,ox=x-d.x,oz=z-d.z,l=Math.hypot(ox,oz) || 1,high=R()<.35;
        effects.dust(x,high?d.y+(d.top-d.y)*R()*(1-u*.8):d.y+.6,z,high?1.8:2.3,d.material==='wood'?'plaster':d.material,1,ox/l*(high?.4:1.8),oz/l*(high?.4:1.8),high?1.2:.8,2);
      }
    }
    for (let i=jets.length-1;i>=0;i--) { // a broken main
      const j=jets[i];
      j.t+=dt;
      if (j.t>j.life) {jets.splice(i,1);continue;}
      const k=Math.min(1,(j.life-j.t)/6);
      j.clock=(j.clock ?? 0)+dt;
      while (j.clock>.022) {j.clock-=.022;effects.particles.drop({x:j.x+r(-.06,.06),y:j.y,z:j.z+r(-.06,.06),vx:r(-.6,.6),vy:r(7,9.5)*k,vz:r(-.6,.6),size:.14,sizeEnd:.5,r:.82,g:.88,b:.92,alpha:.5,life:1.6*k+.2,lift:-9.8,stretch:.06,floor:j.y-.1,weak:true});}
    }
  }
  return {
    damage,blast,update,record,topple,shatter,fires,buildingOf,
    collapse(collider,weapon='rocket') {const b=buildingOf(collider);if (b) collapse(b,b.x,b.base+b.height*.4,b.z,weapon);return b;},
    /** Compile what a collapse needs, once, off the frame. */
    warm() {
      if (warmed || !source.materials) return;
      warmed=true;
      shatter.warm([...['bldgWall','bldgRoof','bldgOpening','bldgFacade','bldgTrim','bldgDetail','recSolid','recBuild'].map(materialFor),ruin].filter(Boolean));
    },
    set onCrush(f) {crush=f;},
    state:()=>({holes,fires:fires.length,gone:record.size,fallen:fallen.length}),
    dispose() {off?.();shatter.dispose();topple.dispose();for (const g of groups.values()) scene.remove(g);ruin.dispose();scene.remove(stumps);stumpGeo.dispose();stumpMat.dispose();},
  };
}

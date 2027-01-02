// Buildings: windows, holes that follow the shell with the rooms behind them, bays that lose what carried them and come
// down with what they carried, porches and canopies on their posts, charring, and drums that topple. The sums are done
// a slice a frame (ctx.jobs), in the order the blows came.
import {POWDERED} from '../fx/marks.js';
import {note,noted,noting} from '../../world/undo.js';
import {inRing,keyOf,lift,merge,ringArea,ringGap,holeSolids} from '../../world/destruction.js';
import {panels,panelsIn} from './panels.js';
import {CORE as BACKS} from './stuff.js';
import {makeCells,hit as hitCells,reached,settle,standing} from './cells.js';
import {interiorOf,rimsOf,isTank,THICK} from './interior.js';
import {createFall,POWDER} from './fall.js';
import {hashPoint,rng} from '../../core/rng.js';
import {nearestWall,frameHit} from './wall-hit.js';
import {clamp} from '../core/math.js';
import {blastFalloff} from '../combat/weapon.js';

// Share of a shaft's round that may be lost at one height before it buckles.
const SECTION={metal:.36,wood:.3,brick:.45,glass:.4,concrete:.52};
const TOUGH={wood:.85,metal:.8,brick:1.25,glass:1.3,concrete:1.7},CUT={wood:1.25,metal:1.15,brick:1,glass:1.1,concrete:.85};
// Openings with no glass to lose, those with one sash over another, and the sashes that stand side by side in the rest, by the
// numbers of OPEN in gen/buildings/openings.js (not imported: that would bring the whole kit of openings to the page; a test holds them equal).
export const BLIND=[6,7,8,11,12],HUNG=0,ACROSS={1:2,2:3,3:2,5:2,17:2};
export const CHIP={wood:[.4,.34,.26],brick:[.3,.15,.11],concrete:[.36,.35,.33],metal:[.4,.4,.4],glass:[.33,.33,.34]};
const HOLES=80,SHELL=/^bldg(Wall|Roof|Facade|Trim)$/;

export const byMaterial=pieces=>{
  const map=new Map();
  for (const p of pieces) {const key=p.material+p.stride;if (!map.has(key)) map.set(key,[]);map.get(key).push(p);}
  return [...map.values()].map(merge);
};

export function createBuildings(ctx) {
  const {world,source,effects,events,shells,wreck,ledger,ruin,groupOf,materialFor,dirty,tileOf,random:R,detail}=ctx,state=new Map(),dusts=[],leaks=[],r=(a,b)=>a+R()*(b-a);
  // A game may hold a building safe for a while (Save the City, the one it is about): its windows go, nothing else of it does.
  let holes=0,spare=null;
  const fall=createFall({...ctx,cloud:(...a)=>cloud(...a),prepare,markOpen,state,keep,get holes() {return holes;},set holes(v) {holes=v;}});

  /** The building a collider belongs to, with its health. */
  function buildingOf(c) {
    if (c.gone) return null;
    const tile=tileOf(c);
    if (!tile) return null;
    const id=keyOf(c);
    let b=state.get(id);
    if (b && b.tile===tile && !b.stale) return b;
    const s=(tile.meta?.buildings?.structures ?? []).find(q=>q.id===id);
    let ring=s?.ring ?? c.ring,base=s?.base ?? c.y0+1,roof=s?.roof ?? c.y1,box=s?.box;
    if (!ring) ring=Array.from({length:10},(_,k)=>[c.x+Math.cos(k/10*6.283)*c.r,c.z+Math.sin(k/10*6.283)*c.r]);
    const mine=tile.colliders.filter(q=>keyOf(q)===id && !q.gone);
    if (!mine.length) return null; // the tile was made anew meanwhile, and there it lies already
    if (!box) box=mine.reduce((o,q)=>{for (const [x,z] of q.ring ?? [[q.x-q.r,q.z-q.r],[q.x+q.r,q.z+q.r]]) {o[0]=Math.min(o[0],x);o[2]=Math.min(o[2],z);o[3]=Math.max(o[3],x);o[5]=Math.max(o[5],z);}o[1]=Math.min(o[1],q.y0);o[4]=Math.max(o[4],q.y1);return o;},[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
    // A tower over its lower storeys stands and falls with them: its structure may name the lower part's roof only.
    const crown=mine.reduce((y,q)=>(q.kind ?? 'building')==='building' && !q.steeple && q.ring && ringArea(q.ring)>60?Math.max(y,q.y1):y,-Infinity),tower=crown>roof+6;
    if (tower) {roof=crown;box=[...box];box[4]=Math.max(box[4],crown);}
    const area=ringArea(ring),height=Math.max(2,roof-base),material=s?.material ?? c.material ?? (area<280 && height<9?'wood':'concrete'),floors=tower && height/(s?.floors ?? 1)>5?Math.round(height/3.7):s?.floors ?? Math.max(1,Math.round(height/3.2));
    const hp=560*Math.pow(clamp(area,12,9000)/150,.62)*Math.pow(height/5,.5)*(TOUGH[material] ?? 1),old=b,kind=s?.kind ?? 'building';
    const round=isTank({kind}) || kind==='wreck' || !mine.some(q=>q.ring && (q.kind ?? 'building')==='building');
    // A drum or a tower stands by its shaft, not by the breadth of its tank.
    const shaft=round?Math.max(1,...mine.filter(q=>q.type==='cylinder' && (q.kind ?? 'building')==='building').map(q=>q.y0<base+2?q.r:q.r*.8)):0,strong=round?160*Math.pow(shaft,1.2)*(TOUGH[material] ?? 1)*Math.sqrt(height/20):hp;
    b={id,tile,ring,base,roof,box,area,height,material,floors,kind,round,hp:old?.hp ?? strong,full:strong,holes:old?.holes ?? [],cuts:old?.cuts ?? [],windows:s?.windows ?? null,broken:old?.broken ?? new Set(),burning:old?.burning ?? 0,chars:old?.chars ?? [],
      colliders:mine,colours:s?.colours ?? null,name:s?.name ?? '',x:(box[0]+box[3])/2,z:(box[2]+box[5])/2,gone:false,S:old?.S,inner:old?.stale?old.inner:undefined,mounds:old?.mounds ?? []};
    state.set(id,b);
    return b;
  }
  /** With a journal open (world/undo.js): how it is now, to be that again. Its bays are worked out anew then, from what stands. */
  function keep(b) {
    if (!noted()) return;
    const {id,hp,level,inner}=b,lists=['holes','cuts','chars','mounds'].map(k=>[k,b[k].slice()]);
    note({run() {
      const q=state.get(id) ?? b;
      for (const [k,list] of lists) q[k]=list.slice();
      Object.assign(q,{hp,level,inner,S:undefined,panes:undefined,gone:false,coming:0,readied:false,stale:true});
      state.set(id,q);
    }});
  }
  /** Its bays: made the first time it matters. Drums and wrecks have none. */
  function cellsOf(b) {
    if (b.S!==undefined) return b.S;
    // Rows of seats hold as high as they lie: what is under them carries them.
    const bodies=b.colliders.flatMap(c=>(c.kind ?? 'building')==='building'?[c]:c.kind==='step'?[{...c,y0:Math.min(c.y0,b.base-1)}]:[]);
    b.S=b.round || !bodies.length?null:makeCells({ring:b.ring,base:b.base,roof:b.roof,floors:b.floors,material:b.material,bodies,seed:hashPoint(b.x,b.z,3)});
    return b.S;
  }
  /** Shell triangles to see in a hole: the walls' backs, floors, rooms. Once. */
  function* prepare(b) {
    if (b.inner!==undefined || b.gone) return;
    if (noted()) note({run() {const q=state.get(b.id) ?? b;q.inner=undefined;q.readied=false;}});
    b.inner=null;
    const S=cellsOf(b),shell=[],tile=b.tile;
    for (const mesh of tile.group.children) {
      const packet=mesh.userData.packet;
      if (!packet?.index || packet.fade || !SHELL.test(packet.material)) continue;
      const list=shells.ownTriangles(packet,b.id);
      if (list?.length) shell.push(lift(packet,list));
    }
    yield;
    let ground=-Infinity;
    for (const [x,z] of [[b.x,b.z],...b.ring]) ground=Math.max(ground,world.groundAt(x,z,b.base+2)?.y ?? b.base);
    const sheet=yield* interiorOf(b,S,shell,ground),piece=sheet.piece();
    if (!piece.count || b.gone) return;
    b.inner=shells.patchFor(tile,b.id,null,piece,{name:'ruin',material:ruin,like:{castShadow:false},room:piece.count+1200});
    b.inner.append(piece);
  }
  function markOpen(b) {for (const c of b.colliders) if (!c.gone && (c.kind ?? 'building')==='building') c.open=true;}

  /** Break open a wall or roof at a point. Returns true when it will. */
  function open(b,x,y,z,nx,ny,nz,size,{seed=hashPoint(x,z,Math.round(y*4)),quiet=false,push=3}={}) {
    if (b.gone || holes>=HOLES) return false;
    const taken=(px,py,pz)=>b.holes.some(h=>Math.hypot(h.x-px,h.y-py,h.z-pz)<Math.max(h.rx,size)*.7);
    if (taken(x,y,z)) {
      // A shaft struck where it is already open loses the plate beside the hole: the wound goes round it.
      const r0=Math.hypot(x-b.x,z-b.z),a0=Math.atan2(z-b.z,x-b.x),step=size*(CUT[b.material] ?? 1)*1.45/Math.max(.8,r0);
      let found=null;
      if (b.round && r0>.6) for (let k=1;k<=Math.ceil(Math.PI/step) && !found;k++) for (const sign of [1,-1]) {
        const a=a0+sign*k*step,px=b.x+Math.cos(a)*r0,pz=b.z+Math.sin(a)*r0;
        if (!taken(px,y,pz)) {found={x:px,z:pz,nx:Math.cos(a),nz:Math.sin(a)};break;}
      }
      if (!found) return false;
      ({x,z,nx,nz}=found);ny=0;
    }
    const wide=size*(CUT[b.material] ?? 1),flat=Math.abs(ny)>.6,rx=wide,ry=flat?wide:wide*.86,th=THICK[b.round?'tank':b.material] ?? .2;
    // Never below the floor line: a hole at the foot of a wall would open the ground.
    if (!flat && !b.round) y=Math.max(y,b.base+ry*.72);
    const depth=b.round?Math.max(rx,ry)*.95:flat?.95:th+1.1,out=b.round?Math.max(rx,ry)*.7:.9;
    const hole=holeSolids(x,y,z,nx,ny,nz,rx,ry,depth,rng(seed),b.round?'metal':b.material,out);
    keep(b);
    holes++;
    b.holes.push({x,y,z,nx,ny,nz,rx,ry,seed,depth});
    b.cuts.push(hole.solids);
    markOpen(b);
    ctx.jobs.push(ctx.named?.('cut',cutting(b,hole,{quiet,push})) ?? cutting(b,hole,{quiet,push}));
    effects.decals.clear((px,py,pz)=>Math.hypot(px-x,py-y,pz-z)<Math.max(rx,ry)*.95);
    effects.wounds?.bare((px,py,pz)=>Math.hypot(px-x,py-y,pz-z)<Math.max(rx,ry)*1.6);
    effects.panes?.clear((px,py,pz)=>Math.hypot(px-x,py-y,pz-z)<Math.max(rx,ry)*1.05);
    if (!quiet) {
      effects.masonry(x,y,z,nx,ny,nz,size,b.material,(CHIP[b.material] ?? CHIP.concrete),Math.round((6+size*5)*detail));
      if (!flat && !b.round) powder(b,hole,x,y,z,nx,nz,Math.max(rx,ry));
      if (!flat) effects.decals.add('soot',x+nx*.02,y+ry*1.4,z+nz*.02,nx,ny,nz,rx*2.6,0,{upright:true,tall:1.35,lift:.035});
    }
    if (b.kind==='water_tower' && !quiet) leak(b,hole);
    dirty(b);
    return true;
  }
  /** The wall's own powder round a hole in it, where there is wall all round to lie on: none hangs before a window or a corner. */
  function powder(b,{u,v},x,y,z,nx,nz,R0) {
    if (!effects.wounds) return;
    if (world.raycast) for (let k=0;k<8;k++) {
      const a=k*.785+.5,q=R0*(k%2?1.8:1.3),c=Math.cos(a)*q,s=Math.sin(a)*q,h=world.raycast(x+u[0]*c+v[0]*s+nx*.6,y+u[1]*c+v[1]*s,z+u[2]*c+v[2]*s+nz*.6,-nx,0,-nz,1.2,{posts:false,ground:false});
      if (!h || Math.abs(h.t-.6)>.18 || h.material==='bldgOpening') return;
    }
    effects.wounds.add(POWDERED,x,y,z,nx,0,nz,R0*2.1,(CHIP[b.material] ?? CHIP.concrete).map(c=>Math.min(.6,c*1.25+.05)),.8,R()+1);
  }
  function* cutting(b,hole,{quiet,push}) {
    if (b.gone) return;
    yield* prepare(b);
    if (b.gone) return;
    const cut=yield* shells.cutting(b.tile,b.id,hole.solids);
    if (b.gone) return;
    const rims=rimsOf(cut.rims,b.round?'metal':b.material,R,{tank:b.round}).piece();
    yield;
    if (b.gone) return;
    cut.apply();
    if (rims.count && b.inner) b.inner.append(rims);
    if (!quiet) {
      yield* fling(b,hole,[...cut.fallen,...cut.inner],hole.n,push);
      ctx.release(hole.x,hole.y,hole.z,Math.max(hole.rx,hole.ry));
    }
    dirty(b);
  }
  const tonesOf=b=>({wall:(b.colours?.wall ?? [.45,.43,.4]).map(v=>v*.8),roof:(b.colours?.roof ?? [.16,.15,.15]).map(v=>v*.9)});
  /** The bits cut from a hole fall out of it and lie at its foot. */
  function* fling(b,hole,pieces,[nx,ny,nz],push) {
    if (!pieces.length) return;
    const clusters=yield* panelsIn(byMaterial(pieces),{cell:b.material==='brick' || b.material==='concrete'?.55:.8,seed:pieces.length,limit:2600}),ground=fall.groundCache(b.base),flat=Math.abs(ny)>.6,span=Math.max(hole.rx,hole.ry);
    yield* wreck.addIn(clusters,{materialFor,ruin,ground,random:R,parent:groupOf(b.tile.key),core:BACKS[b.round?'metal':b.material] ?? BACKS.concrete,stuff:b.round?'metal':b.material,tones:tonesOf(b),extra:b.round?0:Math.round((5+span*9)*detail),
      where:k=>{const a=k()*6.283,d=Math.sqrt(k())*.9;return [0,1,2].map(i=>[hole.x,hole.y,hole.z][i]+hole.u[i]*Math.cos(a)*hole.rx*d+hole.v[i]*Math.sin(a)*hole.ry*d-hole.n[i]*k()*.3);},
      move(c,k) {
        const drop=Math.sqrt(Math.max(.1,(c.c[1]-b.base)*.2)),out=flat?0:.35+push*drop*.28*(.25+k()),back=!flat && k()<.22?-1:1,a=k()*6.283,s=flat?k()*span*1.1:k()*.8,x=c.c[0]+nx*out*back+Math.cos(a)*s,z=c.c[2]+nz*out*back+Math.sin(a)*s;
        return {x,z,start:k()*.09,vy:.6+k()*push*.55,spin:.7+k(),lean:.6,sink:.1,floor:fall.restAt(b,x,z,c.c[1])};
      }});
  }
  /** A drum pierced under its water: it runs out of the hole, in an arc that sags as the level falls. */
  function leak(b,hole) {
    const level=b.level??=b.roof-Math.min(3,b.height*.08);
    if (hole.y>level-.3 || leaks.length>6) return;
    leaks.push({b,x:hole.x,y:hole.y,z:hole.z,nx:hole.n[0],nz:hole.n[2],size:Math.min(1.6,hole.rx),clock:0});
  }
  /** What is drawn at a place where glass can break: its size and its style. Read once for a building, when its first window goes. */
  function paneAt(b,x,y,z) {
    b.panes??=shells.openings?.(b.tile,b.id) ?? [];
    let best=null,near=1.3;
    for (const p of b.panes) {const d=Math.hypot(p[0]-x,p[1]-y,p[2]-z);if (d<near) {near=d;best=p;}}
    return best;
  }
  /** Each sash of a window goes or stays by itself; at least one goes. */
  function breakPane(x,y,z,nx,nz,w,h,style,home=true) {
    const wide=ACROSS[style] ?? 1,high=style===HUNG?2:1,sure=Math.floor(R()*wide*high),sw=w/wide,sh=h/high;
    for (let i=0;i<wide*high;i++) {
      if (i!==sure && R()<.3) continue;
      const s=(i%wide+.5)*sw-w/2,up=(Math.floor(i/wide)+.5)*sh-h/2;
      // One room behind all its sashes: its sides and floor are where they are from the middle of the window.
      effects.panes?.add(x+nz*s+nx*.03,y+up,z-nx*s+nz*.03,nx,nz,Math.max(.2,sw-.1),Math.max(.2,sh-.1),{room:[-w*.5-.9-s,w*.5+1.3-s,Math.min(-h*.5-.05,-1.5)-up,Math.max(h*.5+.15,1)-up],reveal:.05,home,seed:R()});
    }
  }
  /** The windows a wall only paints (towers, hotels, schools): the pane goes, its glass falls to the street. */
  function facadeWindows(b,x,y,z,reach) {
    let heard=0,high=0;
    // A large pane gives way to less.
    for (const p of shells.facadePanes?.(b.tile,b.id,x,y,z,reach*1.35) ?? []) {
      const key=`${Math.round(p.x*4)},${Math.round(p.y*4)},${Math.round(p.z*4)}`,strong=reach*(p.w*p.h>1.8?1.35:1);
      if (b.broken.has(key) || p.d>strong || R()>1.25-p.d/strong) continue;
      if (b.broken.size>240 || heard>=70) break;
      b.broken.add(key);
      if (b.holes.some(h=>Math.hypot(h.x-p.x,h.y-p.y,h.z-p.z)<h.rx+.3)) continue;
      effects.panes?.add(p.x,p.y,p.z,p.n[0],p.n[2],p.w-.06,p.h-.06,{room:p.room,reveal:p.reveal,home:p.home,seed:p.seed});
      if (heard++<10) {effects.glass(p.x,p.y,p.z,p.n[0],0,p.n[2],Math.min(2.4,Math.max(p.w,p.h)),10);high=Math.max(high,p.y-b.base);}
    }
    // What fell from high up is heard again below.
    if (heard && high>5) ctx.later?.(Math.sqrt(high/4.9),()=>events.emit('glass',{x,y:b.base+.3,z,n:Math.min(8,heard)}));
    return heard;
  }
  /** Blow out windows near a point. */
  function windows(b,x,y,z,reach) {
    const w=b.windows ?? [],painted=facadeWindows(b,x,y,z,reach);
    let heard=painted;
    for (let k=0;k<w.length;k+=3) {
      if (b.broken.has(k)) continue;
      const d=Math.hypot(w[k]-x,w[k+1]-y,w[k+2]-z);
      if (d>reach || R()>1.25-d/reach) continue;
      b.broken.add(k);
      if (b.broken.size>240) break;
      // The list gives places on the walls; the glass is where it was drawn, facing its own way (a bay, a recess, behind a balcony). Where
      // none was drawn there is nothing to break: a pane laid there all the same hung in the air as a grey square.
      const pane=paneAt(b,w[k],w[k+1],w[k+2]);
      if (!pane || BLIND.includes(pane[5])) continue;
      const [px,py,pz,pw,ph,style,nx,nz]=pane,key=`o${b.panes.indexOf(pane)}`;
      if (b.broken.has(key) || b.holes.some(h=>Math.hypot(h.x-px,h.y-py,h.z-pz)<h.rx+.6)) continue;
      b.broken.add(key);
      breakPane(px,py,pz,nx,nz,pw,ph,style,b.floors<4 && !/shop|retail|office|commercial/.test(b.kind));
      if (heard++<7) effects.glass(px,py,pz,nx,0,nz,1.1,9);
    }
    if (heard) events.emit('glass',{x,y,z,n:heard});
    return heard;
  }
  /** The nearest wall of the footprint before a point outside it, as a ray would strike it; null further off than `far` or over the roof. */
  function facing(b,x,y,z,far) {
    const q=b.round || y>b.roof || !b.ring?.length || inRing(b.ring,x,z)?null:nearestWall(b.ring,x,z);
    return q && q.d<far?{x:q.x,y:Math.max(y,b.base+.4),z:q.z,nx:q.nx,ny:0,nz:q.nz}:null;
  }
  /** A hole struck in the middle of glass or a door would only take the pane: it moves to the nearer jamb and up to the head, so that frame and wall go too. */
  function toFrame(b,x,y,z,nx,nz,size) {
    b.panes??=shells.openings?.(b.tile,b.id) ?? [];
    return frameHit(b.panes,x,y,z,nx,nz,size*(CUT[b.material] ?? 1));
  }
  function wallNormal(b,x,z) {const q=nearestWall(b.ring,x,z);return q?[q.nx,q.nz]:[0,1];}
  /**
   * Damage to a building at a point. power and radius: the blow as it left its source; amount: what reached the building.
   * Returns true when nothing of it stands.
   */
  function hurt(b,amount,{x,y,z,nx=0,ny=0,nz=0,weapon='rocket',size=0,reach=0,direct=false,power=amount,radius=3,push=null}) {
    if (b.gone) return false;
    if (spare?.(b)) {if (reach) windows(b,x,y,z,reach);return false;}
    b.hp-=amount;
    if (reach) windows(b,x,y,z,reach);
    if (size && direct) {
      const o=weapon==='car' || Math.abs(ny)>.6?null:toFrame(b,x,y,z,nx,nz,size);
      open(b,o?.x ?? x,o?.y ?? y,o?.z ?? z,nx,ny,nz,size,{push:weapon==='car'?2:4});
    }
    if (weapon!=='bullet' && weapon!=='fire') {
      const S=cellsOf(b);
      if (S) {
        const waves=settle(S,hitCells(S,x,y,z,radius,power,blastFalloff));
        if (waves.length) {fall.bays(b,waves,{x,y,z,weapon,push});if (!standing(S)) return true;}
      } else if (b.hp<=0) {fall.drum(b,{x,y,z,weapon,push});return true;}
      else if (b.round && direct && size) { // a shaft goes when enough of its round is gone at one height: steel first, concrete last
        const band=b.holes.filter(h=>Math.abs(h.y-y)<1.4+h.ry*.6 && h.y<b.base+b.height*.8),round=h=>2*Math.PI*Math.max(.8,Math.hypot(h.x-b.x,h.z-b.z));
        const lost=band.reduce((s,h)=>s+2*h.rx/round(h),0);
        if (band.length>1 && lost>=(SECTION[b.material] ?? .45)) {
          const mx=band.reduce((s,h)=>s+h.x,0)/band.length,mz=band.reduce((s,h)=>s+h.z,0)/band.length;
          fall.drum(b,{x:mx,y,z:mz,weapon,push,toward:true});
          return true;
        }
      }
    }
    if (weapon!=='car' && weapon!=='bullet' && weapon!=='fire' && b.hp<b.full*.62 && (b.burning ?? 0)<3 && R()<.8) {
      const h=b.holes[b.holes.length-1];
      if (h) ctx.fireInHole(b,h);
    }
    if (b.hp<=0) b.hp=b.round?b.hp:b.full*.04;
    return false;
  }
  /**
   * A limb that nothing stops goes into it: every bay it reaches is broken out, what stood on those comes after them, and what is beside
   * them is the weaker for it. limbs: capsules {ax,ay,az,bx,by,bz,r}; how: {dx,dz,speed,detail,dust,urgent: before any other sum}. Returns how many bays went at the
   * blow; -1: a drum, all of it.
   */
  function carve(b,limbs,{dx=0,dz=0,speed=8,detail=1,dust=1,urgent=false}={}) {
    if (b.gone || spare?.(b)) return 0;
    const S=cellsOf(b),m=limbs[limbs.length>>1],x=(m.ax+m.bx)/2,y=clamp((m.ay+m.by)/2,b.base+.5,b.roof),z=(m.az+m.bz)/2;
    if (!S) {if (!b.round) return 0;keep(b);fall.drum(b,{x:b.x-dx*b.height,y,z:b.z-dz*b.height,weapon:'limb'});return -1;}
    const first=reached(S,limbs);
    if (!first.length) return 0;
    for (const c of first) {S.s[c]=0;S.down[c]=1;}
    first.push(...hitCells(S,x,y,z,Math.max(5,m.r+4),S.hp*.4));
    // What it broke out flies from behind the limb.
    const points=limbs.flatMap(c=>[0,.5,1].map(k=>[c.ax+(c.bx-c.ax)*k-dx*2,c.ay+(c.by-c.ay)*k,c.az+(c.bz-c.az)*k-dz*2]));
    fall.bays(b,settle(S,first),{x:x-dx*3,y,z:z-dz*3,weapon:'limb',limb:{dx,dz,speed,points,detail,dust,urgent}});
    return first.length;
  }
  /** Its rooms and floors made ahead of a limb that will be there soon. */
  function ready(b) {if (b.inner===undefined && !b.gone && !b.readied) {b.readied=true;cellsOf(b);const g=prepare(b);ctx.jobs.push(ctx.named?.('rooms',g,b) ?? g);}}
  /** Fire eats a bay: what it carries comes down when it has burned through. */
  function burn(b,x,y,z,k) {
    if (b.gone || !/wood|brick/.test(b.material) || spare?.(b)) return;
    const S=cellsOf(b);
    if (!S) return;
    const waves=settle(S,hitCells(S,x,y+1.2,z,3.2,(b.material==='wood'?9:4)*k,()=>1));
    if (waves.length) fall.bays(b,waves,{x,y,z,weapon:'fire'});
  }
  /** Dust that boils up around a footprint for a while. */
  function cloud(x,y,z,ring,material,seconds,top,big=1) {dusts.push({x,y,z,ring,material,left:seconds,seconds,clock:0,top,big});}

  /** Everything of a building comes down. Nothing is worked out here: it stands until its job has its pieces ready (fall.js whole). */
  function collapse(b,x,y,z,weapon,push=null) {
    if (b.gone || spare?.(b)) return;
    fall.whole(b,x,y,z,weapon,push,null);
  }

  /**
   * Part of a shell comes off: what stands in a collider's ring (a porch, a deck, a bay), or, for a post, what it
   * alone carries: everything outside the walls nearer to it than to any other post still standing.
   */
  function breakWing(c,how) {
    const b=buildingOf(c);
    if (!b || spare?.(b)) return 0;
    if (c.kind==='post' && b.round) return fall.leg(b,c,how);
    return fall.wing(b,c,how);
  }
  const spans=new WeakMap();
  /** Vertices of a building in one packet: first and last, for charring. */
  function spanOf(packet,id) {
    if (packet.patch) return packet.owner===id?[0,packet.parts[0].count-1]:[Infinity,-1];
    let m=spans.get(packet);
    if (!m) spans.set(packet,m=new Map());
    let s=m.get(id);
    if (s) return s;
    s=[Infinity,-1];
    for (const p of packet.parts ?? []) if (p.id===id) for (let k=p.start;k<p.start+p.count;k++) {const v=packet.index[k];if (v<s[0]) s[0]=v;if (v>s[1]) s[1]=v;}
    m.set(id,s);
    return s;
  }
  /** Blacken what is drawn of a building round a point: the shape stays, the paint goes. */
  function char(b,x,y,z,reach,k,keep=true) {
    if (b.gone) return;
    if (keep) {const last=b.chars.find(q=>Math.hypot(q[0]-x,q[1]-y,q[2]-z)<1.2);if (last) {last[3]=Math.max(last[3],reach);last[4]=Math.min(.94,1-(1-last[4])*(1-k));} else if (b.chars.length<24) b.chars.push([x,y,z,reach,k]);}
    for (const mesh of b.tile.group?.children ?? []) {
      const packet=mesh.userData.packet;
      if (!packet?.parts || !/^bldg|^ruin$/.test(packet.material) || !packet.color) continue;
      const [v0,v1]=spanOf(packet,b.id);
      if (v1<0) continue;
      const p=packet.position,c=packet.color,n=packet.colorSize ?? 3,full=c instanceof Uint8Array?255:1;
      if (noting() && !packet.patch && !(b.clean ??= new Set()).has(packet)) {const was=c.slice(v0*n,(v1+1)*n);b.clean.add(packet);note({packet,run() {c.set(was,v0*n);}});}
      let lo=Infinity,hi=-1;
      for (let v=v0;v<=v1;v++) {
        const ddx=p[v*3]-x,dz=p[v*3+2]-z;
        if (ddx>reach || ddx<-reach || dz>reach || dz<-reach) continue;
        let dy=p[v*3+1]-y;
        if (dy>0) dy*=.6; // heat climbs
        const d=Math.hypot(ddx,dy,dz);
        if (d>reach) continue;
        const f=1-k*(1-d/reach)*.9;
        for (let i=0;i<3;i++) c[v*n+i]=Math.max(.1*full,c[v*n+i]*f);
        if (v<lo) lo=v;
        if (v>hi) hi=v;
      }
      if (hi<0) continue;
      const a=mesh.geometry.attributes.color;
      a.addUpdateRange(lo*n,(hi-lo+1)*n);a.needsUpdate=true;
    }
  }
  /** A tile came back: its buildings get their rooms, holes, missing bays and black again. */
  function reapply(tile) {
    fall.reapply(tile);
    for (const b of [...state.values()]) {
      if (b.tile.key!==tile.key) continue;
      b.tile=tile;b.inner=undefined;
      b.colliders=tile.colliders.filter(q=>keyOf(q)===b.id && !q.gone);
      if (b.holes.length || b.cuts.length) markOpen(b);
      ctx.jobs.push((function* () {
        if (!b.cuts.length) return;
        yield* prepare(b);
        for (const solids of b.cuts) {const cut=yield* shells.cutting(tile,b.id,solids);cut.apply();b.inner?.append(rimsOf(cut.rims,b.round?'metal':b.material,rng(7),{tank:b.round}).piece());}
        for (const [x,y,z,reach,k] of b.chars) char(b,x,y,z,reach,k,false);
        dirty(b);
      })());
    }
  }
  /** Close detail that comes out of a tile that stands: what was cut out of it stays out. */
  function nearCut(tile,packet) {
    for (const b of state.values()) if (b.tile.key===tile.key && b.cuts.length && packet.parts?.some(p=>p.id===b.id)) for (const solids of b.cuts) shells.cut(tile,b.id,solids,{only:packet}).apply();
  }
  return {
    buildingOf,cellsOf,open,hurt,carve,ready,burn,windows,collapse,breakWing,char,reapply,nearCut,cloud,wallNormal,facing,state,groundCache:fall.groundCache,restAt:fall.restAt,
    get holes() {return holes;},
    /** test(b): which building nothing brings down for now; null for none. */
    set spare(test) {spare=test;},
    fallen:fall.fallen,afterDraw:fall.afterDraw,
    update(dt) {
      fall.update(dt);
      for (let i=dusts.length-1;i>=0;i--) {
        const d=dusts[i];
        d.left-=dt;d.clock+=dt;
        if (d.left<=0) {dusts.splice(i,1);continue;}
        const u=1-d.left/d.seconds,every=(.026+.02*(1-Math.min(1,d.ring.length/12)))/(d.big*d.big);
        while (d.clock>every) {
          d.clock-=every;
          const k=R()*d.ring.length|0,a=d.ring[k],b=d.ring[(k+1)%d.ring.length],t=R(),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,ox=x-d.x,oz=z-d.z,l=Math.hypot(ox,oz) || 1,high=R()<(d.big>1.5?.6:.35);
          // Broad ragged drifts rolling off its foot, not balls.
          const size=(high?1.9:2.5)*d.big,out=(high?.5:1.9)*d.big,tone=POWDER[d.material] ?? POWDER.concrete;
          for (let n=d.big>1.5?4:1;n>0;n--) effects.knock(x+r(-.5,.5)*size,(high?d.y+(d.top-d.y)*R()*Math.max(0,1-u*1.6):d.y+.5*d.big)+r(-.3,.4)*size,z+r(-.5,.5)*size,size*1.2,tone,ox/l*out*r(.5,1.4)+r(-.6,.6),oz/l*out*r(.5,1.4)+r(-.6,.6));
        }
      }
      for (let i=leaks.length-1;i>=0;i--) { // a pierced tank empties
        const q=leaks[i],b=q.b,head=(b.level ?? 0)-q.y;
        if (b.gone || head<=.05) {leaks.splice(i,1);continue;}
        b.level-=dt*.04*q.size*q.size/Math.max(1,b.area/120);
        q.clock+=dt;
        const speed=Math.sqrt(2*9.81*head),every=.016/Math.min(1.4,q.size);
        while (q.clock>every) {
          q.clock-=every;
          const s=speed*r(.85,1.05),floor=world.groundAt(q.x+q.nx*s*.8,q.z+q.nz*s*.8,q.y)?.y ?? q.y-20;
          effects.particles.drop({x:q.x+q.nx*.1+r(-.2,.2)*q.size,y:q.y+r(-.3,.2)*q.size,z:q.z+q.nz*.1+r(-.2,.2)*q.size,vx:q.nx*s+r(-.3,.3),vy:r(-.3,.4),vz:q.nz*s+r(-.3,.3),size:.16*q.size+.1,sizeEnd:.55*q.size+.3,r:.78,g:.84,b:.9,alpha:.55,life:2.6,lift:-9.8,stretch:.05,floor,weak:true});
        }
      }
    },
    /** What was worked out about buildings that came down or were cut is worked out again from what stands. all: nothing broken is left. */
    forget(all) {for (const [id,b] of state) if (all || b.gone) state.delete(id);dusts.length=leaks.length=0;if (all) {holes=0;fall.reset();} else for (let i=fall.fallen.length-1;i>=0;i--) if (fall.fallen[i].handle.gone) fall.fallen.splice(i,1);},
    reset() {state.clear();dusts.length=leaks.length=0;holes=0;fall.reset();},
  };
}

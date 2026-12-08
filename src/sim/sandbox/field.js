// What stands in a disc's way: everything the world generated about it, with its size. A thing no larger than the disc's
// limit gives way and the disc grows there and then; anything larger stops or turns it. What is broken is handed to the
// game's destruction afterwards, outside the sums of the flight.
import {boxOf,discOverlap} from '../../game/physics/shapes.js';
import {ringArea} from '../../world/destruction.js';
import {SPECIES} from '../../gen/vegetation/species.js';
import {createScatter} from './scatter.js';
import {buildingSize,carSize,forceOf,limitOf,pieceSize,plantSize,treeSize} from './size.js';
import {standOff} from './eye.js';

const PART=/^(porch|deck|post|canopy|steps)$/,WHOLE=/^(building|tank|roof)$/,FIXED=/^(wall|pier|abutment|rock|poolwall|span)$/;
const SMALL=.55,BUDGET=8,CONE=/^(spruce|fir|cypress)$/,overlap={depth:0,nx:0,nz:0,px:0,pz:0},out={depth:0,nx:0,nz:0};
// A house comes down in as many pieces as the eye can tell apart: all of them from as near as a player stands, fewer as a giant's
// eye stands further back. far: how far the eye stands off a disc on the ground.
const NEAR=30,eyeFar=disc=>{const {back,rise}=standOff(disc,0);return Math.hypot(back,rise);};
const kindOf=c=>c.kind==='deck' && !c.id && /concrete|metal/.test(c.material ?? '')?'span':c.kind ?? 'building';

/** disc: {diameter,width,radius}. hooks: broke(thing,dx,dz) -> void, blocked(thing,hit). */
export function createField({scene,arena,destruct,fleet,plants,wrecks,disc,hooks}) {
  const {view}=arena,bodies=new WeakMap(),rows=new WeakMap(),shrubs=new Map(),cars=new WeakMap(),crowns=[],queue=[],tired=[];
  let near=[],nx=Infinity,nz=0,reached=0,stale=true,struckKey=null,struckThing=null,dense=0,falling=[];
  // What the disc can break this step: its limit, as much of it as the speed it meets things at gives (forceOf).
  let reach=Infinity;
  const rays=[];

  // --- things ---------------------------------------------------------------------
  function boxed(c) {
    const b=boxOf(c),w=b[2]-b[0],d=b[3]-b[1],area=c.type==='cylinder'?Math.PI*c.r*c.r:ringArea(c.ring),long=c.type==='cylinder'?c.r*2:Math.hypot(w,d);
    return {x:(b[0]+b[2])/2,z:(b[1]+b[3])/2,r:c.type==='cylinder'?c.r:long/2,reach:Math.hypot(w,d)/2,w:Math.max(.05,long),d:Math.max(.03,area/Math.max(.05,long)),h:Math.max(.1,c.y1-c.y0)};
  }
  function ofCollider(c) {
    let e=bodies.get(c);
    if (e!==undefined) return e;
    const kind=kindOf(c),b=boxed(c);
    e={type:'body',c,kind,x:b.x,z:b.z,r:b.r,reach:b.reach,y0:c.y0,y1:c.y1,solid:true,spent:false};
    if (kind==='tree' || kind==='saguaro') {
      view.solids.crowns(c.x ?? b.x,c.z ?? b.z,.4,crowns);
      let t=null;
      for (const q of crowns) if (!t || Math.hypot(q.x-b.x,q.z-b.z)<Math.hypot(t.x-b.x,t.z-b.z)) t=q;
      const h=t && Math.hypot(t.x-b.x,t.z-b.z)<.6?t.h:Math.max(b.h,(c.r ?? .15)/.02);
      const form=SPECIES[t?.species]?.[0] ?? '',cone=CONE.test(form),palm=/palm|saguaro/.test(form+kind);
      Object.assign(e,treeSize(h,c.r ?? .15),{type:'tree',tall:h,y1:c.y0+h,trunk1:c.y1,crown:palm?null:{r:t?.r ?? h*.22,y0:c.y0+h*(cone?.04:.2),y1:c.y0+h,cone}});
      e.reach=Math.max(e.reach,e.crown?.r ?? 0);
    } else if (WHOLE.test(kind)) {
      const s=destruct.buildingOf(c);
      if (!s) return null; // its tile is on its way out
      Object.assign(e,buildingSize(s),{type:'building',b:s,tall:s.height,y1:Math.max(c.y1,Math.min(s.roof ?? c.y1,c.y1+9))});
    } else if (FIXED.test(kind) || kind==='rubble') {
      const p=pieceSize('boulder',null,{w:Math.min(b.w,14),d:b.d,h:b.h});
      Object.assign(e,{need:p.need,matter:p.matter,type:'fixed',tall:b.h});
    } else {
      const p=pieceSize(c.instance?.kind ?? kind,c.material,b);
      Object.assign(e,p,{type:PART.test(kind)?'part':kind==='fence'?'fence':'body',tall:b.h});
      if (p.fixed) e.need=Infinity;
    }
    bodies.set(c,e);
    return e;
  }
  function ofInstance(n) {
    let map=rows.get(n.packet);
    if (!map) rows.set(n.packet,map=new Map());
    let e=map.get(n.o);
    if (e!==undefined) return e;
    const p=pieceSize(n.kind,null,n);
    e=p.fixed || n.h<.09 || n.kind==='wire'?null:{...p,type:'piece',kind:n.kind,n,x:n.x,z:n.z,r:Math.max(n.hu,n.hv),reach:n.r,y0:n.y0,y1:n.y1,tall:n.h,solid:false,spent:false};
    map.set(n.o,e);
    return e;
  }
  function ofShrub(s) {
    const key=`${s.x.toFixed(2)},${s.z.toFixed(2)}`;
    let e=shrubs.get(key);
    if (!e || e.spent) {
      if (e?.spent) return null;
      e={...plantSize(s.name,s.height,s.radius),type:'plant',kind:s.name,s,x:s.x,z:s.z,r:s.radius*.75,reach:s.radius,y0:s.y-.1,y1:s.y+s.height,tall:s.height,solid:s.height>.4,spent:false};
      shrubs.set(key,e);
    }
    return e;
  }
  function ofCar(f) {
    let e=cars.get(f);
    if (!e) {
      const q=f.spec,length=q.front-(q.cargo?q.cargo[0]:q.rear),mid=(q.front+(q.cargo?q.cargo[0]:q.rear))/2;
      e={...carSize({length,width:q.width,height:q.height}),type:'car',kind:f.type,f,x:f.x+Math.sin(f.yaw)*mid,z:f.z+Math.cos(f.yaw)*mid,ux:Math.sin(f.yaw),uz:Math.cos(f.yaw),hl:length/2,hw:q.width/2,r:q.width/2,reach:length/2+.3,y0:f.y,y1:f.y+q.height,tall:q.height,solid:true,spent:false};
      cars.set(f,e);
    }
    return e;
  }
  /** How far a disc at a height is inside a tree's crown: 0 outside, 1 at its middle. */
  function within(e,x,y,z,r=0) {
    const c=e.crown;
    if (!c || y+disc.radius<c.y0 || y-disc.radius>c.y1) return 0;
    const f=Math.max(0,Math.min(1,(y-c.y0)/(c.y1-c.y0))),wide=c.cone?c.r*(1-f)*.92+.15:c.r*Math.sqrt(Math.max(0,1-((f-.5)/.5)**2));
    return wide<.1?0:Math.max(0,1-Math.max(0,Math.hypot(x-e.x,z-e.z)-r)/wide);
  }
  const live=e=>e && !e.spent && !e.c?.gone && !e.b?.gone;
  /** Everything the world has about a point, whatever made it. */
  function built(x,z,r) {
    const list=[],owned=new Map();
    for (const c of view.colliders(x,z,r)) {
      if (c.gone || c.kind==='car') continue;
      const e=ofCollider(c);
      if (c.instance) {if (!owned.has(c.instance.kind)) owned.set(c.instance.kind,[]);owned.get(c.instance.kind).push(e);}
      if (live(e)) list.push(e);
    }
    // A piece with a body of its own is that body.
    for (const n of destruct.pieces.instances(x,z,r)) {
      const e=ofInstance(n);
      if (live(e) && !owned.get(n.kind)?.some(o=>o && Math.hypot(o.x-n.x,o.z-n.z)<o.reach+.4)) list.push(e);
    }
    for (const s of plants.shrubs?.(x,z,r) ?? []) if (s.height>.14) {const e=ofShrub(s);if (live(e)) list.push(e);}
    fleet.parkedNear(x,z,r+3,f=>{const e=ofCar(f);if (live(e)) list.push(e);});
    return list;
  }

  /** Are there more than few things about a point, trees and buildings aside? The very answer of counting built(x,z,r), given as
   *  soon as it is known: the scatter asks it of every patch of ground it fills, and most of a town answers at once. */
  function crowded(x,z,r,few) {
    const owned=new Map(),counts=e=>e.type!=='tree' && e.type!=='building';
    let n=0;
    for (const c of view.colliders(x,z,r)) {
      if (c.gone || c.kind==='car') continue;
      // A tree or a house is not counted; it is only looked at when a piece may belong to it.
      if (!c.instance && (WHOLE.test(kindOf(c)) || /^(tree|saguaro)$/.test(kindOf(c)))) continue;
      const e=ofCollider(c);
      if (c.instance) {if (!owned.has(c.instance.kind)) owned.set(c.instance.kind,[]);owned.get(c.instance.kind).push(e);}
      if (live(e) && counts(e) && ++n>few) return true;
    }
    for (const q of destruct.pieces.instances(x,z,r)) {
      const e=ofInstance(q);
      if (live(e) && counts(e) && !owned.get(q.kind)?.some(o=>o && Math.hypot(o.x-q.x,o.z-q.z)<o.reach+.4) && ++n>few) return true;
    }
    for (const s of plants.shrubs?.(x,z,r) ?? []) if (s.height>.14) {const e=ofShrub(s);if (live(e) && ++n>few) return true;}
    let more=false;
    fleet.parkedNear(x,z,r+3,f=>{if (!more) {const e=ofCar(f);if (live(e) && ++n>few) more=true;}});
    return more;
  }
  const scatter=createScatter({scene,view,things:built,crowded});
  function things(x,z,r) {const list=built(x,z,r);scatter.near(x,z,r,list);return list;}

  // --- contact --------------------------------------------------------------------
  /** Does a level disc meet a thing? Writes the way out of it. */
  function meets(e,x,z,r) {
    if (e.c) {if (!discOverlap(e.c,x,z,r,overlap)) return false;out.depth=overlap.depth;out.nx=overlap.nx;out.nz=overlap.nz;return true;}
    const dx=x-e.x,dz=z-e.z;
    if (e.type==='plant' || e.type==='loose') {const d=Math.hypot(dx,dz);out.depth=e.r+r-d;out.nx=d>1e-6?dx/d:1;out.nz=d>1e-6?dz/d:0;return out.depth>0;}
    const n=e.n,ux=n?n.ux:e.ux,uz=n?n.uz:e.uz,hu=n?n.hu:e.hl,hv=n?n.hv:e.hw,a=dx*ux+dz*uz,b=-dx*uz+dz*ux,pa=Math.max(-hu,Math.min(hu,a)),pb=Math.max(-hv,Math.min(hv,b)),ga=a-pa,gb=b-pb,g=Math.hypot(ga,gb);
    if (g>r) return false;
    if (g>1e-6) {out.depth=r-g;out.nx=(ga*ux-gb*uz)/g;out.nz=(ga*uz+gb*ux)/g;}
    else {const va=hu-Math.abs(a),vb=hv-Math.abs(b),s=va<vb?Math.sign(a) || 1:Math.sign(b) || 1;out.depth=r+Math.min(va,vb);out.nx=va<vb?ux*s:-uz*s;out.nz=va<vb?uz*s:ux*s;}
    return true;
  }
  function refresh(x,z,speed) {
    const gap=Math.hypot(x-nx,z-nz);
    if (!stale && gap<reached) return;
    const pad=Math.max(.8,Math.min(9,disc.width*.35+speed*.05));
    near=things(x,z,disc.width*1.4+pad+.5);
    nx=x;nz=z;reached=pad;stale=false;
  }
  function spend(e,dx,dz) {
    if (e.spent) return;
    e.spent=true;
    rays.length=0;
    if (e.c) e.c.disced=true;
    queue.push({e,dx,dz});
    hooks.tally?.(e);
    hooks.broke(e,dx,dz);
  }
  const small=()=>disc.width<SMALL,drawn=e=>e.type==='building' || e.type==='part' || e.type==='fixed' && e.kind!=='rubble'; // met as they are drawn, by a disc that fits under and between
  /** ball.js asks once a step what is ahead; what can be broken is broken here, and only the rest is in the way. */
  function solid(ax,ay,az,ux,uy,uz,max) {
    const d=Math.max(0,max-disc.radius*4),x=ax+ux*d,y=ay+uy*d,z=az+uz*d,fine=small();
    refresh(x,z,d/disc.step);
    reach=limitOf(disc.diameter)*forceOf(d/disc.step,disc.pace);
    let block=null,deep=-1,bx=0,by=0,bz=0;
    dense=0;
    for (let i=0;i<near.length;i++) {
      const e=near[i];
      if (!live(e)) continue;
      const R=disc.width,give=R*.06+.26;
      if (Math.abs(e.x-x)>e.reach+R+give || Math.abs(e.z-z)>e.reach+R+give) continue;
      const breaks=e.need<=reach && e.type!=='fixed';
      if (breaks) {
        // A near miss is a hit: forgiving for what can be broken, exact for what cannot.
        if (y-disc.radius-.75-R*.12<e.y1 && y+disc.radius+.3+R*.1>e.y0 && (meets(e,x,z,R+give) || e.crown && R>e.crown.r*.3 && within(e,x,y,z,R)>.35)) spend(e,ux,uz);
        continue;
      }
      if (e.type==='fixed' && over(e,y)) { // low beside the disc: it rides over
        if (y-disc.radius<e.y1 && y+disc.radius>e.y0 && meets(e,x,z,R*.8)) {const s=hooks.state();s.y=Math.max(s.y,Math.min(e.y1+disc.radius,s.y+.04+disc.radius*.12));s.vy=Math.max(s.vy,0);}
        continue;
      }
      if (e.crown) {
        const deepIn=within(e,x,y,z),ox=x-e.x,oz=z-e.z,l=Math.hypot(ox,oz) || 1;
        dense=Math.max(dense,deepIn*(e.crown.cone?1.4:1));
        // Too wide to slip between the boughs, or at the heart of a fir.
        if ((R>e.crown.r*.3?within(e,x,y,z,R*.6)>.35:e.crown.cone && deepIn>.45) && ux*ox+uz*oz<0 && deep<.01) {deep=.01;block=e;bx=ox/l;by=0;bz=oz/l;}
      }
      const top=e.trunk1 ?? e.y1;
      if (!e.solid || fine && drawn(e) || y-disc.radius>=top-.02 || y+disc.radius<=e.y0 || !meets(e,x,z,fine?Math.min(R,.3):R)) continue;
      if (uy<0 && e.type!=='plant' && y>top-Math.max(disc.radius,-uy*d*2)-.02) {if (out.depth>deep) {deep=out.depth;block=e;bx=0;by=1;bz=0;}}
      else if (ux*out.nx+uz*out.nz<-1e-4 && out.depth>deep) {deep=out.depth;block=e;bx=out.nx;by=0;bz=out.nz;}
    }
    let h=null;
    if (block) {
      const face=-(ux*bx+uy*by+uz*bz);
      if (face>1e-4) {h={t:disc.radius/Math.max(.15,face),nx:bx,ny:by,nz:bz};hooks.blocked(block,{x,y,z,nx:bx,ny:by,nz:bz,speed:d/disc.step*face});}
    }
    if (h) return h;
    // A small disc meets walls, roofs and wire exactly as they are drawn.
    return feel(ax,ay,az,ux,uy,uz,d);
  }
  const over=(e,y)=>e.y1-(y-disc.radius)<disc.radius*1.5+disc.width*.12+.06;
  // Where over its front it feels ahead: across its width, and above and below the middle of it.
  const FEEL=disc.disc?[[0,0],[-.6,0],[.6,0],[-.93,0],[.93,0],[0,.75],[0,-.75]]:[[0,0],[-.75,0],[.75,0],[0,.75],[0,-.6],[-.5,.5],[.5,.5]];
  /** Meets what is drawn and has no body of its own, over the whole front of the disc. Felt for a few steps at a time. */
  function feel(ax,ay,az,ux,uy,uz,d) {
    const flat=Math.hypot(ux,uz),R=disc.width,ahead=Math.max(d,.02);
    if (flat<.05) return arena.env.solid(ax,ay,az,ux,uy,uz,d+disc.radius*4);
    const px=-uz/flat,pz=ux/flat,few=small()?FEEL.length:5;
    let best=null,free=Infinity;
    for (let k=0;k<few;k++) {
      const [a,b]=FEEL[k],lead=Math.sqrt(1-a*a)*R*(disc.disc?1:Math.sqrt(1-b*b)),ox=ax+px*a*R,oy=ay+b*disc.radius,oz=az+pz*a*R;
      let ray=rays[k];
      // What a ray found holds while the disc goes on along it.
      if (ray) {
        const gx=ox-ray.x,gy=oy-ray.y,gz=oz-ray.z,s=gx*ray.ux+gy*ray.uy+gz*ray.uz;
        if (ux*ray.ux+uy*ray.uy+uz*ray.uz<.9994 || s<-1e-3 || s+lead+ahead>ray.length || gx*gx+gy*gy+gz*gz-s*s>.0025*Math.max(1,R*R) || ray.width!==R || Math.abs(ray.reach-reach)>.05*ray.reach || ray.hit && ray.thing && !live(ray.thing)) ray=null;
        else ray.gone=s;
      }
      if (!ray) {
        ray=rays[k]={x:ox,y:oy,z:oz,ux,uy,uz,width:R,reach,length:lead+ahead*7+.12,gone:0,hit:null,thing:null};
        // Past what breaks, to what does not.
        for (let n=0,from=0;n<5;n++) {
          const h=arena.env.solid(ox+ux*from,oy+uy*from,oz+uz*from,ux,uy,uz,ray.length-from);
          if (!h) break;
          h.t+=from;
          if (h.kind==='car' || h.collider?.disced) {from=h.t+.12;if (from>=ray.length) break;continue;}
          const e=thingAt(h);
          if (e && (!live(e) || e.type!=='fixed' && e.need<=reach && h.t>lead+ahead)) {from=h.t+.12;if (from>=ray.length) break;continue;}
          if (e && e.type!=='fixed' && e.need<=reach) {spend(e,ux,uz);from=h.t+.12;if (from>=ray.length) break;continue;}
          ray.hit=h;ray.thing=e;
          break;
        }
      }
      if (!ray.hit) continue;
      const left=ray.hit.t-ray.gone-lead;
      if (left<=ahead && left<free && left>-lead-.05) {free=left;best=ray;}
    }
    if (!best) return null;
    const h=best.hit,face=-(ux*h.nx+uy*h.ny+uz*h.nz);
    if (face<=0) return null;
    hooks.blocked(best.thing ?? {type:'fixed',need:Infinity,matter:'concrete'},{x:ax,y:ay,z:az,nx:h.nx,ny:h.ny,nz:h.nz,speed:d/disc.step*face});
    return {t:Math.max(0,free)+disc.radius/Math.max(.15,face),nx:h.nx,ny:h.ny,nz:h.nz};
  }
  /** The thing a ray met. */
  function thingAt(h) {
    const q=h.instance;
    if (q?.packet) {
      const c=h.collider,e=c?.instance?.kind===q.packet.kind?ofCollider(c):null;
      if (e) return e;
      const n=destruct.pieces.instanceNode(h.tile,q.packet,q.o);
      return n && ofInstance(n);
    }
    if (h.triangle && h.mesh) {
      const key=h.mesh.material+h.tri+','+h.mesh.index?.length;
      if (key!==struckKey) {
        struckKey=key;struckThing=null;
        const n=destruct.pieces.struck(h);
        if (n && n.rule.act!=='none') {
          const p=pieceSize(n.material,null,n);
          struckThing={need:p.need,matter:n.rule.matter,type:'piece',kind:n.material,n,x:n.x,z:n.z,r:Math.max(n.hu,n.hv),reach:n.r,y0:n.y0,y1:n.y1,tall:n.h,solid:true,spent:false};
        }
      }
      if (struckThing) return struckThing;
    }
    return h.collider?ofCollider(h.collider):null;
  }
  /** Out of what it has grown into, a little a step. */
  function ease(s) {
    const R=disc.width,lim=Math.min(reach,limitOf(disc.diameter));
    for (const e of near) {
      if (!live(e) || !e.solid || e.need<=lim || e.type==='plant' || e.type==='fixed' || small() && drawn(e)) continue;
      if (Math.abs(e.x-s.x)>e.reach+R || Math.abs(e.z-s.z)>e.reach+R || s.y-disc.radius>(e.trunk1 ?? e.y1)-.05 || s.y+disc.radius<e.y0) continue;
      if (!meets(e,s.x,s.z,small()?Math.min(R,.3):R) || out.depth<.02) continue;
      const k=Math.min(out.depth,.01+R*.012);
      s.x+=out.nx*k;s.z+=out.nz*k;
    }
  }

  // --- aftermath ------------------------------------------------------------------
  function ghost(e) {for (const c of view.colliders(e.x,e.z,e.hl)) if (c.kind==='car' && discOverlap(c,e.f.x,e.f.z,.1,overlap)) c.gone=true;}
  /** Breaks what was met, for some milliseconds. speed: of the disc, m/s. */
  function flush(speed) {
    const end=performance.now()+BUDGET,loose=[],light=[],pace=Math.min(13,4+speed*.35),hit=Math.max(8,Math.min(34,speed*1.1)),far=eyeFar(disc);
    // A part of a house knocked off (a porch, a wing) comes down in as many pieces as the eye can tell apart, as a whole house does.
    const push={far,detail:Math.max(.25,Math.min(1,NEAR/far))};
    while (queue.length && (performance.now()<end || queue.length>240)) {
      const {e,dx,dz}=queue.shift(),c=e.c,q=e.need/limitOf(disc.diameter),blow={weapon:'car',collider:c,x:e.x,y:(e.y0+Math.min(e.y1,e.y0+2))/2,z:e.z,nx:-dx,nz:-dz,dx,dz,speed:hit,mass:1e9,push};
      if (e.type==='plant') {if (plants.takeShrub(e.x,e.z,.06)) hooks.torn(e,dx,dz);}
      else if (e.type==='loose') {scatter.take(e);hooks.crumbled(e,dx,dz);}
      else if (e.type==='car') {ghost(e);wrecks.hit(e,dx,dz,speed,q);}
      else if (e.type==='building') falling.push(e),destruct.build.collapse(e.b,e.x-dx*e.reach*.5,e.b.base+Math.min(e.b.height*.5,disc.radius+2),e.z-dz*e.reach*.5,'car',{x:e.x-dx*(e.reach+disc.width),z:e.z-dz*(e.reach+disc.width),dx,dz,speed:Math.max(6,speed),y:hooks.state().y,r:disc.width,h:disc.radius,far:eyeFar(disc),detail:Math.max(.25,Math.min(1,NEAR/eyeFar(disc)))});
      else if (e.type==='piece') (q<.22 && disc.width>.8?light:loose).push({n:e.n,dx,dz});
      else if (e.type==='fixed') tired.push(e);
      else if (!c.gone) {
        if (e.type==='tree') { // knocked aside and over, the faster the smaller it is to the disc
          const s=hooks.state(),side=(e.x-s.x)*-dz+(e.z-s.z)*dx<0?-1:1;
          blow.dx=dx*.75-dz*side;blow.dz=dz*.75+dx*side;blow.speed=25+110*Math.max(0,1-q);
        }
        destruct.damage(blow);
        // It goes over as fast as the disc pushes, so that nothing is passed through while it still stands.
        const t=e.type==='tree' && destruct.trees.at(e.x,e.z);
        if (t) t.rate=Math.max(t.rate,Math.min(11,speed*1.5/Math.max(2,Math.min(t.height,disc.radius*2+1.5))));
        // One the disc is far larger than is not pushed over but flattened, there and then: nothing still stands inside it.
        if (t && disc.width>t.height*.6) {t.angle=Math.max(t.angle,t.rest*.92);t.rate=Math.max(t.rate,4);}
        // A body with nothing of its own drawn in it is gone all the same.
        if (!c.gone && e.type!=='part') c.gone=true;
      }
    }
    for (const [list,fall] of [[loose,false],[light,true]]) if (list.length) {
      const {dx,dz}=list[0];
      destruct.shatter(list.map(o=>destruct.pieces.dress(o.n,null)),{dx,dz,speed:fall?pace:hit,weapon:'car',at:null,fall,quiet:list.length>10});
    }
    if (loose.length || light.length) struckKey=null;
    // Walls of the land itself stand; the disc goes through them.
    for (const e of tired.splice(0)) hooks.ploughed?.(e);
    return queue.length;
  }
  /** A grown disc laid down (where the last one stopped, or on a page loaded again) lies on what stands under it: whatever it is far
   *  larger than (the rule that flattens a tree in flight) and could break goes down under it, out from its middle. It does not grow
   *  by it. Nothing stands up through a resting giant. */
  function crush(x,y,z,counted=true) {
    const R=disc.width,lim=limitOf(disc.diameter),bottom=y-disc.radius;
    if (R<1) return 0;
    let n=0;
    for (const e of things(x,z,R+1)) {
      if (!live(e) || e.type==='fixed' || e.need>lim || (e.tall ?? 0)>R/.6 || e.y1<=bottom+.05 || e.y0>y+disc.radius) continue;
      if (!meets(e,x,z,R*.95) && !(e.crown && within(e,x,y,z,R)>.35)) continue;
      const ox=e.x-x,oz=e.z-z,l=Math.hypot(ox,oz) || 1;
      e.spent=true;
      if (e.c) e.c.disced=true;
      queue.push({e,dx:ox/l,dz:oz/l});
      if (counted) hooks.tally?.(e);
      n++;
    }
    if (n) rays.length=0;
    return n;
  }
  return {
    solid,flush,ease,things,scatter,crush,crowded,
    get waiting() {return queue.length;},
    /** Is a point among leaves, of a tree or a shrub? */
    leafy(x,y,z) {
      for (const c of view.colliders(x,z,7)) if (c.kind==='tree' && !c.gone) {const e=ofCollider(c);if (live(e) && e.crown && y>e.crown.y0-.1 && within(e,x,y,z)>.04) return true;}
      for (const s of plants.shrubs?.(x,z,1.8) ?? []) if (y<s.y+s.height+.15 && Math.hypot(s.x-x,s.z-z)<s.radius+.3) return true;
      return false;
    },
    /** How thick the leaves are round it, 0..1.4. */
    get dense() {return dense;},
    /** Houses that are coming down about the disc and still stand: their sums are being done. */
    standing(s) {
      let n=0;
      falling=falling.filter(e=>!e.c.gone);
      for (const e of falling) if (Math.hypot(e.x-s.x,e.z-s.z)<e.reach+disc.width) n+=Math.min(1,e.need/limitOf(disc.diameter)*1.6);
      return n;
    },
    stale() {stale=true;rays.length=0;},
    /** Nothing too big to break within the disc at a point? */
    clear(x,z,y,r) {
      const lim=limitOf(disc.diameter);
      return !things(x,z,r+1).some(e=>e.solid && e.need>lim && e.type!=='plant' && !(e.type==='fixed' && e.y1<y+disc.radius) && y-.1<e.y1 && y+disc.radius*2+.4>e.y0 && meets(e,x,z,r));
    },
    reset() {queue.length=rays.length=0;near=[];falling=[];stale=true;shrubs.clear();scatter.reset();struckKey=null;},
  };
}

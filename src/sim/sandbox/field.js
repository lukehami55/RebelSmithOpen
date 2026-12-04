// What stands in a disc's way: everything the world generated about it, with its size. A thing no larger than the disc's
// limit gives way and the disc grows there and then; anything larger stops or turns it. What is broken is handed to the
// game's destruction afterwards, outside the sums of the flight.
import {boxOf,discOverlap} from '../../game/physics/shapes.js';
import {ringArea} from '../../world/destruction.js';
import {createScatter} from './scatter.js';
import {buildingSize,carSize,limitOf,pieceSize,plantSize,treeSize} from './size.js';

const PART=/^(porch|deck|post|canopy|steps)$/,WHOLE=/^(building|tank|roof)$/,FIXED=/^(wall|pier|abutment|rock|poolwall|span)$/;
const SMALL=1.1,BUDGET=5,overlap={depth:0,nx:0,nz:0,px:0,pz:0},out={depth:0,nx:0,nz:0};
const kindOf=c=>c.kind==='deck' && !c.id && /concrete|metal/.test(c.material ?? '')?'span':c.kind ?? 'building';

/** disc: {diameter,width,radius}. hooks: broke(thing,dx,dz) -> void, blocked(thing,hit). */
export function createField({scene,arena,destruct,fleet,plants,wrecks,disc,hooks}) {
  const {view}=arena,bodies=new WeakMap(),rows=new WeakMap(),shrubs=new Map(),cars=new WeakMap(),crowns=[],queue=[],tired=[];
  let near=[],nx=Infinity,nz=0,reached=0,stale=true,struckKey=null,struckThing=null;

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
      Object.assign(e,treeSize(h,c.r ?? .15),{type:'tree',tall:h});
    } else if (WHOLE.test(kind)) {
      const s=destruct.buildingOf(c);
      if (!s) return null; // its tile is on its way out
      Object.assign(e,buildingSize(s),{type:'building',b:s,tall:s.height});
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
      e={...plantSize(s.name,s.height,s.radius),type:'plant',kind:s.name,s,x:s.x,z:s.z,r:s.radius*.75,reach:s.radius,y0:s.y-.1,y1:s.y+s.height,tall:s.height,solid:false,spent:false};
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

  const scatter=createScatter({scene,view,things:built});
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
    if (e.c) e.c.disced=true;
    queue.push({e,dx,dz});
    hooks.broke(e,dx,dz);
  }
  const small=()=>disc.diameter<SMALL,drawn=e=>e.type==='building' || e.type==='part' || e.type==='fixed'; // met as they are drawn, by a disc that fits under and between
  /** ball.js asks once a step what is ahead; what can be broken is broken here, and only the rest is in the way. */
  function solid(ax,ay,az,ux,uy,uz,max) {
    const d=Math.max(0,max-disc.radius*4),x=ax+ux*d,y=ay+uy*d,z=az+uz*d,fine=small();
    refresh(x,z,d*240);
    let block=null,deep=-1,bx=0,by=0,bz=0;
    for (let i=0;i<near.length;i++) {
      const e=near[i];
      if (!live(e)) continue;
      const R=disc.width,give=R*.06+.26;
      if (Math.abs(e.x-x)>e.reach+R+give || Math.abs(e.z-z)>e.reach+R+give) continue;
      if (e.need<=limitOf(disc.diameter)) {
        // A near miss is a hit: forgiving for what can be broken, exact for what cannot.
        if (y-disc.radius-.75-R*.12<e.y1 && y+disc.radius+.3+R*.1>e.y0 && meets(e,x,z,R+give)) spend(e,ux,uz);
      } else if (e.solid && !(fine && drawn(e)) && y-disc.radius<e.y1-.02 && y+disc.radius>e.y0 && meets(e,x,z,fine?Math.min(R,.3):R)) {
        if (uy<0 && y>e.y1-Math.max(disc.radius,-uy*d*2)-.02) {if (out.depth>deep) {deep=out.depth;block=e;bx=0;by=1;bz=0;}}
        else if (ux*out.nx+uz*out.nz<-1e-4 && out.depth>deep) {deep=out.depth;block=e;bx=out.nx;by=0;bz=out.nz;}
      }
    }
    let h=null;
    if (block) {
      const face=-(ux*bx+uy*by+uz*bz);
      if (face>1e-4) {h={t:disc.radius/Math.max(.15,face),nx:bx,ny:by,nz:bz};hooks.blocked(block,{x,y,z,nx:bx,ny:by,nz:bz,speed:d*240*face});}
    }
    if (h || !fine) return h;
    // A small disc meets walls, roofs and wire exactly as they are drawn.
    h=arena.env.solid(ax,ay,az,ux,uy,uz,max);
    if (!h || h.collider?.disced || h.kind==='car') return h?.kind==='car'?null:h?.collider?.disced?null:h;
    const e=thingAt(h);
    if (e && !live(e)) return null;
    if (e && e.need<=limitOf(disc.diameter)) {spend(e,ux,uz);return null;}
    hooks.blocked(e ?? {type:'fixed',need:Infinity,matter:'concrete'},{x,y,z,nx:h.nx,ny:h.ny,nz:h.nz,speed:d*240*-(ux*h.nx+uy*h.ny+uz*h.nz)});
    return h;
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
    const R=disc.width,lim=limitOf(disc.diameter);
    for (const e of near) {
      if (!live(e) || !e.solid || e.need<=lim || small() && drawn(e)) continue;
      if (Math.abs(e.x-s.x)>e.reach+R || Math.abs(e.z-s.z)>e.reach+R || s.y-disc.radius>e.y1-.05 || s.y+disc.radius<e.y0) continue;
      if (!meets(e,s.x,s.z,small()?Math.min(R,.3):R) || out.depth<.02) continue;
      const k=Math.min(out.depth,.01+R*.012);
      s.x+=out.nx*k;s.z+=out.nz*k;
    }
  }

  // --- aftermath ------------------------------------------------------------------
  function ghost(e) {for (const c of view.colliders(e.x,e.z,e.hl)) if (c.kind==='car' && discOverlap(c,e.f.x,e.f.z,.1,overlap)) c.gone=true;}
  /** Breaks what was met, for some milliseconds. speed: of the disc, m/s. */
  function flush(speed) {
    const end=performance.now()+BUDGET,loose=[],light=[],pace=Math.min(13,4+speed*.35);
    while (queue.length && (performance.now()<end || queue.length>240)) {
      const {e,dx,dz}=queue.shift(),c=e.c,q=e.need/limitOf(disc.diameter),blow={weapon:'car',collider:c,x:e.x,y:(e.y0+Math.min(e.y1,e.y0+2))/2,z:e.z,nx:-dx,nz:-dz,dx,dz,speed:Math.max(6,Math.min(pace,12)),mass:1e9};
      if (e.type==='plant') destruct.ram(e.x,e.s.y,e.z,dx,dz,4,1e-9,.06);
      else if (e.type==='loose') {scatter.take(e);hooks.crumbled(e,dx,dz);}
      else if (e.type==='car') {ghost(e);wrecks.hit(e,dx,dz,speed,q);}
      else if (e.type==='building') destruct.build.collapse(e.b,e.x-dx*e.reach*.5,e.b.base+Math.min(e.b.height*.5,disc.radius+2),e.z-dz*e.reach*.5,'car');
      else if (e.type==='piece') (q<.22 && disc.diameter>1.6?light:loose).push({n:e.n,dx,dz});
      else if (e.type==='fixed') tired.push(e);
      else if (!c.gone) {
        destruct.damage(blow);
        // A body with nothing of its own drawn in it is gone all the same.
        if (!c.gone && e.type!=='part') c.gone=true;
      }
    }
    for (const [list,fall] of [[loose,false],[light,true]]) if (list.length) {
      const {dx,dz}=list[0];
      destruct.shatter(list.map(o=>destruct.pieces.dress(o.n,null)),{dx,dz,speed:pace,weapon:'car',at:null,fall,quiet:list.length>10});
    }
    if (loose.length || light.length) struckKey=null;
    // Walls of the land itself stand; the disc goes through them.
    for (const e of tired.splice(0)) hooks.ploughed?.(e);
    return queue.length;
  }
  return {
    solid,flush,ease,things,scatter,
    get waiting() {return queue.length;},
    stale() {stale=true;},
    /** Nothing too big to break within the disc at a point? */
    clear(x,z,y,r) {
      const lim=limitOf(disc.diameter);
      return !things(x,z,r+1).some(e=>e.solid && e.need>lim && y-.1<e.y1 && y+disc.radius*2+.4>e.y0 && meets(e,x,z,r));
    },
    reset() {queue.length=0;near=[];stale=true;shrubs.clear();scatter.reset();struckKey=null;},
  };
}

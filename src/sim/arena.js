// The built world as a ball meets it, and places in it fit to play from.
import {worldView} from '../game/core/world-view.js';
import {discOverlap,segmentHit} from '../game/physics/shapes.js';
import {groundOf} from './projectiles.js';

const normal={nx:0,ny:0,nz:0},overlap={depth:0,nx:0,nz:0,px:0,pz:0};

export function createArena(world) {
  const view=worldView(world),crowns=[];

  function ground(x,z,y) {
    const g=view.floorAt(x,z,y);
    if (!g) return null;
    return {y:g.y,nx:g.nx,ny:g.ny,nz:g.nz,provisional:g.provisional,get kind() {
      const at=world.groundAt(x,z,y);
      return groundOf(at?.surface ?? 'ground',at?.finish,at?.surface==='ground'?world.coverAt(x,z)?.class ?? 1:0);
    }};
  }
  function solid(ax,ay,az,dx,dy,dz,max) {
    let hit=view.raycast(ax,ay,az,dx,dy,dz,max,{ground:false});
    // A floor drawn as a solid (a court, a deck) is ground: ground() answers for it.
    if (hit && hit.ny>.6) {const g=view.groundAt(hit.x,hit.z,hit.y+.2);if (g && Math.abs(g.y-hit.y)<.12) hit=null;}
    let t=hit?hit.t:max,car=null;
    for (const c of view.colliders(ax+dx*max/2,az+dz*max/2,max/2+.5)) {
      if (c.kind!=='car' || c.gone) continue;
      const k=segmentHit(c,ax,ay,az,ax+dx*max,ay+dy*max,az+dz*max,t/max,normal);
      if (k>=0 && k*max<t) {t=k*max;car={t,nx:normal.nx,ny:normal.ny,nz:normal.nz,kind:'car'};}
    }
    if (car) return car;
    const c=hit?.collider;
    // A trunk or a pole: round, and nothing comes to rest on top of it or inside it.
    if (c?.type==='cylinder' && c.r<1.2 && !hit.instance && !hit.triangle) {
      const x=hit.x-c.x,z=hit.z-c.z,l=Math.hypot(x,z);
      if (hit.ny>.5 || hit.t<1e-4) {const k=l>1e-3?1/l:0;hit.nx=k?x*k*.9:.9;hit.ny=.43;hit.nz=z*k*.9;}
    }
    return hit;
  }
  function leaves(x,y,z) {
    view.solids.crowns(x,z,.1,crowns);
    for (const t of crowns) {
      const foot=t.gy ??= view.groundAt(t.x,t.z)?.y ?? 0,tall=t.h*.4;
      if (((x-t.x)**2+(z-t.z)**2)/(t.r*t.r)+((y-foot-t.h*.62)/tall)**2<1) return true;
    }
    return false;
  }
  /** The highest thing at a point, seen from above: ground, water or a roof. from: metres over the ground that is looked down from. */
  function topAt(x,z,from=320) {
    const g=view.groundAt(x,z),w=view.waterAt(x,z);
    if (!g && !w) return null;
    const floor=Math.max(g?.y ?? -Infinity,w?.y ?? -Infinity),roof=view.raycast(x,floor+from,z,0,-1,0,from+.5,{posts:false,ground:false,sheer:false});
    return {y:roof && roof.y>floor+.4?roof.y:floor,roof:Boolean(roof && roof.y>floor+1.5),water:Boolean(w && w.y>=floor-.01),known:Boolean(world.tileAt(x,z)),provisional:Boolean(g?.provisional && !w)};
  }
  function open(x,z) {
    const g=view.groundAt(x,z);
    if (!g || g.provisional || g.surface==='water') return null;
    const w=view.waterAt(x,z);
    if (w && w.depth>.05 && w.y>g.y) return null;
    if (topAt(x,z).y>g.y+.5) return null;
    for (const c of view.colliders(x,z,1)) if (!c.gone && c.y1>g.y+.1 && c.y0<g.y+1.8 && discOverlap(c,x,z,.5,overlap)) return null;
    return {x,z,y:g.y};
  }
  /** The nearest open spot to stand and play from. */
  function openNear(x,z,least=0,reach=90) {
    for (let r=least;r<=reach;r+=r<6?.75:2) {
      const n=r?Math.max(8,Math.ceil(r*2.2)):1;
      for (let k=0;k<n;k++) {
        const a=k/n*Math.PI*2,p=open(x+Math.cos(a)*r,z+Math.sin(a)*r);
        if (p) return {...p,moved:r};
      }
    }
    const g=view.floorAt(x,z);
    return {x,z,y:g?.y ?? 0,moved:0};
  }
  return {
    view,topAt,openNear,
    env:{ground,solid,leaves,water:(x,z)=>view.waterAt(x,z)},
    /** Index what is solid, nearest first, for some milliseconds. */
    prepare(x,z,ms=0) {
      const end=performance.now()+ms;
      do view.solids.update(x,z); while (view.solids.pending && performance.now()<end);
    },
  };
}

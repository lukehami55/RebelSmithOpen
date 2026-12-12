// What a straight line hits first: ground, buildings and props, vehicles, people. Pure.
import {segmentHit,groundHit} from '../physics/shapes.js';
import {rayHull} from '../core/hull.js';

const n={nx:0,ny:0,nz:0};

/** Ray against a body's boxes (core/hull.js: its own hull, or its spec's lines). Returns t or -1; fills n. */
export const vehicleHit=(v,ax,ay,az,bx,by,bz,limit,out)=>rayHull(v,ax,ay,az,bx,by,bz,limit,out);

export function personHit(p,ax,ay,az,bx,by,bz,limit) {
  const dx=bx-ax,dz=bz-az,fx=ax-p.x,fz=az-p.z,A=dx*dx+dz*dz,B=2*(fx*dx+fz*dz),C=fx*fx+fz*fz-(p.brute?.2025:.09),D=B*B-4*A*C;
  if (A<1e-9 || D<0) return -1;
  const t=(-B-Math.sqrt(D))/(2*A);
  if (t<0 || t>limit) return -1;
  const y=ay+(by-ay)*t-p.y;
  return y>0 && y<(p.down?.4:p.brute?2.17:1.78)?t:-1;
}

/** Nearest hit from a to b. result: {t,x,y,z,nx,ny,nz,kind,material,surface,collider,vehicle,person} or null. */
export function trace(world,ax,ay,az,bx,by,bz,{vehicles=[],people=[],ignore=null,ground=true,sheer=true}={}) {
  const length=Math.hypot(bx-ax,by-ay,bz-az);
  if (length<1e-6) return null;
  let t=1,hit=null;
  const set=(kind,extra)=>{hit={kind,nx:n.nx,ny:n.ny,nz:n.nz,...extra};};
  const seen=new Set(),chunk=36;
  if (world.raycast) { // everything as drawn
    const h=world.raycast(ax,ay,az,(bx-ax)/length,(by-ay)/length,(bz-az)/length,length,{ground,ignore,sheer});
    if (h) {t=h.t/length;n.nx=h.nx;n.ny=h.ny;n.nz=h.nz;set(h.kind,{collider:h.collider ?? null,material:h.material,surface:h.surface,triangle:h.triangle,instance:h.instance,mesh:h.mesh,tri:h.tri,tile:h.tile});}
  } else for (let d=0;d<length*t;d+=chunk) {
    const m=Math.min(length,d+chunk/2)/length;
    for (const c of world.colliders(ax+(bx-ax)*m,az+(bz-az)*m,chunk/2+2) ?? []) {
      if (seen.has(c) || c.gone || ignore?.has?.(c)) continue;
      seen.add(c);
      const h=segmentHit(c,ax,ay,az,bx,by,bz,t,n);
      if (h>=0 && h<t) {t=h;set(c.kind ?? 'building',{collider:c});}
    }
  }
  if (world.pieceHit) {const q={},h=world.pieceHit(ax,ay,az,bx,by,bz,t,q);if (h>=0 && h<t) {t=h;n.nx=q.nx;n.ny=q.ny;n.nz=q.nz;set(q.kind,{instance:{kind:q.kind},piece:q.piece,material:'metal'});}}
  for (const v of vehicles) {const h=vehicleHit(v,ax,ay,az,bx,by,bz,t,n);if (h>=0 && h<t) {t=h;set('vehicle',{vehicle:v});}}
  for (const p of people) {
    const h=personHit(p,ax,ay,az,bx,by,bz,t);
    if (h>=0 && h<t) {t=h;const l=Math.hypot(bx-ax,bz-az) || 1;n.nx=(ax-bx)/l;n.ny=0;n.nz=(az-bz)/l;set('person',{person:p});}
  }
  if (ground && !world.raycast) {
    const h=groundHit((x,z,y)=>world.groundAt(x,z,y),ax,ay,az,bx,by,bz,t,2);
    if (h>=0 && h<t) {
      t=h;
      const g=world.groundAt(ax+(bx-ax)*t,az+(bz-az)*t,ay+(by-ay)*t+1);
      n.nx=g.nx;n.ny=g.ny;n.nz=g.nz;
      set('ground',{surface:g.surface});
    }
  }
  if (!hit) return null;
  hit.t=t;hit.x=ax+(bx-ax)*t;hit.y=ay+(by-ay)*t;hit.z=az+(bz-az)*t;
  return hit;
}

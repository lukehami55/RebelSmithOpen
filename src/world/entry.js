// What must stand before the player comes in, and in which order the place is made for them. The first view looks one way: what it
// shows is made first, what lies behind it after, and play begins when all of it stands that is large enough in the picture to be
// seen for what it is. The rest arrives while the player is there; world/reveal.js puts it in where nobody can tell.
import * as THREE from 'three';
import {TILE,gapTo} from './scheduler.js';
import {STANDIN} from './arrival.js';

/**
 * How much of the picture a tile may take and still change places with the far country unnoticed. Measured on six places (suburb, old
 * city, woods, farmland, desert grid, inner suburb), every tile put in and taken out before the first view and before the driver's
 * eye: up to this size a change moved less than one pixel in five thousand by fourteen levels, as at the edge of the world.
 */
export const NOTICE=.006;
/** Tiles this near the start stand whichever way they lie: the player may turn round at once. */
export const NEAR=200;
export {STANDIN};
const OBJECTS=8; // m that houses and planting stand above the ground, where nothing says more
const MARGIN=.12; // radians to either side of the first view that count with it

const P=new THREE.Vector3(),STEPS=8;
/** The share of the picture (0..1) that a block of the world takes: bounds [w,n,e,s], from height low to high. */
export function sizeInPicture(camera,[w,n,e,s],low,high) {
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  // Its outline in short pieces, so that a corner behind the eye takes nothing with it.
  for (let i=0;i<=STEPS;i++) {
    const x=w+(e-w)*i/STEPS,z=n+(s-n)*i/STEPS;
    for (let k=0;k<8;k++) {
      const side=k>>1;
      P.set(side===0?x:side===1?x:side===2?w:e,k&1?high:low,side===0?n:side===1?s:z).applyMatrix4(camera.matrixWorldInverse);
      if (P.z>-1) continue;
      P.applyMatrix4(camera.projectionMatrix);
      if (P.x<x0) x0=P.x;if (P.x>x1) x1=P.x;if (P.y<y0) y0=P.y;if (P.y>y1) y1=P.y;
    }
  }
  const across=Math.min(1,x1)-Math.max(-1,x0),up=Math.min(1,y1)-Math.max(-1,y0);
  return across>0 && up>0?across*up/4:0;
}

/**
 * The tiles within `reach` metres of a start that the first view does not ask for: behind and beside, where the car may be in a quarter of a
 * minute. tiles: keys to choose from; need: those that must stand.
 */
export function besideStart(tiles,start,need,reach) {
  return new Set([...tiles].filter(k=>!need.has(k) && gapTo(start.x,start.z,...k.split(',').map(Number))<reach));
}
/** Is the wait over? need: all of them stand; beside: for those only `most` ms more. since: when the others stood (0: not yet). -> {over, since} */
export function waitedFor(need,beside,stands,since,now,most) {
  if (![...need].every(stands)) return {over:false,since:0};
  since||=now;
  return {over:now-since>=most || [...beside].every(stands),since};
}

/** A camera at a pose of the arrival (ui/model.js poseOf): {x,y,z,yaw,pitch}. */
export function cameraAt({x,y,z,yaw,pitch=0},fov,aspect) {
  const camera=new THREE.PerspectiveCamera(fov,aspect,1,20000);
  camera.position.set(x,y,z);
  camera.rotation.set(pitch,yaw+Math.PI,0,'YXZ');
  camera.updateMatrixWorld();
  return camera;
}
/** Where the first view looks, for whoever orders work (arrival.js aside). */
export const lookOf=({x,z,yaw},fov,aspect)=>({x,z,dx:Math.sin(yaw),dz:Math.cos(yaw),near:NEAR,half:Math.min(1.45,Math.atan(Math.tan(fov*Math.PI/360)*aspect)+MARGIN)});

/**
 * Where the player will probably start, from the street map alone: it is here in a second or two, the lanes themselves only with the
 * finished ground. On the nearest street, driving with the address on the right unless it is one-way. It only orders work: where the
 * player does start is read from the lanes (game/core/road-start.js). lines: game/nav/map-source.js streets().
 */
export function guessStart(lines,home) {
  let best=null,least=Infinity;
  for (const {k,flat,one=0,ramp=false,level=0} of lines) {
    if (!(k>0)) continue;
    for (let i=2;i<flat.length;i+=2) {
      const x=flat[i-2],z=flat[i-1],dx=flat[i]-x,dz=flat[i+1]-z,l=dx*dx+dz*dz;
      if (l<1) continue;
      const t=Math.max(0,Math.min(1,((home.x-x)*dx+(home.z-z)*dz)/l)),u=x+t*dx,v=z+t*dz,score=Math.hypot(u-home.x,v-home.z)+(k>=4?120:0)+(ramp?65:0)+(level?48:0);
      if (score>=least) continue;
      const right=one || ((home.z-v)*dx-(home.x-u)*dz>=0?1:-1);
      least=score;best={x:u,z:v,yaw:Math.atan2(dx*right,dz*right)};
    }
  }
  return best;
}

/** Heights a tile lies between, by the ground given: [low, high], or null where it is not known everywhere. */
export function span(tx,tz,heightAt) {
  let low=Infinity,high=-Infinity;
  for (let j=0;j<=2;j++) for (let i=0;i<=2;i++) {
    const y=heightAt((tx+.01+i*.49)*TILE,(tz+.01+j*.49)*TILE);
    if (!Number.isFinite(y)) return null;
    low=Math.min(low,y);high=Math.max(high,y);
  }
  return [low-2,high+OBJECTS];
}
/**
 * The tiles that must stand before anyone comes in: those about the start, and all that the cameras show large enough to be noticed.
 * tiles: keys to choose from; heightAt, topOf(tx,tz) (the tallest thing known there, or -Infinity): the far country's. A tile it knows
 * nothing of yet is needed. hides(tx,tz): it lies behind hills or houses.
 */
export function entryTiles(tiles,start,cameras,heightAt,topOf=()=>-Infinity,hides=()=>false) {
  const need=new Set();
  for (const key of tiles) {
    const [tx,tz]=key.split(',').map(Number),box=[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE];
    if (Math.hypot(Math.max(box[0]-start.x,0,start.x-box[2]),Math.max(box[1]-start.z,0,start.z-box[3]))<=NEAR) {need.add(key);continue;}
    const h=span(tx,tz,heightAt);
    if (!h || !hides(tx,tz) && cameras.some(c=>sizeInPicture(c,box,h[0],Math.max(h[1],topOf(tx,tz)))>NOTICE)) need.add(key);
  }
  return need;
}

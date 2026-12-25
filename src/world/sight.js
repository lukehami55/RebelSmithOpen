// What a place hides of the country behind it, by the stand-ins of the far country: ground heights and the blocks on it.
import {TILE} from './scheduler.js';

const CELL=4,SIDE=TILE/CELL,FAR=1500;
/** A tile with less of the picture than this lies hidden. */
export const UNSEEN=.0005;
const RATIO=1.025;

/**
 * The blocks of a tile on cells of CELL metres, or null where none stands: hide, what is as high in all of the cell (a wall beside the eye
 * must not close the street along it), and show, the tallest at its corners. -Infinity: nothing. top: the tallest of all. solids: [{ring,box,y1}].
 */
export function topsOf(tx,tz,solids) {
  if (!solids.length) return null;
  const n1=SIDE+1,points=new Float32Array(n1*n1).fill(-Infinity),x0=tx*TILE,z0=tz*TILE;
  for (const {ring,box,y1} of solids) {
    const [w,n,e,s]=box;
    for (let j=Math.max(0,Math.ceil((n-z0)/CELL));j<=Math.min(SIDE,Math.floor((s-z0)/CELL));j++) for (let i=Math.max(0,Math.ceil((w-x0)/CELL));i<=Math.min(SIDE,Math.floor((e-x0)/CELL));i++) {
      if (points[j*n1+i]>=y1) continue;
      const x=x0+i*CELL,z=z0+j*CELL;
      let side=0,inside=true;
      for (let k=0;k<4 && inside;k++) {
        const [ax,az]=ring[k],[bx,bz]=ring[(k+1)%4],c=Math.sign((bx-ax)*(z-az)-(bz-az)*(x-ax));
        if (side && c && c!==side) inside=false;
        side||=c;
      }
      if (inside) points[j*n1+i]=y1;
    }
  }
  const hide=new Float32Array(SIDE*SIDE),show=new Float32Array(SIDE*SIDE);
  for (let j=0;j<SIDE;j++) for (let i=0;i<SIDE;i++) {
    const a=points[j*n1+i],b=points[j*n1+i+1],c=points[j*n1+n1+i],d=points[j*n1+n1+i+1];
    hide[j*SIDE+i]=Math.min(a,b,c,d);show[j*SIDE+i]=Math.max(a,b,c,d);
  }
  return {hide,show,top:Math.max(...solids.map(s=>s.y1))};
}

/**
 * The share of a picture in which each tile shows, over and past what stands before it: Map('tx,tz' -> 0..1). One walk outwards along the
 * ground for each of the columns, keeping the highest line of sight so far. camera: a THREE.PerspectiveCamera, level or nearly;
 * heightAt(x,z): ground, null where unknown (hides nothing); topsAt(tx,tz): topsOf that tile or null; over: metres that trees and roofs of a
 * finished tile may stand above its stand-in, for showing, not for hiding.
 */
export function inSight(camera,heightAt,topsAt,over=9,columns=160) {
  const m=camera.matrixWorld.elements,ex=m[12],ey=m[13],ez=m[14],yaw=Math.atan2(-m[8],-m[10]),up=Math.tan(camera.fov*Math.PI/360),across=up*camera.aspect;
  const pitch=Math.asin(Math.max(-1,Math.min(1,-m[9]))),shares=new Map(),held=new Map();
  for (let c=0;c<columns;c++) {
    const u=((c+.5)/columns*2-1)*across,turn=yaw-Math.atan(u),dx=Math.sin(turn),dz=Math.cos(turn),flat=Math.cos(Math.atan(u));
    // Slopes of the picture's lower and upper edge in this column.
    const low=Math.tan(pitch-Math.atan(up))*flat,high=Math.tan(pitch+Math.atan(up))*flat;
    let line=low,from=low,peak=low,at=null,ax=NaN,az=NaN,tops=null;
    // A tile shows from the line as it was when the walk came to it up to the tallest of its own.
    const leave=()=>{if (peak>from) shares.set(at,(shares.get(at) ?? 0)+(Math.min(high,peak)-from)/(high-low)/columns);};
    for (let d=4;d<FAR && line<high;d=Math.max(d+4,d*RATIO)) {
      const x=ex+dx*d,z=ez+dz*d,tx=Math.floor(x/TILE),tz=Math.floor(z/TILE),ground=heightAt(x,z);
      if (!Number.isFinite(ground)) continue;
      if (tx!==ax || tz!==az) {
        leave();
        ax=tx;az=tz;at=tx+','+tz;from=peak=line;
        if (!held.has(at)) held.set(at,topsAt(tx,tz));
        tops=held.get(at);
      }
      const cell=tops?Math.floor((z-tz*TILE)/CELL)*SIDE+Math.floor((x-tx*TILE)/CELL):0;
      peak=Math.max(peak,(Math.max(ground,tops?tops.show[cell]:ground)+over-ey)/d);
      line=Math.max(line,(Math.max(ground,tops?tops.hide[cell]:ground)-ey)/d);
    }
    leave();
  }
  return shares;
}

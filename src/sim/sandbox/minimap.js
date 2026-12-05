// The corner map, drawn as the game's own (streets, water, buildings and names from the map worker; heading up): the projectile in
// the middle, and as much country about it as a throw of its size covers, so a giant sees where it is going.
import {createMapPainter} from '../../game/minimap.js';

/** Metres across the map for a throw that carries about `carry` metres: a few throws' worth, never less than a street. Pure. */
export const spanOf=carry=>Math.max(170,Math.min(16000,carry*3.2));

export function createMinimap(world) {
  const box=document.createElement('div'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  box.className='mini-map';box.hidden=true;
  box.append(canvas);
  document.body.append(box);
  // The lanes of the finished tiles stand in until the worker's first picture.
  const painter=createMapPainter({world,index:{get list() {return world.network?.lanes ?? [];}}});
  const view={id:'mini',x:0,z:0,scale:1,rotation:0,anchor:.5};
  let frame=0,dims=[0,0,1],fresh=true;
  const fit=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio || 1);
    if (!w || !h) return;
    dims=[w,h,d];
    if (canvas.width!==Math.round(w*d) || canvas.height!==Math.round(h*d)) {canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
  };
  new ResizeObserver(fit).observe(canvas);
  world.onTile((kind,tile)=>{painter.invalidate();painter.source.built(tile.key,kind==='add'?tile:null);});
  return {
    show(on) {box.hidden=!on;if (on) fresh=true;},
    /** x,z: the projectile; yaw: the way the eye looks; carry: metres a throw of its size goes, about. dt: real seconds. */
    update(dt,x,z,yaw,carry) {
      if (box.hidden || ++frame%2) return;
      if (!dims[0]) fit();
      const [w,h,d]=dims;
      if (!w) return;
      const want=w/spanOf(carry);
      // It widens as the projectile grows, smoothly; at once when the place is new.
      view.scale=fresh?want:Math.exp(Math.log(view.scale)+(Math.log(want)-Math.log(view.scale))*Math.min(1,dt*2*2.6));
      fresh=false;
      view.x=x;view.z=z;view.rotation=yaw-Math.PI;
      painter.draw(ctx,w,h,d,view,{player:{x,z,yaw},marks:{},now:performance.now(),limit:4,size:Math.max(9.5,w*.046)});
    },
  };
}

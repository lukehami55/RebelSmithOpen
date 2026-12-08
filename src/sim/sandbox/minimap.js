// The corner map, drawn as the game's own (streets, water, buildings and names from the map worker; heading up): the projectile in
// the middle, and as much country about it as a throw of its size covers, so a giant sees where it is going.
import {createMapPainter} from '../../game/minimap.js';
import {say} from '../../game/nav/geo.js';

/** Metres across the map for a throw that carries about `carry` metres: a few throws' worth, never less than a street. Pure. */
export const spanOf=carry=>Math.max(170,Math.min(16000,carry*3.2));

/** onOpen(): it was tapped (the full map opens). */
export function createMinimap(world,onOpen=()=>{}) {
  const box=document.createElement('div'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  box.className='mini-map';box.hidden=true;box.title='Open the map';
  const chip=document.createElement('span');chip.className='mini-way';chip.hidden=true;
  // The street it is on, over the map, as the game shows it.
  const street=document.createElement('span');street.className='mini-street';
  box.append(canvas,street,chip);
  let streetAt=0;
  /** The name of the nearest named street within 60 m of x,z, or ''. */
  function streetNear(x,z) {
    let best='',d2=3600;
    for (const lane of world.network?.lanes ?? []) {
      if (!lane.name || lane.isLink) continue;
      const p=lane.points;
      for (let i=0;i<p.length;i+=Math.max(1,p.length>40?2:1)) {const dx=p[i][0]-x,dz=p[i][2]-z,q=dx*dx+dz*dz;if (q<d2) {d2=q;best=lane.name;}}
    }
    return best;
  }
  box.addEventListener('click',()=>onOpen());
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
    painter,
    show(on) {box.hidden=!on;if (on) fresh=true;},
    /** x,z: the projectile; yaw: the way the eye looks; carry: metres a throw of its size goes, about. dt: real seconds.
     *  waypoint {x,z} or null: its flag, at the edge when it is off the map, and how far it is. */
    update(dt,x,z,yaw,carry,waypoint=null) {
      if (box.hidden || ++frame%2) return;
      if (!dims[0]) fit();
      const [w,h,d]=dims;
      if (!w) return;
      const want=w/spanOf(carry);
      // It widens as the projectile grows, smoothly; at once when the place is new.
      view.scale=fresh?want:Math.exp(Math.log(view.scale)+(Math.log(want)-Math.log(view.scale))*Math.min(1,dt*2*2.6));
      fresh=false;
      view.x=x;view.z=z;view.rotation=yaw-Math.PI;
      painter.draw(ctx,w,h,d,view,{player:{x,z,yaw},marks:{},waypoint,now:performance.now(),limit:4,size:Math.max(9.5,w*.046)});
      const now=performance.now();
      if (now-streetAt>800) {streetAt=now;const name=streetNear(x,z);if (street.textContent!==name) street.textContent=name;}
      chip.hidden=!waypoint;
      if (waypoint) {const text=`Waypoint · ${say(Math.hypot(waypoint.x-x,waypoint.z-z),'imperial')}`;if (chip.textContent!==text) chip.textContent=text;}
    },
  };
}

// The map over the whole screen, for a finger as well as a mouse: drag to look about, pinch (or the wheel, or the buttons) to zoom,
// tap a place, then set a waypoint there or go there with the projectile as it is.
import {say,compass} from '../../game/nav/geo.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const el=(tag,cls,text='')=>{const e=document.createElement(tag);if (cls) e.className=cls;if (text) e.textContent=text;return e;};
const button=(cls,text,label=text)=>{const b=el('button',cls,text);b.type='button';b.setAttribute('aria-label',label);return b;};

/** painter: the corner map's (shared pictures). onWaypoint({x,z}|null), onTeleport({x,z}), onToggle(open). */
export function createFullMap({painter,onWaypoint,onTeleport,onToggle}) {
  const root=el('div','sb-full'),canvas=el('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const head=el('div','sb-full-head'),title=el('b','','Map'),hint=el('span','','Drag to move · pinch to zoom · tap a place');
  const close=button('sb-full-x','✕','Close the map'),zoomIn=button('sb-zoom','+','Zoom in'),zoomOut=button('sb-zoom','−','Zoom out'),home=button('sb-zoom sb-home','◎','Back to the projectile');
  const zooms=el('div','sb-zooms');zooms.append(zoomIn,zoomOut,home);
  head.append(title,hint,close);
  const bar=el('div','sb-full-bar'),where=el('div'),place=el('b'),far=el('span');
  where.append(place,far);
  const mark=button('btn primary','Set waypoint'),go=button('btn','Teleport here'),drop=button('btn quiet','Clear waypoint');
  for (const b of [mark,go,drop]) b.replaceChildren(el('span','',b.textContent));
  bar.append(where,mark,go,drop);
  root.append(canvas,head,zooms,bar);root.hidden=true;bar.hidden=true;
  document.body.append(root);
  const view={id:'full',x:0,z:0,scale:.5,rotation:0,anchor:.5};
  let open=false,pin=null,last=null,waypoint=null,box=[0,0,1],frame=0;
  const fit=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio || 1);
    if (!w || !h) return;
    box=[w,h,d];
    if (canvas.width!==Math.round(w*d) || canvas.height!==Math.round(h*d)) {canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
  };
  new ResizeObserver(fit).observe(canvas);
  const local=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  function zoom(f,px=box[0]/2,py=box[1]/2) {
    const a=painter.unproject(px,py,box[0],box[1],view);
    view.scale=clamp(view.scale*f,.004,6);
    const b=painter.unproject(px,py,box[0],box[1],view);
    view.x+=a.x-b.x;view.z+=a.z-b.z;
  }
  function describe() {
    if (!pin || !last) return;
    const dx=pin.x-last.x,dz=pin.z-last.z,d=Math.hypot(dx,dz);
    place.textContent=pin.waypoint?'Waypoint':'This place';
    far.textContent=`${say(d,'imperial')} ${compass(Math.atan2(dx,-dz)*180/Math.PI)} of the projectile`;
  }
  function pick(p) {
    // A tap near the waypoint picks the waypoint itself, to clear it.
    const near=waypoint && Math.hypot(p.x-waypoint.x,p.z-waypoint.z)*view.scale<28;
    pin=near?{...waypoint,waypoint:true}:{x:p.x,z:p.z};
    bar.hidden=false;mark.hidden=near;drop.hidden=!waypoint;
    describe();
  }
  // Pointers: one drags, two pinch; a touch that hardly moved is a tap.
  const down=new Map();
  let moved=0,spread=0;
  canvas.addEventListener('pointerdown',e=>{
    down.set(e.pointerId,local(e));moved=down.size>1?99:0;
    if (down.size===2) {const [a,b]=[...down.values()];spread=Math.hypot(a[0]-b[0],a[1]-b[1]);}
    try {canvas.setPointerCapture(e.pointerId);} catch {/* synthetic */}
  });
  canvas.addEventListener('pointermove',e=>{
    const was=down.get(e.pointerId);
    if (!was) return;
    const now=local(e);
    if (down.size===1) {
      const dx=now[0]-was[0],dy=now[1]-was[1];
      moved+=Math.abs(dx)+Math.abs(dy);
      view.x-=dx/view.scale;view.z-=dy/view.scale;
    }
    down.set(e.pointerId,now);
    if (down.size===2) {
      const [a,b]=[...down.values()],s=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if (spread>0 && s>0) zoom(s/spread,(a[0]+b[0])/2,(a[1]+b[1])/2);
      spread=s;
    }
  });
  const up=e=>{
    if (!down.has(e.pointerId)) return;
    if (down.size===1 && moved<8 && e.type==='pointerup') {const [x,y]=local(e);pick(painter.unproject(x,y,box[0],box[1],view));}
    down.delete(e.pointerId);
    if (down.size<2) spread=0;
  };
  for (const t of ['pointerup','pointercancel']) canvas.addEventListener(t,up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=local(e);zoom(Math.exp(-e.deltaY*.0013),x,y);},{passive:false});
  zoomIn.addEventListener('click',()=>zoom(1.5));
  zoomOut.addEventListener('click',()=>zoom(1/1.5));
  home.addEventListener('click',()=>{if (last) {view.x=last.x;view.z=last.z;}});
  close.addEventListener('click',()=>set(false));
  mark.addEventListener('click',()=>{if (!pin) return;waypoint={x:pin.x,z:pin.z};onWaypoint(waypoint);set(false);});
  drop.addEventListener('click',()=>{waypoint=null;onWaypoint(null);pin=null;bar.hidden=true;});
  go.addEventListener('click',()=>{if (!pin) return;const p=pin;set(false);onTeleport({x:p.x,z:p.z});});
  addEventListener('keydown',e=>{
    if (!open) return;
    if (e.code==='Escape') {e.stopImmediatePropagation();set(false);}
    else if (/^(Equal|NumpadAdd)$/.test(e.code)) zoom(1.25);
    else if (/^(Minus|NumpadSubtract)$/.test(e.code)) zoom(.8);
  },true);
  function draw() {
    if (!open) return;
    frame=requestAnimationFrame(draw);
    const [w,h,d]=box;
    if (!w) {fit();return;}
    if (pin) describe();
    painter.draw(ctx,w,h,d,view,{player:last && {x:last.x,z:last.z,yaw:last.yaw},marks:{pin:pin && !pin.waypoint?pin:null},waypoint,now:performance.now(),limit:60,size:12,avoid:20});
  }
  function set(v,at=last,span=1600) {
    if (v===open) return;
    open=v;root.hidden=!v;pin=null;bar.hidden=true;
    if (v) {last=at;view.x=at.x;view.z=at.z;fit();view.scale=(box[0] || 900)/span;draw();}
    else cancelAnimationFrame(frame);
    onToggle(v);
  }
  return {
    get open() {return open;},
    /** at {x,z,yaw}: the projectile; span: metres across to show first. */
    show(at,span) {set(true,at,span);},
    hide() {set(false);},
    /** Where the projectile is now (the bar says how far a picked place is from it). */
    follow(at) {last=at;},
    set waypoint(p) {waypoint=p;},
    get waypoint() {return waypoint;},
  };
}

// The map over the whole screen: pan, zoom, pick a point, then mark it or teleport there.
import {glyph} from '../../ui/glyphs.js';
import {say,compass} from './geo.js';
import {clamp} from '../core/math.js';

const el=(tag,cls,parent,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;parent.append(e);return e;};
export function createFullMap({container,painter,index,units,onToggle,onPoint,note,targeting}) {
  const root=el('div','gk-full',container),canvas=el('canvas','',root),ctx=canvas.getContext('2d',{alpha:false});
  const head=el('div','gk-full-head',root,`<b>Map</b><span>${glyph('pan')}Pan</span><span>${glyph('scale')}Zoom</span><span>${glyph('pin')}Pick a point</span><button type="button" class="gk-x" aria-label="Close map">${glyph('map')}Close</button>`);
  const reticle=el('div','gk-reticle',root),bar=el('div','gk-full-bar',root,`<div><b></b><span></span></div><button type="button" class="btn primary" data-do="mark"><span>Mark it ${glyph('confirm')}</span></button><button type="button" class="btn" data-do="teleport"><span>Teleport ${glyph('teleport')}</span></button>`);
  const [title,info]=bar.querySelectorAll('b,span');
  const zooms=el('div','gk-zoom',root,'<button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button>');
  root.hidden=true;bar.hidden=true;
  const view={id:'full',x:0,z:0,scale:.6,rotation:0,anchor:.5};
  let open=false,drag=null,pin=null,last=null,keyboard=false,box=[0,0,1];
  const fit=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(1.5,devicePixelRatio || 1);
    if (!w) return;
    box=[w,h,d];canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  };
  const watch=new ResizeObserver(fit);
  watch.observe(canvas);
  function pick(p) {
    if (targeting()) {onPoint({...p,target:true});return;}
    const n=index.nearest(p.x,p.z,60,l=>!l.isLink);
    pin={x:p.x,z:p.z,title:n?.lane.name || 'Point on the map'};
    title.textContent=pin.title;
    bar.hidden=false;
    describe();
  }
  function describe() {
    const dx=pin.x-last.focus.x,dz=pin.z-last.focus.z,d=Math.hypot(dx,dz);
    info.textContent=`${say(d,units())} ${compass(Math.atan2(dx,-dz)*180/Math.PI)}`;
  }
  function act(what) {
    if (!pin) return;
    const p=pin;
    set(false);
    onPoint({...p,action:what});
  }
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if (b) act(b.dataset.do);});
  head.querySelector('.gk-x').addEventListener('click',()=>set(false));
  canvas.addEventListener('pointerdown',e=>{keyboard=false;drag={x:e.clientX,y:e.clientY,moved:0};try {canvas.setPointerCapture(e.pointerId);} catch {/* synthetic */}});
  canvas.addEventListener('pointermove',e=>{
    if (!drag) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
    view.x-=dx/view.scale;view.z-=dy/view.scale;
  });
  const up=e=>{
    if (drag && drag.moved<6 && e.type==='pointerup') {const r=canvas.getBoundingClientRect();pick(painter.unproject(e.clientX-r.left,e.clientY-r.top,r.width,r.height,view));}
    drag=null;
  };
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  const zoom=(f,px=box[0]/2,py=box[1]/2)=>{
    const a=painter.unproject(px,py,box[0],box[1],view);
    view.scale=clamp(view.scale*f,.012,5);
    const b=painter.unproject(px,py,box[0],box[1],view);
    view.x+=a.x-b.x;view.z+=a.z-b.z;
  };
  canvas.addEventListener('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0013),e.clientX-r.left,e.clientY-r.top);},{passive:false});
  zooms.children[0].onclick=()=>zoom(1.6);
  zooms.children[1].onclick=()=>zoom(1/1.6);
  const keys=e=>{
    if (!open || targeting() || e.ctrlKey || e.metaKey || e.altKey || container.inert) return;
    if (/^(Arrow\w+|Key[WASD])$/.test(e.code)) keyboard=true;
    if (e.code==='Enter' || e.code==='NumpadEnter' || e.code==='Space' && e.target.tagName==='BUTTON') {
      e.preventDefault();
      if (e.repeat) return;
      if (e.target.tagName==='BUTTON' && root.contains(e.target)) e.target.click();
      else if (pin) act('mark');
      else {keyboard=true;pick({x:view.x,z:view.z});}
    }
    else if (pin && e.code==='KeyT' && !e.repeat) {e.preventDefault();act('teleport');}
    else if (/^(Equal|NumpadAdd)$/.test(e.code)) zoom(1.25);
    else if (/^(Minus|NumpadSubtract)$/.test(e.code)) zoom(.8);
  };
  addEventListener('keydown',keys);
  function set(v,state=last) {
    if (v && !state) return false;
    open=v;root.hidden=!v;
    onToggle(v);
    pin=drag=null;bar.hidden=true;keyboard=false;
    if (v) {last=state;view.x=state.focus.x;view.z=state.focus.z;view.scale=.5;fit();}
    return v;
  }
  return {
    get open() {return open;},
    set,
    /** A pad, or the walking keys, move the map. */
    steer(dt,i,pad) {
      view.x+=i.moveX*dt*620/view.scale;view.z-=i.moveY*dt*620/view.scale;
      const z=pad?pad.rt-pad.lt:0;
      if (Math.abs(z)>.08) zoom(Math.exp(z*dt*1.8));
      if (pad?.edge(0)) {if (pin) act('mark');else pick({x:view.x,z:view.z});}
      else if (pad?.edge(2)) {if (!pin) pick({x:view.x,z:view.z});else act('teleport');}
      else if (pad?.edge(1)) {if (pin) {pin=null;bar.hidden=true;} else set(false);}
      // The picked point follows the cross hairs until it is used.
      else if (pin && (Math.abs(i.moveX)>.2 || Math.abs(i.moveY)>.2)) pick({x:view.x,z:view.z});
    },
    draw(s,now,road) {
      last=s;
      const [w,h,d]=box;
      if (!w) {fit();return;}
      if (pin) describe();
      painter.draw(ctx,w,h,d,view,{player:{x:s.focus.x,z:s.focus.z,yaw:s.yaw},marks:{...s.marks,pin},waypoint:s.waypoint,road,now,limit:Math.min(42,Math.ceil(w*h/30000)),size:clamp(w*.011,13,17),avoid:24});
      reticle.hidden=!keyboard && document.documentElement.dataset.device!=='pad';
    },
    dispose() {watch.disconnect();removeEventListener('keydown',keys);root.remove();},
  };
}

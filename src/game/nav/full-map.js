// The map over the whole screen: pan, zoom, pick a point, then mark it or teleport there.
import {toGeo,toWorld,withinLower48} from '../../data/geography.js';
import {mapBounds,outsideMessage} from '../../data/lower48.js';
import {glyph} from '../../ui/glyphs.js';
import {say,compass} from './geo.js';
import {clamp} from '../core/math.js';
import {mapGesture} from './map-gesture.js';
import {pinName} from './guidance.js';

const el=(tag,cls,parent,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;parent.append(e);return e;};
export function createFullMap({container,painter,index,world,units,onToggle,onPoint,targeting}) {
  const root=el('div','gk-full',container),canvas=el('canvas','',root),ctx=canvas.getContext('2d',{alpha:false});
  const head=el('div','gk-full-head',root,`<b>Map</b><span>${glyph('pan')}Pan</span><span>${glyph('scale')}Zoom</span><span>${glyph('pin')}Pick a point</span><button type="button" class="gk-x" aria-label="Close map">${glyph('map')}Close</button>`);
  const reticle=el('div','gk-reticle',root),bar=el('div','gk-full-bar',root,`<div><b></b><span></span></div><button type="button" class="btn primary" data-do="mark"><span>Mark it ${glyph('confirm')}</span></button><button type="button" class="btn" data-do="teleport"><span>Teleport ${glyph('teleport')}</span></button>`);
  const [title,info]=bar.querySelectorAll('b,span');
  const zooms=el('div','gk-zoom',root,'<button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button>');
  root.hidden=true;bar.hidden=true;
  const view={id:'full',x:0,z:0,scale:.6,rotation:0,anchor:.5};
  const guide=el('div','gk-full-guide',root);
  let open=false,pin=null,last=null,keyboard=false,box=[0,0,1];
  const fit=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(1.5,devicePixelRatio || 1);
    if (!w) return;
    box=[w,h,d];canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  };
  const watch=new ResizeObserver(fit);
  watch.observe(canvas);
  function constrain() {
    const [[west,south],[east,north]]=mapBounds;
    const [x0,z0]=toWorld(north,west,world.source.origin),[x1,z1]=toWorld(south,east,world.source.origin);
    view.x=clamp(view.x,x0,x1);view.z=clamp(view.z,z0,z1);
  }
  function pick(p) {
    if (targeting()) {onPoint({...p,target:true});return;}
    const outside=!withinLower48(...toGeo(p.x,p.z,world.source.origin));
    for (const button of bar.querySelectorAll('[data-do]')) button.disabled=outside;
    const name=outside?outsideMessage:pinName(index,p,world?.groundAt?.(p.x,p.z));
    pin={x:p.x,z:p.z,outside,title:name || 'Point on the map'};
    title.textContent=pin.title;
    bar.hidden=false;
    describe();
  }
  function describe() {
    const dx=pin.x-last.focus.x,dz=pin.z-last.focus.z,d=Math.hypot(dx,dz);
    info.textContent=`${say(d,units())} ${compass(Math.atan2(dx,-dz)*180/Math.PI)}`;
  }
  function act(what) {
    if (!pin || pin.outside) return;
    const p=pin;
    set(false);
    onPoint({...p,action:what});
  }
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if (b) act(b.dataset.do);});
  head.querySelector('.gk-x').addEventListener('click',()=>set(false));
  const zoom=(f,px=box[0]/2,py=box[1]/2)=>{
    const a=painter.unproject(px,py,box[0],box[1],view);
    view.scale=clamp(view.scale*f,.012,5);
    const b=painter.unproject(px,py,box[0],box[1],view);
    view.x+=a.x-b.x;view.z+=a.z-b.z;constrain();
  };
  const gesture=mapGesture({zoom,pan(dx,dy) {view.x-=dx/view.scale;view.z-=dy/view.scale;constrain();},
    pick(x,y) {pick(painter.unproject(x,y,box[0],box[1],view));}});
  let rect;
  canvas.addEventListener('pointerdown',e=>{
    if (e.button!==0) return;
    keyboard=false;rect=canvas.getBoundingClientRect();
    gesture.down(e.pointerId,e.clientX-rect.left,e.clientY-rect.top);
    try {canvas.setPointerCapture(e.pointerId);} catch {/* synthetic */}
  });
  canvas.addEventListener('pointermove',e=>{if (rect) gesture.move(e.pointerId,e.clientX-rect.left,e.clientY-rect.top);});
  const up=e=>{if (rect) gesture.up(e.pointerId,e.clientX-rect.left,e.clientY-rect.top,e.type==='pointerup');};
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,up);
  addEventListener('blur',gesture.reset);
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
    gesture.reset();rect=null;pin=null;bar.hidden=true;keyboard=false;guide.textContent='';
    if (v) {last=state;view.x=state.focus.x;view.z=state.focus.z;view.scale=.5;fit();}
    return v;
  }
  return {
    get open() {return open;},
    set,
    /** A pad, or the walking keys, move the map. */
    steer(dt,i,pad) {
      if (i.moveX || i.moveY) {view.x+=i.moveX*dt*620/view.scale;view.z-=i.moveY*dt*620/view.scale;constrain();}
      const z=pad?pad.rt-pad.lt:0;
      if (Math.abs(z)>.08) zoom(Math.exp(z*dt*1.8));
      if (pad?.edge(0)) {if (pin) act('mark');else pick({x:view.x,z:view.z});}
      else if (pad?.edge(2)) {if (!pin) pick({x:view.x,z:view.z});else act('teleport');}
      else if (pad?.edge(1)) {if (pin) {pin=null;bar.hidden=true;} else set(false);}
      // The picked point follows the cross hairs until it is used.
      else if (pin && (Math.abs(i.moveX)>.2 || Math.abs(i.moveY)>.2)) pick({x:view.x,z:view.z});
    },
    draw(s,now,road,label='') {
      last=s;
      const [w,h,d]=box;
      if (!w) {fit();return;}
      if (pin) describe();
      guide.hidden=!!pin;
      if (guide.textContent!==label) guide.textContent=label;
      painter.draw(ctx,w,h,d,view,{player:{x:s.focus.x,z:s.focus.z,yaw:s.yaw},marks:{...s.marks,pin},waypoint:s.waypoint,road,now,limit:Math.min(42,Math.ceil(w*h/30000)),size:clamp(w*.011,13,17),avoid:24});
      reticle.hidden=!keyboard && document.documentElement.dataset.device!=='pad';
    },
    dispose() {watch.disconnect();removeEventListener('keydown',keys);removeEventListener('blur',gesture.reset);root.remove();},
  };
}

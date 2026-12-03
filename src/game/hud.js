// Heads-up display: speed, gear, nitro, ammo, crosshair, compass, street name, minimap,
// full map and the controls sheet. Plain DOM; text nodes change only when values do.
import './hud.css';
import {createMapPainter} from './minimap.js';
import {controls} from './input.js';
import {MPH,clamp,wrap} from './core/math.js';

const el=(tag,cls,parent,html)=>{const e=document.createElement(tag);if (cls) e.className=cls;if (html!==undefined) e.innerHTML=html;parent?.append(e);return e;};
const DIRS=['N','NE','E','SE','S','SW','W','NW'];
/** Compass bearing in degrees from a yaw (0 = +z = south). */
export const bearing=yaw=>((180-yaw*180/Math.PI)%360+360)%360;
export const compass=deg=>DIRS[Math.round(deg/45)%8];

export function createHud({container,world,index,units='imperial',onMap,onMute}) {
  const root=el('div','gk-hud',container);
  root.setAttribute('aria-hidden','true');
  // Compass
  const strip=el('div','gk-compass',root),tape=el('div','gk-tape',strip);
  for (let d=-180;d<540;d+=15) {const t=el('i',d%90===0?'big':d%45===0?'mid':'',tape,d%45===0?DIRS[((d/45)%8+8)%8]:'');t.style.left=`${(d+180)/720*100}%`;}
  // Speed cluster
  const drive=el('div','gk-drive',root);
  const row=el('div','gk-speed',drive),num=el('b','',row,'0'),side=el('div','gk-unit',row),unit=el('span','',side,'mph'),gear=el('em','',side,'D1');
  const rpm=el('div','gk-rpm',drive),rpmFill=el('i','',rpm);
  const nitro=el('div','gk-nitro',drive),nitroFill=el('i','',nitro);
  el('span','',nitro,'NITRO');
  // Ammo
  const ammo=el('div','gk-ammo',root),ammoNum=el('b','',ammo,'30'),ammoSide=el('span','',ammo,'/ ∞'),ammoTag=el('em','',ammo,'M4');
  // Flight
  const fly=el('div','gk-fly',root),alt=el('div','',fly),altB=el('b','',alt,'0'),altU=el('span','',alt,'ft'),fs=el('div','',fly),fsB=el('b','',fs,'0'),fsU=el('span','',fs,'mph');
  // Crosshair
  const cross=el('div','gk-cross',root,'<i></i><i></i><i></i><i></i><u></u>'),hit=el('div','gk-hit',root,'<i></i><i></i><i></i><i></i>');
  const pill=el('div','gk-pill',root),prompt=el('div','gk-prompt',root);
  const place=el('div','gk-place',root),street=el('b','',place),toast=el('div','gk-toast',root);
  // Minimap
  const mapBox=el('div','gk-map',root),canvas=el('canvas','',mapBox),ctx=canvas.getContext('2d'),mapStreet=el('span','gk-street',mapBox);
  const modes=el('div','gk-modes',mapBox,'<span data-m="drive"><kbd>1</kbd>Car</span><span data-m="walk"><kbd>2</kbd>Foot</span><span data-m="fly"><kbd>3</kbd>Drone</span>');
  // Full map
  const full=el('div','gk-full',container),fullHead=el('div','gk-full-head',full,'<b>Map</b><span>Scroll to zoom, drag to pan, click a road to travel</span><kbd>M</kbd>'),fullCanvas=el('canvas','',full),fctx=fullCanvas.getContext('2d');
  full.hidden=true;
  // Controls sheet
  const help=el('div','gk-help',container);
  help.hidden=true;
  el('div','gk-help-card',help,`<header><b>Controls</b><span>F1 to close</span></header><table><thead><tr><th>Action</th><th>Keyboard and mouse</th><th>Controller</th></tr></thead><tbody>${controls.map(([a,p,k])=>`<tr><td>${a}</td><td>${k || '–'}</td><td>${p || '–'}</td></tr>`).join('')}</tbody></table>`);

  const painter=createMapPainter({world,index});
  const view={x:0,z:0,scale:.9,rotation:0,anchor:.6},fullView={x:0,z:0,scale:.6,rotation:0,anchor:.5};
  const cache=new Map();
  const text=(e,v)=>{if (cache.get(e)!==v) {cache.set(e,v);e.textContent=v;}};
  const flag=(e,c,v)=>{if (e.classList.contains(c)!==!!v) e.classList.toggle(c,!!v);};
  let frame=0,streetName='',streetAt=-1e9,toastAt=0,pin=null,pinAt=0,fullOpen=false,drag=null,last=null,nextStreet=0;
  const size=(c)=>{
    const r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio || 1),w=Math.round(r.width),h=Math.round(r.height);
    if (c.width!==Math.round(w*d) || c.height!==Math.round(h*d)) {c.width=Math.round(w*d);c.height=Math.round(h*d);}
    return [w,h,d];
  };
  function click(p) {
    const now=performance.now();
    if (last?.combat.targeting) {onMap?.({x:p.x,z:p.z,target:true});return;}
    if (pin && now-pinAt<6000 && Math.hypot(pin.x-p.x,pin.z-p.z)<14/fullView.scale+10) {onMap?.({x:pin.x,z:pin.z,travel:true});pin=null;setMap(false);return;}
    const n=index.nearest(p.x,p.z,90,l=>!l.isLink);
    pin=n?{x:n.x,z:n.z}:null;pinAt=now;
    note(n?`${n.lane.name ?? 'Road'}: click again to travel`:'No road here');
  }
  canvas.addEventListener('pointerdown',e=>{e.stopPropagation();const [w,h]=size(canvas),r=canvas.getBoundingClientRect();if (!last?.combat.targeting) {setMap(true);return;}click(painter.unproject(e.clientX-r.left,e.clientY-r.top,w,h,view));});
  fullCanvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,moved:0};fullCanvas.setPointerCapture(e.pointerId);});
  fullCanvas.addEventListener('pointermove',e=>{
    if (!drag) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
    fullView.x-=dx/fullView.scale;fullView.z-=dy/fullView.scale;
  });
  fullCanvas.addEventListener('pointerup',e=>{
    if (drag && drag.moved<5) {const r=fullCanvas.getBoundingClientRect();click(painter.unproject(e.clientX-r.left,e.clientY-r.top,r.width,r.height,fullView));}
    drag=null;
  });
  fullCanvas.addEventListener('wheel',e=>{e.preventDefault();fullView.scale=clamp(fullView.scale*Math.exp(-e.deltaY*.0013),.12,5);},{passive:false});
  function setMap(open) {
    fullOpen=open;full.hidden=!open;root.classList.toggle('is-mapped',open);
    if (open && last) {fullView.x=last.focus.x;fullView.z=last.focus.z;pin=null;}
    return open;
  }
  function note(message) {text(toast,message);toast.classList.add('on');toastAt=performance.now()+2600;}

  /** s: the game's state() plus {yaw, fps}. */
  function update(dt,s) {
    last=s;
    frame++;
    const now=performance.now(),mode=s.mode,imperial=units==='imperial',speed=s.speed*(imperial?MPH:3.6);
    if (root.dataset.mode!==mode) root.dataset.mode=mode;
    text(unit,imperial?'mph':'km/h');text(fsU,imperial?'mph':'km/h');text(altU,imperial?'ft':'m');
    const deg=bearing(s.yaw);
    tape.style.transform=`translateX(${-(deg+180)/720*100}%)`;
    if (mode==='drive') {
      text(num,String(Math.round(speed)));
      text(gear,s.car.gear<0?'R':s.speed<.3 && s.car.throttle<.05?'N':String(s.car.gear));
      rpmFill.style.transform=`scaleX(${clamp((s.car.rpm-600)/6500,0,1).toFixed(3)})`;
      flag(rpm,'hot',s.car.rpm>6350);
      flag(drive,'plain',!s.car.own);flag(drive,'hurt',s.car.health<30 || s.car.fire>0);
      nitroFill.style.transform=`scaleX(${s.car.nitro.toFixed(3)})`;
      flag(nitro,'on',s.car.boosting);flag(nitro,'low',s.car.nitro<.15);
    } else if (mode==='walk') {
      const c=s.combat;
      flag(ammo,'on',c.drawn);
      text(ammoNum,String(c.ammo));text(ammoSide,`/ ${c.reserve ?? '∞'}`);flag(ammo,'out',c.empty);
      text(ammoTag,c.reloading?({start:'Reloading',out:'Magazine out',fetch:'New magazine',in:'Seated',bolt:'Bolt'}[c.stage] ?? 'Reloading'):c.empty?(c.reserve?'Empty, press R':'No ammunition, restock at a car'):'M4A1');
      flag(ammo,'low',c.ammo<=8);flag(ammo,'reload',c.reloading);
      if (c.reloading) ammo.style.setProperty('--r',c.reload.toFixed(3));
    } else {
      text(altB,String(Math.max(0,Math.round(s.altitude*(imperial?3.28084:1)))));text(fsB,String(Math.round(speed)));
    }
    const c=s.combat,aimCross=mode==='walk' && c.drawn;
    flag(cross,'on',aimCross && !(s.firstPerson && c.aiming) && !c.reloading && !s.sprinting);
    if (aimCross) cross.style.setProperty('--g',`${(4+c.spread*900*(c.aiming?.6:1)).toFixed(1)}px`);
    flag(cross,'blocked',c.blocked>.75);
    flag(hit,'on',c.hit);
    // Action pill: only when it says something.
    let label='';
    if (mode==='drive' && c.rocket<1) label='Rocket reloading';
    else if (mode==='fly') label=c.targeting?'<b>Strike target</b> Move with W A S D <kbd>Enter</kbd> confirm <kbd>Esc</kbd> cancel':c.incoming?'<b>Incoming</b>':c.strike<1?`Strike ready in ${Math.ceil((1-c.strike)*7)} s`:'';
    if (cache.get(pill)!==label) {cache.set(pill,label);pill.innerHTML=label;}
    flag(pill,'on',!!label);flag(pill,'alert',c.targeting || c.incoming);
    const ask=s.prompt ?? '';
    if (cache.get(prompt)!==ask) {cache.set(prompt,ask);prompt.innerHTML=ask;}
    flag(prompt,'on',!!ask);
    for (const m of modes.children) flag(m,'on',m.dataset.m===mode);
    if (now>nextStreet) {
      nextStreet=now+300;
      const n=index.nearest(s.focus.x,s.focus.z,38),name=n?.lane.name ?? '';
      if (name!==streetName && name) {streetName=name;streetAt=now;text(street,name);text(mapStreet,name);}
      if (!name && now-streetAt>6000) text(mapStreet,'');
    }
    flag(place,'on',now-streetAt<3600);
    if (toastAt && now>toastAt) {toast.classList.remove('on');toastAt=0;}
    // Corner map a few times a second is plenty; the rotation stays smooth enough at 20 Hz.
    if (fullOpen) {
      const [w,h,d]=size(fullCanvas);
      if (w) painter.draw(fctx,w,h,d,fullView,{player:{x:s.focus.x,z:s.focus.z,yaw:s.yaw},marks:{...s.marks,pin},now,north:true});
    } else if (frame%3===0) {
      const [w,h,d]=size(canvas);
      if (w) {
        view.x=s.focus.x;view.z=s.focus.z;
        view.rotation=s.yaw-Math.PI;
        const want=mode==='drive'?clamp(1.15-s.speed*.012,.5,1.15):mode==='walk'?1.5:clamp(.95-s.altitude*.002,.35,.95);
        view.scale+=(want*w/210-view.scale)*Math.min(1,dt*6);
        view.anchor=.6;
        painter.draw(ctx,w,h,d,view,{player:{x:s.focus.x,z:s.focus.z,yaw:s.yaw},marks:s.marks,now});
      }
    }
  }
  void onMute;void wrap;void fullHead;
  return {
    root,update,note,setMap,
    toggleMap:()=>setMap(!fullOpen),
    get mapOpen() {return fullOpen;},
    toggleHelp(v=help.hidden) {help.hidden=!v;return v;},
    get helpOpen() {return !help.hidden;},
    setVisible(v) {root.hidden=!v;},
    set units(v) {units=v;},
    invalidateMap() {painter.invalidate();},
    dispose() {root.remove();full.remove();help.remove();},
  };
}

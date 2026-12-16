// Heads-up display: speed, gear, nitro, ammo, crosshair, compass, street name, waypoint, minimap
// and the full map. Plain DOM; text nodes change only when values do.
import './hud.css';
import {createMapPainter} from './minimap.js';
import {createFullMap} from './nav/full-map.js';
import {createMarker} from './nav/marker.js';
import {prompt as rich,glyph} from '../ui/glyphs.js';
import {mapScale,say} from './nav/geo.js';
import {approach,roadAt,laneLabel,nextTurn} from './nav/guidance.js';
import {garageGuide} from './nav/garage-guide.js';
import {MPH,clamp,wrap} from './core/math.js';

const el=(tag,cls,parent,html)=>{const e=document.createElement(tag);if (cls) e.className=cls;if (html!==undefined) e.innerHTML=html;parent?.append(e);return e;};
const DIRS=['N','NE','E','SE','S','SW','W','NW'];
/** Compass bearing in degrees from a yaw (0 = +z = south). */
export const bearing=yaw=>((180-yaw*180/Math.PI)%360+360)%360;
export const compass=deg=>DIRS[Math.round(deg/45)%8];

export function createHud({container,camera,world,index,units='imperial',onMap}) {
  const root=el('div','gk-hud',container);
  root.setAttribute('aria-hidden','true');
  // Compass
  const strip=el('div','gk-compass',root),tape=el('div','gk-tape',strip);
  for (let d=-180;d<540;d+=15) {const t=el('i',d%90===0?'big':d%45===0?'mid':'',tape,d%45===0?DIRS[((d/45)%8+8)%8]:'');t.style.left=`${(d+180)/720*100}%`;}
  const tick=el('u','',strip);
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
  const heading=el('strong','',fly);
  // Crosshair
  const cross=el('div','gk-cross',root,'<i></i><i></i><i></i><i></i><u></u>'),hit=el('div','gk-hit',root,'<i></i><i></i><i></i><i></i>');
  const pill=el('div','gk-pill',root),ask=el('div','gk-prompt',root);
  const place=el('div','gk-place',root),street=el('b','',place),toast=el('div','gk-toast',root);
  const hint=el('div','gk-hint',root),seen=new Set();
  const hintKey='rebelsmith-controls-v1';
  try {
    for (const mode of JSON.parse(localStorage.getItem(hintKey) || '[]')) seen.add(mode);
  } catch { /* Storage unavailable. Remember hints for this session. */ }
  const tips={drive:'{throttle} Accelerate · {view} Camera · {cycle} Switch modes',walk:'{move} Walk · {boost} Sprint',fly:'{rise} Rise · {descend} Descend · {view} Clean view'};
  const marker=createMarker({root,camera});
  // Minimap
  const mapBox=el('div','gk-map',root),canvas=el('canvas','',mapBox),ctx=canvas.getContext('2d',{alpha:false}),mapStreet=el('span','gk-street',mapBox);
  const laneInfo=el('span','gk-lane',mapBox),scale=el('span','gk-scale',mapBox);
  const modes=el('div','gk-modes',mapBox,`<span class="gk-cycle">${glyph('cycle')}</span>${[['drive','Car'],['walk','Foot'],['fly','Drone']].map(([m,t])=>`<span data-m="${m}">${glyph(m)}<b>${t}</b></span>`).join('')}`);

  const painter=createMapPainter({world,index});
  const view={id:'mini',x:0,z:0,scale:.9,rotation:0,anchor:.6};
  let frame=0,streetName='',streetAt=-1e9,toastAt=0,last=null,nextStreet=0,northUp=false,box=[0,0,1],road=null,hintTime=0,capturing=false,markHidden;
  const full=createFullMap({container,painter,index,world,units:()=>units,onToggle(open) {if (open) capture(false);root.classList.toggle('is-mapped',open);},onPoint:p=>onMap?.(p),
    targeting:()=>last?.combat.targeting});
  const cache=new Map();
  const text=(e,v)=>{if (cache.get(e)!==v) {cache.set(e,v);e.textContent=v;}};
  const html=(e,v)=>{if (cache.get(e)!==v) {cache.set(e,v);e.innerHTML=rich(v);}};
  const flag=(e,c,v)=>{if (e.classList.contains(c)!==!!v) e.classList.toggle(c,!!v);};
  // The canvas follows its box without being measured every frame.
  const fit=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio || 1);
    if (!w || !h) return;
    box=[w,h,d];
    if (canvas.width!==Math.round(w*d) || canvas.height!==Math.round(h*d)) {canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
  };
  const watch=new ResizeObserver(()=>{fit();});
  watch.observe(canvas);
  canvas.addEventListener('pointerdown',e=>{
    e.stopPropagation();
    if (!last?.combat.targeting) {full.set(true,last);return;}
    const r=canvas.getBoundingClientRect();
    onMap?.({...painter.unproject(e.clientX-r.left,e.clientY-r.top,r.width,r.height,view),target:true});
  });
  function note(message) {text(toast,message);toast.classList.add('on');toastAt=performance.now()+2600;}
  function capture(on) {
    capturing=on;
    flag(root,'is-capturing',on);
  }

  /** s: the game's state(). */
  function update(dt,s) {
    if (s.waypoint!==last?.waypoint || s.waypoint?.hidden!==markHidden) nextStreet=0;
    markHidden=s.waypoint?.hidden;
    last=s;
    frame++;
    const now=performance.now(),mode=s.mode,imperial=units==='imperial',speed=s.speed*(imperial?MPH:3.6);
    if (root.dataset.mode!==mode) {
      root.dataset.mode=mode;nextStreet=0;streetName='';streetAt=-1e9;
      road=null;text(mapStreet,'');text(laneInfo,'');
      hintTime=seen.has(mode)?0:8;
      html(hint,tips[mode]);
    }
    if (capturing) {
      if (mode==='fly' && !full.open && !s.combat.targeting) return;
      capture(false);
    }
    const showHint=!full.open && !s.paused && !container.inert && !container.hidden && !s.combat.targeting && !s.combat.drawn && now>toastAt;
    if (hintTime>0 && showHint) {
      if (!seen.has(mode)) {
        seen.add(mode);
        try {localStorage.setItem(hintKey,JSON.stringify([...seen]));} catch { /* Private window. */ }
      }
      hintTime-=dt;
      if (s.speed>1 && hintTime<7 || mode==='fly' && Math.abs(s.drone.vy)>1 && hintTime<6) hintTime=0;
    }
    flag(hint,'on',hintTime>0 && showHint);
    text(unit,imperial?'mph':'km/h');text(fsU,imperial?'mph':'km/h');text(altU,imperial?'ft':'m');
    const deg=bearing(s.yaw);
    tape.style.transform=`translateX(${-(deg+180)/720*100}%)`;
    if (mode==='drive') {
      const boat=s.surface==='water' && s.car.type!=='own';
      text(num,String(Math.round(speed)));
      text(gear,boat?'':s.car.gear<0?'R':s.speed<.3 && s.car.throttle<.05?'N':String(s.car.gear));
      flag(drive,'boat',boat);
      flag(drive,'compact',s.view==='cockpit' && s.car.dashboard);
      rpmFill.style.transform=`scaleX(${clamp((s.car.rpm-600)/6500,0,1).toFixed(3)})`;
      flag(rpm,'hot',s.car.rpm>6350);
      flag(drive,'plain',!s.car.own);flag(drive,'hurt',s.car.health<30 || s.car.fire>0);
      nitroFill.style.transform=`scaleX(${s.car.nitro.toFixed(3)})`;
      flag(nitro,'on',s.car.boosting);flag(nitro,'low',s.car.nitro<.15);
    } else if (mode==='walk') {
      const c=s.combat;
      flag(ammo,'on',c.drawn);
      text(ammoNum,String(c.ammo));text(ammoSide,`/ ${c.reserve ?? '∞'}`);flag(ammo,'out',c.empty);
      html(ammoTag,c.reloading?({start:'Reloading',out:'Magazine out',fetch:'New magazine',in:'Seated',bolt:'Bolt'}[c.stage] ?? 'Reloading'):c.empty?(c.reserve?'Empty {reload} Reload':'No ammunition, restock at a car'):c.ammo<=8 && c.reserve?'Low {reload} Reload':'M4A1');
      flag(ammo,'low',c.ammo<=8);flag(ammo,'reload',c.reloading);
      if (c.reloading) ammo.style.setProperty('--r',c.reload.toFixed(3));
    } else {
      text(altB,String(Math.max(0,Math.round(s.altitude*(imperial?3.28084:1)))));
      text(fsB,String(Math.round(Math.hypot(s.speed,s.drone.vy)*(imperial?MPH:3.6))));
      text(heading,compass(deg)+' '+String(Math.round(deg)%360).padStart(3,'0')+'°');
    }
    const c=s.combat,aimCross=mode==='walk' && c.drawn;
    flag(cross,'on',aimCross && !(s.firstPerson && c.aiming) && !c.reloading && !s.sprinting);
    if (aimCross) cross.style.setProperty('--g',`${(4+c.spread*900*(c.aiming?.6:1)).toFixed(1)}px`);
    flag(cross,'blocked',c.blocked>.75);
    flag(hit,'on',c.hit);
    // Action pill: only when it says something.
    let label='';
    if (mode==='drive' && c.rocket<1) label='Rocket reloading';
    else if (mode==='fly') label=c.targeting?'<b>Strike target</b> {target} Move {confirm} Confirm {cancel} Cancel':c.incoming?'<b>Incoming</b>':c.strike<1?`Strike ready in ${Math.ceil((1-c.strike)*7)} s`:'';
    html(pill,label);
    flag(pill,'on',!!label);flag(pill,'alert',c.targeting || c.incoming);
    html(ask,s.prompt ?? '');
    flag(ask,'on',!!s.prompt);
    for (const m of modes.children) flag(m,'on',m.dataset.m===mode);
    if (now>nextStreet) {
      nextStreet=now+300;
      const driving=mode==='drive' && s.surface!=='water' && s.surface!=='parking';
      const garage=mode==='drive' && s.surface==='parking'?garageGuide(world,s.focus):null;
      let n=null;
      if (mode==='fly') n=index.nearest(s.focus.x,s.focus.z,38);
      else if (mode==='walk' || driving) n=roadAt(index,s.focus,s.yaw);
      road=garage || (driving?approach(n,s.speed,index,s.waypoint):null);
      const name=garage?.label || n?.lane.name || (n?.lane.link?'Ramp':'');
      if (name!==streetName && name) {streetName=name;streetAt=now;text(street,name);}
      if (!name && (mode==='drive' || now-streetAt>3000 || n)) streetName='';
      const cue=garage?.action || nextTurn(road,units);
      text(mapStreet,cue || streetName);
      const position=garage?.label || (driving?laneLabel(n):'');
      text(laneInfo,position);
      flag(laneInfo,'warning',position==='Wrong way');
    }
    flag(place,'on',streetName && now-streetAt<3000);
    if (toastAt && now>toastAt) {toast.classList.remove('on');toastAt=0;}
    const m=s.waypoint;
    marker.update(m,s,units);
    if (m) {
      const off=wrap((bearing(Math.atan2(m.x-s.focus.x,m.z-s.focus.z))-deg)*Math.PI/180)*180/Math.PI;
      tick.style.left=`${50+clamp(off/720*(tape.clientWidth || 1150)/(strip.clientWidth || 300)*100,-41,41)}%`;
      tick.style.opacity=m.hidden?.4:1;
    }
    flag(tick,'on',!!m);
    if (full.open) full.draw(s,now,road,[laneInfo.textContent,mapStreet.textContent].filter(Boolean).join(' · '));
    else if (frame%2===0) {
      if (!box[0]) fit();
      const [w,h,d]=box;
      if (w) {
        view.x=s.focus.x;view.z=s.focus.z;
        view.rotation=northUp?0:s.yaw-Math.PI;
        // Faster or higher shows further ahead.
        const want=mode==='drive'?clamp(1.2-s.speed*.019,.34,1.2):mode==='walk'?1.55:clamp(.95-s.altitude*.0022-s.speed*.006,.24,.95);
        view.scale+=(want*w/210-view.scale)*Math.min(1,dt*(Math.abs(Math.log(want*w/210/view.scale))>.9?20:2.6));
        view.anchor=northUp?.5:.62;
        const bar=mapScale(view.scale,w,units);
        text(scale,bar.label);
        scale.style.width=bar.width+'px';
        painter.draw(ctx,w,h,d,view,{player:{x:s.focus.x,z:s.focus.z,yaw:s.yaw},marks:s.marks,waypoint:m,road,now,limit:3,size:Math.max(11,w*.05)});
      }
    }
  }
  return {
    root,update,note,
    toggleCapture() {if (last?.mode==='fly' && !last.combat.targeting && !full.open) capture(!capturing);},
    get capturing() {return capturing;},
    setMap:v=>full.set(v,last),
    toggleMap:()=>full.set(!full.open,last),
    get mapOpen() {return full.open;},
    steerMap:(dt,i,pad)=>full.steer(dt,i,pad),
    set northUp(v) {northUp=v;},
    setVisible(v) {root.hidden=!v;},
    set units(v) {units=v;nextStreet=0;},
    get units() {return units;},
    say:m=>say(m,units),
    /** A tile came or went. */
    invalidateMap(kind,tile) {painter.invalidate();if (tile) painter.source.built(tile.key,kind==='add'?tile:null);},
    /** The streets of a place, asked for before anyone stands there. */
    openMap(origin,at={x:0,z:0}) {
      if (full.open) full.set(false);
      capture(false);road=null;streetName='';nextStreet=0;
      painter.source.open(origin);painter.source.view('mini',{x:at.x,z:at.z,scale:(box[0] || 210)/210*(box[2] || 1),reach:240});
    },
    map:painter,
    dispose() {watch.disconnect();root.remove();full.dispose();painter.dispose();},
  };
}

// Arriving: a model of the place assembles from the data the world is being built from (model.js), the words say
// where and how far along, and the bar at the foot is the honest sum of it. At the end the model's camera comes down
// to the world's first view and the world, already drawn there, shows through as the screen clears.
import './arrival.css';
import {el,btn,brand,reduced} from './dom.js';
import {isBare} from './finder.js';
import {createModel} from './model.js';
import {createMeter} from './meter.js';

const STAGES=[['ground','Ground and streets','Building'],['distance','Horizon','Drawing'],['models','Vehicles','Loading']];

// How much of the bar each stage of the way in has: about its share of the time on a laptop (r15 p1-start).
const SHARES=[['ground',.6],['distance',.1],['models',.02],['shaders',.1],['send',.08],['view',.1]];
// The first time after a release, when the driver has none of the shaders yet and makes them as each is first drawn.
const COLD=[['ground',.42],['distance',.07],['models',.02],['shaders',.08],['send',.34],['view',.07]];

export function createArrival({onCancel,onRetry,onAnyway}) {
  const kicker=el('p',{className:'kicker'}),title=el('h1'),lead=el('p',{className:'lead'}),note=el('p',{className:'status',role:'status'});
  const fill=el('i'),count=el('b',{className:'count','aria-hidden':'true'}),stages={};
  const list=el('ul',{className:'stages','aria-label':'Stages'},...STAGES.map(([key,label])=>{
    const value=el('em');
    stages[key]={row:el('li',{},el('span',{textContent:label}),value),value};
    return stages[key].row;
  }));
  // A soft light runs along the filled part of the bar, left to right, while the world is being built.
  const shine=el('span',{className:'shine','aria-hidden':'true'});
  const bar=el('div',{className:'run',role:'progressbar','aria-label':'World progress','aria-valuemin':'0','aria-valuemax':'100'},fill,shine);
  const stage=el('div',{className:'arrival-stage'});
  const retry=btn('Try again',{className:'primary small',hidden:true,onclick:()=>onRetry(at)});
  // Offered only where what is missing can be gone without (progress: anyway).
  const anyway=btn('Enter anyway',{className:'quiet small',hidden:true,onclick:()=>onAnyway?.()});
  const root=el('section',{className:'arrival',hidden:true,'aria-label':'Arriving'},stage,brand(),el('div',{className:'arrival-words'},kicker,title,lead),
    el('div',{className:'arrival-foot'},el('div',{className:'arrival-meter'},bar,count),el('div',{className:'arrival-row'},list,note,retry,anyway,btn('Choose another place',{className:'quiet small',onclick:()=>onCancel()}))));
  const model=createModel();
  const meter=createMeter(SHARES);
  let shown=0,down=false,told='',timer=0,at=null,horizon=null,beatAt=0,beat='',sweepAt=0,sweep='';
  const set=(e,t)=>{if (e.textContent!==t) e.textContent=t;};
  const show=v=>{
    const text=v.toFixed(4);
    if (text===told) return;
    told=text;shown=v;
    fill.style.transform=`scaleX(${text})`;shine.style.setProperty('--fill',text);
    const whole=v>=.9995?100:Math.floor(v*100);
    bar.setAttribute('aria-valuenow',String(whole));set(count,`${whole}%`);
  };
  return {
    root,
    begin(place,{fov=60,flow=false,cold=false}={}) {
      clearTimeout(timer);
      at=place;
      const [a,...rest]=isBare(place.name)?[place.name]:place.name.split(', ');
      shown=0;down=false;told='';meter.reset(cold?COLD:SHARES);
      retry.hidden=anyway.hidden=true;list.hidden=true;bar.setAttribute('aria-valuenow','0');
      set(kicker,'Arriving at');set(title,a);set(lead,rest.join(', '));set(note,'');set(count,'0%');
      for (const s of Object.values(stages)) {s.row.className='';set(s.value,'');}
      fill.style.transform='scaleX(0)';shine.style.setProperty('--fill','0');
      root.className='arrival';root.hidden=false;
      stage.replaceChildren(model.begin({fov,reduced:reduced(),flow}));
      void root.offsetWidth;
      root.classList.add('in');
    },
    /** p: {parts: {stage: 0..1} (SHARES), or fraction of all that comes before the first view, ground, distance, models: {text,done,busy},
     *  nearly: the place stands, note, waiting, anyway}. */
    progress(p) {
      meter.tell(p.parts ?? {ground:p.fraction,distance:p.fraction,models:p.fraction});
      down=p.nearly ?? (down || p.fraction>.94);
      retry.hidden=!onRetry || !p.note || p.waiting;
      anyway.hidden=retry.hidden || !p.anyway;
      list.hidden=!p.ground || !retry.hidden;
      for (const [key,,action] of STAGES) {
        const s=stages[key],q=p[key];
        if (!q) continue;
        set(s.value,q.done?'Ready':q.busy?action:'Waiting');
        if (s.row.title!==q.text) s.row.title=q.text;
        s.row.className=q.done?'done':q.busy?'busy':'';
      }
      set(note,p.note || (p.ground?.done && p.distance?.done && p.models?.done?'Preparing your first view…':''));
    },
    /** Each frame while arriving. */
    draw(now,dt,sources) {
      // The busy stage's beat (was a CSS animation, 1.1 s from full to .35 and back, eased): 30 steps a second, written when it changes.
      if (now-beatAt>=33) {
        beatAt=now;
        const k=.5-.5*Math.cos(now/1100*Math.PI*2),v=(1-.65*k*k*(3-2*k)).toFixed(2);
        if (v!==beat) {beat=v;list.style.setProperty('--beat',v);}
      }
      // The bar's light: a 1.9 s run across the filled part, then a 0.7 s rest; at most 60 steps a second, written when it changes
      // (hidden by the stylesheet when the player asks for reduced motion).
      if (now-sweepAt>=15) {
        sweepAt=now;
        const t=Math.min(1,(now%2600)/1900),e=t*t*(3-2*t),v=(2*e-1).toFixed(3);
        if (v!==sweep) {sweep=v;shine.style.setProperty('--sweep',v);}
      }
      if (sources.horizon!==horizon) {horizon=sources.horizon;horizon.onPatch=data=>model.patch(data);}
      model.feed({...sources,descend:sources.settling || down});
      if (sources.settling) meter.tell({ground:1,distance:1,models:1,shaders:1,send:1,view:Math.min(sources.even ?? 1,reduced()?1:model.live?.down ?? 0)});
      show(meter.step(dt));
      if (sources.settling) {
        list.hidden=retry.hidden=anyway.hidden=true;set(note,'Preparing your first view…');
        // The world is drawn behind the picture: from now on it is painted there, and the instruments with it.
        if (!root.classList.contains('thin')) {root.classList.add('thin');document.body.classList.add('behind');}
      }
    },
    get place() {return at;},
    get pose() {return model.pose;},
    /** The model's camera as it moves now (ui/model.js). */
    get live() {return model.live;},
    track:model.track,
    /** Asked once the world itself can be shown. When the model has come down to the first view too, the bar runs full; it is full in the
     *  frame that says true, and in that frame the picture opens. */
    get ready() {
      if (model.there || reduced()) meter.end();
      return meter.full;
    },
    /** The place goes by another name now that one is known. */
    rename(name) {const [a,...rest]=name.split(', ');set(title,a);set(lead,rest.join(', '));},
    /** The model's camera stands where the world's does: the world itself takes its place behind the words, which stay until leave(). Then only
     *  they go, off the picture, and nothing dissolves. */
    unveil() {
      if (root.classList.contains('bare')) return;
      root.classList.add('bare');
      if (horizon) horizon.onPatch=null;
      model.end();
    },
    /** Clears like mist; the world stands behind. */
    leave(done) {
      root.classList.add('out');
      if (horizon) horizon.onPatch=null;
      timer=setTimeout(()=>{root.hidden=true;at=null;model.end();done?.();},reduced()?0:1500);
    },
    cut() {clearTimeout(timer);at=null;root.hidden=true;model.end();if (horizon) horizon.onPatch=null;},
    get on() {return !root.hidden;},
  };
}

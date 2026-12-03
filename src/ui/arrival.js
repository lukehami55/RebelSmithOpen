// Arriving: what stands in for the world until it is ready. The host owns the words and the honest
// numbers; a painter draws the picture from the same data the world is being built from.
import './arrival.css';
import {el,btn,brand,reduced} from './dom.js';
import {isBare} from './finder.js';
import {createFirstLight} from './first-light.js';

export function createArrival({onCancel}) {
  const canvas=el('canvas',{'aria-hidden':'true'}),kicker=el('p',{className:'kicker'}),title=el('h1'),lead=el('p',{className:'lead'}),line=el('i'),facts=el('p',{className:'facts'}),note=el('p',{className:'status',role:'status'});
  const bar=el('div',{className:'run',role:'progressbar','aria-label':'World progress','aria-valuemin':'0','aria-valuemax':'100'},line);
  const root=el('section',{className:'arrival',hidden:true,'aria-label':'Arriving'},canvas,brand(),el('div',{className:'arrival-words'},kicker,title,lead),el('div',{className:'arrival-foot'},bar,el('div',{className:'arrival-row'},facts,note,btn('Choose another place',{className:'quiet small',onclick:()=>onCancel()}))));
  const painter=createFirstLight(canvas);
  let shown=0,timer=0,at=null;
  const set=(e,t)=>{if (e.textContent!==t) e.textContent=t;};
  return {
    root,
    begin(place,{night=0,fov=60}={}) {
      clearTimeout(timer);
      at=place;
      const [a,...rest]=isBare(place.name)?[place.name]:place.name.split(', ');
      shown=0;
      set(kicker,'Arriving at');set(title,a);set(lead,rest.join(', '));set(facts,'');set(note,'');
      line.style.transform='scaleX(0)';
      root.className='arrival';root.hidden=false;
      painter.begin({night,fov,place});
      void root.offsetWidth;
      root.classList.add('in');
    },
    progress(p) {
      shown=Math.max(shown,p.fraction);
      line.style.transform=`scaleX(${shown.toFixed(3)})`;
      bar.setAttribute('aria-valuenow',String(Math.round(shown*100)));
      set(facts,[p.ground.done?'Ground and streets ready':`Ground and streets ${p.ground.text}`,p.distance.done?'distance ready':`distance ${p.distance.text}`,p.models.done?'vehicles ready':'vehicles loading'].join(' · '));
      set(note,p.note ?? '');
    },
    /** Each frame while arriving. */
    draw(now,dt,sources) {painter.draw(now,dt,{...sources,fraction:shown});},
    get place() {return at;},
    get pose() {return painter.pose ?? null;},
    /** Clears like mist; the world stands behind. */
    leave(done) {
      root.classList.add('out');
      timer=setTimeout(()=>{root.hidden=true;at=null;painter.end();done?.();},reduced()?0:1500);
    },
    cut() {clearTimeout(timer);at=null;root.hidden=true;painter.end();},
    get on() {return !root.hidden;},
  };
}

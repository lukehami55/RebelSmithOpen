import './hud.css';
import {brand,el} from '../dom.js';
import {distanceText} from '../rules.js';

const disabled=n=>`${n} cruiser${n===1?'':'s'} disabled`;
const set=(node,text)=>{if (node.textContent!==text) node.textContent=text;};

export function createHud({hosted,onPause,onResume,onRetry,onSetup}) {
  const hp=el('i'),health=el('b'),left=el('b'),score=el('small');
  const menu=el('button',{className:'key','aria-label':'Pause chase',title:'Pause (Esc)',onclick:onPause},el('i'),el('i'));
  const meter=el('div',{className:'chase-meter',role:'meter','aria-label':'Truck health','aria-valuemin':0,'aria-valuemax':100},hp);
  const hint=el('p',{className:'chase-hint',role:'status'});
  const root=el('div',{className:'hud chase',hidden:true},
    el('div',{className:'chase-vitals'},el('div',{},el('span',{textContent:'Truck'}),health),meter),
    el('div',{className:'chase-goal'},el('div',{},left,score),menu),hint);
  const button=(text,onclick)=>el('button',{className:'btn',onclick},el('span',{textContent:text}));
  const line=el('p',{className:'lead'}),resume=button('Resume',onResume),retry=button('Retry route',onRetry);
  resume.classList.add('primary');
  retry.classList.add('primary');
  const newRoute=()=>button('New route',()=>onSetup());
  const modal=el('section',{className:'sheet over',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':'chase-title'},
    el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Getaway'}),el('h1',{id:'chase-title',textContent:'Chase paused'}),line,
      el('div',{className:'row'},resume,button('Retry route',onRetry),newRoute())));

  const title=el('h1',{id:'chase-verdict'}),distance=el('b'),count=el('b'),condition=el('b');
  const stat=(value,label)=>el('div',{},value,el('span',{textContent:label}));
  const finish=el('section',{className:'sheet chase-end',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':title.id},
    el('div',{className:'chase-light'}),
    el('div',{className:'chase-recap'},
      el('div',{className:'chase-mark'},brand().firstElementChild),
      title,
      el('div',{className:'chase-totals'},stat(distance,'Distance'),stat(count,'Cruisers disabled'),stat(condition,'Truck health')),
      el('div',{className:'chase-actions'},retry,newRoute())));
  document.body.append(finish);
  document.body.append(root,modal,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  return {
    hide() {root.hidden=modal.hidden=finish.hidden=true;},
    show(game,length,help,waiting) {
      root.hidden=false;modal.hidden=true;
      const value=Math.ceil(game.health);
      set(health,value+'%');
      if (meter.getAttribute('aria-valuenow')!==String(value)) {
        meter.setAttribute('aria-valuenow',value);
        hp.style.transform=`scaleX(${value/100})`;
        root.classList.toggle('critical',value<=30);
      }
      set(left,distanceText(length*(1-game.progress))+' left');
      set(score,disabled(game.score));
      set(hint,waiting?'Loading road ahead…':help?(hosted?'Throw a beanbag to deploy a spike strip':'Press Space to throw a spike strip'):'');
    },
    impact() {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        root.animate([{boxShadow:'inset 0 0 8vmin #ff391587'},{boxShadow:'inset 0 0 0 transparent'}],430);
    },
    menu({score,progress,health},length) {
      root.hidden=true;modal.hidden=false;
      line.textContent=`${distanceText(length*progress)} driven · ${disabled(score)} · ${Math.ceil(health)}% truck health`;
      resume.focus();
    },
    finish({result,score,progress,health},length) {
      root.hidden=modal.hidden=true;
      finish.dataset.result=result;
      title.textContent=result==='won'?'Escaped':'Busted';
      distance.textContent=distanceText(length*progress);
      count.textContent=score;
      condition.textContent=Math.ceil(health)+'%';
      finish.hidden=false;
      retry.focus({preventScroll:true});
    },
  };
}

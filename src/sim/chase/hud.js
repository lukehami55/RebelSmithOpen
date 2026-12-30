import './hud.css';
import {brand,el,exitChoice} from '../dom.js';
import {creditsLink} from '../../ui/dom.js';
import {distanceText} from '../rules.js';
import {recap} from './recap.js';

const disabled=n=>`${n} cruiser${n===1?'':'s'} disabled`;
const set=(node,text)=>{if (node.textContent!==text) node.textContent=text;};

export function createHud({hosted,onPause,onResume,onRetry,onSetup,onReplay,onExitReplay}) {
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
      el('div',{className:'row'},resume,button('Retry route',onRetry),newRoute(),exitChoice()),creditsLink()));

  const title=el('h1',{id:'chase-verdict'}),distance=el('b'),count=el('b'),condition=el('b');
  const stat=(value,label)=>el('div',{},value,el('span',{textContent:label}));
  const grade=el('strong'),points=el('b'),detail=el('span');
  const replay=button('Watch replay',onReplay),exit=button('End replay',onExitReplay);
  const progress=el('i'),film=el('section',{className:'chase-film',hidden:true},
    el('div',{},brand().firstElementChild,el('span',{textContent:'Replay'})),exit,progress);
  const cover=el('div',{className:'chase-cover',hidden:true},brand().firstElementChild);
  const finish=el('section',{className:'sheet chase-end',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':title.id},
    el('div',{className:'chase-light'}),
    el('div',{className:'chase-recap'},
      el('div',{className:'chase-mark'},brand().firstElementChild),
      title,
      el('div',{className:'chase-totals'},stat(distance,'Distance'),stat(count,'Cruisers disabled'),stat(condition,'Truck health')),
      el('div',{className:'chase-rating'},grade,el('div',{},points,detail)),
      el('div',{className:'chase-actions'},retry,replay,newRoute())));
  document.body.append(finish,film,cover);
  document.body.append(root,modal,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  return {
    hide() {root.hidden=modal.hidden=finish.hidden=film.hidden=cover.hidden=true;},
    cover() {cover.hidden=false;},
    reveal() {
      cover.hidden=true;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        document.getElementById('scene').animate([{opacity:0},{opacity:1}],450);
    },
    replay() {finish.hidden=true;film.hidden=false;progress.style.transform='scaleX(0)';exit.focus();},
    scrub(t) {progress.style.transform='scaleX('+t+')';},
    endReplay() {film.hidden=true;finish.classList.add('reviewed');finish.hidden=false;replay.focus();},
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
    finish(game,length,hasReplay) {
      const {result,score,progress,health,stats}=game,summary=recap(game,length);
      root.hidden=modal.hidden=true;
      finish.classList.remove('reviewed');
      replay.hidden=!hasReplay;
      finish.dataset.result=result;
      title.textContent=result==='won'?'Escaped':'Busted';
      distance.textContent=distanceText(length*progress);
      count.textContent=score;
      condition.textContent=Math.ceil(health)+'%';
      grade.textContent=summary.grade;
      grade.setAttribute('aria-label','Grade '+summary.grade);
      points.textContent=summary.points.toLocaleString('en-US')+' points';
      detail.textContent=`${summary.accuracy} accuracy · Best streak ${stats.streak} · ${stats.civilians} civilian hit${stats.civilians===1?'':'s'}`;
      finish.hidden=false;
      retry.focus({preventScroll:true});
    },
  };
}

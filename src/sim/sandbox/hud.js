// The little there is to read: what to do next, what the last throw did, and the few things to press.
import {brand,el} from '../dom.js';

export function createHud({onAim,onAimEnd,onMenu,onResume,onRestart,onSetup,onTest=null,word='throw'}) {
  const say=el('p',{className:'say',role:'status'});
  const left=el('button',{type:'button',className:'key','aria-label':'Aim left',textContent:'‹'}),right=el('button',{type:'button',className:'key','aria-label':'Aim right',textContent:'›'}),menu=el('button',{type:'button',className:'key wide',textContent:'Menu',onclick:onMenu});
  const test=onTest?el('button',{type:'button',className:'key wide',textContent:`Test ${word}`,title:`A ${word} without a camera`,onclick:onTest}):null;
  for (const [node,way] of [[left,-1],[right,1]]) {
    node.addEventListener('pointerdown',()=>onAim(way));
    for (const e of ['pointerup','pointerleave','pointercancel']) node.addEventListener(e,onAimEnd);
    node.addEventListener('click',event=>{if (event.detail===0) {onAim(way);setTimeout(onAimEnd,90);}}); // from the keyboard
  }
  const root=el('div',{className:'hud',hidden:true},say,el('div',{className:'keys'},test,left,right,menu));

  const meter=el('i'),count=el('b',{textContent:'0'}),note=el('p',{className:'status'}),title=el('h1',{className:'small'});
  const loading=el('section',{className:'sheet over',hidden:true},el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Building'}),title,el('div',{className:'percent'},count,el('small',{textContent:'%'})),
    el('div',{className:'bar',role:'progressbar','aria-label':'World progress'},meter),note,el('button',{type:'button',className:'btn quiet',onclick:onSetup},el('span',{textContent:'Change the place'}))));

  const button=(text,f,primary=false)=>el('button',{type:'button',className:primary?'btn primary':'btn',onclick:f},el('span',{textContent:text}));
  const line=el('p',{className:'lead'}),resume=button('Resume',onResume,true);
  const card=el('section',{className:'sheet over',hidden:true,role:'dialog','aria-modal':'true'},el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Paused'}),el('h1',{textContent:'Destruction'}),line,
    el('div',{className:'row'},resume,button('Start over',onRestart),button('New location',onSetup))));
  document.body.append(root,loading,card,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  let shown=0;
  return {
    play(on) {root.hidden=!on;},
    say(text,tone='') {if (say.textContent!==text) say.textContent=text;say.className=`say ${tone}`;},
    keys(on) {for (const k of [left,right,test]) if (k) k.disabled=!on;},
    loading(place) {shown=0;loading.hidden=false;title.textContent=place;count.textContent='0';meter.style.transform='scaleX(0)';note.textContent='';},
    progress(p) {
      shown=Math.max(shown,Math.min(1,p.fraction));
      const whole=Math.floor(shown*100);
      count.textContent=String(whole);meter.style.transform=`scaleX(${shown})`;
      meter.parentElement.setAttribute('aria-valuenow',String(whole));
      note.textContent=p.note ?? '';
    },
    loaded() {loading.hidden=true;},
    menu(text) {line.textContent=text;card.hidden=false;resume.focus();},
    closed() {card.hidden=true;},
  };
}

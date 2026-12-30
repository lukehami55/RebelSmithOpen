// The little there is to read: what to do next, what the last throw did, and the few things to press.
import {brand,el,exitChoice} from '../dom.js';
import {creditsLink} from '../../ui/dom.js';
import {createBanner} from './banner.js';

/** charge: the hold-to-throw button of ?click (charge.js), or null. name: the projectile, as the banner says it. */
export function createHud({onAim,onAimEnd,onMenu,onResume,onSetup,charge=null,name='Frisbee'}) {
  const say=el('p',{className:'say',role:'status'}),banner=createBanner(say,name);
  const left=el('button',{type:'button',className:'key','aria-label':'Aim left',textContent:'‹'}),right=el('button',{type:'button',className:'key','aria-label':'Aim right',textContent:'›'}),menu=el('button',{type:'button',className:'key wide',textContent:'Menu',onclick:onMenu});
  for (const [node,way] of [[left,-1],[right,1]]) {
    node.addEventListener('pointerdown',()=>onAim(way));
    for (const e of ['pointerup','pointerleave','pointercancel']) node.addEventListener(e,onAimEnd);
    node.addEventListener('click',event=>{if (event.detail===0) {onAim(way);setTimeout(onAimEnd,90);}}); // from the keyboard
  }
  const root=el('div',{className:'hud',hidden:true},say,el('div',{className:'keys'},charge?.node,left,right,menu));

  const meter=el('i'),count=el('b',{textContent:'0'}),note=el('p',{className:'status'}),title=el('h1',{className:'small'});
  const loading=el('section',{className:'sheet over',hidden:true},el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Building'}),title,el('div',{className:'percent'},count,el('small',{textContent:'%'})),
    el('div',{className:'bar',role:'progressbar','aria-label':'World progress'},meter),note,el('button',{type:'button',className:'btn quiet',onclick:onSetup},el('span',{textContent:'Change the place'}))));

  const button=(text,f,primary=false)=>el('button',{type:'button',className:primary?'btn primary':'btn',onclick:f},el('span',{textContent:text}));
  const line=el('p',{className:'lead'}),resume=button('Resume',onResume,true);
  const card=el('section',{className:'sheet over',hidden:true,role:'dialog','aria-modal':'true'},el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Paused'}),el('h1',{textContent:'Grow & Wreck'}),line,
    el('div',{className:'row'},resume,button('New location',onSetup),exitChoice()),creditsLink()));
  document.body.append(root,loading,card,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  let shown=0;
  return {
    play(on) {root.hidden=!on;},
    /** Any other word, dark (tone 'ready': green); '' clears it. */
    say(text,tone='') {if (text) banner.note(text,tone);else banner.clear();},
    /** Its size, as the banner shows it while a throw can be taken: "3.6 FT FRISBEE". Waits for a count still running. */
    size(m) {if (!banner.busy) banner.label(m);},
    /** What a throw did: how many it broke (or how it ended), then its size growing from what it was. */
    result(r) {banner.result(r);},
    keys(on) {for (const k of [left,right]) k.disabled=!on;charge?.enable(on);},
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

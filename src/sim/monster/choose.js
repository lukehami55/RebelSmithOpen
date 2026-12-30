// Which monster comes: picture cards in the setup's panel. And what stands over the town between the setup and the round: what is to be
// protected, and Play, while the picture flies round it.
import './choose.css';
import {el,exitButton,picture} from '../dom.js';
import {reduced} from '../../ui/dom.js';

/** The monsters there are. picture: public/assets/monster/<picture>.webp, rendered by tools/look/monster-cards.mjs. */
export const MONSTERS=[{id:'titan',name:'Titan',picture:'titan'}];
const KEPT='rebelsmith.monster';

/** {node, monster}: the cards, and the one chosen, which is kept for the next time. */
export function createCards() {
  const base=import.meta.env.BASE_URL;
  let monster=MONSTERS[0].id;
  try {const was=JSON.parse(localStorage.getItem(KEPT) ?? '{}').monster;if (MONSTERS.some(m=>m.id===was)) monster=was;} catch {/* nothing kept */}
  const cards=MONSTERS.map(m=>{
    const image=el('img',{alt:'',src:`${base}assets/monster/${m.picture}.webp`,draggable:false});
    image.onerror=()=>console.error(`The picture of ${m.name} is missing.`);
    return el('button',{type:'button',className:'rs-card',role:'radio','aria-label':m.name,onclick:()=>pick(m.id)},image,el('b',{textContent:m.name}),picture('0 0 24 24','rs-tick','<circle cx="12" cy="12" r="11"/><path d="M6.8 12.4 10.6 16 17.4 8.6"/>'));
  });
  function pick(id,focus=false) {
    monster=id;
    try {localStorage.setItem(KEPT,JSON.stringify({monster}));} catch {/* private */}
    cards.forEach((c,i)=>{const on=MONSTERS[i].id===id;c.setAttribute('aria-checked',String(on));c.tabIndex=on?0:-1;if (on && focus) c.focus();});
  }
  const node=el('div',{className:`rs-row of-${MONSTERS.length}`,role:'radiogroup','aria-label':'Monster'},...cards);
  node.onkeydown=event=>{
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
    if (!step) return;
    event.preventDefault();pick(MONSTERS[(MONSTERS.findIndex(m=>m.id===monster)+step+MONSTERS.length)%MONSTERS.length].id,true);
  };
  pick(monster);
  return {node,get monster() {return monster;}};
}

export function createFlyover({onPlay,onBack}) {
  const place=el('b'),play=el('button',{type:'button',className:'rs-play',textContent:'Play',onclick() {if (!root.classList.contains('gone')) onPlay();}});
  const root=el('section',{className:'flyover',hidden:true,'aria-label':'Save the City'},el('div',{className:'fly-place'},el('span',{textContent:'Protect'}),place),exitButton('Back to the map',()=>onBack()),play);
  document.body.append(root);
  return {
    show(name) {place.textContent=name;root.classList.remove('gone');root.hidden=false;play.focus({preventScroll:true});},
    /** It goes, and the picture goes on moving. */
    leave() {
      if (root.hidden) return;
      if (reduced()) {root.hidden=true;return;}
      root.classList.add('gone');document.activeElement?.blur?.();
      setTimeout(()=>{if (root.classList.contains('gone')) root.hidden=true;},550);
    },
    hide() {root.hidden=true;root.classList.remove('gone');},
  };
}

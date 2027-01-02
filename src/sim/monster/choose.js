// Which monster comes: picture cards in the setup's panel. And what stands over the town between the setup and the round: what is to be
// protected, and Play, while the picture flies round it.
import './choose.css';
import {el,exitButton} from '../dom.js';
import {createChoice} from '../cards.js';
import {reduced} from '../../ui/dom.js';

/** The monsters there are. picture: public/assets/monster/<picture>.webp, rendered by tools/look/monster-cards.mjs. */
export const MONSTERS=[{id:'titan',name:'Titan',picture:'titan'},{id:'talon',name:'Talon',picture:'talon'}];
const KEPT='rebelsmith.monster';

/** {node, monster}: the cards, and the one chosen, which is kept for the next time. */
export function createCards() {
  let monster=MONSTERS[0].id;
  try {const was=JSON.parse(localStorage.getItem(KEPT) ?? '{}').monster;if (MONSTERS.some(m=>m.id===was)) monster=was;} catch {/* nothing kept */}
  const choice=createChoice({label:'Monster',options:MONSTERS.map(m=>({...m,picture:`monster/${m.picture}`})),chosen:monster,onPick(id) {
    try {localStorage.setItem(KEPT,JSON.stringify({monster:id}));} catch {/* private */}
  }});
  return {node:choice.node,get monster() {return choice.value;}};
}

export function createFlyover({onPlay,onBack}) {
  const place=el('b'),play=el('button',{type:'button',className:'rs-play rs-frame',textContent:'Play',onclick() {if (!root.classList.contains('gone')) onPlay();}});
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

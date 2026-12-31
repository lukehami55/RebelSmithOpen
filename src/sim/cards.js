// The picture cards of a setup: one lit subject, one word under it, a check on what is chosen.
import {el,picture} from './dom.js';
import {sound} from './look.js';

/** picture: public/assets/<picture>.webp */
export function createCard({name,picture:file,...props}) {
  const image=el('img',{alt:'',src:`${import.meta.env.BASE_URL}assets/${file}.webp`,draggable:false}),caption=el('b',{textContent:name});
  image.onerror=()=>console.error(`MISSING SETUP ART ${file}`);
  const node=el('button',{type:'button','aria-label':name,...props,className:`rs-card ${props.className ?? ''}`},el('span',{className:'rs-in'},image,caption),
    picture('0 0 24 24','rs-tick','<circle cx="12" cy="12" r="11.4" fill="#0d1114"/><circle cx="12" cy="12" r="10" fill="#8bf718"/><path d="M7 12 11 16 18 8" fill="none" stroke="#0d1114" stroke-width="2.5"/>'));
  return {node,caption};
}

/** A row of which one is chosen: options [{id,name,picture}]. chosen null: none yet. onPick is told of what the player picks. */
export function createChoice({label,options=[],chosen=null,onPick=()=>{}}) {
  let cards=[];
  const node=el('div',{role:'radiogroup','aria-label':label});
  function mark() {
    const none=!options.some(o=>o.id===chosen);
    cards.forEach((c,i)=>{const on=options[i].id===chosen;c.setAttribute('aria-checked',String(on));c.tabIndex=on || none && i===0?0:-1;});
  }
  function pick(id) {
    sound('tap');
    if (id===chosen) return;
    chosen=id;mark();onPick(id);
  }
  function set(list,id=null) {
    options=list;chosen=id;
    cards=options.map(o=>createCard({name:o.name,picture:o.picture,role:'radio',onclick:()=>pick(o.id)}).node);
    node.className=`rs-row of-${options.length}`;
    node.replaceChildren(...cards);mark();
  }
  node.onkeydown=event=>{
    const step={ArrowRight:1,ArrowLeft:-1}[event.key];
    if (!step || !cards.length) return;
    event.preventDefault();
    const at=options.findIndex(o=>o.id===chosen),to=at<0?(step>0?0:cards.length-1):(at+step+cards.length)%cards.length;
    pick(options[to].id);cards[to].focus();
  };
  set(options,chosen);
  return {node,set,get value() {return chosen;}};
}

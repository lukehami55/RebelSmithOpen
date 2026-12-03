// Letters on the screen, for typing an address with a pad.
import {el,html} from './dom.js';
import {glyph} from './glyphs.js';

const ROWS=['1234567890','qwertyuiop','asdfghjkl','zxcvbnm,.'];
export function createKeyboard(input,{onEnter,onClose}) {
  const node=el('div',{className:'osk',hidden:true,role:'group','aria-label':'On-screen keyboard'});
  const put=t=>{
    const at=input.selectionStart ?? input.value.length;
    input.value=t===null?input.value.slice(0,Math.max(0,at-1))+input.value.slice(at):input.value.slice(0,at)+t+input.value.slice(at);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    const n=Math.max(0,at+(t===null?-1:t.length));
    input.setSelectionRange(n,n);
  };
  const key=(label,fn,cls='',markup='')=>{const b=html('button',{type:'button',className:cls,onclick:fn},markup || label);if (markup) b.setAttribute('aria-label',label);return b;};
  for (const row of ROWS) node.append(el('div',{},...[...row].map(c=>key(c,()=>put(c)))));
  node.append(el('div',{},key('Space',()=>put(' '),'wide'),key('Backspace',()=>put(null),'mid',`⌫ ${glyph('delete')}`),key('Search',()=>{close();onEnter();},'mid go')));
  node.lastChild.children[1].dataset.x='';
  const close=()=>{if (node.hidden) return;node.hidden=true;onClose?.();};
  return {node,close,open() {node.hidden=false;node.querySelector('div:nth-child(2) button').focus();},get shown() {return !node.hidden;}};
}

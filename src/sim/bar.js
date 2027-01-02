// The score bar of every RebelSmith game (Shared/UI/RsBar.cs): a large lime number with a small label, a slanted line, the next one.
import {el} from './dom.js';

/** "158 ft" as the bar has it: the number, then its unit and what it is of. */
export const split=(text,of='')=>{const [,number,unit]=text.match(/^(\S+)\s*(.*)$/) ?? [null,text,''];return [number,`${unit} ${of}`.trim()];};
/** A measure as a cell of the bar: text with its unit ("158 ft"), and what it is of. */
export const measured=(text,of='')=>({text,of});

/**
 * set([[number,label,first] | measured(…),…]): first puts the label before its number ("HOLE 3"). An empty list hides it.
 * A launcher that shows metres rewrites every "158 ft" it finds in `.stats b` (OpenWorldGuest.js, units): each measure is therefore kept whole in
 * a hidden b of its own, and what is seen is always made from that.
 */
export function createBar(className='') {
  const node=el('div',{className:`rs-bar rs-frame ${className}`,hidden:true});
  let before='',whole=[];
  const write=({source,number,small,of})=>{const [a,b]=split(source.textContent,of);if (number.textContent!==a) number.textContent=a;if (small.textContent!==b) small.textContent=b;};
  const seen=new MutationObserver(()=>whole.forEach(write));
  return {node,set(cells) {
    const now=JSON.stringify(cells);
    if (now===before) return;
    before=now;node.hidden=!cells?.length;whole=[];seen.disconnect();
    node.replaceChildren(...(cells ?? []).map(cell=>{
      if (!Array.isArray(cell)) {
        const source=el('b',{hidden:true,textContent:cell.text}),m={source,number:el('b'),small:el('small'),of:cell.of};
        write(m);whole.push(m);seen.observe(source,{childList:true,characterData:true,subtree:true});
        return el('div',{},source,m.number,m.small);
      }
      const [value,label,first]=cell,number=el('b',{textContent:String(value)}),small=label?el('small',{textContent:label}):null;
      return el('div',{},...(first?[small,number]:[number,small]));
    }));
  }};
}

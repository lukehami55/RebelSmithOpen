// What every key and button does, in the glyphs of the device in use.
import {el,html} from './dom.js';
import {glyph} from './glyphs.js';

export function controlsList(controls) {
  const groups=new Map();
  for (const [group,label,key,pad] of controls) {if (!groups.has(group)) groups.set(group,[]);groups.get(group).push({label,key,pad});}
  return el('div',{className:'keys'},...[...groups].map(([name,rows])=>el('section',{},el('h3',{textContent:name}),...rows.map(r=>html('p',{className:`key-row${r.pad?'':' keys-only'}`},`<span>${r.label}</span>${glyph(r.key)}`)))));
}

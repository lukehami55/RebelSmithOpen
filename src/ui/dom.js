export const el=(tag,props={},...children)=>{
  const node=Object.assign(document.createElement(tag),props);
  for (const [k,v] of Object.entries(props)) if (k.includes('-') || k==='role' || k==='inert') node.setAttribute(k,v);
  node.append(...children.flat().filter(c=>c!==null && c!==undefined && c!==false));
  return node;
};
export const html=(tag,props,markup)=>{const node=el(tag,props);node.innerHTML=markup;return node;};
const BASE=import.meta.env.BASE_URL;
export const creditsLink=()=>el('a',{className:'credits-link',href:`${BASE}ATTRIBUTION.txt`,target:'_blank',rel:'noopener noreferrer',textContent:'Credits & licences'});
export const brand=(small=false)=>el('div',{className:`brand${small?' small':''}`},el('img',{src:`${BASE}brand/rebelsmith.svg`,alt:'RebelSmith',width:214,height:44}),el('span',{textContent:'OpenWorld'}));
export const btn=(label,props={},glyphs='')=>{const b=el('button',{type:'button',...props,className:`btn ${props.className ?? ''}`});b.append(html('span',{},`${label}${glyphs}`));return b;};
export const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clock=h=>{const m=Math.round(h*60)%1440,q=Math.floor(m/60);return `${(q+11)%12+1}:${String(m%60).padStart(2,'0')} ${q<12?'AM':'PM'}`;};

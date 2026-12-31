import {leave,whole} from './link.js';

export const el=(tag,props={},...children)=>{
  const node=document.createElement(tag);
  for (const [k,v] of Object.entries(props)) if (k.includes('-') || k==='role') node.setAttribute(k,v); else node[k]=v;
  node.append(...children.filter(Boolean));
  return node;
};
export const brand=()=>el('div',{className:'brand'},el('img',{src:`${import.meta.env.BASE_URL}brand/rebelsmith.svg`,alt:'RebelSmith',width:214,height:44}));
/** A small drawing: its box, its class, what is in it. */
export const picture=(viewBox,className,body)=>el('span',{className,innerHTML:`<svg viewBox="${viewBox}" aria-hidden="true">${body}</svg>`});
/** The way out, at the top right of a setup as in RebelSmith's other games. */
export const exitButton=(label,onclick)=>el('button',{type:'button',className:'rs-exit rs-frame','aria-label':label,innerHTML:'<svg viewBox="-25 -25 50 50" aria-hidden="true"><path d="M2-6V-10H-11V10H2V6M-4 0H13M7-6 13 0 7 6"/></svg>',onclick});
/** For a pause or an end: back to the launcher, where the page has its whole window; else nothing (its own header has the way back). */
export const exitChoice=()=>whole()?el('button',{type:'button',className:'btn',onclick:leave},el('span',{textContent:'Exit'})):null;

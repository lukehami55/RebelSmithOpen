export const el=(tag,props={},...children)=>{
  const node=document.createElement(tag);
  for (const [k,v] of Object.entries(props)) if (k.includes('-') || k==='role') node.setAttribute(k,v); else node[k]=v;
  node.append(...children.filter(Boolean));
  return node;
};
export const brand=()=>el('div',{className:'brand'},el('img',{src:`${import.meta.env.BASE_URL}brand/rebelsmith.svg`,alt:'RebelSmith',width:214,height:44}),el('span',{textContent:'Simulator'}));

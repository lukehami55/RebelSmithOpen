// Courts laid side by side share an edge: where two pads stand a stride apart the strip between them is court as well, and one
// fence parts them. Pads: {id, frame, outline}. Frames move by at most half the gap; nothing else of them does.
const GAP=4.2;

/** Frames of near neighbours are brought together, the same whichever order they come in. */
export function shareEdges(pads) {
  const list=pads.filter(p=>!p.outline).sort((a,b)=>a.id<b.id?-1:1),moves=new Map();
  for (let i=0;i<list.length;i++) for (let k=i+1;k<list.length;k++) {
    const a=list[i],b=list[k],c=Math.abs(a.frame.ux*b.frame.ux+a.frame.uz*b.frame.uz);
    if (c<.998 && c>.06) continue;
    // b's half sizes along a's axes.
    const turned=c<.5,hu=turned?b.frame.hv:b.frame.hu,hv=turned?b.frame.hu:b.frame.hv,[u,v]=a.frame.local(b.frame.x,b.frame.z);
    for (const [axis,off,across,ha,hb,wa,wb] of [['u',u,v,a.frame.hu,hu,a.frame.hv,hv],['v',v,u,a.frame.hv,hv,a.frame.hu,hu]]) {
      const gap=Math.abs(off)-ha-hb,shared=Math.min(wa,across+wb)-Math.max(-wa,across-wb);
      if (gap<.05 || gap>GAP || shared<Math.min(wa,wb)*1.1) continue;
      add(a,axis,Math.sign(off),gap/2);
      // The same side seen from b.
      const [p,q]=b.frame.local(a.frame.x,a.frame.z),along=Math.abs(p)>Math.abs(q)*(b.frame.hu/Math.max(1,b.frame.hv))?'u':'v';
      add(b,along,Math.sign(along==='u'?p:q),gap/2);
    }
  }
  function add(p,axis,sign,by) {
    if (!moves.has(p)) moves.set(p,{});
    const m=moves.get(p),key=axis+sign;
    m[key]=Math.min(m[key] ?? Infinity,by);
  }
  for (const [p,m] of moves) {
    const l=m['u-1'] ?? 0,r=m.u1 ?? 0,t=m['v-1'] ?? 0,b=m.v1 ?? 0;
    p.frame=p.frame.shift((r-l)/2,(b-t)/2,p.frame.hu+(l+r)/2,p.frame.hv+(t+b)/2);
  }
  return pads;
}

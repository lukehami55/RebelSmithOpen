// Signs against everything built: each must lie on the piece that carries it and have nothing in front of it or through it.
// signs: [{id,kind,text,c:[4 corners],thick}], meshes: packets in world metres. -> [{rule,x,y,z,note}]. Self-contained: sent to pages as text.
export function signFaults(signs,meshes) {
  const faults=[],cell=4,bins=new Map(),SKIP=/^(bldgSign|bldgFar)$/;
  const want=new Set(),key=(x,z)=>`${Math.floor(x/cell)},${Math.floor(z/cell)}`;
  for (const g of signs) {
    const xs=g.c.map(p=>p[0]),zs=g.c.map(p=>p[2]);
    for (let z=Math.floor((Math.min(...zs)-3)/cell);z<=Math.floor((Math.max(...zs)+3)/cell);z++) for (let x=Math.floor((Math.min(...xs)-3)/cell);x<=Math.floor((Math.max(...xs)+3)/cell);x++) want.add(`${x},${z}`);
  }
  for (const m of meshes) {
    if (!/^bldg/.test(m.material) || SKIP.test(m.material)) continue;
    const p=m.position,ix=m.index;
    for (let i=0;i<ix.length;i+=3) {
      const t=[0,1,2].map(k=>[p[ix[i+k]*3],p[ix[i+k]*3+1],p[ix[i+k]*3+2]]);
      const w=Math.min(t[0][0],t[1][0],t[2][0]),e=Math.max(t[0][0],t[1][0],t[2][0]),n=Math.min(t[0][2],t[1][2],t[2][2]),s=Math.max(t[0][2],t[1][2],t[2][2]);
      for (let z=Math.floor(n/cell);z<=Math.floor(s/cell);z++) for (let x=Math.floor(w/cell);x<=Math.floor(e/cell);x++) {
        const k=`${x},${z}`;
        if (!want.has(k)) continue;
        if (!bins.has(k)) bins.set(k,[]);
        bins.get(k).push(t);
      }
    }
  }
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  /** Nearest hit along a ray within `far`, or null. */
  const ray=(o,d,far)=>{
    const seen=new Set();
    let best=null;
    for (let s=0;;s+=1.5) {
      const p=add(o,d,Math.min(s,far)),list=bins.get(key(p[0],p[2]));
      if (list && !seen.has(list)) {
        seen.add(list);
        for (const [a,b,c] of list) {
          const e1=sub(b,a),e2=sub(c,a),h=cross(d,e2),det=dot(e1,h);
          if (Math.abs(det)<1e-9) continue;
          const q=sub(o,a),u=dot(q,h)/det;
          if (u<0 || u>1) continue;
          const r=cross(q,e1),v=dot(d,r)/det;
          if (v<0 || u+v>1) continue;
          const t=dot(e2,r)/det;
          if (t>1e-4 && t<far && (best===null || t<best)) best=t;
        }
      }
      if (s>=far) return best;
    }
  };
  for (const g of signs) {
    const [a,b,c,d]=g.c,u=sub(b,a),v=sub(d,a),W=Math.hypot(...u),H=Math.hypot(...v),U=u.map(k=>k/W),V=v.map(k=>k/H),N=cross(U,V),at=(s,t)=>add(add(a,u,s),v,t),put=(rule,p,note)=>faults.push({rule,x:p[0],y:p[1],z:p[2],note:`${g.text} ${note}`,id:g.id});
    if (g.kind==='blade') continue;
    let hidden=0,loose=0,n=0,near=9;
    for (const s of [.04,.28,.5,.72,.96]) for (const t of [.08,.5,.92]) {
      const p=at(s,t),f=ray(add(p,N,.012),N,1.5),k=g.kind==='wall'?ray(add(p,N,-(g.thick ?? 0)+(g.thick?.02:.01)),N.map(q=>-q),.5):0;
      n++;
      if (f!==null) {hidden++;near=Math.min(near,f);}
      if (k===null) loose++;
    }
    if (hidden) put('sign-hidden',at(.5,.5),`${hidden}/${n} at ${near.toFixed(2)}`);
    if (loose>1) put('sign-unbacked',at(.5,.5),`${loose}/${n}`);
    // Its rim, a little outside and just in front of what carries it: nothing may pass through.
    const gap=.025,P=[add(add(a,U,-gap),V,-gap),add(add(b,U,gap),V,-gap),add(add(c,U,gap),V,gap),add(add(d,U,-gap),V,gap)];
    let through=0;
    for (const back of g.thick?[0,Math.min(.1,g.thick*.5)]:[0]) for (let i=0;i<4;i++) {
      const p=add(P[i],N,.004-back),q=add(P[(i+1)%4],N,.004-back),e=sub(q,p),l=Math.hypot(...e);
      if (ray(p,e.map(k=>k/l),l)!==null) through++;
    }
    if (through) put('sign-crossed',at(.5,.5),`${through} rims`);
    for (const o of signs) {
      if (o===g || o.kind!=='wall' || String(o.id)+o.text+o.c[0][1]<String(g.id)+g.text+g.c[0][1]) continue;
      const on=o.c.map(p=>{const q=sub(p,a);return [dot(q,U),dot(q,V),dot(q,N)];});
      if (on.some(q=>Math.abs(q[2])>.5)) continue;
      const s0=Math.min(...on.map(q=>q[0])),s1=Math.max(...on.map(q=>q[0])),t0=Math.min(...on.map(q=>q[1])),t1=Math.max(...on.map(q=>q[1]));
      if (s0<W-.02 && s1>.02 && t0<H-.02 && t1>.02) put('sign-on-sign',at(.5,.5),o.text);
    }
  }
  return faults;
}

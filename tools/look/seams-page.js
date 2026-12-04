// Runs inside the page (window.rebel): everything that differs across the edge between two tiles.
export async function seamPage({radius=500,horizon=false}={}) {
  const r=window.rebel,w=r.world,T=r.THREE,faults=[],counts={},add=(kind,size,f={})=>{counts[kind]=Math.round(((counts[kind] ?? 0)+size)*10)/10;faults.push({kind,size:Math.round(size*10)/10,...f});};
  const home=r.home ?? {x:0,z:0},tiles=[...w.tiles.values()].filter(t=>Math.hypot((t.bounds[0]+t.bounds[2])/2-home.x,(t.bounds[1]+t.bounds[3])/2-home.z)<radius+180);
  // 1. Decisions: one value per feature, whichever tile made it.
  const made=new Map();
  for (const t of tiles) for (const [id,value] of Object.entries(t.meta.decisions ?? {})) {
    const v=JSON.stringify(value);
    if (!made.has(id)) {made.set(id,{v,t});continue;}
    const first=made.get(id);
    if (first.v!==v) add(`decision:${id.split('|')[0]}`,1,{id,a:first.v,b:v,tiles:[first.t.key,t.key],x:(t.bounds[0]+t.bounds[2]+first.t.bounds[0]+first.t.bounds[2])/4,z:(t.bounds[1]+t.bounds[3]+first.t.bounds[1]+first.t.bounds[3])/4});
  }
  counts.decisions=made.size;
  // 2. The ground: heights, surfaces and water either side of each edge.
  let metres=0;
  const seams=[];
  for (const t of tiles) for (const axis of ['x','z']) {
    const n=w.tiles.get(axis==='x'?`${t.tx+1},${t.tz}`:`${t.tx},${t.tz+1}`);
    if (n && tiles.includes(n)) seams.push({t,n,axis});
  }
  const point=(s,k,off)=>s.axis==='x'?[s.t.bounds[2]+off,s.t.bounds[1]+k]:[s.t.bounds[0]+k,s.t.bounds[3]+off];
  const kindAt=(x,z)=>{const q=w.waterAt?.(x,z);if (q) return q.pool?'pool':'water';return w.groundAt(x,z)?.surface ?? 'none';};
  for (const s of seams) {
    let run=0,hi=0;
    for (let k=1;k<256;k++) {
      const a=point(s,k,-.03),b=point(s,k,.03),g=w.groundAt(...a),h=w.groundAt(...b);
      if (!g || !h) {if (g || h) add('hole',1,{x:a[0],z:a[1],axis:s.axis});continue;}
      metres++;
      if (Math.abs(g.y-h.y)>.04) add('height',1,{x:a[0],z:a[1],axis:s.axis,note:(g.y-h.y).toFixed(2)});
      const p=point(s,k,-.5),q=point(s,k,.5),u=point(s,k,-1.2),v=point(s,k,1.2);
      const A=kindAt(...a),B=kindAt(...b);
      // A boundary that merely lies near the seam shows on one side as well.
      if (A!==B && kindAt(...p)===A && kindAt(...q)===B && kindAt(...u)===A && kindAt(...v)===B) {run++;hi=k;}
      else {if (run>2) {const m=point(s,hi-run/2,0);add(`surface:${[A,B].sort().join('/')}`,run,{x:m[0],z:m[1],axis:s.axis});}run=0;}
    }
  }
  // 3. Cover maps overlap by four metres past each edge: the two copies must agree.
  const copy={condition:[2,0],age:[2,1],lawn:[0,0],dry:[0,1],rough:[0,2],forest:[0,3],soil:[1,0],gravel:[1,1],sand:[1,2],crop:[1,3]},total={},bad={};
  for (const s of seams) {
    const A=s.t.cover,B=s.n.cover,size=A.size,cell=(A.bounds[2]-A.bounds[0])/size;
    let here=0,sum=0;
    for (let k=1;k<255;k+=.5) for (let off=-3.5;off<4;off+=1) {
      const [x,z]=point(s,k,off),at=(C,[layer,ch])=>{const i=Math.floor((x-C.bounds[0])/cell),j=Math.floor((z-C.bounds[1])/cell);return C.data[(layer*size*size+j*size+i)*4+ch];};
      for (const name in copy) {const d=Math.abs(at(A,copy[name])-at(B,copy[name]));total[name]=(total[name] ?? 0)+1;if (d>(name==='condition' || name==='age'?10:40)) {bad[name]=(bad[name] ?? 0)+1;if (name!=='age') {here++;sum+=k;}}}
    }
    if (here>120) {const m=point(s,sum/here,0);faults.push({kind:'cover',size:here,x:m[0],z:m[1],axis:s.axis,step:.05,note:`${s.t.key}|${s.n.key}`});}
  }
  for (const name in bad) counts[`cover:${name} %`]=Math.round(bad[name]/total[name]*1000)/10;
  // 4. As drawn, from straight above, without plants: a step in colour along the edge that is not there a metre to either side.
  const PX=4,HALF=5,W=256*PX,H=HALF*2*PX,target=new T.WebGLRenderTarget(W,H,{samples:4,colorSpace:T.SRGBColorSpace}),px=new Uint8Array(W*H*4),hidden=[];
  const hide=o=>{if (o?.visible) {o.visible=false;hidden.push(o);}};
  const freeze=window.freezeTime;
  window.freezeTime=40;
  r.go(0,0,300,0,-89);
  for (let i=0;i<10;i++) await new Promise(requestAnimationFrame);
  hide(r.plants.group);hide(r.grass.object);hide(r.game.fleet?.group);hide(r.life?.group);
  const FLAT=/^(ground|street|gutter|lot|drive|sidewalk|trail|ballast|bed|water|recSurface|recPaint|paint|concrete|curb)/,bare=m=>{const n=m.userData.packet?.material ?? '';if (!FLAT.test(n)) hide(m);};
  for (const t of tiles) t.group.children.forEach(bare);
  const inst=r.instancer.group ?? r.instancer.root;
  hide(inst);
  const lights=(r.sun.cascades ?? []).map(c=>c.light.shadow),strength=lights.map(q=>q.intensity);
  for (const q of lights) q.intensity=0;
  const fog=r.scene.fog;
  r.scene.fog=null;
  const shot=(s,only=null)=>{
    const cam=new T.OrthographicCamera(-128,128,HALF,-HALF,1,1600),y=600+(w.groundAt(...point(s,128,-1))?.y ?? 0),[cx,cz]=point(s,128,0);
    cam.position.set(cx,y,cz);
    cam.up.set(s.axis==='x'?1:0,0,s.axis==='x'?0:-1);
    cam.lookAt(cx,y-100,cz);cam.updateMatrixWorld();
    r.renderer.setRenderTarget(target);r.renderer.clear();r.renderer.render(r.scene,cam);
    r.renderer.readRenderTargetPixels(target,0,0,W,H,px);r.renderer.setRenderTarget(null);
    return px;
  };
  const linear=v=>v;
  for (const s of seams) {
    shot(s);
    // Rows run across the seam (row HALF*PX is the seam); for an x seam the picture's top is +x and its right is +z.
    const band=(k0,o0,o1)=>{
      let R=0,G=0,B=0,n=0;
      for (let k=k0;k<k0+4*PX;k++) for (let o=Math.round(o0*PX);o<Math.round(o1*PX);o++) {
        const row=HALF*PX+o,i=(row*W+k)*4;
        R+=linear(px[i]);G+=linear(px[i+1]);B+=linear(px[i+2]);n++;
      }
      return [R/n,G/n,B/n];
    };
    const d=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],len=v=>Math.hypot(...v);
    let run=0,sum=0,last=null;
    const flush=k=>{
      if (run>=2) {
        // Where along the seam: for x seams the picture's right is +z; for z seams it is +x.
        const m=point(s,(k/PX)-run*2,0),a=kindAt(...point(s,(k/PX)-run*2,-.8)),b=kindAt(...point(s,(k/PX)-run*2,.8));
        add(`look:${a===b?a:[a,b].sort().join('/')}`,run*4,{x:m[0],z:m[1],axis:s.axis,step:Math.round(sum/run*10)/10});
      }
      run=0;sum=0;last=null;
    };
    for (let k=0;k+4*PX<=W;k+=4*PX) {
      const a=band(k,-1.2,-.25),b=band(k,.25,1.2),a2=band(k,-2.4,-1.4),b2=band(k,1.4,2.4),step=d(a,b),lead=d(a2,a),tail=d(b,b2);
      const size=len(step)-Math.max(len(lead),len(tail))*1.2,same=!last || step[0]*last[0]+step[1]*last[1]+step[2]*last[2]>0;
      if (size>3.2 && same) {run++;sum+=len(step);last=step;}
      else {flush(k);if (size>3.2) {run=1;sum=len(step);last=step;}}
    }
    flush(W);
  }
  // 5. Distant stand-in against detail, tone by surface, with everything that stands hidden.
  let far=null;
  if (horizon) {
    const S=96,tgt=new T.WebGLRenderTarget(S,S,{samples:4,colorSpace:T.SRGBColorSpace}),buf=new Uint8Array(S*S*4),sums={};
    const draw=t=>{
      const cam=new T.OrthographicCamera(-128,128,128,-128,1,1600),cx=(t.bounds[0]+t.bounds[2])/2,cz=(t.bounds[1]+t.bounds[3])/2,y=600+(w.groundAt(cx,cz)?.y ?? 0);
      cam.position.set(cx,y,cz);cam.up.set(0,0,-1);cam.lookAt(cx,y-100,cz);cam.updateMatrixWorld();
      r.renderer.setRenderTarget(tgt);r.renderer.clear();r.renderer.render(r.scene,cam);r.renderer.readRenderTargetPixels(tgt,0,0,S,S,buf);r.renderer.setRenderTarget(null);
      return buf.slice();
    };
    for (const t of tiles) {
      if (Math.hypot((t.bounds[0]+t.bounds[2])/2-home.x,(t.bounds[1]+t.bounds[3])/2-home.z)>radius) continue;
      const near=draw(t),shown=[];
      for (const q of w.tiles.values()) if (q.group.visible) {q.group.visible=false;shown.push(q.group);}
            const cover=r.horizon.cover.slice();
      r.horizon.cover.fill(0);r.horizon.coverTexture.needsUpdate=true;
      const away=draw(t);
      r.horizon.cover.set(cover);r.horizon.coverTexture.needsUpdate=true;
      for (const g of shown) g.visible=true;
      for (let j=0;j<S;j+=2) for (let i=0;i<S;i+=2) {
        const x=t.bounds[0]+(i+.5)/S*256,z=t.bounds[3]-(j+.5)/S*256,k=kindAt(x,z),o=(j*S+i)*4;
        const q=sums[k] ??={n:0,near:[0,0,0],far:[0,0,0],off:0};
        q.n++;
        for (let c=0;c<3;c++) {q.near[c]+=near[o+c];q.far[c]+=away[o+c];}
        q.off+=Math.hypot(near[o]-away[o],near[o+1]-away[o+1],near[o+2]-away[o+2]);
      }
    }
    far={};
    for (const k in sums) {const q=sums[k];if (q.n>40) far[k]={n:q.n,near:q.near.map(v=>Math.round(v/q.n)),far:q.far.map(v=>Math.round(v/q.n)),off:Math.round(q.off/q.n*10)/10};}
    tgt.dispose();
  }
  target.dispose();
  r.scene.fog=fog;
  lights.forEach((q,i)=>{q.intensity=strength[i];});
  for (const o of hidden) o.visible=true;
  window.freezeTime=freeze;
  faults.sort((a,b)=>b.size*(b.step ?? 6)-a.size*(a.step ?? 6));
  return {counts,metres,far,faults:faults.slice(0,160)};
}

// Runs in the sandbox's page: every frame of a throw, what still stands inside the disc. Counts frames by kind of thing:
//   through  it is there and is never broken        late  it was broken, and was still drawn while the disc was in it
window.watchPhase=()=>{
  const {sandbox}=window,seen=new Map(),o={depth:0,nx:0,nz:0,px:0,pz:0};
  let frames=0,inside=0,on=true;
  const overlap=(c,x,z,r)=>{
    if (c.type==='cylinder') return Math.hypot(x-c.x,z-c.z)<r+c.r;
    let odd=false,best=1e9;
    for (let i=0,j=c.ring.length-1;i<c.ring.length;j=i++) {
      const a=c.ring[j],b=c.ring[i],ux=b[0]-a[0],uz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz || 1)));
      best=Math.min(best,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t));
      if ((b[1]>z)!==(a[1]>z) && x<(a[0]-b[0])*(z-b[1])/(a[1]-b[1])+b[0]) odd=!odd;
    }
    return odd || best<r;
  };
  const tick=()=>{
    if (!on) return;
    requestAnimationFrame(tick);
    if (sandbox.state!=='moving' && sandbox.state!=='rest') return;
    frames++;
    const s=sandbox.play.state,d=sandbox.disc,R=d.width*.8,h=d.radius*.7,view=sandbox.arena.view,now=[];
    for (const c of view.colliders(s.x,s.z,R+.5)) {
      if (c.gone || c.kind==='rubble' || c.kind==='span' || c.kind==='deck' && !c.id || s.y-h>c.y1-.08 || s.y+h<c.y0+.02 || !overlap(c,s.x,s.z,R)) continue;
      if (c.kind==='car') {now.push(['body:car',c,false]);continue;}
      // Porches, buildings and rails: only where something is drawn.
      if (/^(building|porch|deck|canopy|roof|tank|steps)$/.test(c.kind ?? 'building') && d.diameter<3) {
        const soup=view.solids.soup();view.solids.gather(s.x-R*.7,s.y-h,s.z-R*.7,s.x+R*.7,s.y+h,s.z+R*.7,soup);
        if (!soup.count) continue;
      }
      now.push([`body:${c.kind ?? 'building'}`,c,Boolean(c.disced)]);
    }
    for (const n of sandbox.destruct.pieces.instances(s.x,s.z,R,s.y-h,s.y+h)) {
      if (n.h<.12 || n.kind==='wire') continue;
      const soup=view.solids.soup();view.solids.gather(s.x-R*.7,s.y-h,s.z-R*.7,s.x+R*.7,s.y+h,s.z+R*.7,soup);
      if (soup.count) now.push([`piece:${n.kind}`,n.key,false]);
    }
    for (const p of sandbox.stage.world.plants.shrubs(s.x,s.z,R+1.5)) if (p.height>.3 && Math.hypot(p.x-s.x,p.z-s.z)<R+p.radius*.45 && s.y-h<p.y+p.height*.75) now.push([`plant:${p.name}`,`${p.x},${p.z}`,false]);
    // What is coming down but has hardly moved yet.
    for (const t of sandbox.destruct.trees.list) if (t.state==='falls' && t.angle<.5) {const k=Math.min(t.height,Math.max(0,s.y-t.y)),x=t.x+t.dx*k*Math.sin(t.angle),z=t.z+t.dz*k*Math.sin(t.angle);if (Math.hypot(x-s.x,z-s.z)<R && s.y-h<t.y+t.height) now.push(['slow tree',t,true]);}
    for (const b of sandbox.destruct.bodies.list) if (b.mode==='hinge' && !b.rest && b.angle<.5 && Math.hypot(b.foot.x-s.x,b.foot.z-s.z)<R && s.y-h<b.foot.y+b.height) now.push(['slow '+b.pool.name,b,true]);
    for (const c of view.colliders(s.x,s.z,R+6)) if (c.kind==='tree' && !c.gone) {const q=sandbox.field.things(c.x,c.z,.2).find(e=>e.c===c);if (q?.crown) {const f=(s.y-q.crown.y0)/(q.crown.y1-q.crown.y0);if (f>0 && f<1) {const w=q.crown.cone?q.crown.r*(1-f):q.crown.r*Math.sqrt(Math.max(0,1-((f-.5)/.5)**2));if (Math.hypot(c.x-s.x,c.z-s.z)<w*.7) now.push(['crown '+(q.crown.cone?'fir':'leafy'),'cr'+c.x,false]);}}}
    if (now.length) inside++;
    for (const [kind,key,late] of now) {let e=seen.get(key);if (!e) seen.set(key,e={kind,frames:0,late:false,ref:key});e.frames++;e.late ||= late;}
  };
  requestAnimationFrame(tick);
  return {stop() {
    on=false;
    const by={};
    for (const e of seen.values()) {
      const gone=e.late || e.ref?.gone || e.ref?.disced,k=`${gone?'late':'through'} ${e.kind}`,o=by[k] ??={things:0,frames:0,most:0};
      o.things++;o.frames+=e.frames;o.most=Math.max(o.most,e.frames);
    }
    return {frames,inside,by:Object.entries(by).sort((a,b)=>b[1].frames-a[1].frames)};
  }};
};

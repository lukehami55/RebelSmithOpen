// Runs in the page of the game: drives it along a scripted way and measures, one page at a time (hold.mjs).
// Scripted motion: 'drive' along the nearest lanes, 'drone' east at 60 m.
window.motion=function motion(kind,speed) {
  const r=window.rebel,w=r.world,game=r.game,home=r.home;
  if (kind==='still') return {pose() {},length:0};
  if (kind==='look') {r.begin();r.go(0,0,2,170,2);return {pose() {},length:0};}
  if (kind==='drone') {
    const y=(w.groundAt(home.x,home.z)?.y||0)+60;
    return {length:1e9,pose(d) {Object.assign(game.drone.state,{x:home.x+d,z:home.z,y,vx:speed,vz:0,vy:0});}};
  }
  const len=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2]),lanes=w.network.lanes.filter(l=>!l.minor&&l.points.length>=2),near=lanes.filter(l=>len(l.points[0],[home.x,0,home.z])<180);
  // Beside a long road no lane begins near by: join the lane that passes closest, from there on.
  if (!near.length) {let m=1e9,hit=null;for (const l of lanes) for (let i=0;i<l.points.length-1;i++) {const g=len(l.points[i],[home.x,0,home.z]);if (g<m) {m=g;hit={...l,points:l.points.slice(i)};}}if (hit) near.push(hit);}
  let best=-1e6,route=[];
  for (const l of near) {
    const pts=l.points.slice(),visited=new Set([l]);let d=0;
    for (let j=0;j<60&&d<700;j++) {
      const a=pts.at(-2),b=pts.at(-1),v=Math.atan2(b[0]-a[0],b[2]-a[2]);let next,score=Infinity;
      for (const t of lanes) {if (visited.has(t)) continue;const c=t.points[0],gap=len(c,b);if (gap>18) continue;const e=t.points[1],z=gap+18*(1-Math.cos(v-Math.atan2(e[0]-c[0],e[2]-c[2])))+Math.abs(b[1]-c[1]);if (z<score) {score=z;next=t;}}
      if (!next) break;visited.add(next);pts.push(...next.points);d=len(pts[0],pts.at(-1));
    }
    const s=len(pts[0],pts.at(-1))-.3*len(pts[0],[home.x,0,home.z]);if (s>best) {best=s;route=pts;}
  }
  route=route.filter((p,i)=>!i||len(p,route[i-1])>.01);
  const at=[0];for (let i=1;i<route.length;i++) at.push(at[i-1]+len(route[i-1],route[i]));
  let i=1;
  return {length:at.at(-1),pose(d) {
    d=Math.min(d,at.at(-1)-.1);if (d<at[i-1]) i=1;while (i<route.length-1&&d>at[i]) i++;
    const a=route[i-1],b=route[i],l=at[i]-at[i-1],u=(d-at[i-1])/l,dx=(b[0]-a[0])/l,dz=(b[2]-a[2])/l,yaw=Math.atan2(dx,dz),s=game.vehicle.state;
    Object.assign(s,{x:a[0]+u*l*dx,z:a[2]+u*l*dz,y:a[1]+(b[1]-a[1])*u+game.vehicle.spec.cg,vx:dx*speed,vz:dz*speed,vy:0,qx:0,qz:0,qy:Math.sin(yaw/2),qw:Math.cos(yaw/2),wx:0,wy:0,wz:0});
  }};
};

/** Once a page: the clocks. A page not asked for anything stands still (window.hold). */
window.ready=function(kind,speed) {
  const r=rebel,gl=r.renderer.getContext(),{world,game,renderer}=r,G=game;
  if (kind==='drone') {G.setMode('fly');G.rig.look.yaw=Math.PI/2;G.rig.look.pitch=-.25;}
  const go=motion(kind,speed);let at=0,P={};
  const wrap=(o,n,k)=>{const f=o?.[n];if (!f) return;o[n]=function(...a) {const b=performance.now(),x=f.apply(this,a);P[k]=(P[k] ?? 0)+performance.now()-b;return x;};};
  for (const [o,n,k] of [[world,'update','world'],[world,'install','install'],[world.together,'gather','gather'],[world.together,'draw','draw'],[r.instancer,'update','pools'],[r.horizon,'update','far'],[G,'update','game'],[G.traffic,'update','g.traffic'],
    [G.people,'update','g.people'],[G.fleet,'update','g.fleet'],[renderer,'render','render'],[renderer,'renderBufferDirect','direct'],[renderer.shadowMap,'render','shadow']]) wrap(o,n,k);
  // What if all grounds of one look had one cover? The wrong picture at the cost it would have: every tile but the one under the eye counts as too far off to read its own.
  const t=world.together;
  if (t?.members) {
    const far=m=>{if (!m?.own) return;if (!('was' in m)) m.was=m.own.reach;m.own.reach=window.one?0:m.was;},{join}=t;
    window.share=on=>{if (Boolean(window.one)===on) return;window.one=on;t.members.forEach(far);};
    t.join=function(mesh) {const x=join.call(this,mesh);far(this.members.get(mesh.geometry));return x;};
  } else window.share=()=>{};
  const run=()=>{window.hold=false;for (const f of (window.held ?? []).splice(0)) requestAnimationFrame(f);};
  // Drives on for so many seconds, there and backwards again.
  window.fly=secs=>new Promise(done=>{
    const b=performance.now(),from=at,F=[],T={},calls=[];let last=0;P={};
    window.sc={before() {
      const n=performance.now(),s=(n-b)/1000;
      if (last) F.push(n-last);
      for (const k in P) T[k]=(T[k] ?? 0)+P[k];
      P={};last=n;at=from+s;
      const L=(go.length || 1e9)-1,d=at*speed%(2*L);go.pose(d>L?2*L-d:d);
      if (s>secs) {window.sc=null;window.hold=true;calls.sort((x,y)=>x-y);done({F,T,calls:calls[calls.length>>1] ?? 0});}
    },after() {calls.push(renderer.info.render.calls);}};
    run();
  });
  // The card's time for whole pictures of what stands there, two ways: its own timer, where the browser has one, and the clock from the first call to the last pixel read back
  // (which has this thread's work in it, alike in all). What other programs take only adds, so the low end is what ours cost.
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  window.still=()=>{share(false);for (const q of ['traffic','people']) if (G[q]) {G[q].reset?.();G[q].clear?.();G[q].update=()=>{};}r.begin();};
  window.stand=(p,n)=>new Promise(done=>{
    window.freezeTime=1000;r.go(...p);
    let k=0,late=0,q=null,b=0;const wait=[],timer=[],clock=[],calls=[],px=new Uint8Array(4),low=a=>{a.sort((x,y)=>x-y);return a[Math.floor(a.length*.1)] ?? null;};
    const read=()=>{while (wait.length && gl.getQueryParameter(wait[0],gl.QUERY_RESULT_AVAILABLE)) {const w=wait.shift(),ns=gl.getQueryParameter(w,gl.QUERY_RESULT);if (!gl.getParameter(ext.GPU_DISJOINT_EXT) && ns>0) timer.push(ns/1e6);gl.deleteQuery(w);}};
    window.sc={before() {
      k++;if (ext) read();
      if (k>5+2*n && (!wait.length || late++>90)) {window.sc=null;window.hold=true;for (const w of wait) gl.deleteQuery(w);done({timer:low(timer),clock:low(clock),n:timer.length,calls:calls[0]});return;}
      if (ext && k>5 && k<=5+n) {q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);}
      b=performance.now();
    },after() {
      if (q) {gl.endQuery(ext.TIME_ELAPSED_EXT);wait.push(q);q=null;}
      if (k>5+n && k<=5+2*n) {const f=gl.getParameter(gl.FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,f);clock.push(performance.now()-b);}
      if (k===6) calls.push(renderer.info.render.calls);
    }};
    run();
  });
  window.sc=null;window.hold=true;
  return Boolean(ext);
};

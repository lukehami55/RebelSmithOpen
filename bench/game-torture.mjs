// Fires the drone and cars at everything solid, at many speeds, on real places, and counts every time
// a body crosses a drawn triangle, ends inside something, or falls under the world.
//   node bench/game-torture.mjs --sites suburb,interchange --dist work/game/dist [--nobuild] [--runs 260]
// --bodies runs torture-bodies.mjs instead: walkers, swimmers, each class of vehicle, hulls, doors and the camera.
//   [--only walker,swimmer,vehicles,boats,doors,camera]   --at lat,lon names a place that is no site
import {arg,launch,openGame} from '../tools/look/lib.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {bodies} from './torture-bodies.mjs';
import {flag} from '../tools/look/lib.mjs';

const all=JSON.parse(await readFile(new URL('../tools/look/verify-sites.json',import.meta.url),'utf8')).sites;
const names=arg('sites','suburb,interchange,river,bay,playground2,culvers').split(','),runs=Number(arg('runs','260'));
const session=await launch({dist:arg('dist','work/game/dist')}),report={};

/** Runs in the page. */
async function torture(runs) {
  const {rebel}=window,g=rebel.game,w=rebel.world,view=g.world ?? {damage:null,raycast:()=>null,solids:{update() {},pending:0,indexed:()=>true,deckAt:(x,z)=>{const q=w.groundAt(x,z);return q?.surface==='road' && q.y-(w.groundAt(x,z,q.y-3)?.y ?? q.y)>2?q.y:null;}}},d=g.drone,fs=d.state,out={drone:{runs:0,cross:0,inside:0,under:0,recovered:0},car:{runs:0,cross:0,inside:0,under:0,recovered:0,deckFalls:0,stopped:0},bad:[]};
  g.setPaused(true);
  const keep=view.damage;
  view.damage=()=>false; // walls must hold here
  for (let k=0;k<600;k++) {view.solids.update(g.focus.x,g.focus.z,true);if (!view.solids.pending) break;}
  let seed=7;
  const R=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9E3779B9|0;return (seed>>>0)/4294967296;},pick=l=>l[Math.floor(R()*l.length)];
  const HOLLOW=/^(water|paint|recPaint|bldgSign|bldgFar|ground|street|gutter|lot|driveAsphalt|driveConcrete|sidewalk|curb|trail|bed|concretePaint)$/;
  // The oracle: every solid triangle near a run, found by scanning the packets, read live.
  function near(x0,y0,z0,x1,y1,z1,only=null) {
    const list=[];
    for (const t of w.tiles.values()) {
      if (t.bounds[2]+20<x0 || t.bounds[0]-20>x1 || t.bounds[3]+20<z0 || t.bounds[1]-20>z1) continue;
      for (const m of t.packets) {
        if (!m.index || HOLLOW.test(m.material) || m.fade || only && !only.test(m.material)) continue;
        const b=m.bounds;
        if (b && (b[0]>x1 || b[3]<x0 || b[1]>y1 || b[4]<y0 || b[2]>z1 || b[5]<z0)) continue;
        const p=m.position,ix=m.index;
        for (let k=0;k<ix.length;k+=3) {
          const a=ix[k]*3,c=ix[k+1]*3,e=ix[k+2]*3;
          if (Math.max(p[a],p[c],p[e])<x0 || Math.min(p[a],p[c],p[e])>x1 || Math.max(p[a+1],p[c+1],p[e+1])<y0 || Math.min(p[a+1],p[c+1],p[e+1])>y1 || Math.max(p[a+2],p[c+2],p[e+2])<z0 || Math.min(p[a+2],p[c+2],p[e+2])>z1) continue;
          list.push(m,k);
        }
      }
    }
    return list;
  }
  function crossed(list,ax,ay,az,bx,by,bz) {
    const dx=bx-ax,dy=by-ay,dz=bz-az;
    for (let n=0;n<list.length;n+=2) {
      const m=list[n],k=list[n+1],p=m.position,a=m.index[k]*3,b=m.index[k+1]*3,c=m.index[k+2]*3;
      if (a===b) continue;
      const e1x=p[b]-p[a],e1y=p[b+1]-p[a+1],e1z=p[b+2]-p[a+2],e2x=p[c]-p[a],e2y=p[c+1]-p[a+1],e2z=p[c+2]-p[a+2],hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;
      if (Math.abs(det)<1e-12) continue;
      const f=1/det,sx=ax-p[a],sy=ay-p[a+1],sz=az-p[a+2],u=f*(sx*hx+sy*hy+sz*hz);
      if (u<0 || u>1) continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dy*qy+dz*qz);
      if (v<0 || u+v>1) continue;
      const t=f*(e2x*qx+e2y*qy+e2z*qz);
      if (t>=0 && t<=1) return m.material;
    }
    return null;
  }
  const inRing=(ring,x,z)=>{let s=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const a=ring[i],b=ring[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) s=!s;}return s;};
  const edge=(ring,x,z)=>{let best=1e9;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const a=ring[j],b=ring[i],ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz || 1,t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/l));best=Math.min(best,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t));}return best;};
  function insideOf(x,y,z,deep,skip) {
    for (const c of w.colliders(x,z,3)) {
      if (c.gone || c.kind==='car' || skip?.(c) || y<c.y0+deep || y>c.y1-deep) continue;
      if (c.type==='cylinder'?Math.hypot(x-c.x,z-c.z)<c.r-deep:inRing(c.ring,x,z) && edge(c.ring,x,z)>deep) return c.kind;
    }
    return null;
  }
  const drawnSkip=c=>c.type==='prism' && (view.solids.indexed(x0(c),z0(c)) || view.solids.indexed(fs.x,fs.z));
  const x0=c=>c.ring?c.ring[0][0]:c.x,z0=c=>c.ring?c.ring[0][1]:c.z;
  const targets=[];
  const add=(kind,x,y,z,extra={})=>targets.push({kind,x,y,z,...extra});
  const c0=g.focus;
  for (const c of w.colliders(c0.x,c0.z,280)) {
    const x=c.ring?c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length:c.x,z=c.ring?c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length:c.z;
    add(/building|porch|deck/.test(c.kind)?'building':c.kind,x,(Math.max(c.y0,w.groundAt(x,z,c.y0+2)?.y ?? c.y0)+c.y1)/2,z,{r:c.ring?Math.max(...c.ring.map(p=>Math.hypot(p[0]-x,p[1]-z))):c.r,top:c.y1});
  }
  for (const t of w.tiles.values()) { // decks, pools, water, wires
    for (const m of t.packets) if (m.material==='deck') for (let k=0;k<m.index.length;k+=Math.max(6,Math.floor(m.index.length/12/6)*6)) {const a=m.index[k]*3;add('bridge',m.position[a],m.position[a+1],m.position[a+2],{r:5});}
    for (const p of t.meta.waterBodies?.pools ?? []) {const x=p.ring.reduce((s,q)=>s+q[0],0)/p.ring.length,z=p.ring.reduce((s,q)=>s+q[1],0)/p.ring.length;add('pool',x,p.y,z,{r:3,down:true});}
    for (const q of t.instances) if (q.kind==='wire') for (let k=0;k<Math.min(6,q.count);k++) {const o=k*12,e=q.data;add('wire',e[o]+Math.sin(e[o+3])*e[o+6]/2,e[o+1]-.7,e[o+2]+Math.cos(e[o+3])*e[o+6]/2,{r:1});}
    const ring=t.map?.water?.[0];
    if (ring) {const x=ring.reduce((s,q)=>s+q[0],0)/ring.length,z=ring.reduce((s,q)=>s+q[1],0)/ring.length;if (x>t.bounds[0] && x<t.bounds[2] && z>t.bounds[1] && z<t.bounds[3]) add('water',x,w.groundAt(x,z)?.y ?? 0,z,{r:4,down:true});}
  }
  const byKind=new Map();
  for (const t of targets) {if (!byKind.has(t.kind)) byKind.set(t.kind,[]);byKind.get(t.kind).push(t);}
  out.kinds=Object.fromEntries([...byKind].map(([k,l])=>[k,l.length]));
  const kinds=[...byKind.keys()];
  const under=(x,y,z)=>{const q=(view.floorAt ?? w.groundAt.bind(w))(x,z,y-.6);return q && q.y>y+.25?q.y-y:0;}; // nothing beneath, ground above
  // --- drone ---
  let breath=performance.now();
  for (let n=0;n<runs;n++) {
    const t=pick(byKind.get(kinds[n%kinds.length])),speed=pick([4,12,24,40,58,58]),fps=pick([20,30,60,120]),a=R()*6.283,e=t.down?-1.1-R()*.4:t.kind==='bridge'?(R()<.5?1:-1)*(.3+R()):(R()-.65)*.9,far=(t.r ?? 2)+6+R()*8;
    const ux=Math.cos(a)*Math.cos(e),uy=Math.sin(e),uz=Math.sin(a)*Math.cos(e),sx=t.x-ux*far,sy=t.y-uy*far,sz=t.z-uz*far,gy=w.groundAt(sx,sz,sy+.4);
    if (!w.ready(sx,sz) || !gy || sy<gy.y+.6 || insideOf(sx,sy,sz,-.6)) continue;
    const sky=view.raycast(sx,sy,sz,0,1,0,40,{ground:false});
    if (sky && t.kind!=='bridge' && t.kind!=='tree') continue; // inside something to begin with
    d.place(sx,sy,sz,Math.atan2(ux,uz));
    Object.assign(fs,{vx:ux*speed,vy:uy*speed,vz:uz*speed,recovered:0,trace:g.world?[]:null});
    const reach=speed*1.6+12,list=near(sx-reach,sy-reach,sz-reach,sx+reach,sy+reach,sz+reach);
    out.drone.runs++;
    let cross=null,inside=null,low=0;
    const yaw=Math.atan2(ux,uz),start=[sx,sy,sz];
    for (let k=0;k<fps*1.6;k++) {
      const px=fs.x,py=fs.y,pz=fs.z;
      d.update(1/fps,{moveY:1,rise:uy>.2?1:uy<-.2?-1:0,boost:speed>30},yaw,{vehicles:[]});
      // Every step's own chord where the flight reports them; the frame's where an older build does not.
      let m=null;
      if (fs.trace?.length) {let ax=px,ay=py,az=pz;for (let q=0;q<fs.trace.length && !m;q+=3) {m=crossed(list,ax,ay,az,fs.trace[q],fs.trace[q+1],fs.trace[q+2]);ax=fs.trace[q];ay=fs.trace[q+1];az=fs.trace[q+2];}fs.trace.length=0;}
      else if (Math.hypot(fs.x-px,fs.y-py,fs.z-pz)<1.2) m=crossed(list,px,py,pz,fs.x,fs.y,fs.z);
      if (m && !cross) {const back=view.raycast(px,py,pz,(fs.x-px)/Math.hypot(fs.x-px,fs.y-py,fs.z-pz),(fs.y-py)/Math.hypot(fs.x-px,fs.y-py,fs.z-pz),(fs.z-pz)/Math.hypot(fs.x-px,fs.y-py,fs.z-pz),3,{ground:false});cross={m,at:[fs.x,fs.y,fs.z].map(v=>+v.toFixed(2)),hit:back?.kind};}
      inside ??=insideOf(fs.x,fs.y,fs.z,.15,drawnSkip);
      low=Math.max(low,under(fs.x,fs.y,fs.z));
      if (!Number.isFinite(fs.x+fs.y+fs.z)) {low=999;break;}
    }
    const note=w2=>{if (out.bad.length<40) out.bad.push({who:'drone',what:w2,kind:t.kind,speed,fps,start:start.map(v=>+v.toFixed(1)),end:[fs.x,fs.y,fs.z].map(v=>+v.toFixed(1)),cross,inside,low:+low.toFixed(2)});};
    if (cross) {out.drone.cross++;note('cross');}
    if (inside) {out.drone.inside++;note('inside');}
    if (low>.5) {out.drone.under++;note('under');}
    if (fs.recovered) {out.drone.recovered++;note('recovered');}
    if (performance.now()-breath>1500) {await new Promise(r=>setTimeout(r,0));breath=performance.now();}
  }
  // --- cars ---
  const hero=g.garage?.hero ?? g.vehicle,s=hero.state,STRUCT=/^(bldg(?!Detail|Sign|Far|Trim)|concrete|deck)/;
  async function car(label,seconds,control,{deck=null}={}) {
    out.car.runs++;
    const r0=s.recovered,reach=95;
    let list=near(s.x-reach,s.y-30,s.z-reach,s.x+reach,s.y+40,s.z+reach,STRUCT),lx=s.x,lz=s.z,cross=null,inside=null,low=0,fell=0;
    const fps=pick([30,60]),start=[s.x,s.y,s.z].map(v=>+v.toFixed(1));
    for (let k=0;k<seconds*fps;k++) {
      const px=s.x,py=s.y,pz=s.z;
      hero.health=100;
      hero.update(1/fps,control(k/fps,s),true,[]);
      if (Math.hypot(s.x-lx,s.z-lz)>50) {lx=s.x;lz=s.z;list=near(s.x-reach,s.y-30,s.z-reach,s.x+reach,s.y+40,s.z+reach,STRUCT);}
      if (Math.hypot(s.x-px,s.y-py,s.z-pz)<6) {const m=crossed(list,px,py,pz,s.x,s.y,s.z);if (m && !cross) cross={m,at:[s.x,s.y,s.z].map(v=>+v.toFixed(1)),v:+s.speed.toFixed(1)};}
      inside ??=insideOf(s.x,s.y,s.z,.35,c=>c.kind==='tree' && c.r<.4);
      if (w.tileAt(s.x,s.z)) low=Math.max(low,under(s.x,s.y,s.z)); // on stand-in terrain the car keeps the road's height a while
      if (deck) { // it must still be on the deck it was put on while over it
        const dk=view.solids.deckAt(s.x,s.z,1e9,{});
        if (dk!==null && deck.last!=null && Math.abs(dk-deck.last)<.5 && py>dk-.5 && s.y<dk-.6) fell+=9; // through it, from above
        deck.last=dk;
      }
      if (!Number.isFinite(s.x+s.y+s.z)) {low=999;break;}
    }
    const note=what=>{if (out.bad.length<40) out.bad.push({who:'car',what,label,fps,start,end:[s.x,s.y,s.z].map(v=>+v.toFixed(1)),cross,inside,low:+low.toFixed(2),fell});};
    if (cross) {out.car.cross++;note('cross');}
    if (inside) {out.car.inside++;note('inside');}
    if (low>.5) {out.car.under++;note('under');}
    if (s.recovered>r0) {out.car.recovered++;note('recovered');}
    if (fell>3) {out.car.deckFalls++;note('deck');}
    await new Promise(r=>setTimeout(r,0));
  }
  const solid=targets.filter(t=>/building|tree|wall|pier|fence|pole|lamp|sign|post|play|prop/.test(t.kind));
  for (let n=0;n<Math.round(runs*.3) && solid.length;n++) {
    const t=pick(solid),a=R()*6.283,far=(t.r ?? 1)+9+R()*8,sx=t.x-Math.cos(a)*far,sz=t.z-Math.sin(a)*far,gy=w.groundAt(sx,sz);
    if (!w.ready(sx,sz) || !gy || gy.surface==='water' || insideOf(sx,gy.y+.6,sz,-1.6) || view.raycast(sx,gy.y+.8,sz,0,1,0,14,{ground:false,posts:false})) continue;
    const v=pick([8,18,30,45,62]);
    hero.place(sx,sz,Math.atan2(Math.cos(a),Math.sin(a)));
    if (w.damage && !g.garage) w.damage=()=>false;
    s.vx=Math.cos(a)*v;s.vz=Math.sin(a)*v;
    await car(`into ${t.kind} ${v}`,2.2,()=>({throttle:1,boost:v>40}));
  }
  const decks=byKind.get('bridge') ?? [];
  for (let n=0;n<Math.min(26,decks.length*2);n++) { // along, across and onto decks
    const t=pick(decks),lane=g.traffic.index.nearest(t.x,t.z,9,l=>!l.isLink && Math.abs((l.points[0][1] ?? 0)-t.y)<6);
    const yaw=lane?Math.atan2(lane.dx,lane.dz)+(n%3===0?1.1:0):R()*6.28,v=pick([6,20,35,55]);
    if (w.colliders(t.x,t.z,3).some(c=>!c.gone && c.y1>t.y+.2 && c.y0<t.y+1 && (c.ring?inRing(c.ring,t.x,t.z) || edge(c.ring,t.x,t.z)<1.6:Math.hypot(c.x-t.x,c.z-t.z)<c.r+1.6))) continue; // on its parapet to begin with
    hero.place(t.x,t.z,yaw,t.y+.3);if (!g.garage) s.y=t.y+.6;
    if (n%4===1) s.y+=6+R()*25;
    s.vx=Math.sin(yaw)*v;s.vz=Math.cos(yaw)*v;
    await car(`deck ${v}`,3,(q,st)=>({throttle:.7,steer:lane && n%3?Math.max(-1,Math.min(1,-2*Math.atan2(Math.sin(yaw-hero.heading()),Math.cos(yaw-hero.heading())))):0}),{deck:{on:true}});
  }
  for (let n=0;n<6;n++) { // long drives over every seam
    const lane=pick(g.traffic.index.list.filter(l=>!l.isLink && l.length>40));
    if (!lane) break;
    const p=lane.points[Math.floor(lane.points.length/2)],q=lane.points[Math.floor(lane.points.length/2)+1] ?? lane.points[0];
    hero.place(p[0],p[2],Math.atan2(q[0]-p[0],q[2]-p[2]),p[1]+.5);
    if (insideOf(p[0],p[1]+.6,p[2],0)) continue; // a lane under a building
    await car('soak',14,(t,st)=>({throttle:st.speed<32?1:.2,steer:Math.sin(t*1.3+n)*.7,handbrake:t%5<.4}));
  }
  view.damage=keep;fs.trace=null;
  const h=g.traffic.index.nearest(c0.x,c0.z,200,l=>!l.isLink);
  if (h) g.spawn(h.x,h.z,Math.atan2(h.dx,h.dz));
  g.setPaused(false);
  return out;
}
const faults={};
try {
  if (arg('at','')) {all.here={at:arg('at').split(',').map(Number)};names.length=0;names.push('here');}
  for (const name of names) {
    const site=all[name];
    if (!site) {console.log('no site',name);continue;}
    const {page,logs}=await openGame(session,site.at,{free:false,settle:240});
    await page.waitForTimeout(2500);
    page.setDefaultTimeout(0);
    if (flag('bodies')) {
      const {out,bad}=await page.evaluate(`(${bodies})(${runs},${JSON.stringify(arg('only',''))})`);
      report[name]=out;
      for (const [who,t] of Object.entries(out)) if (t.runs!==undefined) {
        console.log(name.padEnd(12),who.padEnd(10),JSON.stringify(t));
        for (const [k,v] of Object.entries(t)) if (k!=='runs' && v) faults[`${who}:${k}`]=(faults[`${who}:${k}`] ?? 0)+v;
      }
      console.log('  kinds',JSON.stringify(out.kinds),'waters',JSON.stringify(out.waters ?? {}),'audit',JSON.stringify(out.audit));
      for (const b of bad.slice(0,Number(arg('show','40')))) console.log('  ',JSON.stringify(b));
      for (const l of [...logs].slice(0,4)) console.log('  LOG',l);
      await page.close();
      continue;
    }
    const r=await page.evaluate(`(${torture})(${runs})`);
    report[name]=r;
    console.log(name,'drone',JSON.stringify(r.drone),'car',JSON.stringify(r.car));
    console.log('  kinds',JSON.stringify(r.kinds));
    for (const b of r.bad.slice(0,Number(arg('show','8')))) console.log('  ',JSON.stringify(b));
    for (const l of [...logs].slice(0,4)) console.log('  LOG',l);
    await page.close();
  }
} finally {await session.close();}
if (flag('bodies')) {
  console.log('RANKED',Object.entries(faults).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${v}`).join(', ') || 'no faults');
  await mkdir('work/game',{recursive:true});
  await writeFile(arg('json','work/game/torture-bodies.json'),JSON.stringify({faults,report},null,1));
  process.exit(0);
}
const total={drone:0,car:0,faults:0};
for (const r of Object.values(report)) {total.drone+=r.drone.runs;total.car+=r.car.runs;total.faults+=r.drone.cross+r.drone.inside+r.drone.under+r.drone.recovered+r.car.cross+r.car.inside+r.car.under+r.car.recovered+r.car.deckFalls;}
console.log('TOTAL',JSON.stringify(total));
await mkdir('work/game',{recursive:true});
await writeFile('work/game/torture.json',JSON.stringify(report,null,1));
process.exit(0);

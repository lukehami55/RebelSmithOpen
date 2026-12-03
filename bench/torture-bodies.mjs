// Runs in the page (stringified by game-torture.mjs): walkers, swimmers, every class of vehicle, boats, doors
// and the camera against everything solid, at several speeds. Counts what must never happen.
export async function bodies(runs,only='') {
  const {rebel}=window,g=rebel.game,w=rebel.world,view=g.world,out={},bad=[],wants=k=>!only || only.split(',').includes(k);
  g.actors ??={near:(x,z,r)=>[...g.traffic.near(x,z,r),...g.garage.bodies()],audit:()=>[]};
  const swims=Boolean(g.swim);
  g.swim ??={reset() {},state:{},update:()=>({active:false,factor:1,mode:'dry'})};
  g.setPaused(true);
  const keep=view.damage;
  view.damage=()=>false;
  for (let k=0;k<600;k++) {view.solids.update(g.focus.x,g.focus.z,true);if (!view.solids.pending) break;}
  let seed=11;
  const R=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9E3779B9|0;return (seed>>>0)/4294967296;},pick=l=>l[Math.floor(R()*l.length)];
  let breath=performance.now();
  const rest=async()=>{if (performance.now()-breath>1200) {await new Promise(r=>setTimeout(r,0));breath=performance.now();}};
  const tally=(who,keys)=>out[who] ??=Object.fromEntries(['runs',...keys].map(k=>[k,0]));
  const note=(who,what,extra)=>{out[who][what]++;if (bad.filter(b=>b.who===who && b.what===what).length<5) bad.push({who,what,...extra});};
  const f=v=>+v.toFixed(2);
  // --- what is solid, read from the packets
  const SOLID=/^(bldg(?!Sign|Far|Detail)|concrete(?!Paint)|deck|recSolid|recBuild|waterDock|barrier)/;
  function near(x,z,r,y0,y1) {
    const list=[];
    for (const t of w.tiles.values()) {
      if (t.bounds[2]+20<x-r || t.bounds[0]-20>x+r || t.bounds[3]+20<z-r || t.bounds[1]-20>z+r) continue;
      for (const m of t.packets) {
        if (!m.index || !SOLID.test(m.material) || m.fade) continue;
        const b=m.bounds;
        if (b && (b[0]>x+r || b[3]<x-r || b[1]>y1 || b[4]<y0 || b[2]>z+r || b[5]<z-r)) continue;
        const p=m.position,ix=m.index;
        for (let k=0;k<ix.length;k+=3) {
          const a=ix[k]*3,c=ix[k+1]*3,e=ix[k+2]*3;
          if (Math.max(p[a],p[c],p[e])<x-r || Math.min(p[a],p[c],p[e])>x+r || Math.max(p[a+2],p[c+2],p[e+2])<z-r || Math.min(p[a+2],p[c+2],p[e+2])>z+r || Math.max(p[a+1],p[c+1],p[e+1])<y0 || Math.min(p[a+1],p[c+1],p[e+1])>y1) continue;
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
      const q=1/det,sx=ax-p[a],sy=ay-p[a+1],sz=az-p[a+2],u=q*(sx*hx+sy*hy+sz*hz);
      if (u<0 || u>1) continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=q*(dx*qx+dy*qy+dz*qz);
      if (v<0 || u+v>1) continue;
      const t=q*(e2x*qx+e2y*qy+e2z*qz);
      if (t>=0 && t<=1) return m.material;
    }
    return null;
  }
  const inRing=(ring,x,z)=>{let s=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const a=ring[i],b=ring[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) s=!s;}return s;};
  const edge=(ring,x,z)=>{let best=1e9;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const a=ring[j],b=ring[i],ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz || 1,t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/l));best=Math.min(best,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t));}return best;};
  /** Deepest collider a point is inside of by more than `deep`, between heights. */
  function inside(x,y0,y1,z,deep) {
    for (const c of w.colliders(x,z,3)) {
      if (c.gone || c.kind==='car' || c.y1<y0+.05 || c.y0>y1-.05) continue;
      if (c.type==='cylinder'?Math.hypot(x-c.x,z-c.z)<c.r-deep:inRing(c.ring,x,z) && edge(c.ring,x,z)>deep) return c.kind;
    }
    return null;
  }
  const targets=new Map(),add=(kind,x,y,z,r)=>{if (!targets.has(kind)) targets.set(kind,[]);targets.get(kind).push({kind,x,y,z,r});};
  const c0={...g.focus};
  for (const c of w.colliders(c0.x,c0.z,300)) {
    if (c.gone) continue;
    const x=c.ring?c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length:c.x,z=c.ring?c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length:c.z;
    add(c.kind,x,c.y0,z,c.ring?Math.max(...c.ring.map(p=>Math.hypot(p[0]-x,p[1]-z))):c.r);
  }
  for (const t of w.tiles.values()) {
    if (Math.hypot((t.bounds[0]+t.bounds[2])/2-c0.x,(t.bounds[1]+t.bounds[3])/2-c0.z)>330) continue;
    for (const q of t.instances) if (/^(play|sport|site)\./.test(q.kind)) for (let k=0;k<Math.min(4,q.count);k++) add(q.kind.split('.')[0]+'*',q.data[k*12],q.data[k*12+1],q.data[k*12+2],1.5);
    for (const p of t.meta.waterBodies?.pools ?? []) add('pool',p.ring.reduce((s,q)=>s+q[0],0)/p.ring.length,p.y,p.ring.reduce((s,q)=>s+q[1],0)/p.ring.length,4);
  }
  const kinds=[...targets.keys()];
  out.kinds=Object.fromEntries([...targets].map(([k,l])=>[k,l.length]));
  const floor=(x,z,y)=>view.floorAt(x,z,y);
  const clearAt=(x,z,y,r)=>!inside(x,y+.5,y+1.6,z,-r) && !view.raycast(x,y+1,z,0,1,0,9,{ground:false,posts:false});
  /** A start on open ground some metres from a target, heading at it. */
  function start(t,far,r=.5) {
    for (let k=0;k<8;k++) {
      const a=R()*6.283,d=(t.r ?? 1)+far,x=t.x-Math.sin(a)*d,z=t.z-Math.cos(a)*d,q=w.groundAt(x,z);
      if (!q || q.provisional || Math.abs(q.y-t.y)>9 || view.waterAt(x,z) || !clearAt(x,z,q.y,r)) continue;
      return {x,z,y:q.y,yaw:a};
    }
    return null;
  }

  // --- on foot -----------------------------------------------------------------
  if (wants('walker')) {
    const T=tally('walker',['cross','inside','under','launched','jitter','stuck']),s=g.walker.state,walker=g.walker;
    for (let n=0;n<runs;n++) {
      const t=pick(targets.get(kinds[n%kinds.length])),from=start(t,4+R()*4);
      if (!from) continue;
      const sprint=n%3===0,jumps=n%4===1,fps=pick([30,60]);
      g.swim.reset();walker.place(from.x,from.z,from.y);
      T.runs++;
      const list=near(from.x,from.z,26,from.y-4,from.y+9);
      let cross=null,ins=null,low=0,top=0,moved=0;
      for (let k=0;k<fps*4;k++) {
        const px=s.x,py=s.y,pz=s.z,bodies=g.actors.near(s.x,s.z,9),wiggle=Math.sin(k*.05+n)*.5;
        const input={moveX:wiggle,moveY:1,sprint,jump:jumps && k%40===20,jumpHeld:true},sw=g.swim.update(1/fps,s,input,from.yaw,0,bodies);
        s.factor=sw.active?0:sw.factor;s.swimming=sw.active;
        if (!sw.active) walker.update(1/fps,input,from.yaw,bodies);
        if (!cross && Math.hypot(s.x-px,s.y-py,s.z-pz)<1.5) for (const h of [.75,1.3]) {const m=crossed(list,px,py+h,pz,s.x,s.y+h,s.z);if (m && !sw.active) cross={m,at:[f(s.x),f(s.y),f(s.z)]};}
        ins ??=sw.active?null:inside(s.x,s.y+.55,s.y+1.5,s.z,.02);
        const q=floor(s.x,s.z,s.y);
        if (q) low=Math.max(low,q.y-s.y);
        top=Math.max(top,s.y-py);
        moved+=Math.hypot(s.x-px,s.z-pz);
      }
      const here=[f(s.x),f(s.y),f(s.z)];
      if (cross) note('walker','cross',{kind:t.kind,cross,here});
      if (ins) note('walker','inside',{kind:t.kind,ins,here});
      if (low>.5 && !s.swimming) note('walker','under',{kind:t.kind,low:f(low),here});
      if (top>1.2) note('walker','launched',{kind:t.kind,top:f(top),here});
      const x0=s.x,y0=s.y,z0=s.z;
      let shake=0;
      if (!s.swimming) {
        for (let k=0;k<60;k++) walker.update(1/60,{moveX:0,moveY:0},from.yaw,[]);
        const x1=s.x,y1=s.y,z1=s.z;
        for (let k=0;k<60;k++) {walker.update(1/60,{moveX:0,moveY:0},from.yaw,[]);shake=Math.max(shake,Math.hypot(s.x-x1,s.y-y1,s.z-z1));}
        if (shake>.06) note('walker','jitter',{kind:t.kind,shake:f(shake),here});
        // Some way out of wherever it ended.
        let best=0;
        for (let a=0;a<8;a++) {
          const sx=s.x,sy=s.y,sz=s.z,saved={...s};
          for (let k=0;k<45;k++) walker.update(1/60,{moveX:0,moveY:1,jump:k===12},a*.785,[]);
          best=Math.max(best,Math.hypot(s.x-sx,s.z-sz));
          void sy;Object.assign(s,saved);
        }
        if (best<.6) note('walker','stuck',{kind:t.kind,best:f(best),here});
      }
      void x0;void y0;void z0;
      await rest();
    }
  }

  // --- in the water ---------------------------------------------------------------
  if (wants('swimmer') && swims) {
    const T=tally('swimmer',['under','above','inside','lost','launched','never','stranded']),s=g.walker.state,spots=[];
    for (let r=6;r<330 && spots.length<400;r+=7) for (let a=0;a<6.283;a+=9/r) {
      const x=c0.x+Math.cos(a)*r,z=c0.z+Math.sin(a)*r,q=view.waterAt(x,z);
      if (q && q.depth>.2 && w.tileAt(x,z) && !inside(x,q.y-1.2,q.y+.2,z,-.35)) spots.push({x,z,q});
    }
    for (const t of w.tiles.values()) for (const p of t.meta.waterBodies?.pools ?? []) {const x=p.ring.reduce((v,q)=>v+q[0],0)/p.ring.length,z=p.ring.reduce((v,q)=>v+q[1],0)/p.ring.length,q=view.waterAt(x,z);if (q) spots.push({x,z,q,pool:true});}
    const waters={};
    for (const p of spots) waters[p.q.kind]=(waters[p.q.kind] ?? 0)+1;
    out.waters=waters;
    for (let n=0;n<runs && spots.length;n++) {
      const p=n%5===0 && spots.some(q=>q.pool)?pick(spots.filter(q=>q.pool)):pick(spots),fps=pick([20,60]),yaw=R()*6.283,over=view.floorAt(p.x,p.z,p.q.y+5);
      if (over && over.y>p.q.y+1) continue; // a deck overhead
      g.swim.reset();g.walker.place(p.x,p.z,p.q.y-p.q.depth);
      Object.assign(s,{y:p.q.y+(n%3===0?4:-Math.min(1.4,p.q.depth)),vx:0,vy:n%3===0?-4:0,vz:0,grounded:false});
      T.runs++;
      let low=0,high=0,ins=null,swam=0,lost=0,top=0,ended='',lag0=0;
      const trail=[];
      for (let k=0;k<fps*9;k++) {
        const px=s.x,py=s.y,pz=s.z,t=k/fps,bodies=g.actors.near(s.x,s.z,9);
        const input={moveX:Math.sin(t*.9+n)*.6,moveY:t>7?0:1,sprint:n%4===0,crouch:t>2 && t<4 && n%2===0,jump:n%6===5 && k%50===0},sw=g.swim.update(1/fps,s,input,yaw+Math.sin(t*.4)*.8,n%2?Math.sin(t)*.7:0,bodies);
        s.factor=sw.active?0:sw.factor;s.swimming=sw.active;
        if (!sw.active) g.walker.update(1/fps,input,yaw,bodies); else swam++;
        const q=view.waterAt(s.x,s.z),bed=q?q.y-q.depth:floor(s.x,s.z,s.y+1)?.y;
        if (bed!=null && Math.abs((floor(s.x,s.z,s.y+1)?.y ?? bed)-bed)<6) low=Math.max(low,bed-(s.y+(sw.active?.95:0)));
        if (sw.active && !sw.hoist && q && t>1.5) high=Math.max(high,s.y+.95-q.y);
        ins ??=sw.active && !sw.hoist?inside(s.x,s.y+.85,s.y+1.0,s.z,.12):null;
        if (q && q.depth>1.6 && !sw.active && s.y<q.y-2.2 && t>2) lost++;
        const go=Math.hypot(s.x-px,s.y+(s.lag ?? 0)-py-lag0,s.z-pz)*fps;
        lag0=s.lag ?? 0;
        if (!trail.held) {trail.push([f(t),f(s.x),f(s.y),f(s.z),sw.mode[0]+(sw.sub?'s':'')+(sw.hoist?'h':''),q?f(q.depth):null,bed!=null?f(bed):null]);if (trail.length>4) trail.shift();if (low>.45 || t>1 && go>16) trail.held=true;}
        if (t>1) top=Math.max(top,go);
        ended=sw.mode;
      }
      const here=[f(s.x),f(s.y),f(s.z)],x={water:p.q.kind,depth:f(p.q.depth),here,ended,...(trail.held?{trail:trail.map(q=>q.join(' '))}:{})};
      if (low>.45) note('swimmer','under',{...x,low:f(low)});
      if (high>.75) note('swimmer','above',{...x,high:f(high)});
      if (ins) note('swimmer','inside',{...x,ins});
      if (lost>fps) note('swimmer','lost',x);
      if (top>16) note('swimmer','launched',{...x,top:f(top)});
      if (p.q.depth>1.5 && !swam) note('swimmer','never',x);
      if (ended!=='dry') { // can always get out: toward the nearest dry ground or ledge
        let best=1e9,ux=0,uz=0;
        for (let r=1;r<140 && best>1e8;r+=2) for (let a=0;a<6.283;a+=.3) {const X=s.x+Math.sin(a)*r,Z=s.z+Math.cos(a)*r,q=view.waterAt(X,Z),G=w.groundAt(X,Z,(p.q.y ?? 0)+2);if (!q && G && !G.provisional && Math.abs(G.y-p.q.y)<1.2) {best=r;ux=X;uz=Z;break;}}
        if (best<70) {
          let got=false;
          for (let k=0;k<60*(best/1.2+14) && !got;k++) {
            const yaw2=Math.atan2(ux-s.x,uz-s.z)+(k%420>300?Math.sin(k*.03)*.9:0),bodies=g.actors.near(s.x,s.z,8),input={moveX:0,moveY:1,jump:k%90===80},sw=g.swim.update(1/60,s,input,yaw2,0,bodies);
            s.factor=sw.active?0:sw.factor;s.swimming=sw.active;
            if (!sw.active) g.walker.update(1/60,input,yaw2,bodies);
            got=sw.mode==='dry' && s.grounded;
            if (k%600===599) await rest();
          }
          if (!got) note('swimmer','stranded',{...x,gap:best,here:[f(s.x),f(s.y),f(s.z)],to:[f(ux),f(uz)]});
        }
      }
      await rest();
    }
  }

  // --- wheels -------------------------------------------------------------------
  if (wants('vehicles')) for (const type of ['sedan','suv','pickup','hatch','van','truck','hero']) {
    const T=tally(type,['cross','inside','under','launched','jitter','stuck','over']),lane0=g.traffic.index.nearest(c0.x,c0.z,200,l=>!l.isLink);
    if (!lane0) break;
    let v=g.garage.hero;
    if (type!=='hero') {
      const entry=g.fleet.add({type,x:lane0.x,y:lane0.y,z:lane0.z,yaw:0});
      v=g.garage.claim(g.traffic.receive({entry,type,x:lane0.x,y:lane0.y,z:lane0.z,yaw:0}));
    }
    const s=v.state,n0=Math.round(runs*.22);
    for (let n=0;n<n0;n++) {
      const t=pick(targets.get(kinds[n%kinds.length])),from=start(t,v.spec.length/2+6+R()*8,v.spec.width*.6+.5);
      if (!from) continue;
      const speed=pick([4,10,18,30,45]),fps=pick([30,60]);
      v.repair();v.place(from.x,from.z,from.yaw,from.y+.4);
      for (let k=0;k<20;k++) v.update(1/60,{brake:1},true,[]);
      s.vx=Math.sin(from.yaw)*speed;s.vz=Math.cos(from.yaw)*speed;
      T.runs++;
      const reach=24+speed*2.4,list=near(from.x,from.z,reach,from.y-6,from.y+12);
      let cross=null,ins=null,low=0,high=0,over=0;
      for (let k=0;k<fps*2.4;k++) {
        const px=s.x,py=s.y,pz=s.z;
        v.health=100;
        v.update(1/fps,{throttle:1,steer:Math.sin(k*.04+n)*.3},true,[]);
        if (!cross && Math.hypot(s.x-px,s.z-pz)<5) {const m=crossed(list,px,py+.1,pz,s.x,s.y+.1,s.z);if (m) cross={m,at:[f(s.x),f(s.y),f(s.z)],v:f(s.speed)};}
        ins ??=inside(s.x,s.y+.1,s.y+.5,s.z,.45);
        const q=floor(s.x,s.z,s.y);
        if (q && !q.provisional) {low=Math.max(low,q.y-(s.y-v.spec.cg));high=Math.max(high,s.y-v.spec.cg-q.y);}
      }
      const x={kind:t.kind,speed,here:[f(s.x),f(s.y),f(s.z)]};
      if (cross) note(type,'cross',{...x,cross});
      if (ins) note(type,'inside',{...x,ins});
      if (low>.55) note(type,'under',{...x,low:f(low)});
      if (high>7) note(type,'launched',{...x,high:f(high)});
      for (let k=0;k<420;k++) v.update(1/60,{brake:1},true,[]);
      if (s.upY<.2) over=1;
      if (over) note(type,'over',x);
      const at=[s.x,s.y,s.z];
      let shake=0;
      for (let k=0;k<60;k++) {v.update(1/60,{brake:1},true,[]);shake=Math.max(shake,Math.hypot(s.x-at[0],s.y-at[1],s.z-at[2]));}
      if (shake>.08 && s.grounded>2 && !view.waterAt(s.x,s.z)) note(type,'jitter',{...x,shake:f(shake),to:[f(s.x),f(s.y),f(s.z)],from:at.map(f)});
      if (!over && !view.waterAt(s.x,s.z)) {
        let best=0;
        for (const dir of [-1,1]) for (const steer of [0,.9,-.9]) {const a=[s.x,s.z];for (let k=0;k<110;k++) v.update(1/60,{throttle:dir,steer},true,[]);best=Math.max(best,Math.hypot(s.x-a[0],s.z-a[1]));if (best>1.5) break;}
        if (best<.8) note(type,'stuck',{...x,best:f(best)});
      }
      await rest();
    }
    if (type!=='hero') {v.place(lane0.x,lane0.z,0);g.garage.release(v);}
  }

  // --- hulls ----------------------------------------------------------------------
  if (wants('boats') && g.boats.create) {
    const water=[];
    for (let r=10;r<420 && water.length<300;r+=12) for (let a=0;a<6.283;a+=12/r) {const x=c0.x+Math.cos(a)*r,z=c0.z+Math.sin(a)*r,q=view.waterAt(x,z);if (q && q.depth>1.1 && !q.pool && w.tileAt(x,z) && !inside(x,q.y-.3,q.y+1,z,-3)) water.push({x,z,q});}
    const solid=[];
    for (const t of w.tiles.values()) for (const c of t.colliders) if (!c.gone && /dock|pier|boat|wall|fence|abutment/.test(c.kind)) {const x=c.ring?c.ring[0][0]:c.x,z=c.ring?c.ring[0][1]:c.z;if (Math.hypot(x-c0.x,z-c0.z)<380) solid.push({x,z,kind:c.kind});}
    for (const kind of ['runabout','pontoon','fishing','rowboat','sailboat','cruiser','jetski','kayak','canoe','paddleboard']) {
      if (!water.length) break;
      const T=tally(kind,['ashore','inside','through','sank','launched','stuck','level']);
      for (let n=0;n<Math.round(runs*.16);n++) {
        const p=pick(water),near_=solid.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<60),aim=near_.length && n%2?pick(near_):null,yaw=aim?Math.atan2(aim.x-p.x,aim.z-p.z):R()*6.283;
        const boat=g.boats.create('boat.'+kind,[p.x,p.q.y,p.z,yaw,1,1,1,0,1,1,1,1]);
        if (!boat || !boat.hull.floats()) {if (boat) {boat.damage(1e4);boat.state.x=1e6;}g.boats.list.splice(g.boats.list.indexOf(boat),1);if (boat) boat.look.used[boat.slot]=null;continue;}
        const b=boat.hull.state,other=n%3===0?g.boats.create('boat.fishing',[p.x+Math.sin(yaw)*26,p.q.y,p.z+Math.cos(yaw)*26,yaw+1.1,1,1,1,0,1,1,1,1]):null;
        T.runs++;
        let ins=null,through=0,level=0,top=0,ashore=0,x0=b.x,z0=b.z;
        const fps=pick([20,60]);
        for (let k=0;k<fps*9;k++) {
          const px=b.x,pz=b.z,others=g.actors.near(b.x,b.z,9,{except:boat.body});
          boat.step(1/fps,{throttle:1,boost:n%2===0,steer:Math.sin(k/fps*.7+n)*.5},true,others);
          if (other) {other.step(1/fps,{},false,g.actors.near(other.state.x,other.state.z,9,{except:other.body}));if (Math.hypot(b.x-other.hull.state.x,b.z-other.hull.state.z)<(boat.spec.width+other.spec.width)*.36) through++;}
          ins ??=inside(b.x,b.y+.1,b.y+.6,b.z,.3);
          const q=view.waterAt(b.x,b.z);
          if (!q && w.tileAt(b.x,b.z)) ashore++;
          if (q) level=Math.max(level,Math.abs(b.y-q.y));
          top=Math.max(top,Math.hypot(b.x-px,b.z-pz)*fps);
        }
        const x={here:[f(b.x),f(b.y),f(b.z)],aim:aim?.kind};
        if (ins) note(kind,'inside',{...x,ins});
        if (through) note(kind,'through',x);
        if (ashore>fps*.3) note(kind,'ashore',x);
        if (level>1.2) note(kind,'level',{...x,level:f(level)});
        if (top>30) note(kind,'launched',{...x,top:f(top)});
        void x0;void z0;
        // Out again, forward or astern.
        let best=0;
        for (const dir of [-1,1]) for (const steer of [0,.9,-.9]) {const a=[b.x,b.z];for (let k=0;k<240;k++) boat.step(1/60,{throttle:dir,steer},true,g.actors.near(b.x,b.z,9,{except:boat.body}));best=Math.max(best,Math.hypot(b.x-a[0],b.z-a[1]));if (best>1) break;}
        if (best<.35) note(kind,'stuck',{...x,best:f(best)});
        for (const q of [boat,other]) if (q) {q.look.used[q.slot]=null;g.boats.list.splice(g.boats.list.indexOf(q),1);}
        await rest();
      }
    }
    for (const b of g.boats.list) b.tied=b.tied;
  }

  // --- doors: where one gets out -----------------------------------------------------
  if (wants('doors')) {
    const T=tally('doors',['inside','wall','drop','water','pinned']),h=g.garage.hero,s=h.state;
    g.setPaused(false);
    for (let n=0;n<runs*.4;n++) {
      const t=pick(targets.get(kinds[n%kinds.length])),from=start(t,.2+R()*1.6,1.2);
      if (!from) continue;
      if (g.mode!=='drive') g.setMode('drive');
      for (let k=0;k<70;k++) g.update(1/30,g.state().time+1/30);
      if (g.mode!=='drive' || g.person!=='car') {g.spawn(c0.x,c0.z,0);continue;}
      g.garage.use(h);h.repair();h.place(from.x,from.z,from.yaw+(n%2?1.57:0),from.y+.4);
      for (let k=0;k<25;k++) h.update(1/60,{brake:1},true,[]);
      s.vx=s.vz=0;
      const before=[s.x,s.y,s.z];
      if (!g.setMode('walk')) continue;
      T.runs++;
      const p=g.walker.state,at=[p.x,p.y,p.z],x={kind:t.kind,car:before.map(f),here:at.map(f)};
      const ins=inside(at[0],at[1]+.5,at[1]+1.5,at[2],.05);
      if (ins) note('doors','inside',{...x,ins});
      const list=near(before[0],before[2],8,before[1]-2,before[1]+5);
      if (p.grounded && crossed(list,before[0],at[1]+1,before[2],at[0],at[1]+1,at[2])) note('doors','wall',x);
      const q=floor(at[0],at[2],at[1]+.4);
      if (p.grounded && q && at[1]-q.y>1.2) note('doors','drop',x);
      const wet=view.waterAt(at[0],at[2]);
      if (wet && wet.y-at[1]>1 && !view.waterAt(before[0],before[2])) note('doors','water',x);
      for (let k=0;k<80;k++) g.update(1/30,g.state().time+1/30);
      if (Math.hypot(p.x-at[0],p.z-at[2])>2.5) note('doors','pinned',{...x,now:[f(p.x),f(p.y),f(p.z)]});
      await rest();
    }
    g.setPaused(true);
  }

  // --- the eye -----------------------------------------------------------------------
  if (wants('camera')) {
    const T=tally('camera',['wall','ground','inside']),rig=g.rig,cam=rebel.camera,s=g.walker.state,h=g.garage.hero;
    const modes=[['walk','third'],['drive','chase'],['fly','']];
    for (let n=0;n<runs;n++) {
      const t=pick(targets.get(kinds[n%kinds.length])),from=start(t,.4+R()*2.5,.5);
      if (!from) continue;
      const [mode,v]=modes[n%3];
      if (v) rig.setView(v);
      if (mode==='walk') {g.walker.place(from.x,from.z,from.y);s.swimming=false;s.swim=null;} else if (mode==='drive') {h.place(from.x,from.z,from.yaw,from.y+.4);for (let k=0;k<12;k++) h.update(1/60,{brake:1},true,[]);} else g.drone.place(from.x,from.y+1.2+R()*3,from.z,from.yaw);
      rig.setMode(mode,{yaw:R()*6.283,time:.01});
      T.runs++;
      let wall=null,ground=null,ins=null;
      const c=mode==='walk'?s:mode==='drive'?h.state:g.drone.state;
      for (let k=0;k<90;k++) {
        rig.turn(Math.sin(k*.11+n)*.07,Math.cos(k*.07+n)*.02);
        rig.update(1/60,{vehicle:h,walker:g.walker,drone:g.drone,input:{}});
        if (k<20) continue;
        const y=c.y+(mode==='walk'?1.5:mode==='drive'?.9:.2),list=k%10===0?near(c.x,c.z,9,c.y-3,c.y+9):null,p=cam.position;
        if (list && !wall) {const m=crossed(list,c.x,y,c.z,p.x,p.y,p.z);if (m) wall=m;}
        const q=w.groundAt(p.x,p.z,p.y+.5);
        if (q && p.y<q.y+.05 && q.y-p.y<6) ground=f(q.y-p.y);
        if (k%10===0) ins ??=inside(p.x,p.y-.05,p.y+.05,p.z,.25);
      }
      const x={mode,kind:t.kind,at:[f(c.x),f(c.y),f(c.z)],eye:[f(cam.position.x),f(cam.position.y),f(cam.position.z)]};
      if (wall) note('camera','wall',{...x,wall});
      if (ground!==null) note('camera','ground',{...x,ground});
      if (ins && ins!=='tree') note('camera','inside',{...x,ins});
      await rest();
    }
  }
  view.damage=keep;
  out.audit=g.actors.audit(c0.x,c0.z,400);
  const h=g.traffic.index.nearest(c0.x,c0.z,200,l=>!l.isLink);
  if (h) g.spawn(h.x,h.z,Math.atan2(h.dx,h.dz));
  g.setPaused(false);
  return {out,bad};
}

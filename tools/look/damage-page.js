// Runs inside the page: exact stepping of the game, weapons fired from code, and the damage audit.
// Nothing here calls the game's own support code: what it finds it finds by looking at what is drawn.
export function installDamage() {
  const r=window.rebel,T=r.THREE,g=r.game,S=12,D=window.damage={};
  let clock=performance.now()/1000;
  const SOFT=/^(veg:|car\.|light|glow|halo|pool\.light|shadow|decal|water|lily|reed|bird|fish|butterfly|squirrel|animal|wildlife|people?\.)/;
  /** Advance the game by seconds, at 30 steps a second, camera untouched. */
  D.sim=seconds=>{
    for (let n=Math.max(1,Math.round(seconds*30));n--;) {const t=performance.now();g.setPaused(false);g.update(1/30,clock+=1/30);g.setPaused(true);D.times.push(performance.now()-t);}
  };
  D.times=[];
  /** Camera at a point looking at another, then draw. */
  D.view=(from,to)=>{
    const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
    Object.assign(r.free,{on:true,x:from[0],y:from[1],z:from[2],yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))});
    r.camera.position.set(...from);r.camera.rotation.set(r.free.pitch,r.free.yaw,0,'YXZ');r.camera.updateMatrixWorld();
    g.effects.update(0,r.camera);
    r.instancer.update(r.camera);
    r.draw();
  };
  D.ground=(x,z)=>r.world.groundAt(x,z)?.y ?? 0;
  const trace=(a,b)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=g.world.raycast(a[0],a[1],a[2],(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l,l+2,{ground:true});
    // As the game's own shots do (combat/trace.js): tall pieces by their box.
    const e=[a[0]+(b[0]-a[0])/l*(l+2),a[1]+(b[1]-a[1])/l*(l+2),a[2]+(b[2]-a[2])/l*(l+2)],q={},t=g.world.pieceHit?.(a[0],a[1],a[2],e[0],e[1],e[2],h?h.t/(l+2):1,q) ?? -1;
    if (t>=0) return {t:t*(l+2),x:a[0]+(e[0]-a[0])*t,y:a[1]+(e[1]-a[1])*t,z:a[2]+(e[2]-a[2])*t,nx:q.nx,ny:q.ny,nz:q.nz,kind:q.kind};
    return h;
  };
  /** A rocket or strike that flies from a to b and goes off at the first thing in the way. */
  D.rocket=(a,b,big=false)=>{
    const h=trace(a,b),p=h ?? {x:b[0],y:b[1],z:b[2],nx:0,ny:1,nz:0,kind:'ground'};
    const x=p.x+(p.nx ?? 0)*.1,y=p.y+(p.ny ?? 1)*.1,z=p.z+(p.nz ?? 0)*.1;
    g.effects.explosion(x,y,z,big?9:5,{kind:h && h.kind!=='ground'?'building':'ground',surface:h?.surface,nx:p.nx ?? 0,ny:p.ny ?? 1,nz:p.nz ?? 0});
    g.combat.blast(x,y,z,big?{radius:23,power:535}:{radius:8.5,power:225},big?'strike':'rocket',{hit:h});
    return h?{kind:h.kind,x,y,z}:null;
  };
  /** n rifle rounds from a toward b. */
  D.shots=(a,b,n=30)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l];
    let last=null;
    for (let k=0;k<n;k++) {
      const h=g.world.raycast(a[0],a[1],a[2],d[0],d[1],d[2],l+4,{ground:true,sheer:false});
      if (!h) break;
      last=h.kind;
      if (h.collider || h.instance || h.triangle) g.world.damage({weapon:'bullet',collider:h.collider ?? null,hit:h,x:h.x,y:h.y,z:h.z,nx:h.nx,ny:h.ny,nz:h.nz,material:h.material,amount:19,dx:d[0],dy:d[1],dz:d[2]});
    }
    return last;
  };

  // --- what stands here --------------------------------------------------------------
  const protoBox=kind=>{
    const p=r.instancer.prototypes[kind];
    if (!p) return null;
    const b=new T.Box3();
    for (const part of p.parts ?? [p]) {part.geometry.computeBoundingBox();b.union(part.geometry.boundingBox);}
    return b;
  };
  const instBox=(kind,d,o)=>{
    const b=protoBox(kind);
    if (!b) return null;
    const c=Math.cos(d[o+3]),s=Math.sin(d[o+3]),out=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for (const x of [b.min.x,b.max.x]) for (const y of [b.min.y,b.max.y]) for (const z of [b.min.z,b.max.z]) {
      const X=x*d[o+4],Y=y*d[o+5],Z=z*d[o+6],p=[d[o]+X*c+Z*s,d[o+1]+Y,d[o+2]-X*s+Z*c];
      for (let k=0;k<3;k++) {out[k]=Math.min(out[k],p[k]);out[k+3]=Math.max(out[k+3],p[k]);}
    }
    return out;
  };
  const centre=c=>c.type==='cylinder'?[c.x,c.z]:c.ring.reduce((s,[x,z])=>[s[0]+x/c.ring.length,s[1]+z/c.ring.length],[0,0]);
  /** Connected groups of triangles of a packet inside a box: [{packet,tris,box}]. */
  function islands(packet,box) {
    const p=packet.position,ix=packet.index,b=packet.bounds;
    if (b && (b[0]>box[3] || b[3]<box[0] || b[1]>box[4] || b[4]<box[1] || b[2]>box[5] || b[5]<box[2])) return [];
    const parent=[],find=i=>{while (parent[i]!==i) i=parent[i]=parent[parent[i]];return i;},at=new Map(),tris=[];
    for (let t=0;t<ix.length/3;t++) {
      const a=ix[t*3]*3,c=ix[t*3+1]*3,e=ix[t*3+2]*3;
      if (a===c) continue;
      if (Math.min(p[a],p[c],p[e])>box[3] || Math.max(p[a],p[c],p[e])<box[0] || Math.min(p[a+2],p[c+2],p[e+2])>box[5] || Math.max(p[a+2],p[c+2],p[e+2])<box[2] || Math.min(p[a+1],p[c+1],p[e+1])>box[4] || Math.max(p[a+1],p[c+1],p[e+1])<box[1]) continue;
      const n=tris.length;
      tris.push(t);parent.push(n);
      for (const v of [a,c,e]) {
        const key=`${Math.round(p[v]*50)},${Math.round(p[v+1]*50)},${Math.round(p[v+2]*50)}`,o=at.get(key);
        if (o===undefined) at.set(key,n); else parent[find(n)]=find(o);
      }
    }
    const out=new Map();
    tris.forEach((t,n)=>{
      const k=find(n);
      let q=out.get(k);
      if (!q) out.set(k,q={packet,tris:[],box:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]});
      q.tris.push(t);
      for (let i=0;i<3;i++) {const v=ix[t*3+i]*3;for (let a=0;a<3;a++) {q.box[a]=Math.min(q.box[a],p[v+a]);q.box[a+3]=Math.max(q.box[a+3],p[v+a]);}}
    });
    return [...out.values()];
  }
  const LOOSE=/^(rec|yard|dock|boat|rail|prop|bldg|street|rural|rooftop|industry|waterD|deck|concrete)/,NOTBODY=/Paint|Surface|Sign$|bldgFar|poolShell|recPool|ballast/;
  /** Pieces near a point that nothing holds up: [{what,y,above}]. Touching boxes hold each other; the ground holds what reaches it. */
  D.floating=(x,z,reach=14,y0=-Infinity,y1=Infinity)=>{
    const nodes=[],box=[x-reach,y0,z-reach,x+reach,y1,z+reach];
    for (const t of r.world.tiles.values()) {
      if (t.bounds[0]>x+reach+10 || t.bounds[2]<x-reach-10 || t.bounds[1]>z+reach+10 || t.bounds[3]<z-reach-10) continue;
      for (const p of r.instancer.tiles.get(t.key) ?? []) {
        if (SOFT.test(p.kind) || p.kind==='wire' || /signal\.head|light|cover/.test(p.kind)) continue;
        for (let k=0;k<p.count;k++) {
          const o=k*S;
          if (Math.abs(p.data[o]-x)>reach || Math.abs(p.data[o+2]-z)>reach || !p.data[o+5]) continue;
          const b=instBox(p.kind,p.data,o);
          if (b) nodes.push({what:p.kind,box:b});
        }
      }
      for (const m of t.group.children) {
        const p=m.userData.packet;
        if (!p?.index?.length || !LOOSE.test(p.material) || NOTBODY.test(p.material)) continue;
        for (const q of islands(p,box)) nodes.push({what:p.material+' ('+q.tris.length+')',box:q.box});
      }
    }
    for (const o of r.scene.children) if (o.isInstancedMesh && /^(fallen|loose)/.test(o.name) && o.visible) { // things that fell whole
      const m=new T.Matrix4(),b=new T.Box3(),q=new T.Box3();
      o.geometry.computeBoundingBox();b.copy(o.geometry.boundingBox);
      for (let k=0;k<o.count;k++) {
        o.getMatrixAt(k,m);
        if (!m.elements[0] && !m.elements[1] && !m.elements[2]) continue;
        // Oriented: the lowest true vertex, not the lowest box corner.
        const p=o.geometry.attributes.position,v=new T.Vector3();
        q.makeEmpty();
        for (let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/400))) q.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(m));
        if (q.min.x>x+reach || q.max.x<x-reach || q.min.z>z+reach || q.max.z<z-reach) continue;
        nodes.push({what:o.name,box:[q.min.x,q.min.y,q.min.z,q.max.x,q.max.y,q.max.z],fallen:true});
      }
    }
    const held=nodes.map(n=>{
      const b=n.box;
      for (const [u,v] of [[.5,.5],[0,0],[1,0],[0,1],[1,1]]) {
        const gx=b[0]+(b[3]-b[0])*u,gz=b[2]+(b[5]-b[2])*v,gr=r.world.groundAt(gx,gz,b[1]+1.2);
        if (gr && b[1]<gr.y+.35+(n.fallen && g.destruct.heap?g.destruct.heap.depth(gx,gz)+.3:0)) return true; // debris lies on debris
      }
      // Standing on something solid that is not in this list: a wall, a heap.
      return r.world.colliders((b[0]+b[3])/2,(b[2]+b[5])/2,.6).some(c=>!c.gone && c.kind!=='car' && c.y0<b[1]+.3 && c.y1>b[1]-.35 && (c.kind==='building' || c.kind==='rubble' || c.kind==='dock' || c.kind==='deck' || c.kind==='wall'));
    });
    const gap=.22,touch=(a,b)=>a[0]<b[3]+gap && a[3]>b[0]-gap && a[1]<b[4]+gap && a[4]>b[1]-gap && a[2]<b[5]+gap && a[5]>b[2]-gap,queue=nodes.map((n,i)=>held[i]?i:-1).filter(i=>i>=0);
    while (queue.length) {
      const i=queue.pop();
      nodes.forEach((n,j)=>{if (!held[j] && touch(nodes[i].box,n.box)) {held[j]=true;queue.push(j);}});
    }
    const out=[];
    nodes.forEach((n,i)=>{if (!held[i]) out.push({what:n.what,x:+((n.box[0]+n.box[3])/2).toFixed(1),z:+((n.box[2]+n.box[5])/2).toFixed(1),y:+n.box[1].toFixed(2),above:+(n.box[1]-D.ground((n.box[0]+n.box[3])/2,(n.box[2]+n.box[5])/2)).toFixed(2)});});
    return out;
  };

  // --- every class of object -----------------------------------------------------------
  /** Specimens near the middle: {class: [{x,y,z,kind,how,collider?,packet?,o?}]}. */
  D.classes=(reach=420)=>{
    const out=new Map(),add=(name,q)=>{if (!out.has(name)) out.set(name,[]);out.get(name).push(q);};
    for (const t of r.world.tiles.values()) {
      if (Math.hypot((t.bounds[0]+t.bounds[2])/2,(t.bounds[1]+t.bounds[3])/2)>reach) continue;
      for (const c of t.colliders) {
        if (c.gone) continue;
        const [x,z]=centre(c);
        add(`body ${c.kind ?? 'building'}${c.instance?' '+c.instance.kind:''}${/^(building|fence)$/.test(c.kind)?' '+(c.material ?? ''):''}`,{x,y:(Math.max(c.y0,D.ground(x,z))+c.y1)/2,z,how:'collider',id:c.id,top:c.y1});
      }
      for (const p of t.instances ?? []) if ((!SOFT.test(p.kind) || /^veg:/.test(p.kind))) for (let k=0;k<p.count;k++) {
        const o=k*S,d=p.data;
        if (!d[o+5]) continue;
        const b=/^veg:/.test(p.kind)?null:instBox(p.kind,d,o);
        add(`piece ${p.kind}`,{x:b?(b[0]+b[3])/2:d[o],y:b?(b[1]+b[4])/2:d[o+1]+1,z:b?(b[2]+b[5])/2:d[o+2],how:'instance',kind:p.kind,at:[d[o],d[o+1],d[o+2]]});
      }
      for (const p of t.packets ?? []) if (LOOSE.test(p.material) && !NOTBODY.test(p.material) && p.index.length) {
        const step=Math.max(1,Math.floor(p.index.length/3/8));
        for (let q=0;q<p.index.length/3;q+=step) {
          const a=p.index[q*3]*3,b=p.index[q*3+1]*3,e=p.index[q*3+2]*3;
          if (a===b) continue;
          add(`mesh ${p.material}`,{x:(p.position[a]+p.position[b]+p.position[e])/3,y:(p.position[a+1]+p.position[b+1]+p.position[e+1])/3,z:(p.position[a+2]+p.position[b+2]+p.position[e+2])/3,how:'mesh',mat:p.material,tri:q,packet:p});
        }
      }
    }
    return out;
  };
  /** Is anything at all drawn where a collider says there is a body? */
  function drawnIn(t,c,b) {
    for (const p of r.instancer.tiles.get(t.key) ?? []) for (let k=0;k<p.count;k++) {const o=k*S,d=p.data;if (!d[o+5]) continue;if (d[o]>b[0]-.6 && d[o]<b[2]+.6 && d[o+2]>b[1]-.6 && d[o+2]<b[3]+.6) return true;}
    for (const m of t.group.children) {
      const p=m.userData.packet;
      if (!p?.index?.length || !LOOSE.test(p.material)) continue;
      for (let q=0;q<p.index.length;q+=3) {const a=p.index[q]*3;if (p.index[q]!==p.index[q+1] && p.position[a]>b[0]-.3 && p.position[a]<b[2]+.3 && p.position[a+2]>b[1]-.3 && p.position[a+2]<b[3]+.3 && p.position[a+1]>c.y0-.3 && p.position[a+1]<c.y1+.5) return true;}
    }
    return false;
  }
  /** What is drawn and solid round a point, as a fingerprint to compare with later. */
  D.census=(x,y,z,reach=2.2)=>{
    let pieces=0,tris=0,bodies=0,tone=0,empty=0;
    for (const t of r.world.tiles.values()) {
      if (t.bounds[0]>x+60 || t.bounds[2]<x-60 || t.bounds[1]>z+60 || t.bounds[3]<z-60) continue;
      for (const p of [...(r.instancer.tiles.get(t.key) ?? []),...r.plants.cells.filter(c=>c.tile===t.key)]) for (let k=0;k<p.count;k++) {const o=k*S,d=p.data;if (d[o+5] && Math.hypot(d[o]-x,d[o+2]-z)<reach) {pieces++;tone+=d[o+8]+d[o+9]+d[o+10];}}
      for (const c of t.colliders) if (!c.gone && c.kind!=='rubble') {const b=c.type==='cylinder'?[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r]:c.ring.reduce((q,[u,v])=>[Math.min(q[0],u),Math.min(q[1],v),Math.max(q[2],u),Math.max(q[3],v)],[1e9,1e9,-1e9,-1e9]);if (b[0]<x+reach*.5 && b[2]>x-reach*.5 && b[1]<z+reach*.5 && b[3]>z-reach*.5 && c.y0<y+reach && c.y1>y-reach) {bodies++;if (!/^(building|tree|saguaro|wall|pier|abutment|rock|car|rubble|deck|porch|post|steps|poolwall|tank|roof|canopy)$/.test(c.kind ?? 'building') && !c.leaning && !drawnIn(t,c,b)) empty++;}}
      for (const m of t.group.children) {
        const p=m.userData.packet;
        if (!p?.index?.length || !LOOSE.test(p.material)) continue;
        const b=p.bounds;
        if (b && (b[0]>x+reach || b[3]<x-reach || b[2]>z+reach || b[5]<z-reach)) continue;
        for (let q=0;q<p.index.length;q+=3) {const a=p.index[q]*3;if (p.index[q]!==p.index[q+1] && Math.abs(p.position[a]-x)<reach && Math.abs(p.position[a+2]-z)<reach && Math.abs(p.position[a+1]-y)<reach+1) tris++;}
      }
    }
    return {pieces,tris,bodies,empty,tone:+tone.toFixed(2),health:D.health(x,z)};
  };
  D.health=(x,z)=>{let h=0;for (const c of r.world.colliders(x,z,1)) h+=c.health ?? 0;const s=g.destruct.state();return +(h+s.gone*1000+s.holes*10+s.fires+(s.hurt ?? 0)).toFixed(1);};
  const same=(a,b)=>a.pieces===b.pieces && a.tris===b.tris && a.bodies===b.bodies;
  D.listen=()=>{const heard=[];const off=g.events.on('*',(type,e)=>{if (/crash|collapse|glass|thump|boom|impact|crackle|break/.test(type)) heard.push(type);});return {heard,off};};

  const spots=[[1,0],[0,1],[-1,0],[0,-1],[.7,.7],[-.7,.7]];
  /** One weapon on one specimen. */
  D.test=(q,weapon)=>{
    const before=D.census(q.x,q.y,q.z),hung=new Set(D.floating(q.x,q.z,12).map(f=>f.what+f.x+f.z)),ear=D.listen(),gr=D.ground(q.x,q.z);
    let fired=0;
    if (weapon==='gun') for (const [dx,dz] of spots) {D.shots([q.x+dx*7,Math.max(q.y,gr+.3)+.8,q.z+dz*7],[q.x,q.y,q.z],14);fired++;}
    if (weapon==='rocket') {
      let best=null;
      for (const [dx,dz] of spots) {const a=[q.x+dx*9,Math.max(q.y,gr+.5)+2.2,q.z+dz*9],h=trace(a,[q.x,q.y,q.z]);const d=h?Math.hypot(h.x-q.x,h.y-q.y,h.z-q.z):1;if (!best || d<best.d) best={d,a};}
      D.rocket(best.a,[q.x,q.y,q.z]);fired=1;
    }
    if (weapon==='car') for (const [dx,dz] of [[1,0],[0,1]]) {
      for (const c of r.world.colliders(q.x,q.z,1.1)) if (!c.gone && c.kind!=='car' && c.y0<gr+1.2 && c.y1>gr+.2) {fired++;g.world.damage({weapon:'car',collider:c,x:q.x,y:gr+.7,z:q.z,nx:-dx,ny:0,nz:-dz,dx,dz,speed:17,mass:1500});}
      for (let k=0;k<3 && g.destruct.ram;k++) if (g.destruct.ram(q.x,gr+.6,q.z,dx,dz,17,1500)) fired++;
    }
    if (weapon==='fire') {fired=g.destruct.ignite?1:0;g.destruct.ignite?.(q.x,q.y,q.z,{heat:3,force:true});D.sim(16);}
    D.sim(5);
    ear.off();
    const after=D.census(q.x,q.y,q.z),hurt=D.health(q.x,q.z)!==before.health;
    return {weapon,fired,broke:!same(before,after),hurt:hurt || before.tone!==after.tone,before,after,heard:[...new Set(ear.heard)],floating:D.floating(q.x,q.z,12).filter(f=>!hung.has(f.what+f.x+f.z)).map(f=>`${f.what} ${f.above}`)};
  };
  D.still=q=>{const c=D.census(q.x,q.y,q.z);return c.pieces+c.bodies+c.tris>0;};
  /** Leave the tiles and come back: what is gone must still be gone. */
  D.reload=async()=>{
    const keys=[...r.world.tiles.keys()];
    for (const k of keys) r.world.drop(k);
    for (let n=0;n<600;n++) {await new Promise(f=>setTimeout(f,200));if (keys.every(k=>r.world.tiles.has(k))) break;}
    D.sim(1);
    return {back:keys.filter(k=>r.world.tiles.has(k)).length,of:keys.length};
  };

  // --- film strips (damage-classes.mjs) --------------------------------------------------
  /** A subject near the middle: {what,x,y,z (foot),size,h,yaw (toward the eye),eye}. */
  D.subject=(find,nth=0,high=0)=>{
    D.aim=null;
    const list=[],ok=(re,s)=>new RegExp(re).test(s);
    const put=(what,x,z,y0,y1,w,d,extra={})=>list.push({what,x,z,y:y0,h:Math.max(.4,y1-y0),size:Math.max(1.2,Math.hypot(w,d)),w,d,...extra});
    for (const t of r.world.tiles.values()) {
      for (const b of t.meta.buildings?.structures ?? []) {
        const w=b.box[3]-b.box[0],d=b.box[5]-b.box[2],a=w*d;
        if (D.used?.has(b.id)) continue;
        const own=t.colliders.some(c=>c.id===b.id && !c.gone);
        if (!own) continue;
        if (find.house && b.material==='wood' && a>120 && a<480 && /house|mobile|town/.test(b.kind) || find.struct && ok(find.struct,b.kind ?? '') && (!find.area || a>find.area[0] && a<find.area[1]) && (!find.tall || b.height>find.tall[0] && b.height<find.tall[1] && a<9000) && (!find.matter || b.material===find.matter)) put(`${b.kind} ${b.material} ${a.toFixed(0)}m2 ${b.height.toFixed(0)}m`,(b.box[0]+b.box[3])/2,(b.box[2]+b.box[5])/2,b.base,b.roof,w,d,{id:b.id});
      }
      if (find.kind) for (const c of t.colliders) if (!c.gone && (ok('^('+find.kind+')',c.kind ?? '') || c.instance && ok('^('+find.kind+')',c.instance.kind))) {
        const [x,z]=centre(c);
        if (c.kind==='tree' && c.r<.16 || find.tall && c.y1-c.y0<find.tall[0]) continue;
        const q=c.type==='cylinder'?[c.r*2,c.r*2]:c.ring.reduce((o,[a,b])=>[Math.max(o[0],Math.abs(a-x)*2),Math.max(o[1],Math.abs(b-z)*2)],[0,0]);
        put(`${c.kind} ${c.instance?.kind ?? ''}`,x,z,Math.max(c.y0,D.ground(x,z)),c.y1,q[0],q[1]);
      }
      for (const p of t.instances ?? []) if (find.inst && ok(find.inst,p.kind) || find.car && p.kind==='car.parked') for (let k=0;k<p.count;k++) {
        const o=k*S,d=p.data;
        if (!d[o+5]) continue;
        if (find.car && ['sedan','hatch','suv','pickup','van','truck'][Math.round(d[o+7])]!==find.car) continue;
        const b=find.car?[d[o]-2.3,d[o+1],d[o+2]-2.3,d[o]+2.3,d[o+1]+(find.car==='truck'?3:1.5),d[o+2]+2.3]:instBox(p.kind,d,o);
        put(p.kind,(b[0]+b[3])/2,(b[2]+b[5])/2,b[1],b[4],b[3]-b[0],b[5]-b[2],{car:find.car?1:0,face:d[o+3]});
      }
    }
    if (find.boat) for (const b of g.boats.list) put('boat',b.state.x,b.state.z,b.state.y-.4,b.state.y+1.4,4,4);
    if (find.person) for (const p of g.people.people) put('person',p.x,p.z,p.y,p.y+1.8,.6,.6,{person:p});
    const H=r.home ?? {x:0,z:0};
    list.sort((a,b)=>Math.hypot(a.x-H.x,a.z-H.z)-Math.hypot(b.x-H.x,b.z-H.z));
    const q=list[Math.min(nth,list.length-1)];
    if (!q) return null;
    delete q.person;
    if (q.id) (D.used??=new Set()).add(q.id);
    // The clearest side to stand at. Straight on to a side where there is one.
    const dist=Math.max(5.5,q.size*.95+q.h*.75),up=high?q.h*1.15+3:Math.max(2.2,q.h*.42+1.5);
    let best=null;
    for (let k=0;k<12;k++) {
      const a=(q.face ?? 0)+k*Math.PI/6+.5,e=[q.x+Math.sin(a)*dist,0,q.z+Math.cos(a)*dist];
      e[1]=Math.max(D.ground(e[0],e[2])+1.4,q.y+up);
      let score=-g.world.solids.crowns(e[0],e[2],2.5,[]).length*3;
      for (const [hh,u] of [[.2,0],[.5,0],[.85,0],[.5,.7],[.5,-.7]]) {
        const tx=q.x+Math.cos(a)*u*q.size*.4,tz=q.z-Math.sin(a)*u*q.size*.4,ty=q.y+q.h*hh,l=Math.hypot(tx-e[0],ty-e[1],tz-e[2]),h=g.world.raycast(e[0],e[1],e[2],(tx-e[0])/l,(ty-e[1])/l,(tz-e[2])/l,l,{ground:true});
        score+=!h || h.t>l-q.size*.75?1:h.t/l*.6;
        for (const v of [.15,.3,.45,.6,.75]) score-=g.world.solids.crowns(e[0]+(tx-e[0])*v,e[2]+(tz-e[2])*v,1,[]).some(c=>(c.h ?? 9)+D.ground(c.x,c.z)>e[1]+(ty-e[1])*v)?.22:0;
      }
      if (!best || score>best.score+.01) best={score,e,a};
    }
    q.eye=best.e;q.a=best.a;
    q.hung=D.floating(q.x,q.z,q.size*.8+8).map(f=>f.what+f.x+f.z);
    return q;
  };
  D.look=(q,near=0)=>{
    if (near && D.aim && q.h>8) { // close to where it was struck
      const a=D.aim,l=Math.hypot(q.eye[0]-a[0],q.eye[1]-a[1],q.eye[2]-a[2]),k=Math.min(.6,9/l),e=[a[0]+(q.eye[0]-a[0])*k,a[1]+(q.eye[1]-a[1])*k,a[2]+(q.eye[2]-a[2])*k];
      D.view(e,a);
      return;
    }
    const k=near?.5:1,e=[q.x+(q.eye[0]-q.x)*k,0,q.z+(q.eye[2]-q.z)*k];
    e[1]=Math.max(D.ground(e[0],e[2])+1.5,near?q.y+Math.min(q.h*.5,6)+1.2:q.eye[1]);
    if (q.h>26 && near) e[1]=q.y+q.h*.35;
    D.view(e,[q.x,q.y+q.h*(near?.3:.45),q.z]);
  };
  /** One act on a subject: [second, weapon, across -1..1 as seen, up 0..1, speed]. */
  D.act=(q,[,kind,u=0,h=.5,speed=15])=>{
    const c=Math.cos(q.a),s=Math.sin(q.a),reach=(Math.abs(c)*q.w+Math.abs(s)*q.d)/2,b=[q.x+c*u*reach,q.y+q.h*h,q.z-s*u*reach],e=q.eye,l=Math.hypot(e[0]-b[0],e[1]-b[1],e[2]-b[2]),k=Math.min(.9,(q.size*.5+7)/l),a=[b[0]+(e[0]-b[0])*k,b[1]+(e[1]-b[1])*k+(kind==='strike'?8:.6),b[2]+(e[2]-b[2])*k];
    const seen=trace(a,b);
    D.aim=seen && Math.hypot(seen.x-b[0],seen.y-b[1],seen.z-b[2])<q.size?[seen.x+(e[0]-seen.x)*.02,seen.y,seen.z+(e[2]-seen.z)*.02]:b;
    D.realRockets=Boolean(q.car);
    if (kind==='rocket' || kind==='strike') return D.fly(a,b,kind==='strike');
    if (kind==='shots') return D.shots(a,b,40);
    if (kind==='ignite') {const g0=D.ground(b[0],b[2]),hit=trace([a[0],Math.max(a[1],g0+1),a[2]],[b[0],Math.max(b[1],g0+.5),b[2]]);const p=hit?[hit.x,hit.y,hit.z]:b;g.destruct.ignite(p[0],p[1],p[2],{heat:4,reach:4,force:true});return 'lit';}
    if (kind==='drive' || kind==='ride') { // the player's own car, let go at a speed toward the subject
      const v=g.garage.active,d=kind==='ride'?q.size*.7+9:q.size*.5+7,x=q.x+c*u*reach+s*d,z=q.z-s*u*reach+c*d;
      v.place(x,z,Math.atan2(-s,-c),D.ground(x,z)+.4);
      v.state.vx=-s*speed;v.state.vz=-c*speed;
      if (kind==='ride') g.controls && (D.hold=speed);
      return 'driven';
    }
  };
  /** A rocket that really flies: the game's own projectile from a toward b, or a strike's blast where it meets. */
  D.fly=(a,b,big)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l];
    if (big || !g.combat.shoot || !D.realRockets) return D.rocket(a,b,big)?.kind ?? 'air';
    g.combat.shoot('rocket',a[0],a[1],a[2],d[0]*84,d[1]*84,d[2]*84);
    return 'flies';
  };

  /** Over what fell: the player's car or the walker set off toward a point and run for a while. -> trace */
  D.ride=(q,kind,seconds,start=false)=>{
    const v=g.garage.active,w=g.walker,trace=[];
    if (start && kind==='roof') { // up on the roof at the far end, walking over the hole
      const x=q.x-Math.sin(q.a)*q.size*.32,z=q.z-Math.cos(q.a)*q.size*.32;
      w.place(x,z);Object.assign(w.state,{y:q.y+q.h+2.5,vy:0,grounded:false});
      D.yaw=Math.atan2(q.x-x,q.z-z);
    } else if (start) {
      const d=q.size*.6+10,x=q.x+Math.sin(q.a)*d,z=q.z+Math.cos(q.a)*d,yaw=Math.atan2(q.x-x,q.z-z);
      if (kind==='car') v.place(x,z,yaw,D.ground(x,z)+.5); else w.place(x,z);
      D.yaw=yaw;
    }
    for (let n=0;n<Math.round(seconds*60);n++) {
      if (kind==='car') v.update(1/60,{throttle:.75,steer:0},true,[]);
      else w.update(1/60,{moveY:kind==='roof'?.5:1,moveX:0},D.yaw,[]);
      // What the game's own frame does for a mover (game/index.js ramAhead), every other step.
      if (n%2 && kind==='car') {const s=v.state,sp=Math.hypot(s.vx,s.vz);if (sp>2.5) g.destruct.ram(s.x+s.vx/sp*v.spec.length*.5,s.y-v.spec.cg+.45,s.z+s.vz/sp*v.spec.length*.5,s.vx/sp,s.vz/sp,sp,v.spec.mass,v.spec.width*.5);}
      else if (n%2) {const s=w.state;g.destruct.nudge?.(s.x,s.y,s.z,s.vx,s.vz,80,.3);}
      if (n%2) g.destruct.update(1/30);
      if (n%15===0) {
        const s=kind==='car'?v.state:w.state,ax=v.car.axes,r=g.world.rubble?.at(s.x,s.z,s.y) ?? 0;
        const s2=w.state,top=kind==='roof'?g.world.raycast(s2.x,s2.y+15,s2.z,0,-1,0,40,{ground:true,posts:false}):null;
        if (kind==='roof') {trace.push({x:+s2.x.toFixed(1),z:+s2.z.toFixed(1),y:+s2.y.toFixed(2),drawn:top?+top.y.toFixed(2):null,what:top?.material ?? top?.kind});continue;}
        trace.push(kind==='car'?{x:+s.x.toFixed(1),z:+s.z.toFixed(1),y:+s.y.toFixed(2),speed:+s.speed.toFixed(1),pitch:+(Math.asin(Math.max(-1,Math.min(1,ax[7])))*57.3).toFixed(1),roll:+(Math.asin(Math.max(-1,Math.min(1,ax[1])))*57.3).toFixed(1),rubble:+r.toFixed(2)}:{x:+s.x.toFixed(1),z:+s.z.toFixed(1),y:+s.y.toFixed(2),rubble:+r.toFixed(2)});
      }
    }
    return trace;
  };
  D.follow=(kind)=>{const s=kind==='car'?g.garage.active.state:g.walker.state,f=[Math.sin(D.yaw),Math.cos(D.yaw)];g.walker.state.y=s.y;D.view([s.x-f[0]*9,s.y+4,s.z-f[1]*9],[s.x+f[0]*3,s.y,s.z+f[1]*3]);};

  /** Every GL call timed, and what three was drawing at the time: D.glTake() -> the slowest calls since the last take. */
  D.glWatch=()=>{
    if (D.glTake) return;
    D.linked=[];
    const gl=r.renderer.getContext(),names=new Map(),calls=[];
    let what='',prog='',total=0,bytes=0,uploads=0;
    const SIZE=a=>a?.byteLength ?? (typeof a==='number'?a:0);
    for (const name of Object.getOwnPropertyNames(WebGL2RenderingContext.prototype)) {
      const f=typeof gl[name]==='function'?gl[name]:null;
      if (!f || name==='getError') continue;
      gl[name]=function(...a) {
        const t=performance.now(),out=f.apply(gl,a),d=performance.now()-t;
        total+=d;
        if (/^buffer|^tex|^compressed/.test(name)) {const b=SIZE(a[name==='bufferSubData'?2:a.length-1]) || (name==='bufferData'?SIZE(a[1]):0);bytes+=b;uploads++;}
        if (name==='useProgram') prog=names.get(a[0]) ?? (()=>{const p=r.renderer.info.programs.find(q=>q.program===a[0]);const n=p?(p.name || '?')+':'+String(p.cacheKey).slice(0,40):'?';names.set(a[0],n);return n;})();
        if (d>4) calls.push({name,ms:+d.toFixed(1),what,prog,bytes:SIZE(a[1]) || SIZE(a.at(-1))});
        if (name==='linkProgram') D.linked.push(what);
        return out;
      };
    }
    const direct=r.renderer.renderBufferDirect.bind(r.renderer);
    r.renderer.renderBufferDirect=(camera,scene,geometry,material,object,group)=>{what=`${object.name || object.type}|${material.name || material.type}|${material.type}|v${geometry.attributes.position?.count}`;return direct(camera,scene,geometry,material,object,group);};
    const by=new Map();
    D.glTake=()=>{const top=calls.splice(0).sort((a,b)=>b.ms-a.ms).slice(0,6),o={gl:+total.toFixed(0),mb:+(bytes/1e6).toFixed(1),uploads,top,frames:D.frameJs?.splice(0),slow:g.destruct.slow?.splice(0)};total=bytes=uploads=0;return o;};
    // The frame's own JS, by stage, so a long frame that is not GL says where it went.
    const time=(o,k,label)=>{const f=o[k].bind(o);o[k]=(...a)=>{const t=performance.now(),h=performance.memory?.usedJSHeapSize ?? 0,out=f(...a),d=performance.now()-t;if (d>20) (D.frameJs??=[]).push(label+' '+d.toFixed(0)+(h?' heap'+((performance.memory.usedJSHeapSize-h)/1e6).toFixed(0):''));return out;};};
    time(r,'draw','draw');time(r.instancer,'update','instancer');time(g.effects,'update','effects');
    const d=g.destruct;
    for (const [o,k,label] of [[d,'update','destruct'],[d.pieces,'prime','prime'],[d.pieces,'gather','gather'],[d.pieces,'meshes','meshes'],[d.wreck,'update','wreck'],[d.bodies,'update','bodies'],[d.trees,'update','trees'],[d.fire,'update','fire'],[d.build,'update','build'],[d,'blast','blast'],[d,'damage','damage'],[g.world,'damage','worldDamage'],[g.combat,'blast','combatBlast'],[g.traffic,'update','traffic'],[g.people,'update','people'],[r.instancer,'flush','flush'],[r.sun,'update','sun'],[r.plants,'update','plants'],[r.grass,'update','grass'],[r.view,'render','render'],[r.game,'overlay','overlay'],[r.life,'update','life'],[r.wildlife,'update','wildlife'],[r.renderer.shadowMap,'render','shadows']]) if (typeof o?.[k]==='function') time(o,k,label);
  };

  /** Walk into resting loose pieces, then drive at others: how far each went, and are all asleep again after. */
  D.pushTest=(x,z,n=4)=>{
    const B=g.destruct.bodies,w=g.walker,v=g.garage.active,out=[];
    const rest=B.list.filter(o=>o.rest && o.mode==='free' && Math.hypot(o.p.x-x,o.p.z-z)<25).sort((a,b)=>a.half.x*a.half.y*a.half.z-b.half.x*b.half.y*b.half.z);
    const kgOf=o=>8000*o.half.x*o.half.y*o.half.z,mid=rest.slice(n).filter(o=>kgOf(o)>15 && kgOf(o)<600),pick=[...rest.slice(0,n),...mid.slice(0,2),...rest.slice(-1)];
    pick.forEach((o,i)=>{
      const car=i>=n,from=[o.p.x,o.p.y,o.p.z],a=i*1.7,d=car?9:1.6,sx=o.p.x+Math.cos(a)*d,sz=o.p.z+Math.sin(a)*d,yaw=Math.atan2(o.p.x-sx,o.p.z-sz),kg=+(8000*o.half.x*o.half.y*o.half.z).toFixed(0);
      if (car) {v.place(sx,sz,yaw,D.ground(sx,sz)+.4);v.state.vx=Math.sin(yaw)*8;v.state.vz=Math.cos(yaw)*8;}
      else w.place(sx,sz);
      for (let k=0;k<(car?90:120);k++) {
        if (car) v.update(1/60,{throttle:.6,steer:0},true,[]); else w.update(1/60,{moveY:.55,moveX:0},yaw,[]);
        if (k%2) {
          if (car) {const s=v.state,sp=Math.hypot(s.vx,s.vz);if (sp>2.5) g.destruct.ram(s.x+s.vx/sp*v.spec.length*.5,s.y-v.spec.cg+.45,s.z+s.vz/sp*v.spec.length*.5,s.vx/sp,s.vz/sp,sp,v.spec.mass,v.spec.width*.5);}
          else {const s=w.state;g.destruct.nudge?.(s.x,s.y,s.z,s.vx,s.vz,80,.3);}
          g.destruct.update(1/30);
        }
      }
      out.push({by:car?'car':'foot',kg,size:[o.half.x*2,o.half.y*2,o.half.z*2].map(q=>+q.toFixed(2)),moved:+Math.hypot(o.p.x-from[0],o.p.z-from[2]).toFixed(2),rose:+(o.p.y-from[1]).toFixed(2)});
    });
    for (let k=0;k<300 && B.awake;k++) g.destruct.update(1/30);
    return {tested:out,awake:B.awake,loose:B.list.length};
  };

  /** Meshes with positions that are not numbers. */
  D.nan=()=>{const out=[];r.scene.traverse(o=>{const p=o.geometry?.attributes?.position;if (!p?.array || o.isInstancedMesh) return;for (let i=0;i<Math.min(p.count*3,p.array.length);i+=3) if (!Number.isFinite(p.array[i])) {out.push(o.name+' '+p.count);break;}});return out;};
}

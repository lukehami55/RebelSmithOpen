// Runs inside the page: exact stepping of the game, weapons fired from code, and the damage audit.
// Nothing here calls the game's own support code: what it finds it finds by looking at what is drawn.
export function installDamage() {
  const r=window.rebel,T=r.THREE,g=r.game,S=12,D=window.damage={};
  let clock=performance.now()/1000;
  const SOFT=/^(veg:|car\.|light|glow|halo|pool\.light|shadow|decal|water|lily|reed|bird|fish|butterfly|squirrel|animal|wildlife|people?\.)/;
  /** Advance the game by seconds, at 30 steps a second, camera untouched. */
  D.sim=seconds=>{
    for (let n=Math.max(1,Math.round(seconds*30));n--;) {g.setPaused(false);g.update(1/30,clock+=1/30);g.setPaused(true);}
  };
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
    return h;
  };
  /** A rocket or strike that flies from a to b and goes off at the first thing in the way. */
  D.rocket=(a,b,big=false)=>{
    const h=trace(a,b),p=h ?? {x:b[0],y:b[1],z:b[2],nx:0,ny:1,nz:0,kind:'ground'};
    const x=p.x+(p.nx ?? 0)*.1,y=p.y+(p.ny ?? 1)*.1,z=p.z+(p.nz ?? 0)*.1;
    g.effects.explosion(x,y,z,big?9:5,{kind:h && h.kind!=='ground'?'building':'ground',surface:h?.surface,nx:p.nx ?? 0,ny:p.ny ?? 1,nz:p.nz ?? 0});
    g.combat.blast(x,y,z,big?{radius:23,power:760}:{radius:9,power:210},big?'strike':'rocket',{hit:h});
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
}

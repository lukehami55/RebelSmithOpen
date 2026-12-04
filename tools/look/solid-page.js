// Runs in the page (solid-audit.mjs): drives walker, drone, car and shots at everything that is drawn and says what they pass.
// The measure is the drawn triangles themselves, never the game's own colliders.
export function solidAudit({most=2,only='',near=330,skip='^(veg:|wire$|car\\.)'}={}) {
  const r=window.rebel,g=r.game,w=g.world,S=12,skipRe=new RegExp(skip),onlyRe=only?new RegExp(only):null;
  // --- geometry of a prototype, in its own space
  const shapes=new Map();
  function shape(kind) {
    if (shapes.has(kind)) return shapes.get(kind);
    const proto=r.instancer.prototypes[kind],t=[];
    let box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
    for (const part of proto?.parts ?? [proto]) {
      const p=part?.geometry?.attributes?.position,uv=part?.geometry?.attributes?.uv,ix=part?.geometry?.index;
      if (!p) continue;
      for (let k=0,n=ix?ix.count:p.count;k<n;k++) {
        const v=ix?ix.getX(k):k,x=p.getX(v),y=p.getY(v),z=p.getZ(v);
        t.push(x,y,z,uv && uv.getX(v)<0 && uv.getY(v)>8.5?1:0);
        box=[Math.min(box[0],x),Math.min(box[1],y),Math.min(box[2],z),Math.max(box[3],x),Math.max(box[4],y),Math.max(box[5],z)];
      }
    }
    const out=t.length?{t:new Float32Array(t),n:t.length/12,box}:null;
    shapes.set(kind,out);
    return out;
  }
  function placed(kind,d,o) {
    const s=shape(kind);
    if (!s) return null;
    const c=Math.cos(d[o+3]),q=Math.sin(d[o+3]),out=new Float32Array(s.n*9);
    for (let k=0;k<s.n*3;k++) {
      const lx=s.t[k*4]*(s.t[k*4+3]?d[o+7]:1)*d[o+4],ly=s.t[k*4+1]*d[o+5],lz=s.t[k*4+2]*d[o+6];
      out[k*3]=d[o]+lx*c+lz*q;out[k*3+1]=d[o+1]+ly;out[k*3+2]=d[o+2]-lx*q+lz*c;
    }
    return out;
  }
  function closest(px,py,pz,T,k) { // distance to triangle k
    const a=k*9,ax=T[a],ay=T[a+1],az=T[a+2],bx=T[a+3],by=T[a+4],bz=T[a+5],cx=T[a+6],cy=T[a+7],cz=T[a+8];
    const abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az,apx=px-ax,apy=py-ay,apz=pz-az;
    const d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz;
    if (d1<=0 && d2<=0) return Math.hypot(apx,apy,apz);
    const bpx=px-bx,bpy=py-by,bpz=pz-bz,d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpz;
    if (d3>=0 && d4<=d3) return Math.hypot(bpx,bpy,bpz);
    const vc=d1*d4-d3*d2;
    if (vc<=0 && d1>=0 && d3<=0) {const v=d1/(d1-d3);return Math.hypot(apx-v*abx,apy-v*aby,apz-v*abz);}
    const cpx=px-cx,cpy=py-cy,cpz=pz-cz,d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz;
    if (d6>=0 && d5<=d6) return Math.hypot(cpx,cpy,cpz);
    const vb=d5*d2-d1*d6;
    if (vb<=0 && d2>=0 && d6<=0) {const v=d2/(d2-d6);return Math.hypot(apx-v*acx,apy-v*acy,apz-v*acz);}
    const va=d3*d6-d5*d4;
    if (va<=0 && d4-d3>=0 && d5-d6>=0) {const v=(d4-d3)/(d4-d3+d5-d6);return Math.hypot(bpx-v*(cx-bx),bpy-v*(cy-by),bpz-v*(cz-bz));}
    const f=1/(va+vb+vc),v=vb*f,q=vc*f;
    return Math.hypot(apx-abx*v-acx*q,apy-aby*v-acy*q,apz-abz*v-acz*q);
  }
  const dist=(T,x,y,z,reach)=>{let best=reach;for (let k=0;k<T.length/9;k++) {const a=k*9;if (Math.min(T[a],T[a+3],T[a+6])>x+best || Math.max(T[a],T[a+3],T[a+6])<x-best || Math.min(T[a+2],T[a+5],T[a+8])>z+best || Math.max(T[a+2],T[a+5],T[a+8])<z-best) continue;const d=closest(x,y,z,T,k);if (d<best) best=d;}return best;};
  function rayT(T,ox,oy,oz,dx,dy,dz) {
    let best=Infinity;
    for (let k=0;k<T.length/9;k++) {
      const a=k*9,e1x=T[a+3]-T[a],e1y=T[a+4]-T[a+1],e1z=T[a+5]-T[a+2],e2x=T[a+6]-T[a],e2y=T[a+7]-T[a+1],e2z=T[a+8]-T[a+2];
      const hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;
      if (Math.abs(det)<1e-10) continue;
      const f=1/det,sx=ox-T[a],sy=oy-T[a+1],sz=oz-T[a+2],u=f*(sx*hx+sy*hy+sz*hz);
      if (u<0 || u>1) continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dy*qy+dz*qz);
      if (v<0 || u+v>1) continue;
      const t=f*(e2x*qx+e2y*qy+e2z*qz);
      if (t>0 && t<best) best=t;
    }
    return best;
  }
  // --- movers
  const walker=g.walker,drone=g.drone,ws={...walker.state},ds={...drone.state};
  const bodiesNear=(x,z)=>g.actors.near(x,z,9,{without:'player'});
  /** Walk straight at (cx,cz) from angle a. measure(x,y,z) -> how deep in the thing the body's axis is. */
  function walk(cx,cz,y,a,from,measure) {
    const sx=cx-Math.sin(a)*from,sz=cz-Math.cos(a)*from,gnd=w.groundAt(sx,sz,y+.6);
    if (!gnd || gnd.provisional || Math.abs(gnd.y-y)>.7 || w.waterAt(sx,sz)) return null;
    // A clear start.
    for (const c of w.colliders(sx,sz,.5) ?? []) if (!c.gone && c.y1>gnd.y+.4 && c.y0<gnd.y+1.6) {const dx=c.x!==undefined?Math.hypot(c.x-sx,c.z-sz)-c.r:0;if (dx<.35) return null;}
    walker.place(sx,sz,gnd.y);
    let worst=9,stuck=0,far=0;
    for (let i=0;i<150;i++) {
      const x0=walker.state.x,z0=walker.state.z;
      walker.update(1/60,{moveX:0,moveY:1},a,bodiesNear(x0,z0));
      const s=walker.state,m=measure(s.x,s.y,s.z,s);
      if (m<worst) worst=m;
      stuck=Math.hypot(s.x-x0,s.z-z0)<.004?stuck+1:0;
      far=(s.x-sx)*Math.sin(a)+(s.z-sz)*Math.cos(a);
      if (stuck>18 || far>from*2) break;
    }
    return {worst,far};
  }
  function fly(cx,cy,cz,a,from,measure,vehicles=true) {
    const sx=cx-Math.sin(a)*from,sz=cz-Math.cos(a)*from,gnd=w.groundAt(sx,sz,cy+.6);
    if (!gnd || cy<gnd.y+.5) return null;
    drone.place(sx,cy,sz,a);
    let worst=9;
    for (let i=0;i<110;i++) {
      const s=drone.state;
      s.y+=(cy-s.y)*.1;
      drone.update(1/60,{moveX:0,moveY:.5,rise:0},a,{vehicles:vehicles?g.actors.near(s.x,s.z,14):[]});
      const m=measure(s.x,s.y,s.z);
      if (m<worst) worst=m;
      if ((s.x-sx)*Math.sin(a)+(s.z-sz)*Math.cos(a)>from*2) break;
    }
    return {worst};
  }
  const axis=T=>(x,y,z)=>{let m=9;for (const h of [.45,.8,1.15,1.5]) m=Math.min(m,dist(T,x,y+h,z,.5));return m;};
  const list=[],count=new Map(),f=g.focus;
  for (const t of r.world.tiles.values()) for (const p of t.instances ?? []) {
    if (skipRe.test(p.kind) || onlyRe && !onlyRe.test(p.kind) || !r.instancer.prototypes[p.kind]) continue;
    for (let k=0;k<p.count;k++) {
      const o=k*S,d=p.data;
      if (!d[o+4] && !d[o+5] && !d[o+6]) continue;
      if (Math.hypot(d[o]-f.x,d[o+2]-f.z)>near) continue;
      list.push({kind:p.kind,d,o,far:Math.hypot(d[o]-f.x,d[o+2]-f.z),t});
    }
  }
  list.sort((a,b)=>a.far-b.far);
  const out={};
  const table=kind=>out[kind] ??={n:0,walk:[0,0],drone:[0,0],shot:[0,0],car:[0,0],size:null};
  for (const q of list) {
    const n=count.get(q.kind) ?? 0;
    if (n>=most) continue;
    const T=placed(q.kind,q.d,q.o);
    if (!T) continue;
    for (let k=0;k<6;k++) w.solids.update(q.d[q.o],q.d[q.o+2],true);
    const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
    for (let k=0;k<T.length;k+=3) for (let i=0;i<3;i++) {b[i]=Math.min(b[i],T[k+i]);b[i+3]=Math.max(b[i+3],T[k+i]);}
    if (b[4]-b[1]<.08) continue;
    const cx=(b[0]+b[3])/2,cz=(b[2]+b[5])/2,ground=w.groundAt(cx,cz,b[1]+.8),y=ground?ground.y:b[1],R=Math.hypot(b[3]-b[0],b[5]-b[2])/2;
    if (ground?.provisional) continue;
    count.set(q.kind,n+1);
    const row=table(q.kind);
    row.n++;row.size=[b[3]-b[0],b[4]-b[1],b[5]-b[2],b[1]-y].map(v=>+v.toFixed(2));
    const inBand=b[1]<y+1.6 && b[4]>y+.5,water=w.waterAt(cx,cz);
    // Aim at drawn stuff, not at the middle of an arch.
    const aims=[];
    for (let k=0;k<T.length/9 && aims.length<400;k+=Math.max(1,Math.floor(T.length/9/400))) {const a=k*9,mx=(T[a]+T[a+3]+T[a+6])/3,my=(T[a+1]+T[a+4]+T[a+7])/3,mz=(T[a+2]+T[a+5]+T[a+8])/3;if (my>y+.5 && my<y+1.5) aims.push([mx,my,mz]);}
    const aimAt=k=>aims.length?aims[Math.floor(aims.length*(.13+.23*k))%aims.length]:[cx,(b[1]+b[4])/2,cz];
    if (inBand && !water && aims.length) for (let k=0;k<4;k++) {
      const [ax,,az]=aimAt(k),res=walk(ax,az,y,k*Math.PI/2+.2,Math.min(R,3)+1.5,axis(T));
      if (!res) continue;
      row.walk[1]++;
      if (res.worst<.1) row.walk[0]++;
    }
    for (let k=0;k<4;k++) {
      const [ax,ay,az]=aims.length?aimAt(k):(()=>{const i=Math.floor(T.length/9*(.1+.22*k))*9;return [(T[i]+T[i+3]+T[i+6])/3,(T[i+1]+T[i+4]+T[i+7])/3,(T[i+2]+T[i+5]+T[i+8])/3];})(),an=k*Math.PI/2+.35;
      const res=fly(ax,Math.max(ay,y+.75),az,an,Math.min(R,4)+2.2,(x,yy,z)=>dist(T,x,yy,z,.6));
      if (res) {row.drone[1]++;if (res.worst<.12) row.drone[0]++;}
      // A shot from six metres off.
      const ox=ax-Math.sin(an)*(R+6),oz=az-Math.cos(an)*(R+6),dx=Math.sin(an),dz=Math.cos(an),want=rayT(T,ox,ay,oz,dx,0,dz);
      if (want<60) {
        const h=w.raycast(ox,ay,oz,dx,0,dz,want+4,{});
        row.shot[1]++;
        if (!h || h.t>want+.15) row.shot[0]++;
      }
    }
    // What a bumper meets.
    if (inBand && b[1]<y+1 && !water) {
      const hits=aims.filter(p=>p[1]<y+1.1).slice(0,60);
      if (hits.length) {
        row.car[1]++;
        let met=0;
        for (const [x,yy,z] of hits) if ((w.colliders(x,z,.3) ?? []).some(c=>{
          if (c.gone || c.kind==='car' || c.y1<yy-.25 || c.y0>yy+.25) return false;
          if (c.type==='cylinder') return Math.hypot(c.x-x,c.z-z)<c.r+.3;
          let inside=false,best=9;
          for (let i=0,j=c.ring.length-1;i<c.ring.length;j=i++) {const A=c.ring[i],B=c.ring[j],ux=B[0]-A[0],uz=B[1]-A[1],t=Math.max(0,Math.min(1,((x-A[0])*ux+(z-A[1])*uz)/(ux*ux+uz*uz || 1)));best=Math.min(best,Math.hypot(x-A[0]-ux*t,z-A[1]-uz*t));if ((A[1]>z)!==(B[1]>z) && x<(B[0]-A[0])*(z-A[1])/(B[1]-A[1])+A[0]) inside=!inside;}
          return inside || best<.3;
        })) met++;
        if (met<hits.length*.5) row.car[0]++;
      }
    }
  }
  // --- meshes: a wall, fence, net or rail met square on, two or three faces of each material
  const meshes={},soft=/^(water|paint|recPaint|bldgSign|bldgFar|ground|street|gutter|lot|drive|sidewalk|curb|trail|bed|poolShell|recPool|recSurface|apron|gravelYard|dirtYard|ballast)/;
  const crossed=(T,ax,ay,az,bx,by,bz)=>{const l=Math.hypot(bx-ax,by-ay,bz-az);return l>1e-4 && rayT(T,ax,ay,az,(bx-ax)/l,(by-ay)/l,(bz-az)/l)<=l;};
  for (const t of r.world.tiles.values()) {
    const [bw,bn,be,bs]=t.bounds;
    if (Math.hypot(Math.max(bw-f.x,0,f.x-be),Math.max(bn-f.z,0,f.z-bs))>near || only && !onlyRe.test('mesh')) continue;
    for (const m of t.packets) {
      if (!m?.index?.length || soft.test(m.material)) continue;
      const row=meshes[m.material] ??={n:0,walk:[0,0],drone:[0,0],shot:[0,0]},p=m.position,total=m.index.length/3;
      let tries=0;
      for (let q=0;q<total && row.n<24 && tries<3;q+=1+Math.floor(total/240)) {
        const A=m.index[q*3]*3,B=m.index[q*3+1]*3,C=m.index[q*3+2]*3,T=new Float32Array([p[A],p[A+1],p[A+2],p[B],p[B+1],p[B+2],p[C],p[C+1],p[C+2]]);
        const ux=T[3]-T[0],uy=T[4]-T[1],uz=T[5]-T[2],vx=T[6]-T[0],vy=T[7]-T[1],vz=T[8]-T[2];
        let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        const l=Math.hypot(nx,ny,nz),cx=(T[0]+T[3]+T[6])/3,cy=(T[1]+T[4]+T[7])/3,cz=(T[2]+T[5]+T[8])/3;
        if (l<.12 || Math.abs(ny/l)>.4 || Math.hypot(cx-f.x,cz-f.z)>near) continue;
        const gnd=w.groundAt(cx+nx/l*.8,cz+nz/l*.8,cy+.3);
        if (!gnd || gnd.provisional) continue;
        const low=Math.min(T[1],T[4],T[7])-gnd.y,high=Math.max(T[1],T[4],T[7])-gnd.y;
        tries++;
        w.solids.update(cx,cz,true);
        const a=Math.atan2(-nx,-nz);
        if (low<.9 && high>1.2 && cy-gnd.y>.5 && cy-gnd.y<1.6) {
          let bad=false,px=null;
          const res=walk(cx,cz,gnd.y,a,1.6,(x,y,z)=>{if (px) for (const h of [.5,.9,1.3]) if (crossed(T,px[0],px[1]+h,px[2],x,y+h,z)) bad=true;px=[x,y,z];return 9;});
          if (res) {row.n++;row.walk[1]++;if (bad) row.walk[0]++;}
        }
        if (cy-gnd.y>.7) {
          let bad=false,px=null;
          const res=fly(cx,cy,cz,a,2,(x,y,z)=>{if (px && crossed(T,...px,x,y,z)) bad=true;px=[x,y,z];return 9;});
          if (res) {row.drone[1]++;if (bad) row.drone[0]++;}
        }
        const ox=cx+nx/l*5,oy=cy+ny/l*5,oz=cz+nz/l*5,h=w.raycast(ox,oy,oz,-nx/l,-ny/l,-nz/l,9,{});
        row.shot[1]++;
        if (!h || h.t>5.15) row.shot[0]++;
      }
    }
  }
  // --- what moves: everyone in reach, boxes from their own measure
  const actors={};
  const person=p=>(x,y,z)=>Math.max(0,Math.hypot(p.x-x,p.z-z)-.12);
  // A body's own extent: its lines' front and rearmost point where it has them, else its length about its middle.
  const hullOf=v=>(x,y,z)=>{
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw),dx=x-v.x,dz=z-v.z,front=v.spec?.front ?? v.length/2,back=v.spec?(v.spec.end ?? v.spec.cargo?.[0] ?? v.spec.rear):-v.length/2;
    const ux=dx*c-dz*s,uz=dx*s+dz*c,lx=Math.abs(ux)-v.width/2,lz=Math.max(uz-front,back-uz);
    return Math.max(lx,lz,0)>0?Math.hypot(Math.max(0,lx),Math.max(0,lz)):Math.max(lx,lz);
  };
  const things=[];
  const sample=(a,n)=>a.slice().sort((p,q)=>Math.hypot(p.x-f.x,p.z-f.z)-Math.hypot(q.x-f.x,q.z-f.z)).slice(0,n);
  for (const p of sample(g.people.people,3)) things.push(['person',p,person(p),.3,1.75,p.y]);
  for (const c of sample(g.traffic.cars.filter(c=>c.mode!=='parked' && c.mode!=='drive'),2)) things.push(['loose car',c,hullOf(c),c.length/2,c.height,c.y]);
  for (const type of ['sedan','pickup','van','truck','suv']) {const c=sample(g.traffic.reachable(f.x,f.z,300).filter(c=>c.type===type),1)[0];if (c) things.push(['vehicle '+type,c,hullOf(c),c.length/2,c.spec?.cargo?c.spec.cargo[3]:c.height,c.y]);}
  for (const b of sample(g.actors.near(f.x,f.z,400).filter(b=>b.kind==='boat'),2)) things.push(['boat '+(b.name ?? ''),b,hullOf(b),b.length/2,b.height,b.y]);
  for (const a of sample((r.wildlife.animals ?? r.wildlife.ground ?? []).filter?.(a=>a.kind==='deer') ?? [],1)) things.push(['deer',a,person(a),.5,1.2,a.y]);
  for (const [name,b,m,R,h,y] of things) {
    const row=actors[name] ??={n:0,walk:[0,0],drone:[0,0],shot:[0,0]};
    row.n++;
    for (let k=0;k<4;k++) {
      const a=k*Math.PI/2+.2,at={x:b.x,z:b.z,yaw:b.yaw};
      const keep={x:b.x,z:b.z,state:b.state};
      // A person who steps aside is not passed: measured against where they are then.
      const res=/boat/.test(name)?null:walk(b.x,b.z,y,a,R+1.6,m);
      if (res) {row.walk[1]++;if (res.worst<(name==='person' || name==='deer'?.1:-.12)) row.walk[0]++;}
      const fl=fly(b.x,y+Math.min(h*.6,1.2),b.z,a,R+2.4,m);
      if (fl) {row.drone[1]++;if (fl.worst<(name==='person' || name==='deer'?.3:-.15)) row.drone[0]++;}
      if (h>2.4) {const f2=fly(b.x-Math.sin(at.yaw)*R*.55,y+h-.5,b.z-Math.cos(at.yaw)*R*.55,at.yaw+Math.PI/2+k*Math.PI,3.5,m);if (f2) {row.drone[1]++;if (f2.worst<-.2) row.drone[0]++;}}
      b.x=keep.x;b.z=keep.z;
    }
  }
  Object.assign(walker.state,ws);Object.assign(drone.state,ds);
  return {kinds:out,meshes,actors};
}

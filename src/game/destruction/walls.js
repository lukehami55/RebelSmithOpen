// Holes in walls: the triangles are cut by a jagged prism, what is left is redrawn in a patch, and a
// shallow ruined room stands behind so no building is ever seen to be hollow.
import * as THREE from 'three';
import {collapse,cut,holePlanes,insidePlanes,lift,partTriangles,touchingTriangles} from '../../world/destruction.js';
import {rng} from '../../core/rng.js';

const BREAK={brick:[[.33,.13,.085],[.42,.38,.33]],wood:[[.45,.33,.2],[.62,.57,.5]],concrete:[[.4,.39,.37],[.3,.3,.29]],metal:[[.3,.3,.31],[.5,.42,.3]],glass:[[.34,.34,.35],[.22,.22,.23]]};

/** Patches of kept wall, one growing mesh per packet, living in the tile's own group. */
export function createPatches(world) {
  const patches=new Map(); // tile key + material -> {mesh, attributes, count}
  function append(tile,mesh,piece) {
    if (!piece.count) return;
    const key=`${tile.key}|${mesh.uuid}`,S=piece.stride;
    let p=patches.get(key);
    if (!p) patches.set(key,p={count:0,capacity:0,mesh:null,solid:null,tile:tile.key});
    if (p.count+piece.count>p.capacity) {
      const capacity=Math.max(900,(p.count+piece.count)*2),g=new THREE.BufferGeometry();
      for (const a of piece.layout) {
        const array=new a.type(capacity*a.size),old=p.mesh?.geometry.attributes[a.name]?.array;
        if (old) array.set(old);
        g.setAttribute(a.name,new THREE.BufferAttribute(array,a.size,a.normalized));
      }
      g.boundingSphere=mesh.geometry.boundingSphere;g.boundingBox=mesh.geometry.boundingBox;
      if (p.mesh) {p.mesh.parent?.remove(p.mesh);p.mesh.geometry.dispose();}
      p.mesh=new THREE.Mesh(g,mesh.material);
      Object.assign(p.mesh,{castShadow:mesh.castShadow,receiveShadow:true,matrixAutoUpdate:false,renderOrder:mesh.renderOrder,name:'wall patch'});
      p.mesh.userData.packet={...mesh.userData.packet,index:new Uint16Array(0),parts:[],fade:null};
      tile.group.add(p.mesh);
      p.capacity=capacity;
      const solid={material:mesh.userData.packet.material,position:g.attributes.position.array,count:p.count};
      if (p.solid) Object.assign(p.solid,solid); else {p.solid=solid;world.solids.addExtra(tile.key,solid);}
    }
    let at=0;
    const g=p.mesh.geometry;
    for (const a of piece.layout) {
      const array=g.attributes[a.name].array;
      for (let v=0;v<piece.count;v++) for (let k=0;k<a.size;k++) {const q=piece.data[v*S+at+k];array[(p.count+v)*a.size+k]=array instanceof Float32Array?q:Math.round(q);}
      g.attributes[a.name].needsUpdate=true;
      at+=a.size;
    }
    p.look={material:piece.material,layout:piece.layout,stride:S};
    p.count+=piece.count;
    p.solid.count=p.count;
    g.setDrawRange(0,p.count);
  }
  /** Drop kept wall inside a test, as when its building falls. Returns loose pieces. */
  function strip(tile,test) {
    const out=[];
    for (const p of patches.values()) {
      if (p.tile!==tile.key || !p.mesh) continue;
      const a=p.mesh.geometry.attributes.position.array;
      const taken=[],list=p.look.layout.map(q=>[p.mesh.geometry.attributes[q.name].array,q.size]);
      for (let v=0;v<p.count;v+=3) {
        const o=v*3,x=(a[o]+a[o+3]+a[o+6])/3,y=(a[o+1]+a[o+4]+a[o+7])/3,z=(a[o+2]+a[o+5]+a[o+8])/3;
        if (a[o]===a[o+3] && a[o+1]===a[o+4] && a[o+2]===a[o+5] || !test(x,y,z)) continue;
        for (let c=0;c<3;c++) for (const [array,size] of list) for (let k=0;k<size;k++) taken.push(array[(v+c)*size+k]);
        for (let k=3;k<9;k+=3) {a[o+k]=a[o];a[o+k+1]=a[o+1];a[o+k+2]=a[o+2];}
      }
      if (!taken.length) continue;
      p.mesh.geometry.attributes.position.needsUpdate=true;
      out.push({...p.look,data:Float32Array.from(taken),count:taken.length/p.look.stride});
    }
    return out;
  }
  return {append,strip,reset() {patches.clear();},forget(key) {for (const [k,p] of patches) if (p.tile===key) patches.delete(k);}};
}

/** Cut a hole. Returns {planes, outline, u, v, n, fallen:[pieces], tone} or null when nothing was there. */
export function cutHole({tile,id,patches,x,y,z,nx,ny,nz,rx,ry,depth=.7,seed=1,match=null}) {
  const random=rng(seed),hole=holePlanes(x,y,z,nx,ny,nz,rx,ry,depth,random),bites=[hole],reach=Math.max(rx,ry)*1.4+depth+.1;
  for (let k=0,n=4+Math.floor(random()*3),turn=random()*6.28;k<n;k++) { // bites out of the rim make it ragged
    const a=turn+(k+random()*.7)/n*6.283,f=.74+random()*.3,s=.2+random()*.24,cx=Math.cos(a)*rx*f,cy=Math.sin(a)*ry*f,{u,v}=hole;
    bites.push(holePlanes(x+u[0]*cx+v[0]*cy,y+u[1]*cx+v[1]*cy,z+u[2]*cx+v[2]*cy,nx,ny,nz,rx*s,ry*s*(.7+random()*.8),depth,random,5));
  }
  const open=(px,py,pz)=>bites.some(b=>insidePlanes(b.planes,px,py,pz)),box=[x-reach,y-reach,z-reach,x+reach,y+reach,z+reach],fallen=[];
  const tone=[0,0,0];
  let toned=0,hit=0;
  for (const mesh of tile.group.children) {
    const packet=mesh.userData.packet;
    if (!packet?.index?.length || !(match ?? /^bldg/).test(packet.material)) continue;
    const mine=partTriangles(packet,id),list=touchingTriangles(packet,box,mine);
    if (!list.length) continue;
    const small=packet.fade || packet.material==='bldgDetail' || packet.material==='bldgSign';
    const gone=[],loose=[];
    for (const t of list) {
      if (!small) {gone.push(t);continue;}
      const p=packet.position,a=packet.index[t*3]*3,b=packet.index[t*3+1]*3,c=packet.index[t*3+2]*3;
      if (open((p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3)) loose.push(t);
    }
    let range=null;
    if (small) {
      if (loose.length) {fallen.push(lift(packet,loose));range=collapse(packet,loose);}
    } else {
      let kept=lift(packet,gone),took=0;
      for (const b of bites) {
        const {inside,outside}=cut(kept,b.planes);
        if (inside.count) {fallen.push(inside);took+=inside.count;}
        kept=outside;
      }
      if (!took) continue;
      hit+=took;
      range=collapse(packet,gone);
      patches.append(tile,mesh,kept);
      const c=packet.color,n=packet.colorSize ?? 3;
      if (c && /Wall|Facade/.test(packet.material)) {const q=packet.index[gone[0]*3]*n;for (let k=0;k<3;k++) tone[k]+=(c[q+k]/255)**2;toned++;}
    }
    if (range) {
      const index=mesh.geometry.index;
      index.clearUpdateRanges();index.addUpdateRange(range[0],range[1]-range[0]);index.needsUpdate=true;
    }
  }
  if (!fallen.length) return null;
  return {...hole,bites,n:[nx,ny,nz],x,y,z,rx,ry,fallen,solid:hit>0,tone:toned?tone.map(v=>v/toned):null};
}

/** The ruined room behind a hole, as one small mesh. floors: heights of storeys. */
export function buildPocket(hole,material,{depth=1.4,floors=[],seed=1,charred=.3},shared) {
  const random=rng(seed),P=[],C=[],I=[],[edge,inner]=BREAK[material] ?? BREAK.concrete,n=hole.n,{outline,u,v}=hole;
  const r=(a,b)=>a+random()*(b-a),char=k=>1-charred*k;
  const vertex=(p,c,k=1)=>{P.push(p[0],p[1],p[2]);const q=r(.75,1.15)*k;C.push(c[0]*q,c[1]*q,c[2]*q);return P.length/3-1;};
  const quad=(a,b,c,d,col,k0=1,k1=k0)=>{const i=vertex(a,col,k0),j=vertex(b,col,k0),m=vertex(c,col,k1),o=vertex(d,col,k1);I.push(i,j,m,i,m,o);};
  const centre=[hole.x,hole.y,hole.z],back=(p,t,grow=1)=>p.map((q,i)=>centre[i]+(q-centre[i])*grow-n[i]*t);
  const N=outline.length,thick=material==='wood' || material==='metal'?.16:.3,bites=hole.bites ?? [hole];
  for (const bite of bites) for (let k=0;k<bite.outline.length;k++) { // the broken edge, where no other bite took it
    const a=bite.outline[k],b=bite.outline[(k+1)%bite.outline.length],mid=a.map((q,i)=>(q+b[i])/2);
    if (bites.some(o=>o!==bite && insidePlanes(o.planes,...mid))) continue;
    const ja=r(.6,1.25),jb=r(.6,1.25),in2=(p,t)=>p.map((q,i)=>q-n[i]*t);
    quad(a,b,in2(b,thick*jb*.5),in2(a,thick*ja*.5),inner,char(.4));
    quad(in2(a,thick*ja*.5),in2(b,thick*jb*.5),in2(b,thick),in2(a,thick),edge,char(.5));
  }
  for (let k=0;k<N;k++) { // the room: wider than the hole from just behind the wall
    const a=outline[k],b=outline[(k+1)%N];
    quad(back(a,.04,1.5),back(b,.04,1.5),back(b,depth,1.6),back(a,depth,1.6),[.085,.078,.07],char(.5),char(1)*.35);
    const c=vertex(back(centre,depth),[.02,.019,.018]),d=vertex(back(a,depth,1.6),[.035,.033,.031]),e=vertex(back(b,depth,1.6),[.035,.033,.031]);
    I.push(c,d,e);
  }
  const box=(o,ax,ay,az,hx,hy,hz,col,k=1)=>{
    const corner=(sx,sy,sz)=>o.map((q,i)=>q+ax[i]*hx*sx+ay[i]*hy*sy+az[i]*hz*sz);
    const F=[[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]];
    for (const f of F) quad(...f.map(s=>corner(...s)),col,k);
  };
  const at=(a,b,t)=>[0,1,2].map(i=>centre[i]+u[i]*a+v[i]*b-n[i]*t);
  if (Math.abs(n[1])<.5) {
    for (const y of floors) if (Math.abs(y-hole.y)<hole.ry*.92) { // a floor slab torn off at the opening
      const half=hole.rx*1.25*Math.sqrt(Math.max(.05,1-((y-hole.y)/hole.ry)**2));
      box(at(0,(y-hole.y)/(v[1] || 1),depth*.55),u,v,n,half,material==='wood'?.14:.13,depth*.48,material==='wood'?[.34,.25,.16]:[.3,.29,.28],char(.6));
    }
    if (material==='wood') for (let a=-hole.rx;a<hole.rx;a+=.41) { // studs
      const reach=hole.ry*Math.sqrt(Math.max(0,1-(a/hole.rx)**2));
      for (const s of [1,-1]) if (random()<.75) {const l=r(.15,.5)*reach;box(at(a+r(-.03,.03),s*(reach-l*.5),thick*.6),u,v,n,.022,l*.5,.05,[.47,.35,.21],char(.7));}
    }
    if (material==='concrete' || material==='glass') for (let k=0;k<7;k++) { // rebar and conduit
      const a=r(-1,1)*hole.rx*.9,s=random()<.5?1:-1,reach=hole.ry*Math.sqrt(Math.max(0,1-(a/hole.rx)**2)),l=r(.2,.7)*reach,ax=u.map((q,i)=>q*.97+n[i]*r(-.2,.3)),ay=v.map((q,i)=>q+n[i]*r(-.5,.5)+u[i]*r(-.3,.3));
      box(at(a,s*(reach-l*.5),thick*.4),ax,ay,n,.013,l*.5,.013,[.2,.12,.08]);
    }
    for (let k=0;k<5;k++) box(at(r(-.7,.7)*hole.rx,-hole.ry*.75,r(.3,.9)*depth),u,v,n,r(.08,.3),r(.05,.16),r(.08,.25),random()<.5?edge:inner,char(.7));
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
  const flat=g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  const mesh=new THREE.Mesh(flat,shared);
  Object.assign(mesh,{receiveShadow:true,matrixAutoUpdate:false,name:'ruined room'});
  return mesh;
}

/** The heap a fallen building leaves: {mesh, colliders}. height: the highest point above base. */
export function buildMound({ring,base,height,material,seed=1,groundAt,id},shared) {
  const random=rng(seed),box=ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  const w=box[2]-box[0],d=box[3]-box[1],step=Math.max(.7,Math.sqrt(w*d)/34),M=1.6,cols=Math.ceil((w+M*2)/step)+1,rows=Math.ceil((d+M*2)/step)+1,P=[],C=[],I=[];
  const [edge,inner]=BREAK[material] ?? BREAK.concrete,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const gapIn=(x,z)=>{ // distance to the ring, positive inside
    let best=Infinity,inside=false;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const a=ring[j],b=ring[i],ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz || 1,t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/l));
      best=Math.min(best,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t));
      if ((a[1]>z)!==(b[1]>z) && x<ux*(z-a[1])/uz+a[0]) inside=!inside;
    }
    return inside?best:-best;
  };
  const cell=(x,z)=>{const s=Math.sin(Math.floor(x/1.9)*127.1+Math.floor(z/1.9)*311.7+seed)*43758.5453;return s-Math.floor(s);};
  const keep=new Uint8Array(cols*rows);
  let top=base;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const x=box[0]-M+i*step+(random()-.5)*step*.5,z=box[1]-M+j*step+(random()-.5)*step*.5,g=gapIn(x,z),t=Math.max(0,Math.min(1,(g+M)/(M+Math.min(w,d)*.3))),s=t*t*(3-2*t);
    const gy=groundAt(x,z)?.y ?? base,y=g<-M?gy-.4:gy-.12+s*height*(.55+.45*cell(x,z))+(random()-.5)*.5*s*Math.min(2,height);
    keep[j*cols+i]=g>-M?1:0;
    top=Math.max(top,y);
    P.push(x,y,z);
    const k=random(),c=mix(k<.3?edge:k<.6?inner:[.2,.19,.175],[.1,.097,.092],.35+random()*.45);
    const tone=.55+.5*random();
    C.push(...c.map(v=>v*tone));
  }
  for (let j=0;j<rows-1;j++) for (let i=0;i<cols-1;i++) {
    const a=j*cols+i,b=a+1,c=a+cols,e=c+1;
    if (keep[a]+keep[b]+keep[c]+keep[e]<2) continue;
    if ((i+j)&1) I.push(a,c,b,b,c,e); else I.push(a,c,e,a,e,b);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
  const flat=g.toNonIndexed(),fc=flat.attributes.color;
  for (let t=0;t<fc.count;t+=3) for (let k=1;k<3;k++) fc.setXYZ(t+k,fc.getX(t),fc.getY(t),fc.getZ(t)); // one tone a facet
  flat.computeVertexNormals();
  g.dispose();
  const mesh=new THREE.Mesh(flat,shared);
  Object.assign(mesh,{castShadow:true,receiveShadow:true,matrixAutoUpdate:false,name:'rubble'});
  // Stepped rings a person can climb and a car can ride over.
  const colliders=[],cx=(box[0]+box[2])/2,cz=(box[1]+box[3])/2,levels=Math.min(5,Math.max(1,Math.round(height*.8/.38)));
  for (let k=0;k<levels;k++) {
    const f=1.02-.62*k/Math.max(1,levels);
    colliders.push({type:'prism',kind:'rubble',id,ring:ring.map(([x,z])=>[cx+(x-cx)*f,cz+(z-cz)*f]),y0:base-1,y1:base+.3+.38*k,material});
  }
  return {mesh,colliders,top};
}

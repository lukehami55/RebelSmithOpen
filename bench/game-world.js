// A stand-in World with exactly the interface in docs/ARCHITECTURE.md, for play-testing the game kit.
import * as THREE from 'three';
import {rng,hashPoint} from '../src/core/rng.js';

const CELL=150,N=4,EXTENT=CELL*N+60; // crossings at multiples of CELL, -N..N
const hills=(x,z)=>3.2*Math.sin(x/105)+2.6*Math.cos(z/128)+1.1*Math.sin((x+z)/61);
const arterial=k=>k===0;
const halfOf=k=>arterial(k)?7.2:4.6;
const ring=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const NAMES=['Maple','Oak','Cedar','Elm','Main','Birch','Walnut','Pine','Summit'];

export function createFakeWorld(scene) {
  // --- surfaces ---------------------------------------------------------
  const road=v=>{const k=Math.round(v/CELL);return Math.abs(k)<=N?{k,d:Math.abs(v-k*CELL),half:halfOf(k)}:{k,d:1e9,half:0};};
  const LOT=[18,18,92,74],DRIVES=[[46,6,54,20],[18,40,18,40]],POND={x:-75,z:75,r:24},RAMP={x0:-3,x1:3,z0:300,z1:316,h:1.9},GRAVEL=[-130,18,-110,132];
  const inBox=(x,z,b)=>x>=b[0] && x<=b[2] && z>=b[1] && z<=b[3];
  function surface(x,z) {
    const a=road(x),b=road(z);
    if (a.d<=a.half || b.d<=b.half) return 'road';
    if (inBox(x,z,LOT)) return 'parking';
    if (inBox(x,z,DRIVES[0])) return 'driveway';
    if (a.d<=a.half+.15 || b.d<=b.half+.15) return 'curb';
    if ((a.d>a.half+1.6 && a.d<a.half+3.2) || (b.d>b.half+1.6 && b.d<b.half+3.2)) return 'sidewalk';
    if (inBox(x,z,GRAVEL)) return 'gravel';
    if (Math.hypot(x-POND.x,z-POND.z)<POND.r) return 'water';
    return 'ground';
  }
  function height(x,z) {
    const s=surface(x,z);
    let y=hills(x,z);
    if (s!=='road' && s!=='parking' && s!=='driveway') y+=.15;
    if (s==='water') y-=.5;
    if (x>RAMP.x0 && x<RAMP.x1 && z>RAMP.z0 && z<RAMP.z1) y+=(z-RAMP.z0)/(RAMP.z1-RAMP.z0)*RAMP.h;
    return y;
  }
  const inside=(x,z)=>Math.abs(x)<EXTENT && Math.abs(z)<EXTENT;
  const scratch=[];
  let calls=0;
  function groundAt(x,z) {
    if (!inside(x,z)) return null;
    calls++;
    const e=.06,s=surface(x,z),y=height(x,z);
    let nx=-(hills(x+e,z)-hills(x-e,z))/(2*e),nz=-(hills(x,z+e)-hills(x,z-e))/(2*e);
    if (x>RAMP.x0 && x<RAMP.x1 && z>RAMP.z0 && z<RAMP.z1) nz-=RAMP.h/(RAMP.z1-RAMP.z0);
    const l=Math.hypot(nx,1,nz);
    const out=scratch[calls&63] ??= {};
    out.y=y;out.nx=nx/l;out.ny=1/l;out.nz=nz/l;out.surface=s;
    return out;
  }
  // --- ground mesh ------------------------------------------------------
  const cuts=new Set();
  for (let v=-EXTENT;v<=EXTENT;v+=7.5) cuts.add(v);
  for (let k=-N;k<=N;k++) {
    const c=k*CELL,h=halfOf(k);
    for (const o of [h-.001,h+.001,h+.15,h+1.6,h+1.602,h+3.2,h+3.202,.07,.2,.201]) {cuts.add(c+o);cuts.add(c-o);}
    if (arterial(k)) for (const o of [3.55,3.65]) {cuts.add(c+o);cuts.add(c-o);}
  }
  for (const v of [...LOT,18.01,92.01,74.01,46,54,POND.x-POND.r,GRAVEL[0],GRAVEL[2],RAMP.x0,RAMP.x1,RAMP.z0,RAMP.z1,RAMP.x0-.01,RAMP.x1+.01,RAMP.z1+.01]) cuts.add(v);
  const line=[...cuts].sort((a,b)=>a-b).filter((v,i,l)=>i===0 || v-l[i-1]>.0005);
  const P=[],C=[],I=[],tone={road:[.075,.076,.08],parking:[.085,.086,.09],driveway:[.3,.29,.27],curb:[.42,.41,.39],sidewalk:[.46,.45,.42],gravel:[.3,.27,.22],water:[.03,.08,.1],ground:[.085,.14,.035]};
  for (let i=0;i<line.length-1;i++) for (let j=0;j<line.length-1;j++) {
    const x0=line[i],x1=line[i+1],z0=line[j],z1=line[j+1],mx=(x0+x1)/2,mz=(z0+z1)/2,s=surface(mx,mz);
    const a=road(mx),b=road(mz),raise=s==='road' || s==='parking' || s==='driveway'?0:.15;
    let c=tone[s];
    const crossing=a.d<a.half+1 && b.d<b.half+1;
    if (s==='road' && !crossing) {
      const [r,along]=a.d<=a.half?[a,mz]:[b,mx];
      if (r.d<.21 && r.d>.07) c=[.62,.42,.04];
      else if (arterial(r.k) && r.d>3.55 && r.d<3.65 && ((along%12)+12)%12<4) c=[.7,.7,.68];
    }
    if (s==='ground') {const t=.8+.4*(hashPoint(mx,mz,1)%100)/100;c=c.map(v=>v*t);}
    const y=(x,z)=>{let h=hills(x,z)+raise;if (s==='water') h-=.5;if (mx>RAMP.x0 && mx<RAMP.x1 && mz>RAMP.z0 && mz<RAMP.z1) h+=(z-RAMP.z0)/(RAMP.z1-RAMP.z0)*RAMP.h;return h;};
    const o=P.length/3;
    P.push(x0,y(x0,z0),z0,x1,y(x1,z0),z0,x1,y(x1,z1),z1,x0,y(x0,z1),z1);
    for (let k=0;k<4;k++) C.push(...c);
    I.push(o,o+2,o+1,o,o+3,o+2);
    // Riser where the next cell sits at another height.
    for (const [ex,ez,ax,az,bx,bz] of [[mx+(x1-x0)/2+.002,mz,x1,z0,x1,z1],[mx,mz+(z1-z0)/2+.002,x0,z1,x1,z1]]) {
      if (!inside(ex,ez)) continue;
      const t=surface(ex,ez),other=(t==='road' || t==='parking' || t==='driveway'?0:.15)-(t==='water'?.5:0),mine=raise-(s==='water'?.5:0);
      if (Math.abs(other-mine)<.01) continue;
      const q=P.length/3,h0=hills(ax,az),h1=hills(bx,bz);
      P.push(ax,h0+mine,az,bx,h1+mine,bz,bx,h1+other,bz,ax,h0+other,az);
      for (let k=0;k<4;k++) C.push(...tone.curb);
      I.push(q,q+1,q+2,q,q+2,q+3,q,q+2,q+1,q,q+3,q+2);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  const ground=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}));
  ground.receiveShadow=true;
  scene.add(ground);
  // Stall lines on the lot and the ramp side walls.
  const paint=new THREE.MeshStandardMaterial({color:0xcccccc,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2});
  const stalls=[];
  for (let x=LOT[0]+4;x<LOT[2]-4;x+=2.75) for (const z of [LOT[1]+3,LOT[1]+21,LOT[1]+38]) {
    const m=new THREE.BoxGeometry(.1,.02,5);m.translate(x,hills(x,z+2.5)+.012,z+2.5);stalls.push(m);
  }
  stalls.forEach(m=>scene.add(new THREE.Mesh(m,paint)));
  // --- buildings and trees ------------------------------------------------
  const colliders=[],bins=new Map(),key=(x,z)=>`${Math.floor(x/32)},${Math.floor(z/32)}`;
  const buildings=[],trees=[];
  const palette=[0x9a8f7d,0xb8b0a2,0x7d8890,0xa06a52,0xd6cfc2,0x6d7466];
  const address=(c,x0,z0,x1,z1)=>{
    colliders.push(c);
    for (let x=Math.floor(x0/32);x<=Math.floor(x1/32);x++) for (let z=Math.floor(z0/32);z<=Math.floor(z1/32);z++) {
      const k=`${x},${z}`;
      if (!bins.has(k)) bins.set(k,[]);
      bins.get(k).push(c);
    }
  };
  const random=rng(11);
  for (let i=-N;i<N;i++) for (let j=-N;j<N;j++) {
    const bx=i*CELL,bz=j*CELL;
    for (let a=0;a<4;a++) for (let b=0;b<4;b++) {
      const cx=bx+28+a*31+random()*4,cz=bz+28+b*31+random()*4,w=12+random()*8,d=11+random()*8;
      if (inBox(cx,cz,[LOT[0]-14,LOT[1]-14,LOT[2]+14,LOT[3]+14]) || Math.hypot(cx-POND.x,cz-POND.z)<POND.r+18 || inBox(cx,cz,[GRAVEL[0]-12,GRAVEL[1]-12,GRAVEL[2]+12,GRAVEL[3]+12])) continue;
      if (a>0 && a<3 && b>0 && b<3) {if (random()<.75) continue;}
      const tall=Math.abs(i)<1 && random()<.4?14+random()*16:4.5+random()*4;
      const y=hills(cx,cz)-1,r=ring(cx-w/2,cz-d/2,cx+w/2,cz+d/2);
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,tall+1,d),new THREE.MeshStandardMaterial({color:palette[Math.floor(random()*palette.length)],roughness:.85}));
      mesh.position.set(cx,y+(tall+1)/2,cz);mesh.castShadow=mesh.receiveShadow=true;
      scene.add(mesh);
      const c={type:'prism',ring:r,y0:y,y1:y+tall+1,kind:'building',id:`b${buildings.length}`};
      address(c,cx-w/2,cz-d/2,cx+w/2,cz+d/2);
      buildings.push({ring:r,mesh,c,hp:tall>10?900:300});
    }
  }
  const trunk=new THREE.CylinderGeometry(.16,.24,3,7).translate(0,1.5,0),crown=new THREE.IcosahedronGeometry(2.1,1).scale(1,1.25,1).translate(0,4.6,0);
  const spots=[];
  for (let k=0;k<420;k++) {
    const x=(random()*2-1)*(EXTENT-30),z=(random()*2-1)*(EXTENT-30),s=surface(x,z);
    const a=road(x),b=road(z);
    if (s!=='ground' || a.d<a.half+4 || b.d<b.half+4 || buildings.some(q=>x>q.ring[0][0]-3 && x<q.ring[2][0]+3 && z>q.ring[0][1]-3 && z<q.ring[2][1]+3)) continue;
    spots.push([x,z,.8+random()*.7]);
  }
  const mk=(geo,color)=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color,roughness:.9}),spots.length);m.castShadow=m.receiveShadow=true;scene.add(m);return m;};
  const trunks=mk(trunk,0x5a4634),crowns=mk(crown,0x3f6b2a),m4=new THREE.Matrix4();
  spots.forEach(([x,z,s],k)=>{
    const y=height(x,z);
    m4.makeScale(s,s,s).setPosition(x,y,z);
    trunks.setMatrixAt(k,m4);crowns.setMatrixAt(k,m4);
    const c={type:'cylinder',x,z,r:.24*s,y0:y,y1:y+6*s,kind:'tree',id:k};
    trees.push({c,hp:120});
    address(c,x-.4,z-.4,x+.4,z+.4);
  });
  // Breakable posts along Main Street.
  const posts=[],postGeo=new THREE.CylinderGeometry(.045,.045,2.4,8).translate(0,1.2,0),postMat=new THREE.MeshStandardMaterial({color:0x8a9093,roughness:.5,metalness:.6});
  for (let z=-560;z<560;z+=37) {
    const x=8.4,y=height(x,z),s=surface(x,z);
    if (s!=='ground') continue;
    const mesh=new THREE.Mesh(postGeo,postMat);
    mesh.position.set(x,y,z);mesh.castShadow=true;scene.add(mesh);
    const c={type:'cylinder',x,z,r:.06,y0:y,y1:y+2.4,kind:'sign',id:`p${posts.length}`};
    posts.push({c,mesh});address(c,x,z,x,z);
  }
  const found=[],seen=new Set();
  function near(x,z,r) {
    found.length=0;seen.clear();
    for (let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++) for (let j=Math.floor((z-r)/32);j<=Math.floor((z+r)/32);j++)
      for (const c of bins.get(`${i},${j}`) ?? []) if (!c.gone && !seen.has(c)) {seen.add(c);found.push(c);}
    return found.slice();
  }
  // --- lanes --------------------------------------------------------------
  const lanes=[],y3=(x,z)=>[x,hills(x,z),z];
  const polyline=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(l/12));return Array.from({length:n+1},(_,k)=>y3(x0+(x1-x0)*k/n,z0+(z1-z0)*k/n));};
  const lengthOf=p=>p.slice(1).reduce((s,q,k)=>s+Math.hypot(q[0]-p[k][0],q[1]-p[k][1],q[2]-p[k][2]),0);
  const into=new Map(),from=new Map(),add=(m,k,v)=>{if (!m.has(k)) m.set(k,[]);m.get(k).push(v);};
  for (const axis of ['x','z']) for (let k=-N;k<=N;k++) for (let s=-N;s<N;s++) {
    // axis 'z': a street running along z at x=k*CELL, from crossing s to s+1.
    const c=k*CELL,count=arterial(k)?2:1,w=3.55,at=(u,off)=>axis==='z'?[c+off,u]:[u,c+off];
    const t0=s*CELL+halfOf(s)+3.4,t1=(s+1)*CELL-halfOf(s+1)-3.4;
    for (const dir of [1,-1]) {
      const group=Array.from({length:count},(_,i)=>{
        // Right-hand traffic: travelling +z keeps to -x; travelling +x keeps to +z.
        const off=(i+.5)*w*dir*(axis==='z'?-1:1)*1+(dir*(axis==='z'?-1:1))*.1;
        const [x0,z0]=at(dir>0?t0:t1,off),[x1,z1]=at(dir>0?t1:t0,off),points=polyline(x0,z0,x1,z1);
        const end=dir>0?s+1:s,start=dir>0?s:s+1,node=axis==='z'?`${k},${end}`:`${end},${k}`,origin=axis==='z'?`${k},${start}`:`${start},${k}`;
        const signal=(axis==='z'?(arterial(k) || arterial(end)):(arterial(k) || arterial(end))) && Math.abs(end)<N;
        const lane={id:`${axis}${k}/${s}/${dir}/${i}`,points,speed:arterial(k)?15.6:11.2,width:w,cls:arterial(k)?'primary':'residential',name:axis==='z'?`${NAMES[k+N]} Street`:`${['First','Second','Third','Fourth','Central','Fifth','Sixth','Seventh','Eighth'][k+N]} Avenue`,
          left:null,right:null,next:[],control:signal?'signal':(axis==='z' || Math.abs(end)===N)?'stop':'none',stopAt:0,signal:null,length:lengthOf(points),minor:false,index:i,count,axis,dir};
        lane.stopAt=lane.length-.8;
        if (signal) lane.signal={node,phase:axis==='z'?0:1,x:axis==='z'?c:end*CELL,z:axis==='z'?end*CELL:c};
        add(into,node,lane);add(from,origin,lane);
        return lane;
      });
      group.forEach((l,i)=>{l.left=group[i-1]?.id ?? null;l.right=group[i+1]?.id ?? null;});
      lanes.push(...group);
    }
  }
  for (const [node,list] of into) for (const a of list) for (const b of from.get(node) ?? []) {
    const p=a.points.at(-1),q=b.points[0],d=a.axis==='z'?[0,a.dir]:[a.dir,0],e=b.axis==='z'?[0,b.dir]:[b.dir,0],cross=d[0]*e[1]-d[1]*e[0],dot=d[0]*e[0]+d[1]*e[1];
    const turn=dot>.5?'s':dot<-.5?'u':cross>0?'r':'l';
    if (turn==='u') {if ((from.get(node) ?? []).some(o=>o!==b && o.axis!==a.axis)) continue;}
    if (turn==='s' && a.index!==b.index) continue;
    if (turn==='l' && (a.index!==0 || b.index!==0)) continue;
    if (turn==='r' && (a.index!==a.count-1 || b.index!==b.count-1)) continue;
    const gap=Math.hypot(q[0]-p[0],q[2]-p[2]),k=turn==='u'?6:gap*.42,points=[];
    for (let i=0;i<=10;i++) {
      const t=i/10,u=1-t,v=[0,2].map((c,n)=>p[c]*u**3+3*(p[c]+d[n]*k)*u*u*t+3*(q[c]-e[n]*k)*u*t*t+q[c]*t**3);
      points.push(y3(v[0],v[1]));
    }
    const link={id:`${a.id}=>${b.id}`,points,speed:turn==='s'?a.speed:turn==='r'?5.5:6.5,width:a.width,cls:a.cls,name:a.name,left:null,right:null,next:[b.id],control:'none',stopAt:0,signal:null,length:lengthOf(points),minor:false,junction:node,turn};
    a.next.push(link.id);lanes.push(link);
  }
  const listeners=new Set();
  return {
    groundAt,network:{lanes},ready:inside,surface,hills,LOT,
    colliders:near,
    onTile(f) {listeners.add(f);return ()=>listeners.delete(f);},
    mapData:()=>({water:[{outer:Array.from({length:24},(_,k)=>[POND.x+Math.cos(k/12*Math.PI)*POND.r,POND.z+Math.sin(k/12*Math.PI)*POND.r])}],buildings:buildings.filter(b=>!b.c.gone).map(b=>b.ring)}),
    /** Destruction hook: returns true when the thing is destroyed. */
    damage(hit) {
      const c=hit.collider;
      if (!c) return false;
      if (c.kind==='sign') {const p=posts.find(q=>q.c===c);if (hit.amount>4 && p) {c.gone=true;p.mesh.visible=false;return true;}}
      if (c.kind==='tree' && hit.weapon!=='bullet') {
        const t=trees[c.id];
        t.hp-=hit.amount;
        if (t.hp<0 && !c.gone) {c.gone=true;m4.makeScale(0,0,0);trunks.setMatrixAt(c.id,m4);crowns.setMatrixAt(c.id,m4);trunks.instanceMatrix.needsUpdate=crowns.instanceMatrix.needsUpdate=true;return true;}
      }
      if (c.kind==='building' && hit.weapon!=='bullet') {
        const b=buildings.find(q=>q.c===c);
        b.hp-=hit.amount;
        b.mesh.material.color.multiplyScalar(.75);
        if (b.hp<0) {b.mesh.scale.y=.12;b.mesh.position.y=c.y0+(c.y1-c.y0)*.06;c.gone=true;return true;}
      }
      return false;
    },
    stats:()=>{const n=calls;calls=0;return n;},
  };
}

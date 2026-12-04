// What lives under the surface, near the eye and only while it is under: weeds on the bed and fish in the water, of the
// kinds that belong to that water and that part of the country. Each cell of the bed decides its own (seeded by place), so
// they are the same when the eye comes back; the murk hides where they begin.
//   const life=createBeneath({scene,world,camera}); life.update(dt,on,water)
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {env} from '../../render/environment.js';

const CELL=5,WEEDS=900,FISH=160,SCHOOL=24;
// Species: [name, length m, depth of body / length, colour (linear), back colour, schooling 1..n, mid-water 0 bed..1 surface]
const SPECIES={
  bluegill:[.18,.5,[.16,.17,.07],[.05,.08,.05],7,.4],bass:[.38,.3,[.14,.17,.08],[.03,.06,.03],2,.45],perch:[.22,.27,[.32,.27,.06],[.06,.08,.03],8,.35],
  walleye:[.45,.22,[.28,.22,.08],[.07,.07,.04],3,.2],pike:[.7,.16,[.12,.15,.06],[.04,.06,.03],1,.5],catfish:[.5,.2,[.09,.08,.07],[.03,.03,.03],1,.05],
  carp:[.55,.3,[.25,.18,.07],[.08,.06,.03],3,.15],trout:[.32,.22,[.22,.22,.17],[.05,.08,.06],4,.45],tilapia:[.25,.4,[.18,.19,.14],[.06,.07,.06],6,.4],
  gar:[.8,.12,[.15,.14,.08],[.05,.05,.03],1,.7],mullet:[.3,.22,[.38,.4,.42],[.1,.13,.15],14,.6],snook:[.6,.2,[.4,.4,.36],[.12,.12,.1],2,.5],
  sheepshead:[.35,.42,[.4,.4,.38],[.05,.05,.05],3,.25],redfish:[.55,.27,[.42,.2,.08],[.15,.08,.04],3,.2],striper:[.6,.24,[.45,.46,.47],[.08,.1,.12],5,.45],
  rockfish:[.35,.33,[.45,.15,.07],[.15,.06,.03],3,.25],surfperch:[.22,.45,[.4,.42,.4],[.15,.16,.15],10,.5],
  grunt:[.25,.38,[.6,.5,.15],[.2,.25,.3],12,.3],wrasse:[.18,.3,[.15,.45,.35],[.3,.1,.4],6,.35],tang:[.2,.55,[.06,.15,.6],[.04,.08,.35],6,.5],
};
/** Who lives here: [species, weight], and what grows on the bed. */
export function inhabitants(kind,{lat=40,lon=-95,warm=false}={}) {
  const salt=kind==='ocean' || kind==='bay',north=lat>41,south=warm || lat<33;
  if (kind==='pool' || kind==='basin') return {fish:[],weed:0};
  if (salt) {
    if (lat<25.9 && lon>-83) return {fish:[['grunt',3],['wrasse',2],['tang',1.5],['snook',.5]],weed:.35,tone:[.12,.16,.05],reef:true};
    if (south) return {fish:[['mullet',3],['snook',1],['sheepshead',1.5],['redfish',1.5]],weed:.7,tone:[.08,.13,.04]};
    if (lon<-117) return {fish:[['rockfish',2],['surfperch',2]],weed:.5,tone:[.16,.12,.03],kelp:true};
    return {fish:[['striper',2],['mullet',1]],weed:.35,tone:[.1,.12,.05]};
  }
  if (kind==='river' || kind==='stream') {
    if (north || lon<-104) return {fish:[['trout',3],['catfish',north?.3:1],['carp',.6]],weed:.35,tone:[.1,.13,.05]};
    return {fish:[['catfish',2],['bass',1.5],['carp',1.5],['gar',south?.8:0]],weed:.4,tone:[.1,.12,.05]};
  }
  if (south) return {fish:[['bass',2],['bluegill',3],['tilapia',lat<29?2:0],['gar',.6],['catfish',.6]],weed:1,tone:[.09,.14,.04]};
  return {fish:[['bluegill',3],['bass',2],['perch',north?2.5:1],['walleye',north && kind==='lake'?1.5:0],['pike',north?.6:0],['catfish',.4]],weed:1,tone:[.08,.13,.04]};
}

function weedGeometry() {
  // A few strands rising and leaning, broad near the bed.
  const p=[],n=[],idx=[],uv=[];
  for (let s=0;s<5;s++) {
    const a=s*2.4,r=.06*s,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.7+.25*((s*7)%3),w=.035;
    for (let i=0;i<=5;i++) {
      const u=i/5,o=p.length/3;
      p.push(x-Math.sin(a)*w*(1-u*.7),u*h,z+Math.cos(a)*w*(1-u*.7),x+Math.sin(a)*w*(1-u*.7),u*h,z-Math.cos(a)*w*(1-u*.7));
      n.push(Math.cos(a),.3,Math.sin(a),Math.cos(a),.3,Math.sin(a));uv.push(u,s,u,s);
      if (i<5) idx.push(o,o+1,o+2,o+1,o+3,o+2);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  return g;
}
function fishGeometry() {
  // Unit length along +z, nose at +.5; height and width scaled per fish. A tail fin and a dorsal fin.
  const prof=[[-.5,.0],[-.42,.07],[-.3,.16],[-.1,.22],[.1,.22],[.3,.17],[.45,.08],[.5,0]],g=new THREE.LatheGeometry(prof.map(([z,r])=>new THREE.Vector2(r,z)),8).rotateX(Math.PI/2);
  g.scale(.45,1,1);
  const tail=new THREE.BufferGeometry(),fin=[-.45,0,0,-.66,.2,0,-.66,-.2,0];
  tail.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.45,0,.22,-.66,0,-.22,-.66, 0,.2,-.05,0,.33,-.22,0,.18,-.3],3));
  tail.setAttribute('normal',new THREE.Float32BufferAttribute([1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0],3));
  tail.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,0,0,0,0,0,0,0,0,0],2));
  tail.setIndex([0,1,2,3,4,5]);
  void fin;
  const body=g.toNonIndexed(),t=tail.toNonIndexed(),out=new THREE.BufferGeometry();
  for (const name of ['position','normal']) out.setAttribute(name,new THREE.Float32BufferAttribute([...body.attributes[name].array,...t.attributes[name].array],3));
  return out;
}

export function createBeneath({scene,world,camera}) {
  const time=env.uTime,weedMat=new THREE.MeshLambertMaterial({color:'#ffffff',side:THREE.DoubleSide}),fishMat=new THREE.MeshLambertMaterial({color:'#ffffff',side:THREE.DoubleSide});
  weedMat.onBeforeCompile=p=>{
    p.uniforms.uTime=time;
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        {vec3 at=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float u=uv.x*uv.x,ph=at.x*.7+at.z*.9+uv.y*1.3;
         transformed.x+=sin(uTime*.9+ph)*.16*u;transformed.z+=cos(uTime*.7+ph*1.3)*.12*u;}`);
  };
  weedMat.customProgramCacheKey=()=>'beneath-weed';
  fishMat.onBeforeCompile=p=>{
    p.uniforms.uTime=time;
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        {vec3 at=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float tail=max(0.,.25-transformed.z);
         transformed.x+=sin(uTime*7.+at.x*3.1+at.z*1.7-transformed.z*5.)*.22*tail*tail*4.;}
        #ifdef USE_INSTANCING_COLOR
        vColor.rgb=mix(instanceColor*.35,instanceColor,smoothstep(-.12,.1,-position.y));
        #endif`);
  };
  fishMat.customProgramCacheKey=()=>'beneath-fish';
  const weeds=new THREE.InstancedMesh(weedGeometry(),weedMat,WEEDS),fish=new THREE.InstancedMesh(fishGeometry(),fishMat,FISH);
  for (const m of [weeds,fish]) {
    m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(m.count*3),3);
    Object.assign(m,{frustumCulled:false,castShadow:false,receiveShadow:false,count:0,name:'beneath'});
    scene.add(m);
  }
  const schools=new Map(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),V=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color();
  let seen=0;
  const beds=new Map();
  /** The weeds of one cell of the bed: [matrix, r, g, b] each. */
  function bedOf(x0,z0,life) {
    const R=rng((Math.floor(x0/CELL)*73856093^Math.floor(z0/CELL)*19349663)>>>0),out=[],count=Math.floor(R()*7*life.weed);
    for (let k=0;k<count;k++) {
      const x=x0+R()*CELL,z=z0+R()*CELL,a=R(),b=R(),q=world.waterAt?.(x,z),g=q && world.groundAt(x,z,q.y-.3);
      if (!q || !g || q.depth<.4) continue;
      // Littoral weeds thin out below four metres; tall kelp stands in cold Pacific water.
      const deep=q.y-g.y;
      if (a>(life.kelp?.9:1.2-deep*.22)) continue;
      const tall=life.kelp?Math.min(deep*.9,2+b*6):Math.min(deep*.75,.5+b*1.3+(deep>2?R()*.8:0));
      M.compose(V.set(x,g.y-.05,z),Q.setFromEuler(E.set(0,R()*6.28,0)),S.set(.8+R()*.6,tall,.8+R()*.6));
      const t=life.tone ?? [.08,.13,.04],v=.75+R()*.5;
      out.push(M.toArray(new Float32Array(16)),t[0]*v,t[1]*v,t[2]*v);
    }
    return out;
  }
  const pick=(list,R)=>{let t=0;for (const [,w] of list) t+=w;let q=R()*t;for (const [k,w] of list) if ((q-=w)<=0) return k;return list[0]?.[0];};
  function update(dt,on) {
    const c=camera.position,w=on?world.waterAt?.(c.x,c.z):null;
    if (!w || w.pool) {weeds.count=fish.count=0;weeds.visible=fish.visible=false;return;}
    const region=world.source?.region ?? {},life=inhabitants(w.kind,region),reach=w.kind==='ocean' || w.kind==='bay'?32:22;
    let nw=0,nf=0;
    const cx=Math.floor(c.x/CELL),cz=Math.floor(c.z/CELL),n=Math.ceil(reach/CELL);
    for (let j=-n;j<=n;j++) for (let i=-n;i<=n;i++) {
      const x0=(cx+i)*CELL,z0=(cz+j)*CELL;
      if (Math.hypot(x0+CELL/2-c.x,z0+CELL/2-c.z)>reach+CELL) continue;
      const key=(cx+i)+','+(cz+j);
      let rows=beds.get(key);
      if (!rows) beds.set(key,rows=bedOf(x0,z0,life));
      for (let k=0;k<rows.length && nw<WEEDS;k+=4) {
        M.fromArray(rows[k]);M.toArray(weeds.instanceMatrix.array,nw*16);
        weeds.instanceColor.setXYZ(nw++,rows[k+1],rows[k+2],rows[k+3]);
      }
    }
    if (beds.size>600) for (const k of [...beds.keys()].slice(0,300)) beds.delete(k);
    // Schools keep a home by their cell of the water, near the bed and the weeds; the fish hold places about the school's
    // middle (a shoal, not a file), the middle wanders about home and turns away from the swimmer, who scatters it a little.
    seen+=dt;
    const big=12,bx=Math.floor(c.x/big),bz=Math.floor(c.z/big),m=Math.ceil(reach/big);
    for (let j=-m;j<=m;j++) for (let i=-m;i<=m;i++) {
      const key=(bx+i)+','+(bz+j),R=rng(((bx+i)*83492791^(bz+j)*2654435761)>>>0);
      if (R()>.2 || !life.fish.length) continue;
      const kind=pick(life.fish,R),sp=SPECIES[kind];
      if (!sp) continue;
      let s=schools.get(key);
      if (s===undefined) {
        const hx=(bx+i+R())*big,hz=(bz+j+R())*big,q=world.waterAt?.(hx,hz),g=q && world.groundAt(hx,hz,q.y-.3),deep=q && g?q.y-g.y:0;
        // Most fish keep to the weedy shallows; only bottom feeders and walleye go deep.
        if (!q || !g || deep<.8 || deep>(sp[5]<.25?9:5)) {schools.set(key,null);continue;}
        const n=Math.max(1,Math.min(SCHOOL,Math.round(sp[4]*(.6+R()*.8)))),list=[],gap=sp[0]*2.6,wide=Math.sqrt(n)*gap*.6;
        for (let k=0;k<n;k++) {const a=R()*6.28,r=Math.sqrt(R())*wide;list.push({ox:Math.cos(a)*r,oz:Math.sin(a)*r*1.4,oy:(R()-.5)*gap*.5,size:sp[0]*(.75+R()*.5),phase:R()*9,x:hx,z:hz,y:0,yaw:0});}
        s={hx,hz,x:hx,z:hz,bed:g.y,top:q.y,kind,sp,list,yaw:R()*6.28,v:.15+R()*.15,spread:1,scare:0};
        schools.set(key,s);
      }
      if (!s) continue;
      // The middle: wander, keep within a few metres of home, flee the swimmer.
      const away=Math.hypot(s.x-c.x,s.z-c.z),home=Math.hypot(s.hx-s.x,s.hz-s.z);
      s.scare=Math.max(0,s.scare-dt*.4)+(away<4?dt*2:0);
      const fear=Math.min(1,s.scare);
      let want=s.yaw+Math.sin(seen*.23+s.hx)*.8*dt;
      if (home>5) want=Math.atan2(s.hx-s.x,s.hz-s.z);
      if (fear>.05) want=Math.atan2(s.x-c.x,s.z-c.z);
      let d=want-s.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));
      s.yaw+=d*Math.min(1,dt*(fear>.05?3:home>5?.8:4));
      const v=s.v+fear*1.6;
      const nx=s.x+Math.sin(s.yaw)*v*dt,nz=s.z+Math.cos(s.yaw)*v*dt,q=world.waterAt?.(nx,nz),g=q && world.groundAt(nx,nz,q.y-.3);
      if (q && g && q.y-g.y>.6) {s.x=nx;s.z=nz;s.bed+=(g.y-s.bed)*Math.min(1,dt*2);s.top=q.y;} else s.yaw+=Math.PI*dt;
      s.spread+=((1+fear*.7)-s.spread)*Math.min(1,dt*2);
      // Height over the bed by kind: catfish on it, sunfish and bass about the weed tops, open-water kinds higher.
      const lift=Math.min(.2+s.sp[5]*1.6,s.top-s.bed-.35),cy=s.bed+Math.max(.15,lift),cs=Math.cos(s.yaw),sn=Math.sin(s.yaw);
      for (const f of s.list) {
        if (nf>=FISH) break;
        const ox=f.ox*s.spread+Math.sin(seen*.6+f.phase)*.15*sp[0]*4,oz=f.oz*s.spread+Math.cos(seen*.5+f.phase)*.1*sp[0]*4;
        const tx=s.x+ox*cs+oz*sn,tz=s.z-ox*sn+oz*cs,ty=cy+f.oy+Math.sin(seen*.4+f.phase)*.05;
        if (!f.y) {f.x=tx;f.z=tz;f.y=ty;f.yaw=s.yaw;}
        f.x+=(tx-f.x)*Math.min(1,dt*1.5);f.z+=(tz-f.z)*Math.min(1,dt*1.5);f.y+=(ty-f.y)*Math.min(1,dt*1.5);
        let dy=s.yaw+Math.sin(seen*.9+f.phase)*.18-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=dy*Math.min(1,dt*3);
        // Lathe radius .22 a unit of length: the body's depth is sp[1] of its length.
        M.compose(V.set(f.x,f.y,f.z),Q.setFromEuler(E.set(0,f.yaw,0)),S.set(f.size,f.size*s.sp[1]/.44,f.size));
        M.toArray(fish.instanceMatrix.array,nf*16);
        C.setRGB(...s.sp[2]);
        fish.instanceColor.setXYZ(nf++,C.r,C.g,C.b);
      }
    }
    if (schools.size>400) for (const k of [...schools.keys()].slice(0,200)) schools.delete(k);
    for (const [mesh,count] of [[weeds,nw],[fish,nf]]) {
      mesh.count=count;mesh.visible=count>0;
      if (count) {mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
    }
  }
  return {update,dispose() {for (const m of [weeds,fish]) {scene.remove(m);m.geometry.dispose();m.material.dispose();}}};
}

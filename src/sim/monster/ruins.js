// What a fallen building looks like close to. Its heap is given a surface of broken slabs, brick and dust, worked out where it is drawn
// (each slab lies at its own tilt over the next), and beams, slabs and bent steel stand up out of it, so that its outline is broken too.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';

const MOST=1500;

/** For destruction's heaps (createDestruction heaps). Colours it finds there are the dust; the slabs are its own. */
export function createHeapMaterial() {
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});
  material.name='fallen';
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLie;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLie=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',/* glsl */`#include <common>
      varying vec3 vLie;
      vec3 gTilt;
      vec4 hash4(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
      // The topmost of the slabs that lie over p: how far in from its rim, its own numbers, and how near another one's rim is (its shadow).
      float slabs(vec2 p,out vec4 own,out vec2 spot,out float shade){
        vec2 c=floor(p);float top=-1.,rim=0.;own=vec4(0.);spot=vec2(0.);shade=1.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 k=c+vec2(i,j);vec4 h=hash4(k);if(h.w<.16)continue;
          vec4 g=hash4(k+71.7);float a=h.z*6.283,s=sin(a),o=cos(a);
          vec2 q=p-k-h.xy;q=vec2(q.x*o+q.y*s,q.y*o-q.x*s);
          vec2 half_=vec2(.36+.42*g.x,.16+.34*g.y);
          float d=max(abs(q.x)-half_.x+.10*sin(q.y*9.+g.z*6.),abs(q.y)-half_.y+.07*sin(q.x*11.+g.w*6.));
          if(d<0.&&g.z>top){top=g.z;own=vec4(g.xyz,h.w);spot=q;rim=-d;}
          else if(d>=0.&&d<.16&&g.z>top)shade=min(shade,.42+3.6*d);
        }
        return top<0.?0.:rim;
      }`)
      .replace('#include <color_fragment>',/* glsl */`
      {
        vec3 dust=vColor.rgb;float px=max(length(dFdx(vLie.xz)),length(dFdy(vLie.xz)));
        vec4 a,b;vec2 sa,sb;float da,db;
        float big=slabs(vLie.xz/3.4,a,sa,da),small_=slabs(vLie.zx/1.05+vLie.y*.3,b,sb,db);
        float seeBig=1.-smoothstep(.9,2.6,px),seeSmall=1.-smoothstep(.28,.8,px);
        // concrete, brick, roofing, plaster, rusted steel
        #define KIND(h) (h<.46?vec3(.27,.262,.25):h<.62?vec3(.27,.135,.095):h<.78?vec3(.085,.083,.085):h<.9?vec3(.43,.41,.375):vec3(.21,.105,.055))
        vec3 c=dust*.62;
        vec2 tilt=vec2(0.);
        if(small_>0.){c=mix(c,KIND(b.z)*(.6+.75*b.x),.88*seeSmall);tilt=mix(tilt,(b.xy-.5)*1.5,seeSmall);}
        c*=mix(1.,mix(.5,1.,smoothstep(0.,.07,small_))*db,seeSmall*.9);
        if(big>0.){c=mix(c,KIND(fract(a.z*7.3))*(.66+.6*a.y),seeBig);c*=mix(1.,.55+.45*smoothstep(0.,.035,big),seeBig);tilt=mix(tilt,(a.xy-.5)*1.7,seeBig);
          // what is left of the dust on it
          float n=hash4(floor(vLie.xz*3.1)).x;c=mix(c,dust*.7,.28*n*seeBig);}
        else c*=mix(1.,da,seeBig);
        diffuseColor.rgb=mix(dust*.62,c,max(seeBig,seeSmall));
        gTilt=vec3(tilt.x,0.,tilt.y);
      }`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gTilt,0.)).xyz);');
  };
  material.customProgramCacheKey=()=>'fallen';
  return material;
}

/** A slab with its edges bitten off. */
export const broken=(w,h,d,seed)=>{
  const R=rng(seed),g=new THREE.BoxGeometry(w,h,d,3,1,2).toNonIndexed(),p=g.attributes.position,memo=new Map();
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=`${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;let o=memo.get(k);
    if (!o) memo.set(k,o=[(R()-.5)*w*.2,(R()-.5)*h*.35,(R()-.5)*d*.24]);
    p.setXYZ(i,x+o[0],y+o[1],z+o[2]);
  }
  g.computeVertexNormals();g.deleteAttribute('uv');
  return g;
};

/** The pieces that stand up out of the heaps. depth(x,z): how deep it lies there; ground(x,z): what it lies on. */
export function createLitter(scene,{depth,ground,quality=1}) {
  const kinds=[
    {g:broken(1,.14,.72,5),share:.5,size:[1.6,5],lean:.75,tones:[[.3,.29,.275],[.23,.225,.215],[.36,.345,.315]]},
    {g:broken(1,.55,.6,8),share:.28,size:[.8,2.2],lean:1.2,tones:[[.28,.15,.11],[.3,.29,.27],[.2,.195,.19]]},
    {g:broken(1,.05,.06,9),share:.22,size:[3.5,8],lean:.95,tones:[[.17,.08,.045],[.1,.095,.09]]},
  ];
  const material=new THREE.MeshStandardMaterial({roughness:.94}),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),s=new THREE.Vector3(),tone=new THREE.Color();
  const meshes=kinds.map((k,i)=>{const mesh=new THREE.InstancedMesh(k.g,material,Math.round(MOST*k.share));Object.assign(mesh,{name:'litter '+i,count:0,visible:false,castShadow:true,receiveShadow:true,frustumCulled:false});mesh.setColorAt(0,tone.set(1,1,1));scene.add(mesh);return mesh;});
  let heaps=[],rising=[];
  function write() {
    meshes.forEach((mesh,i)=>{
      const list=heaps.flatMap(h=>h.pieces[i]).slice(-mesh.instanceMatrix.count);
      list.forEach((o,n)=>{o.slot=n;mesh.setMatrixAt(n,m.compose(v.set(o.x,o.y-o.sunk,o.z),q.setFromEuler(e.set(o.a,o.b,o.c)),s.setScalar(o.size)));mesh.setColorAt(n,tone.setRGB(...o.tone));});
      mesh.count=list.length;mesh.visible=list.length>0;
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    });
  }
  return {
    /** A building is down: e {id,ring,x,z,r,area,height}. inside(x,z): is it over its footprint? */
    add(entry,inside) {
      const R=rng(Math.abs(Math.round(entry.x*13+entry.z*7))+1),r=(a,b)=>a+R()*(b-a),n=Math.min(150,12+entry.area*.1)*quality*Math.min(1.2,.5+entry.height/24),pieces=kinds.map(()=>[]);
      for (let k=0;k<n;k++) {
        const a=R()*6.283,d=Math.sqrt(R())*entry.r,x=entry.x+Math.cos(a)*d,z=entry.z+Math.sin(a)*d;
        if (!inside(x,z)) continue;
        const u=R(),i=u<kinds[0].share?0:u<kinds[0].share+kinds[1].share?1:2,K=kinds[i],size=r(...K.size)*Math.min(1.15,.6+entry.height/40),y=(ground(x,z)?.y ?? entry.base)+depth(x,z),t=K.tones[R()*K.tones.length|0],w=r(.7,1.15);
        pieces[i].push({x,y:y+size*(i===1?.12:.16)*R(),z,a:r(-1,1)*K.lean*.5,b:R()*6.283,c:r(-1,1)*K.lean,size,tone:t.map(q=>q*w),sunk:7});
      }
      const heap={entry,pieces,t:0};
      heaps.push(heap);rising.push(heap);
      write();
    },
    /** They come up with the heap, under its dust. */
    update(dt) {
      if (!rising.length || !(dt>0)) return;
      for (const h of rising) {h.t+=dt;const k=Math.min(1,Math.max(0,h.t-.8)/1.6),sunk=7*(1-k*k*(3-2*k));for (const list of h.pieces) for (const o of list) o.sunk=sunk;}
      rising=rising.filter(h=>h.t<2.5);
      write();
    },
    /** Only what still lies there. gone(entry). */
    keep(gone) {const n=heaps.length;heaps=heaps.filter(h=>gone(h.entry));rising=rising.filter(h=>heaps.includes(h));if (heaps.length!==n) write();},
    rehearse(on,p) {for (const mesh of meshes) {if (on) {mesh.setMatrixAt(0,m.makeTranslation(p.x,p.y,p.z));mesh.count=1;mesh.visible=true;}else {mesh.count=0;mesh.visible=false;}}},
  };
}

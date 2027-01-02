// The inside of the helicopter, an arm's length from the player's eye all through the fight: the ring of its open door, what is fixed about
// it, the pilot in front, and how the light falls in. Its own measures as in helicopter.js: x left, y up, z ahead, metres.
import * as THREE from 'three';

const PAINT=[.165,.171,.166],METAL=[.34,.345,.35],RUBBER=[.012,.012,.013],WEB=[.115,.105,.082],CLOTH=[.055,.062,.050],SKIN=[.045,.043,.04],HELMET=[.33,.34,.33],DARK=[.02,.021,.023];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const paint=(g,[r,gr,b])=>{const n=g.attributes.position.count,c=new Float32Array(n*3);for (let i=0;i<n;i++) c.set([r,gr,b],i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g;};
const ball=(r,[sx,sy,sz],[x,y,z],c,n=22)=>paint(new THREE.SphereGeometry(r,n,Math.round(n*.7)).scale(sx,sy,sz).translate(x,y,z),c);
const limb=(points,radii,c,n=26)=>{ // a tube whose thickness changes along it
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(curve,n,1,14),p=g.attributes.position,at=new THREE.Vector3(),v=new THREE.Vector3();
  for (let i=0;i<=n;i++) {const k=i/n,u=k*(radii.length-1),j=Math.min(radii.length-2,Math.floor(u)),r=radii[j]+(radii[j+1]-radii[j])*(u-j);curve.getPointAt(k,at);for (let a=0;a<=14;a++) {const q=i*15+a;v.fromBufferAttribute(p,q).sub(at).multiplyScalar(r).add(at);p.setXYZ(q,v.x,v.y,v.z);}}
  g.computeVertexNormals();return paint(g,c);
};

/** A profile led round the opening of a door: points of it [outward from the opening, out of the ship], metres. */
function led({side,skin,front,back,low,high},profile,colour,{round=.17,grow=0}={}) {
  const path=[],turn=9,z0=back-grow,z1=front+grow,y0=low-grow,y1=high+grow;
  for (const [cz,cy,from] of [[z1-round,y1-round,0],[z0+round,y1-round,1],[z0+round,y0+round,2],[z1-round,y0+round,3]]) for (let k=0;k<=turn;k++) {const a=(from+k/turn)*Math.PI/2;path.push([cz+Math.cos(a)*round,cy+Math.sin(a)*round,Math.cos(a),Math.sin(a)]);}
  // The long sides are divided too, for the skin is curved between.
  const line=[];path.forEach((p,i)=>{const q=path[(i+1)%path.length],n=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/.09));for (let k=0;k<n;k++) line.push(p.map((v,j)=>v+(q[j]-v)*k/n));});
  const P=[],I=[],W=profile.length,N=line.length;
  for (const [z,y,nz,ny] of line) for (const [a,b] of profile) {const yy=y+ny*a;P.push(side*(skin(yy)+b),yy,z+nz*a);}
  for (let i=0;i<N;i++) for (let j=0;j<W-1;j++) {const a=i*W+j,b=a+1,c=(i+1)%N*W+j,d=c+1;I.push(...(side>0?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);
  const flat=g.toNonIndexed();flat.computeVertexNormals();smoothed(flat);
  return paint(flat,colour);
}
/** Normals evened over edges flatter than about 40 degrees: round where it is round, crisp where it is bent. */
function smoothed(g) {
  const p=g.attributes.position,n=g.attributes.normal,by=new Map(),key=i=>`${Math.round(p.getX(i)*2e4)},${Math.round(p.getY(i)*2e4)},${Math.round(p.getZ(i)*2e4)}`,old=n.array.slice();
  for (let i=0;i<p.count;i++) {const k=key(i);(by.get(k) ?? by.set(k,[]).get(k)).push(i);}
  for (const list of by.values()) for (const i of list) {let x=0,y=0,z=0;for (const j of list) if (old[i*3]*old[j*3]+old[i*3+1]*old[j*3+1]+old[i*3+2]*old[j*3+2]>.76) {x+=old[j*3];y+=old[j*3+1];z+=old[j*3+2];}const l=Math.hypot(x,y,z) || 1;n.setXYZ(i,x/l,y/l,z/l);}
}

/** The door's ring: pressed metal over the edge of the skin and round into the cabin, the seal in its groove, and its rivets. */
export function doorRing(door) {
  const out=[led(door,[[.062,.001],[.058,.011],[.012,.014],[-.012,.010],[-.024,-.004],[-.027,-.030],[-.022,-.056],[-.006,-.070],[.030,-.080],[.078,-.094],[.094,-.090],[.102,-.046]],PAINT),
    led(door,[[-.022,-.012],[-.036,-.015],[-.041,-.024],[-.036,-.034],[-.022,-.037]],RUBBER)];
  const {side,skin,front,back,low,high}=door,rivet=(z,y)=>{const x=skin(y)-.0865;out.push(paint(new THREE.SphereGeometry(.0052,8,5).scale(.45,1,1).translate(side*x,y,z),METAL));};
  for (let k=0;k<13;k++) {const y=low+.16+(high-low-.32)*k/12;rivet(front+.052,y);rivet(back-.052,y);}
  for (let k=0;k<15;k++) {const z=back+.16+(front-back-.32)*k/14;rivet(z,high+.052);rivet(z,low-.05);}
  return out;
}

/** What is fixed inside: belts on the bench, rings and a ribbed plate on the floor, cables along the roof, a pouch and an extinguisher. */
export function fittings() {
  const list=[],box=(w,h,d,x,y,z,c)=>list.push(paint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c));
  for (const x of [-.55,0,.55]) for (const s of [-1,1]) list.push(limb([[x+s*.13,1.9,-1.49],[x+s*.12,1.6,-1.485],[x+s*.1,1.26,-1.44],[x+s*.05,1.225,-1.2]],[.016,.018,.018,.016],WEB,16));
  for (const x of [-.55,0,.55]) box(.07,.05,.022,x,1.235,-1.19,METAL);
  for (const s of [1,-1]) for (const z of [-.7,-.1,.5]) list.push(paint(new THREE.TorusGeometry(.024,.0045,8,18).rotateX(Math.PI/2).translate(s*.78,.796,z),METAL));
  for (const [x,r] of [[.24,.011],[.27,.008],[.295,.011],[-.3,.012]]) list.push(limb([[x,2.335,.8],[x+.004,2.33,.2],[x-.003,2.332,-.5],[x,2.325,-1.05]],[r,r],DARK,20));
  for (const z of [.55,-.05,-.65]) box(.17,.02,.03,.27,2.332,z,METAL);
  // By the front post, on the wall behind the seats: a pouch with its strap, and a small extinguisher in its clip.
  box(.2,.24,.05,.72,1.12,.79,WEB);box(.21,.07,.056,.72,1.225,.789,CLOTH);box(.03,.2,.004,.72,1.13,.761,DARK);
  list.push(paint(new THREE.CylinderGeometry(.042,.042,.27,20).translate(-.7,1.02,.76),[.34,.012,.01]),paint(new THREE.CylinderGeometry(.012,.03,.05,14).translate(-.7,1.18,.76),DARK));
  return list;
}

/** Whoever flies it, seen from behind over the seat: helmet, collar, shoulders in a flying suit, an arm to the stick and one to the lever. */
export function pilot() {
  const x=.46,z=1.12,list=[];
  // The helmet: high at the back, cut round the neck, its visor up, cups over the ears, a boom to the mouth.
  const shell=new THREE.SphereGeometry(.142,34,24),p=shell.attributes.position;
  for (let i=0;i<p.count;i++) {let a=p.getX(i)*.93,b=p.getY(i)*1.05,c=p.getZ(i)*1.13;if (b<-.045) {b=-.045+(b+.045)*.55;const k=clamp((c+.02)/.1,0,1);b+=k*.05;}p.setXYZ(i,a,b,c);}
  shell.computeVertexNormals();
  list.push(paint(shell.translate(x,1.985,z),HELMET),ball(.147,[.95,.62,1.02],[x,2.03,z+.022],DARK,30),ball(.092,[.94,1.1,1],[x,1.925,z+.035],SKIN,20));
  for (const s of [1,-1]) list.push(ball(.052,[.55,1.15,.95],[x+s*.128,1.94,z+.006],DARK,20));
  list.push(limb([[x+.135,1.915,z+.03],[x+.13,1.86,z+.1],[x+.06,1.85,z+.15]],[.005,.005,.012],DARK,14));
  list.push(limb([[x,1.88,z-.005],[x,1.80,z-.012],[x,1.74,z-.02]],[.056,.062,.09],SKIN,10),ball(.105,[1.02,.42,.82],[x,1.765,z-.012],CLOTH));
  // Shoulders and back, the belts of the seat over them.
  const back=[[1.74,.10,.075],[1.71,.19,.10],[1.66,.225,.115],[1.56,.222,.125],[1.42,.20,.125],[1.24,.185,.13],[1.12,.19,.14]],P=[],I=[],n=26;
  for (const [y,w,d] of back) for (let k=0;k<n;k++) {const a=k/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);P.push(x+Math.sign(c)*Math.abs(c)**.8*w,y,z-.01+Math.sign(s)*Math.abs(s)**.85*d);}
  for (let i=0;i<back.length-1;i++) for (let k=0;k<n;k++) {const a=i*n+k,b=i*n+(k+1)%n;I.push(a,b,a+n,b,b+n,a+n);}
  const torso=new THREE.BufferGeometry();torso.setAttribute('position',new THREE.Float32BufferAttribute(P,3));torso.setIndex(I);torso.computeVertexNormals();list.push(paint(torso,CLOTH));
  for (const s of [1,-1]) list.push(limb([[x+s*.09,1.735,z-.09],[x+s*.095,1.76,z-.02],[x+s*.08,1.70,z+.09],[x+s*.05,1.5,z+.125]],[.014,.016,.016,.014],WEB,16));
  // Right hand on the stick between the knees, left on the lever beside the seat.
  list.push(limb([[x-.2,1.665,z-.005],[x-.262,1.52,z+.03],[x-.255,1.36,z+.12],[x-.14,1.33,z+.30],[x-.05,1.34,z+.36]],[.066,.058,.05,.04,.032],CLOTH),ball(.043,[1,.95,1.15],[x-.035,1.345,z+.385],SKIN,14));
  list.push(limb([[x+.2,1.665,z-.005],[x+.262,1.5,z+.01],[x+.268,1.32,z+.05],[x+.27,1.23,z+.2],[x+.272,1.215,z+.27]],[.066,.058,.05,.04,.032],CLOTH),ball(.043,[.9,.95,1.2],[x+.272,1.215,z+.30],SKIN,14));
  list.push(limb([[x-.02,.79,z+.46],[x-.02,1.05,z+.44],[x-.03,1.39,z+.39]],[.012,.012,.017],DARK,12));
  return list;
}

/**
 * How it is lit and what it is made of. The sun comes in by the two doors and the windscreen, as patches that wander over the floor and the
 * walls when the ship turns: worked out here from where each spot is, and not from the town's shadow maps, whose texels are wider than a
 * post. sun: the way to it in the ship's measures; lit: how much of it there is; warn: the light of the lamp by the door that shines; lampAt: how high that one sits.
 */
export function cabinMaterial({door:{back,front,low,high},skin}) {
  const sun={value:new THREE.Vector3(0,1,0)},lit={value:1},warn={value:new THREE.Vector3()},lampAt={value:1.93},material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.12,roughness:.74,side:THREE.DoubleSide,envMapIntensity:.8}),out=skin((low+high)/2);
  material.name='helicopter cabin';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{uShipSun:sun,uShipLit:lit,uShipWarn:warn,uShipLampY:lampAt});
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vShip;varying vec3 vShipN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvShip=position;vShipN=normal;');
    const begin=THREE.ShaderChunk.lights_fragment_begin,mark='if ( receiveShadow ) directLight.color *= cascadedShadow();',line=begin.includes(mark)?mark:'RE_Direct( directLight,',lights=begin.includes(mark)?begin.replace(`#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2\n      ${mark}`,`directLight.color *= shipSun( vShip );\n    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2\n      ${mark}`):begin.replace(line,`directLight.color *= shipSun( vShip );${line}`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vShip;varying vec3 vShipN;uniform vec3 uShipSun;uniform float uShipLit,uShipLampY;uniform vec3 uShipWarn;
      float band(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*smoothstep(b+s,b-s,v);}
      // The sun as it comes in: through either door, or over the panel through the glass.
      float shipSun(vec3 p){
        vec3 s=uShipSun;float inside=step(abs(p.x),${(out-.012).toFixed(3)}),k=0.;
        float t=(sign(s.x)*${out.toFixed(3)}-p.x)/(abs(s.x)<1e-3?1e-3:s.x);vec3 q=p+s*t;float soft=.004+t*.012;
        k=band(q.z,${back.toFixed(2)},${front.toFixed(2)},soft)*band(q.y,${low.toFixed(2)},${high.toFixed(2)},soft);
        if(s.z>.02){float u=(2.1-p.z)/s.z;vec3 g=p+s*u;k=max(k,.55*step(.84,p.z)*band(g.x,-.9,.9,.03)*band(g.y,1.5,2.2,.03));}
        return uShipLit*mix(1.,k,inside);
      }
      float shipHash(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}
      float shipNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(shipHash(i),shipHash(i+vec2(1,0)),f.x),mix(shipHash(i+vec2(0,1)),shipHash(i+vec2(1,1)),f.x),f.y);}
      vec2 shipFlat(){vec3 a=abs(vShipN);return a.x>a.y&&a.x>a.z?vShip.zy:a.y>a.z?vShip.xz:vShip.xy;}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 sp=shipFlat();float worn=shipNoise(sp*9.)*.6+shipNoise(sp*31.)*.4,fine=shipNoise(sp*vec2(260.,210.));
      diffuseColor.rgb*=.78+.36*worn+.10*fine;
      // Hands and boots have been at it: brighter where the paint is rubbed, dust along the floor.
      float floorish=smoothstep(.84,.79,vShip.y)*step(.6,abs(vShipN.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.135,.11),floorish*smoothstep(.45,.8,worn)*.55);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(worn-.5)*.34,.3,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      { // A grain on all of it; quilting on the roof and the walls.
        float quilt=step(1.03,vShip.y)*step(vShip.z,.82)*step(${(high-.02).toFixed(2)},vShip.y);vec2 d=vec2(sp.x+sp.y,sp.x-sp.y)*11.;
        float pad=quilt*smoothstep(0.,.5,min(abs(sin(d.x*1.5708)),abs(sin(d.y*1.5708))))*.0032,h=pad+(fine*.00016+worn*.0003)*smoothstep(3.,.8,length(vViewPosition));
        vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        // Where the grain turns a corner it does not fit: no steeper there than it is made.
        vec3 g=sign(det)*(clamp(dFdx(h),-.3*length(sx),.3*length(sx))*step(abs(dFdx(h)),.8*length(sx))*r1+clamp(dFdy(h),-.3*length(sy),.3*length(sy))*step(abs(dFdy(h)),.8*length(sy))*r2);normal=normalize(abs(det)*normal-g);
      }`)
      .replace('#include <lights_fragment_begin>',lights)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
      { // The sky comes in by the doors only: less of it the further in and the higher up.
        // Besides, what stands about either door is lit by all the day outside it, the more it faces the opening.
        vec3 facing=normalize(vShipN)*(gl_FrontFacing?1.:-1.);float bounce=0.;
        for(int i=0;i<2;i++){vec3 to=vec3(i==0?1.09:-1.09,1.5,-.1)-vShip;float far=dot(to,to);bounce+=max(0.,dot(facing,to)/sqrt(far)+.22)*1.5/(1.3+far*1.7);}
        float room=mix(.34,.9,smoothstep(.35,1.03,abs(vShip.x)))*mix(1.,.66,smoothstep(1.5,2.3,vShip.y))+bounce*1.7,open=step(${(out+.004).toFixed(3)},abs(vShip.x));
        reflectedLight.indirectDiffuse*=mix(room,1.,open);reflectedLight.indirectSpecular*=mix(room*.75,1.,open);
        // The lamp by the door, on what is about it.
        vec3 lamp=vec3(.85,uShipLampY,.71)-vShip;float off=dot(lamp,lamp);
        reflectedLight.directDiffuse+=(diffuseColor.rgb+.03)*uShipWarn*(max(0.,dot(facing,lamp)/sqrt(off+1e-4))*.8+.2)*(1.-open)/(.07+off*3.2);
      }`);
  };
  return {material,sun,lit,warn,lampAt};
}

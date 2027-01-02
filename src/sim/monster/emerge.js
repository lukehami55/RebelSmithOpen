// Where the monster comes from. On land the ground is already cracked while the player chooses, and trembles; then the road heaves, its
// plates are thrown up into a crater's rim, and it stands up out of it. In water the same place boils. The crater stays for the round.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {buildMound} from '../../game/destruction/walls.js';
import {broken} from './ruins.js';

/** Metres the white water reaches; metres across the ground that is cracked; the middle and the breadth of the rim it is thrown up into, and how high that is. */
const FROTH=30,WIDE=84,RIM=13.5,BROAD=4.2,HIGH=2.7,SLABS=110;
/** How deep it stands before it comes: all of it under, back plates too. */
export const UNDER=62;
/** Seconds from the first heave until it stands. */
export const RISING=6.6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=k=>{const t=clamp(k,0,1);return t*t*(3-2*t);};

/** How much of it is out, 0..1, at t seconds: it breaks through, gathers itself, and heaves the rest of it up. */
export const risen=t=>.36*smooth((t-1.1)/1.9)+.64*smooth((t-3.1)/(RISING-3.1));

/** The cracks, drawn once: how dark (red) and how far along its crack from the middle (green), so that they can run outward. */
function cracks() {
  const N=1024,k=N/WIDE,canvas=document.createElement('canvas'),c=canvas.getContext('2d'),R=rng(4711),r=(a,b)=>a+R()*(b-a);
  canvas.width=canvas.height=N;
  c.fillStyle='#000';c.fillRect(0,0,N,N);c.lineCap='round';c.globalCompositeOperation='lighten';
  const run=(x,y,a,w,far,on,depth)=>{
    for (let n=0;w>.035 && on<1 && n<90;n++) {
      const step=r(.5,1.25),u=x+Math.cos(a)*step,v=y+Math.sin(a)*step;
      on=Math.min(1,Math.hypot(u,v)/(WIDE*.47));
      c.strokeStyle=`rgb(255,${Math.round(on*255)},0)`;c.lineWidth=Math.max(1,w*k*r(.75,1.25));
      c.beginPath();c.moveTo(N/2+x*k,N/2+y*k);c.lineTo(N/2+u*k,N/2+v*k);c.stroke();
      x=u;y=v;a+=r(-.5,.5);w*=far;
      // It keeps running outward on the whole.
      const home=Math.atan2(y,x);a+=Math.atan2(Math.sin(home-a),Math.cos(home-a))*.16;
      if (depth<3 && R()<.17) run(x,y,a+(R()<.5?-1:1)*r(.5,1.15),w*r(.45,.75),far-.012,on,depth+1);
    }
  };
  for (let i=0;i<13;i++) {const a=i/13*6.283+r(-.18,.18);run(Math.cos(a)*1.2,Math.sin(a)*1.2,a+r(-.3,.3),r(.55,1.15),r(.962,.978),0,0);}
  // Rings between them: the plates it breaks into.
  for (const d of [3.4,6.2,9.6,14,19.5]) for (let a=r(0,1);a<6.4;) {
    const len=r(.25,.8),p=[];for (let t=0;t<=len;t+=.1) {const q=d*(1+r(-.05,.05));p.push([Math.cos(a+t)*q,Math.sin(a+t)*q]);}
    c.strokeStyle=`rgb(255,${Math.round(d/(WIDE*.47)*255)},0)`;c.lineWidth=Math.max(1,r(.1,.34)*k);c.beginPath();p.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](N/2+x*k,N/2+y*k));c.stroke();
    a+=len+r(.05,.5);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.anisotropy=8;map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping;
  return map;
}

/** view: world-view.js; ground(x,z,hint): the lowest ground (footing.js); surface: the heaps' material (ruins.js). */
export function createEmerge({scene,effects,view,ground,surface,quality=1}) {
  const RINGS=22,SPOKES=56,count=(RINGS+1)*(SPOKES+1),geometry=new THREE.BufferGeometry(),position=new Float32Array(count*3),uv=new Float32Array(count*2),index=[];
  for (let j=0;j<=RINGS;j++) for (let i=0;i<=SPOKES;i++) {
    const o=j*(SPOKES+1)+i,a=i/SPOKES*Math.PI*2,q=(j/RINGS)**1.3*.5;
    uv[o*2]=.5+Math.cos(a)*q;uv[o*2+1]=.5+Math.sin(a)*q;
    if (j<RINGS && i<SPOKES) index.push(o,o+1,o+SPOKES+1,o+1,o+SPOKES+2,o+SPOKES+1);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setIndex(index);
  const uniforms={uMap:{value:cracks()},uGrow:{value:0},uHeat:{value:0},uTime:{value:0},uDay:{value:1}};
  const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,
    vertexShader:'varying vec2 vQ;void main(){vQ=uv;vec4 p=modelViewMatrix*vec4(position,1.);p.xyz*=max(.94,1.-.5/max(length(p.xyz),1.));gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec2 vQ;uniform sampler2D uMap;uniform float uGrow,uHeat,uTime,uDay;
    void main(){
      vec2 t=texture2D(uMap,vQ).rg;float far=length(vQ-.5)*2.;
      float on=t.r>.02?t.g/t.r:1.,open=1.-smoothstep(uGrow*.92,uGrow+.02,on);
      float hole=(1.-smoothstep(.05,.17,far))*smoothstep(.5,1.,uGrow);
      float a=max(smoothstep(.12,.7,t.r)*open*(1.-smoothstep(.86,1.,far)),hole*.92);
      if(a<.01)discard;
      // Deep in the wide ones it glows, as it does in the monster itself.
      float beat=.72+.28*sin(uTime*2.1+on*9.),core=smoothstep(.75,1.,t.r)*(1.-smoothstep(0.,.62,on));
      gl_FragColor=vec4(vec3(.013,.012,.011)*uDay+vec3(1.9,.48,.09)*core*beat*uHeat,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const cracked=new THREE.Mesh(geometry,material);
  Object.assign(cracked,{name:'cracked ground',frustumCulled:false,visible:false,renderOrder:2});
  scene.add(cracked);
  // White water: it wells up in the middle and is driven outward in streaks and rags.
  const froth={uK:{value:0},uTime:uniforms.uTime,uDay:uniforms.uDay},foam=new THREE.Mesh(new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:froth,transparent:true,depthWrite:false,
    vertexShader:'varying vec2 vP;void main(){vP=position.xz;vec4 p=modelViewMatrix*vec4(position,1.);p.xyz*=max(.94,1.-2.5/max(length(p.xyz),1.));gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec2 vP;uniform float uK,uTime,uDay;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s/.9375;}
    void main(){
      float d=length(vP);if(d>1.||uK<.004)discard;
      vec2 w=vP*${FROTH.toFixed(1)},way=vP/max(d,.001);
      float a=fbm(w*.2-way*uTime*.55),b=fbm(w*.62-way*uTime*1.3+7.),n=a*.55+b*.45;
      float reach=.45+.55*uK,edge=1.-smoothstep(reach*.45,reach,d+(a-.5)*.5);
      float white=smoothstep(.56-.2*uK,.74-.16*uK,n+.16*(1.-d))*edge;
      float alpha=clamp(white*(.55+.4*uK)+.3*edge*smoothstep(.3,.6,n),0.,.94);
      if(alpha<.01)discard;
      gl_FragColor=vec4(mix(vec3(.36,.5,.55),vec3(.84,.89,.91),white)*(.78+.34*b)*uDay,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  Object.assign(foam,{name:'white water',frustumCulled:false,visible:false,renderOrder:2});
  scene.add(foam);
  // The plates of the road: they lie flush until they are lifted.
  const kinds=[broken(1,.13,.8,21),broken(1,.2,.62,34)],stone=new THREE.MeshStandardMaterial({roughness:.95}),plates=kinds.map((g,i)=>{const mesh=new THREE.InstancedMesh(g,stone,SLABS/2);Object.assign(mesh,{name:'road plates '+i,castShadow:true,receiveShadow:true,frustumCulled:false,visible:false});mesh.setColorAt(0,new THREE.Color(1,1,1));scene.add(mesh);return mesh;});
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),spin=new THREE.Quaternion(),axis=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),s=new THREE.Vector3(),R=Math.random,r=(a,b)=>a+R()*(b-a);
  let at=null,slabs=[],mound=null,wet=false,grown=0,lifted=-1,clock=0,dust=0,shed=0,rim=RIM,churn=0,wild=0;

  /** The place it comes out at: {x,z}, and how much room there is about it, metres. Everything is laid out and lies still. */
  function set({x,z},room=RIM) {
    clear();rim=clamp(room,8.5,RIM);
    const BROAD_=BROAD*rim/RIM;
    const g=ground(x,z),w=view.waterAt(x,z);
    at={x,z,y:g?.y ?? 0,water:w?.y ?? null};wet=Boolean(w && w.y>at.y+1.5);
    if (wet) return;
    // On a quay it ends at the water: no crack, no plate and no heap of it lies on that.
    const sea=(px,pz)=>{const h=ground(px,pz)?.y ?? at.y,w=view.waterAt(px,pz);return Boolean(w && w.y>h+.15);};
    const level=(px,pz)=>{const h=ground(px,pz)?.y ?? at.y;return Math.abs(h-at.y)<6 || sea(px,pz)?h:at.y;};
    for (let i=0;i<=SPOKES;i++) for (let j=0,over=false;j<=RINGS;j++) {
      const o=j*(SPOKES+1)+i,px=x+(uv[o*2]-.5)*WIDE,pz=z+(uv[o*2+1]-.5)*WIDE;
      if (over||=j>0 && sea(px,pz)) {position.copyWithin(o*3,(o-SPOKES-1)*3,(o-SPOKES)*3);continue;} // no further than the ring before
      position[o*3]=px;position[o*3+1]=level(px,pz)+.07;position[o*3+2]=pz;
    }
    geometry.attributes.position.needsUpdate=true;
    const random=rng(Math.abs(Math.round(x*7+z*13))+5),e=(a,b)=>a+random()*(b-a),hard=/road|asphalt|concrete|pav|walk|lot|bridge/.test(`${view.groundAt(x,z)?.surface ?? ''}${view.groundAt(x,z)?.finish ?? ''}`);
    slabs=Array.from({length:SLABS},(_,i)=>{
      const a=i/SLABS*6.283*7+e(-.2,.2),d=(4+(i/SLABS)**.8*15+e(-1,1))*rim/RIM,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,size=e(1.7,4.6)*(d>12?.8:1),t=e(.75,1.15)*(random()<.5?1:1.9),c=hard?[.075*t,.074*t,.076*t]:[.12*t,.09*t,.062*t];
      return {x:px,z:pz,y:level(px,pz),a,d,size,turn:e(0,6.28),tilt:e(.35,1.15),rise:e(.2,1.5),out:e(0,2.4),late:d/19*RIM/rim,c,wild:e(-.3,.3)};
    }).filter(p=>!sea(p.x,p.z) && !sea(p.x+Math.cos(p.a)*(p.out+p.size*.5),p.z+Math.sin(p.a)*(p.out+p.size*.5)));
    plates.forEach((mesh,k)=>{slabs.filter((_,i)=>i%2===k).forEach((p,n)=>mesh.setColorAt(n,new THREE.Color(...p.c)));mesh.instanceColor.needsUpdate=true;});
    const ring=Array.from({length:24},(_,i)=>[x+Math.cos(i/24*6.283)*(rim+BROAD_*1.6),z+Math.sin(i/24*6.283)*(rim+BROAD_*1.6)]),lumps=Array.from({length:7},()=>[e(1,6)|0,e(0,6.28),e(.1,.3)]);
    const depth=(px,pz)=>{if (sea(px,pz)) return 0;const d=Math.hypot(px-x,pz-z),a=Math.atan2(pz-z,px-x);let n=1;for (const [f,p,h] of lumps) n+=h*Math.sin(a*f+p);return HIGH*Math.max(.25,n)*Math.exp(-(((d-rim*(1+.05*Math.sin(a*3)))/BROAD_)**2))+(d<rim?.22:0);};
    ({mesh:mound}=buildMound({ring,base:at.y,depth,ground:level,top:HIGH,material:'concrete',seed:9,id:'crater',dark:.8},surface));
    mound.name='crater';mound.visible=false;scene.add(mound);
    settle(0,true);
  }
  /** Lays the plates and the rim at k 0..1 of the way up. */
  function settle(k,now=false) {
    if (!at || wet || !now && Math.abs(k-lifted)<.004) return;
    lifted=k;
    const shake=k>.02 && k<.98?1:0,n=[0,0];
    slabs.forEach((p,i)=>{
      const mine=smooth((k*1.55-p.late*.55)),mesh=plates[i%2],big=p.size;
      axis.set(-Math.sin(p.a),0,Math.cos(p.a)); // tipped away from the middle
      q.setFromAxisAngle(axis,-(p.tilt*mine+(shake?r(-.03,.03):0))).multiply(spin.setFromAxisAngle(up,p.turn));
      const out=p.out*mine;
      mesh.setMatrixAt(n[i%2]++,m.compose(v.set(p.x+Math.cos(p.a)*out,p.y-big*.075+(p.rise+HIGH*.5*Math.exp(-(((p.d-rim)/BROAD)**2)))*mine+(shake?r(0,.12):0),p.z+Math.sin(p.a)*out),q,s.set(big,big,big)));
    });
    plates.forEach((mesh,i)=>{mesh.count=n[i];mesh.visible=k>.001;mesh.instanceMatrix.needsUpdate=true;});
    if (mound) {mound.visible=k>.01;mound.matrix.makeTranslation(0,-(HIGH*1.9)*(1-smooth(k*1.25)),0);mound.matrixWorldNeedsUpdate=true;}
  }
  const tone=[.42,.385,.33];
  function puff(d,out,rise,size,alpha,life) {
    const a=R()*6.283,k=r(.86,1.1);
    effects.smoke({x:at.x+Math.cos(a)*d,y:at.y+.6,z:at.z+Math.sin(a)*d,vx:Math.cos(a)*out,vy:rise,vz:Math.sin(a)*out,size,sizeEnd:size*r(2.6,4),r:tone[0]*k,g:tone[1]*k,b:tone[2]*k,r2:.56,g2:.53,b2:.48,alpha,life,drag:1.1,lift:.25,spin:r(-.4,.4),wind:.45,fadeIn:.08});
  }
  function boil(k,dt,{x,z}) {
    // It wells up in domes over the white water; the harder it boils, the more is thrown up in jets.
    wild=k;foam.position.set(x,at.water+.12,z);
    for (dust+=dt*(14+90*k)*quality;dust>1;dust--) {
      const a=R()*6.283,d=Math.sqrt(R())*(9+6*k),tall=R()<.05+.36*k;
      effects.smoke({x:x+Math.cos(a)*d,y:at.water+.1,z:z+Math.sin(a)*d,vx:Math.cos(a)*(1+4*k),vy:tall?r(4,9)*(1+1.9*k):r(.3,1.1)*(1+k),vz:Math.sin(a)*(1+4*k),size:r(.7,1.4)*(1+.7*k),sizeEnd:r(1.9,3.4)*(1+1.2*k),r:.78,g:.83,b:.86,alpha:(.2+.22*k)*r(.8,1.3),life:r(1.1,2.3),drag:.9,lift:tall?-9:-.4,spin:r(-.5,.5),wind:.3,fadeIn:.07});
    }
  }
  /** What stirs there: k 0 a tremble now and then … 1 all of it. where: the water boils about it, and goes with it. */
  function stir(k,dt,where=at) {
    if (!at || !(dt>0)) return;
    if (wet) {boil(k,dt,where);return;}
    // Dust puffs out of the cracks in breaths, and stones jump.
    const breath=k>.4?1:Math.max(0,Math.sin(clock*1.35))**3;
    for (dust+=dt*(7+95*k)*(k>.4?1:.25+2*breath)*quality;dust>1;dust--) k>.4?puff(r(2,rim+3),r(3,14)*k,r(1.5,12)*k,r(2,4),.5,r(1.8,3.4)):puff(r(1,15),r(.2,1.2),r(1.2,3.4),r(.7,1.6),.3,r(1.8,3.2));
    if (R()<dt*(1.2+26*k)) {const a=R()*6.283,d=r(2,rim);effects.debris.piece(R()<.5?'slab':'chunk',{x:at.x+Math.cos(a)*d,y:at.y+.5,z:at.z+Math.sin(a)*d,vx:Math.cos(a)*r(1,4+11*k),vy:r(3,6+20*k),vz:Math.sin(a)*r(1,4+11*k),size:[r(.3,.5+1.5*k),r(.15,.4),r(.3,.5+1.1*k)],color:[.13,.128,.125],life:20,trail:k>.5 && R()<.3?1:0},R);}
  }
  /** Earth runs off it as it comes up. body: its volumes; share out 0..1. */
  function runOff(body,share,dt) {
    if (wet || share<.02 || share>=1) return;
    for (shed+=dt*85*quality;shed>1;shed--) {
      const c=body[R()*body.length|0],k=R(),y=c.ay+(c.by-c.ay)*k;
      if (y<at.y+3) continue;
      const g=r(.8,1.1);
      effects.smoke({x:c.ax+(c.bx-c.ax)*k+r(-1,1)*c.r,y:y-c.r*.4,z:c.az+(c.bz-c.az)*k+r(-1,1)*c.r,vx:r(-1,1),vy:r(-9,-3),vz:r(-1,1),size:r(.6,1.3),sizeEnd:r(2.4,4.2),r:.3*g,g:.265*g,b:.215*g,r2:.46,g2:.43,b2:.38,alpha:.42,life:r(.9,1.7),drag:.35,lift:-7,spin:r(-.5,.5),wind:.3,fadeIn:.05});
      if (R()<.12) effects.debris.piece('chunk',{x:c.ax,y,z:c.az,vx:r(-4,4),vy:r(-2,3),vz:r(-4,4),size:[r(.3,1),r(.2,.6),r(.3,.9)],color:[.12,.105,.085],life:18},R);
    }
  }
  function clear() {
    at=null;slabs=[];grown=0;lifted=-1;clock=dust=shed=churn=wild=0;foam.visible=false;
    cracked.visible=false;for (const mesh of plates) {mesh.visible=false;mesh.count=0;}
    if (mound) {mound.removeFromParent();mound.geometry.dispose();mound=null;}
  }
  return {
    set,clear,stir,runOff,
    /** Each frame, after what stirs it: the white water spreads and settles again. */
    update(dt,day=1) {
      if (!at || !wet) return;
      clock+=dt;churn+=((wild>0?.3+.7*wild:0)-churn)*(1-Math.exp(-dt*(wild>0?1.8:.5)));wild=0;
      foam.visible=churn>.01;foam.scale.setScalar(FROTH);froth.uK.value=churn;uniforms.uTime.value=clock;uniforms.uDay.value=day;
    },
    /** Metres to the middle of what it throws up. */
    get rim() {return rim;},get at() {return at;},get wet() {return wet;},
    /** cracks: how far they have run, 0..1; lift: how far the road is thrown up, 0..1; heat of what glows in them; day: how light it is. */
    show({cracks:run,lift,heat=.35,day=1},dt=0) {
      if (!at || wet) return;
      clock+=dt;grown=run;
      cracked.visible=run>.001;uniforms.uGrow.value=run;uniforms.uHeat.value=heat;uniforms.uTime.value=clock;uniforms.uDay.value=day;
      settle(lift);
    },
    rehearse(on,p) {
      cracked.visible=foam.visible=on;if (on) foam.position.set(p.x,p.y,p.z);froth.uK.value=on?1:churn;
      for (const mesh of plates) {mesh.visible=on;mesh.count=on?1:0;if (on) mesh.setMatrixAt(0,m.makeTranslation(p.x,p.y,p.z));}
      if (!on && at && !wet) {settle(Math.max(0,lifted),true);cracked.visible=grown>.001;}
    },
  };
}
